import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  KeyRound,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react-native";
import { Alert } from "@/components/ui/Alert";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Disclaimer } from "@/components/ui/Disclaimer";
import { Screen } from "@/components/ui/Screen";
import { StackHeader } from "@/components/ui/StackHeader";
import { TextField } from "@/components/ui/TextField";
import { queryKeys } from "@/features/dashboard/queries";
import { api, ApiError } from "@/services/api/client";
import { useAuthStore } from "@/stores/auth-store";
import { palette, radii, spacing } from "@/theme";
import type { MessageResponse, MfaSetupResponse, User } from "@/types/api";

export default function SecurityScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const clearSession = useAuthStore((state) => state.clearSession);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [setupPassword, setSetupPassword] = useState("");
  const [setup, setSetup] = useState<MfaSetupResponse | null>(null);
  const [enableCode, setEnableCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  async function refreshUser() {
    const current = await api.get<User>("/api/v1/users/me");
    setUser(current);
    queryClient.setQueryData(queryKeys.profile, current);
  }

  async function startMfa() {
    setBusy("mfa-setup");
    setError(null);
    setNotice(null);
    try {
      const response = await api.post<MfaSetupResponse>("/api/v1/auth/mfa/setup", {
        password: setupPassword,
      });
      setSetup(response);
      setSetupPassword("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível iniciar o MFA.");
    } finally {
      setBusy(null);
    }
  }

  async function enableMfa() {
    setBusy("mfa-enable");
    setError(null);
    setNotice(null);
    try {
      await api.post<MessageResponse>("/api/v1/auth/mfa/enable", {
        code: enableCode.trim(),
      });
      await refreshUser();
      setSetup(null);
      setEnableCode("");
      setNotice("MFA ativado. No próximo login será solicitado o código.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Código inválido.");
    } finally {
      setBusy(null);
    }
  }

  async function disableMfa() {
    setBusy("mfa-disable");
    setError(null);
    setNotice(null);
    try {
      await api.post<MessageResponse>("/api/v1/auth/mfa/disable", {
        password: disablePassword,
        code: disableCode.trim(),
      });
      await refreshUser();
      setDisablePassword("");
      setDisableCode("");
      setNotice("MFA desativado.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível desativar o MFA.");
    } finally {
      setBusy(null);
    }
  }

  async function changePassword() {
    if (newPassword !== confirmPassword) {
      setError("As novas senhas não conferem.");
      return;
    }
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(newPassword)) {
      setError("A nova senha deve ter ao menos 8 caracteres, com letras e números.");
      return;
    }

    setBusy("password");
    setError(null);
    setNotice(null);
    try {
      await api.post<MessageResponse>("/api/v1/auth/change-password", {
        currentPassword,
        newPassword,
      });
      clearSession();
      router.replace("/(auth)/entrar");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Não foi possível alterar a senha.");
    } finally {
      setBusy(null);
    }
  }

  if (!user) {
    return (
      <Screen>
        <StackHeader title="Segurança" eyebrow="Conta" />
        <Alert>Não foi possível carregar sua conta.</Alert>
        <Button
          label="Voltar ao login"
          variant="secondary"
          onPress={() => router.replace("/(auth)/entrar")}
          fullWidth
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <StackHeader title="Segurança" eyebrow="Conta" />

      {error ? <Alert>{error}</Alert> : null}
      {notice ? (
        <Alert tone="success">{notice}</Alert>
      ) : null}

      <Card style={styles.mfaCard}>
        <View style={styles.cardHeader}>
          <View style={styles.cardIcon}>
            <ShieldCheck size={18} color={palette.accent} />
          </View>
          <View style={styles.cardHeaderText}>
            <AppText variant="h2">Autenticação em duas etapas</AppText>
            <AppText variant="small" color={palette.textMuted} style={styles.cardSubtitle}>
              Proteja o acesso com um app autenticador.
            </AppText>
          </View>
          <View style={[styles.statusBadge, user.mfaEnabled ? styles.statusOn : styles.statusOff]}>
            <AppText
              variant="caption"
              color={user.mfaEnabled ? palette.success : palette.textMuted}
              style={styles.statusText}
            >
              {user.mfaEnabled ? "ativada" : "desativada"}
            </AppText>
          </View>
        </View>

        {user.mfaEnabled ? (
          <View style={styles.section}>
            <AppText variant="small" color={palette.textSecondary} style={styles.explanation}>
              Para desativar, confirme sua senha e o código atual do autenticador.
            </AppText>
            <TextField
              label="Senha atual"
              value={disablePassword}
              onChangeText={setDisablePassword}
              isPassword
              autoCapitalize="none"
              autoComplete="current-password"
            />
            <TextField
              label="Código de 6 dígitos"
              value={disableCode}
              onChangeText={(value) => setDisableCode(value.replace(/\D/g, "").slice(0, 6))}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              maxLength={6}
            />
            <Button
              label="Desativar MFA"
              variant="danger"
              onPress={disableMfa}
              loading={busy === "mfa-disable"}
              disabled={!disablePassword || disableCode.length !== 6}
              fullWidth
            />
          </View>
        ) : setup ? (
          <View style={styles.section}>
            <View style={styles.setupNote}>
              <LockKeyhole size={16} color={palette.accent} />
              <AppText variant="small" color={palette.textSecondary} style={styles.setupText}>
                Adicione a chave abaixo no Google Authenticator, 1Password ou outro app TOTP.
                Depois informe o código gerado.
              </AppText>
            </View>
            <AppText variant="caption" color={palette.textMuted} style={styles.secretLabel}>
              Chave manual
            </AppText>
            <AppText variant="small" selectable style={styles.secret}>
              {setup.secret}
            </AppText>
            <TextField
              label="Código de 6 dígitos"
              value={enableCode}
              onChangeText={(value) => setEnableCode(value.replace(/\D/g, "").slice(0, 6))}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              maxLength={6}
              autoFocus
            />
            <Button
              label="Ativar MFA"
              onPress={enableMfa}
              loading={busy === "mfa-enable"}
              disabled={enableCode.length !== 6}
              fullWidth
            />
            <Button
              label="Cancelar configuração"
              variant="ghost"
              onPress={() => {
                setSetup(null);
                setEnableCode("");
              }}
              fullWidth
            />
          </View>
        ) : (
          <View style={styles.section}>
            <AppText variant="small" color={palette.textSecondary} style={styles.explanation}>
              Informe sua senha para gerar uma chave de configuração. Ela será exibida uma vez.
            </AppText>
            <TextField
              label="Senha atual"
              value={setupPassword}
              onChangeText={setSetupPassword}
              isPassword
              autoCapitalize="none"
              autoComplete="current-password"
            />
            <Button
              label="Configurar MFA"
              onPress={startMfa}
              loading={busy === "mfa-setup"}
              disabled={!setupPassword}
              fullWidth
              leftIcon={<KeyRound size={15} color={palette.black} />}
            />
          </View>
        )}
      </Card>

      <Card style={styles.passwordCard}>
        <View style={styles.cardHeader}>
          <View style={styles.cardIcon}>
            <LockKeyhole size={18} color={palette.accent} />
          </View>
          <View style={styles.cardHeaderText}>
            <AppText variant="h2">Trocar senha</AppText>
            <AppText variant="small" color={palette.textMuted} style={styles.cardSubtitle}>
              Ao alterar, todas as sessões serão encerradas.
            </AppText>
          </View>
        </View>

        <View style={styles.section}>
          <TextField
            label="Senha atual"
            value={currentPassword}
            onChangeText={setCurrentPassword}
            isPassword
            autoCapitalize="none"
            autoComplete="current-password"
          />
          <TextField
            label="Nova senha"
            value={newPassword}
            onChangeText={setNewPassword}
            isPassword
            autoCapitalize="none"
            autoComplete="new-password"
            hint="Mínimo de 8 caracteres, com pelo menos uma letra e um número."
          />
          <TextField
            label="Confirmar nova senha"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            isPassword
            autoCapitalize="none"
            autoComplete="new-password"
          />
          <Button
            label="Alterar senha"
            onPress={changePassword}
            loading={busy === "password"}
            disabled={!currentPassword || !newPassword || !confirmPassword}
            fullWidth
          />
        </View>
      </Card>

      <View style={styles.note}>
        <CheckCircle2 size={14} color={palette.accent} />
        <AppText variant="small" color={palette.textMuted} style={styles.noteText}>
          O Invest Fácil nunca solicita seu código por e-mail, telefone ou chat.
        </AppText>
      </View>

      <Disclaimer />
    </Screen>
  );
}

const styles = StyleSheet.create({
  mfaCard: {
    marginBottom: spacing.md,
  },
  passwordCard: {
    marginBottom: spacing.md,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  cardIcon: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    alignItems: "center",
    justifyContent: "center",
  },
  cardHeaderText: {
    flex: 1,
  },
  cardSubtitle: {
    marginTop: 1,
    fontSize: 10,
  },
  statusBadge: {
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  statusOn: {
    borderColor: "rgba(52,211,153,0.26)",
    backgroundColor: palette.successWash,
  },
  statusOff: {
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
  },
  statusText: {
    fontSize: 10,
    letterSpacing: 0.5,
  },
  section: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  explanation: {
    lineHeight: 19,
  },
  setupNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    padding: spacing.sm,
  },
  setupText: {
    flex: 1,
    lineHeight: 18,
  },
  secretLabel: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  secret: {
    borderRadius: radii.sm,
    backgroundColor: palette.surfaceMuted,
    padding: spacing.sm,
    fontSize: 11,
    lineHeight: 17,
  },
  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  noteText: {
    flex: 1,
    lineHeight: 18,
  },
});
