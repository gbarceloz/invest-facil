import { useEffect } from "react";
import { AppState } from "react-native";
import { useAuthStore } from "@/stores/auth-store";
import { syncPushDevice, subscribeToTokenRefresh } from "@/services/notifications/push";

/**
 * Reconcilia o token push quando já existe permissão. Não solicita permissão
 * automaticamente; a solicitação é contextual, na tela de notificações.
 */
export function usePushRegistration(): void {
  const status = useAuthStore((state) => state.status);

  useEffect(() => subscribeToTokenRefresh(), []);

  useEffect(() => {
    if (status !== "authenticated") return;
    void syncPushDevice().catch(() => {
      // Token ausente/Firebase não configurado não pode afetar a sessão.
    });
    const subscription = AppState.addEventListener("change", (next) => {
      if (next === "active") {
        void syncPushDevice().catch(() => undefined);
      }
    });
    return () => subscription.remove();
  }, [status]);
}
