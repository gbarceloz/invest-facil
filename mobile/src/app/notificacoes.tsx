import { useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, Switch, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellRing, Clock3, ShieldCheck, Smartphone } from "lucide-react-native";
import { Alert } from "@/components/ui/Alert";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { StackHeader } from "@/components/ui/StackHeader";
import { ApiError } from "@/services/api/client";
import {
  enablePush,
  getPreferences,
  notificationPermission,
  sendTestPush,
  updatePreferences,
} from "@/services/notifications/push";
import { palette, radii, spacing } from "@/theme";
import type { NotificationPreferences } from "@/types/api";

const REMINDER_HOURS = [8, 12, 19, 21];

export default function NotificationsScreen() {
  const queryClient = useQueryClient();
  const [permission, setPermission] = useState<{
    status: string;
    canAskAgain: boolean;
  } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const prefsQuery = useQuery({
    queryKey: ["notifications", "preferences"],
    queryFn: getPreferences,
    staleTime: 60_000,
  });

  useEffect(() => {
    void notificationPermission()
      .then((value) => setPermission({ status: value.status, canAskAgain: value.canAskAgain }))
      .catch(() => setPermission(null));
  }, []);

  const update = useMutation({
    mutationFn: (patch: Partial<Omit<NotificationPreferences, "pushConfigured">>) =>
      updatePreferences(patch),
    onSuccess: (data) => {
      queryClient.setQueryData(["notifications", "preferences"], data);
      setError(null);
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : "Não foi possível salvar a preferência.");
    },
  });

  async function activate() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await enablePush();
      const current = await notificationPermission();
      setPermission({ status: current.status, canAskAgain: current.canAskAgain });
      if (result.status === "enabled") {
        setPermission({ status: "granted", canAskAgain: false });
        setMessage("Notificações ativadas neste aparelho.");
        void prefsQuery.refetch();
      } else if (result.status === "denied") {
        setPermission({ status: "denied", canAskAgain: false });
        setError("Permissão negada. Você pode liberar nas configurações do Android.");
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível ativar as notificações.");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await sendTestPush();
      setMessage(result.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível enviar o teste.");
    } finally {
      setBusy(false);
    }
  }

  const prefs = prefsQuery.data;
  const granted = permission?.status === "granted";
  const canAskAgain = permission?.canAskAgain ?? true;

  return (
    <Screen>
      <StackHeader title="Notificações" eyebrow="Preferências" />

      <Card tone="accent" style={styles.hero}>
        <View style={styles.heroIcon}>
          <BellRing size={20} color={palette.accent} />
        </View>
        <AppText variant="title">Avisos que ajudam a continuar</AppText>
        <AppText variant="small" color={palette.textSecondary} style={styles.heroText}>
          Conquistas, mudanças de nível e um lembrete opcional da sua missão diária.
          Nada de promoção ou cobrança.
        </AppText>
      </Card>

      {error ? <Alert>{error}</Alert> : null}
      {message ? <Alert tone="success">{message}</Alert> : null}

      <View>
        <AppText variant="caption" color={palette.textMuted} style={styles.section}>
          PERMISSÃO DO ANDROID
        </AppText>
        <Card>
          <View style={styles.row}>
            <View style={styles.rowIcon}>
              <Smartphone size={18} color={palette.textSecondary} />
            </View>
            <View style={styles.rowText}>
              <AppText variant="small">Notificações neste aparelho</AppText>
              <AppText variant="caption" color={granted ? palette.success : palette.textMuted}>
                {granted
                  ? "Permitidas"
                  : canAskAgain
                    ? "Ainda não ativadas"
                    : "Bloqueadas"}
              </AppText>
            </View>
          </View>
          {!granted ? (
            <>
              <AppText variant="caption" color={palette.textMuted} style={styles.explainer}>
                O pedido de permissão só aparece quando você toca no botão abaixo. Se negar,
                o app continua funcionando normalmente.
              </AppText>
              <Button
                label={canAskAgain ? "Ativar notificações" : "Abrir configurações"}
                onPress={() => {
                  if (canAskAgain) void activate();
                  else void Linking.openSettings();
                }}
                loading={busy}
                fullWidth
                style={styles.spaced}
              />
            </>
          ) : null}
        </Card>
      </View>

      <View>
        <AppText variant="caption" color={palette.textMuted} style={styles.section}>
          O QUE RECEBER
        </AppText>
        {prefsQuery.isLoading ? (
          <Card>
            <Skeleton width="80%" height={16} />
            <Skeleton width="55%" height={12} style={styles.spaced} />
          </Card>
        ) : prefsQuery.isError || !prefs ? (
          <Card>
            <AppText variant="small" color={palette.textMuted}>
              Não foi possível carregar suas preferências.
            </AppText>
            <Button
              label="Tentar novamente"
              variant="secondary"
              size="sm"
              onPress={() => void prefsQuery.refetch()}
              fullWidth
              style={styles.spaced}
            />
          </Card>
        ) : (
          <Card padded={false}>
            <PreferenceRow
              icon={<ShieldCheck size={17} color={palette.textSecondary} />}
              title="Conquistas"
              description="Quando você desbloquear uma conquista."
              value={prefs.achievements}
              onChange={(value) => update.mutate({ achievements: value })}
            />
            <PreferenceRow
              icon={<Bell size={17} color={palette.textSecondary} />}
              title="Evolução de nível"
              description="Quando seu XP atingir um novo nível."
              value={prefs.levelUp}
              onChange={(value) => update.mutate({ levelUp: value })}
            />
            <PreferenceRow
              icon={<Clock3 size={17} color={palette.textSecondary} />}
              title="Lembrete de aprendizado"
              description="Um lembrete por dia, no horário escolhido."
              value={prefs.lessonReminders}
              onChange={(value) => update.mutate({ lessonReminders: value })}
              last
            />
          </Card>
        )}
      </View>

      {prefs?.lessonReminders ? (
        <View>
          <AppText variant="caption" color={palette.textMuted} style={styles.section}>
            HORÁRIO DO LEMBRETE
          </AppText>
          <View style={styles.hours}>
            {REMINDER_HOURS.map((hour) => {
              const selected = prefs.reminderHour === hour;
              return (
                <Pressable
                  key={hour}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => update.mutate({ reminderHour: hour })}
                  style={[styles.hour, selected && styles.hourSelected]}
                >
                  <AppText
                    variant="small"
                    color={selected ? palette.black : palette.textSecondary}
                  >
                    {String(hour).padStart(2, "0")}:00
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <Card>
        <AppText variant="small" color={palette.textSecondary}>
          O envio real depende das credenciais Firebase/EAS do projeto. O app registra o
          token quando essa configuração existir; até lá, a tela não finge que entregou
          uma notificação.
        </AppText>
        <Button
          label="Enviar notificação de teste"
          variant="secondary"
          size="sm"
          onPress={() => void test()}
          loading={busy}
          disabled={!prefs?.pushConfigured}
          fullWidth
          style={styles.spaced}
        />
        {!prefs?.pushConfigured ? (
          <AppText variant="caption" color={palette.textMuted} style={styles.spaced}>
            Push ainda não configurado no servidor.
          </AppText>
        ) : null}
      </Card>
    </Screen>
  );
}

function PreferenceRow({
  icon,
  title,
  description,
  value,
  onChange,
  last = false,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
  last?: boolean;
}) {
  return (
    <View style={[styles.preference, !last && styles.divider]}>
      <View style={styles.rowIcon}>{icon}</View>
      <View style={styles.rowText}>
        <AppText variant="small">{title}</AppText>
        <AppText variant="caption" color={palette.textMuted}>
          {description}
        </AppText>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: palette.surfaceRaised, true: palette.accent }}
        thumbColor={value ? palette.black : palette.textMuted}
        accessibilityLabel={title}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { gap: spacing.xs },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  heroText: { marginTop: spacing.xxs },
  section: { letterSpacing: 1.2, marginBottom: spacing.xs, marginTop: spacing.sm },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  rowText: { flex: 1, gap: 2 },
  explainer: { marginTop: spacing.sm },
  spaced: { marginTop: spacing.sm },
  preference: {
    minHeight: 68,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: palette.border },
  hours: { flexDirection: "row", gap: spacing.xs, flexWrap: "wrap" },
  hour: {
    minWidth: 78,
    minHeight: 40,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
  },
  hourSelected: { backgroundColor: palette.accent, borderColor: palette.accent },
});
