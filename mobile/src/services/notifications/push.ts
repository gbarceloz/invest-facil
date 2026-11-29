import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { api } from "@/services/api/client";
import { secureStorage } from "@/services/storage/secure-storage";
import type { NotificationPreferences, PushDeviceView } from "@/types/api";

const DEVICE_KEY = "investfacil.push.device.v1";
const CHANNELS = ["default", "achievements", "reminders"] as const;

type StoredDevice = {
  id: string;
  token: string;
  provider: "EXPO" | "FCM";
};

export function configureNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensureAndroidChannels(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Promise.all(
    CHANNELS.map((id) =>
      Notifications.setNotificationChannelAsync(id, {
        name:
          id === "achievements"
            ? "Conquistas e níveis"
            : id === "reminders"
              ? "Lembretes de aprendizado"
              : "Notificações gerais",
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 180, 120, 180],
        lightColor: "#FACC15",
      }),
    ),
  );
}

export async function notificationPermission(): Promise<Notifications.NotificationPermissionsStatus> {
  return Notifications.getPermissionsAsync();
}

async function projectToken(): Promise<{ token: string; provider: "EXPO" | "FCM" } | null> {
  if (Platform.OS === "web") return null;
  const extra = Constants.expoConfig?.extra as { easProjectId?: string } | undefined;
  const projectId = extra?.easProjectId?.trim();

  if (projectId) {
    try {
      const expo = await Notifications.getExpoPushTokenAsync({ projectId });
      if (expo.data) return { token: expo.data, provider: "EXPO" };
    } catch {
      // Sem projeto EAS válido; tenta o token nativo FCM quando configurado.
    }
  }

  try {
    const native = await Notifications.getDevicePushTokenAsync();
    if (typeof native.data === "string" && native.data) {
      return { token: native.data, provider: "FCM" };
    }
  } catch {
    // google-services.json/Firebase ausente: o recurso fica indisponível,
    // sem quebrar login, aulas ou o restante do app.
  }
  return null;
}

async function storedDevice(): Promise<StoredDevice | null> {
  const raw = await secureStorage.getItem(DEVICE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredDevice;
    return parsed?.id && parsed?.token ? parsed : null;
  } catch {
    return null;
  }
}

async function registerToken(token: string, provider: "EXPO" | "FCM"): Promise<PushDeviceView> {
  return api.post<PushDeviceView>("/api/v1/notifications/devices", {
    token,
    provider,
    platform: Platform.OS === "ios" ? "IOS" : "ANDROID",
    deviceId: Device.osInternalBuildId ?? Device.modelName ?? undefined,
    appVersion: Constants.expoConfig?.version,
    locale: Intl.DateTimeFormat().resolvedOptions().locale,
  });
}

async function persistDevice(view: PushDeviceView, token: string): Promise<void> {
  const stored: StoredDevice = {
    id: view.id,
    token,
    provider: view.provider,
  };
  await secureStorage.setItem(DEVICE_KEY, JSON.stringify(stored));
}

/**
 * Registra o token já autorizado. Nunca abre o diálogo de permissão: isso só
 * acontece quando o usuário toca em "Ativar notificações" na tela própria.
 */
export async function syncPushDevice(): Promise<PushDeviceView | null> {
  if (Platform.OS === "web") return null;
  const permission = await notificationPermission();
  if (permission.status !== "granted") return null;

  const current = await projectToken();
  if (!current) return null;
  const view = await registerToken(current.token, current.provider);
  await persistDevice(view, current.token);
  return view;
}

export type EnablePushResult =
  | { status: "enabled"; device: PushDeviceView }
  | { status: "denied" }
  | { status: "unavailable"; message: string };

export async function enablePush(): Promise<EnablePushResult> {
  if (Platform.OS === "web") {
    return { status: "unavailable", message: "Notificações não estão disponíveis no preview web." };
  }
  const requested = await Notifications.requestPermissionsAsync();
  if (requested.status !== "granted") return { status: "denied" };

  await ensureAndroidChannels();
  const current = await projectToken();
  if (!current) {
    return {
      status: "unavailable",
      message:
        "Este build ainda não tem Firebase/EAS configurado. O token push não pôde ser gerado.",
    };
  }
  const view = await registerToken(current.token, current.provider);
  await persistDevice(view, current.token);
  return { status: "enabled", device: view };
}

export async function unregisterStoredDevice(): Promise<void> {
  const stored = await storedDevice();
  try {
    if (stored?.id) {
      await api.delete<void>(`/api/v1/notifications/devices/${stored.id}`);
    }
  } catch {
    // Logout local não pode falhar por causa da rede.
  } finally {
    await secureStorage.removeItem(DEVICE_KEY);
  }
}

export async function getPreferences(): Promise<NotificationPreferences> {
  return api.get<NotificationPreferences>("/api/v1/notifications/preferences");
}

export async function updatePreferences(
  patch: Partial<Omit<NotificationPreferences, "pushConfigured">>,
): Promise<NotificationPreferences> {
  return api.put<NotificationPreferences>("/api/v1/notifications/preferences", patch);
}

export async function sendTestPush(): Promise<{ queued: boolean; message: string }> {
  return api.post<{ queued: boolean; message: string }>("/api/v1/notifications/test");
}

export function subscribeToTokenRefresh(): () => void {
  if (Platform.OS === "web") return () => undefined;
  const subscription = Notifications.addPushTokenListener((token) => {
    const value = typeof token.data === "string" ? token.data : null;
    if (!value) return;
    void registerToken(value, "FCM").catch(() => {
      // O backend será reconciliado no próximo login/foreground.
    });
  });
  return () => subscription.remove();
}
