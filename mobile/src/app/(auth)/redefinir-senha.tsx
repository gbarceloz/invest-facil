import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowRight, CheckCircle2, KeyRound } from "lucide-react-native";
import { Alert } from "@/components/ui/Alert";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { AuthScreen } from "@/features/auth/AuthScreen";
import { resetPasswordRequest } from "@/services/api/auth";
import { ApiError } from "@/services/api/client";
import { useAuthStore } from "@/stores/auth-store";
import { palette, radii, spacing } from "@/theme";

export default function ResetPasswordScreen() {
  const router = useRouter();
  const clearSession = useAuthStore((state) => state.clearSession);
  const params = useLocalSearchParams<{ token?: string | string[] }>();
  const initialToken = Array.isArray(params.token) ? (params.token[0] ?? "") : (params.token ?? "");

  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!token.trim()) {
      setError("Informe o token de redefinição.");
      return;
    }
    if (password !== confirm) {
      setError("As senhas não conferem.");
      return;
    }
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(password)) {
      setError("A senha deve ter entre 8 e 72 caracteres, com letras e números.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await resetPasswordRequest(token.trim(), password);
      // O backend revoga todas as sessões; o app também precisa sair localmente.
      clearSession();
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Não foi possível redefinir a senha.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <AuthScreen
        title="Senha redefinida"
        subtitle="Sua senha foi alterada e todas as sessões antigas foram encerradas."
      >
        <View style={styles.success}>
          <View style={styles.successIcon}>
            <CheckCircle2 size={24} color={palette.success} />
          </View>
          <AppText variant="title" align="center">
            Tudo certo.
          </AppText>
          <AppText variant="small" color={palette.textSecondary} align="center" style={styles.successText}>
            Entre novamente usando a nova senha.
          </AppText>
        </View>
        <Button
          label="Entrar na conta"
          onPress={() => router.replace("/(auth)/entrar")}
          fullWidth
          rightIcon={<ArrowRight size={15} color={palette.black} />}
        />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Criar nova senha"
      subtitle="Cole o token recebido por e-mail e escolha uma nova senha."
      onBack={() => router.replace("/(auth)/entrar")}
    >
      {error ? <Alert>{error}</Alert> : null}

      <View style={styles.info}>
        <KeyRound size={17} color={palette.accent} />
        <AppText variant="small" color={palette.textSecondary} style={styles.infoText}>
          O token é de uso único e expira em 1 hora. Se você abriu o link no navegador,
          também pode redefinir por lá.
        </AppText>
      </View>

      <TextField
        label="Token de redefinição"
        value={token}
        onChangeText={setToken}
        placeholder="Cole o token recebido"
        autoCapitalize="none"
        autoCorrect={false}
        multiline
      />

      <TextField
        label="Nova senha"
        value={password}
        onChangeText={setPassword}
        placeholder="Crie uma nova senha"
        isPassword
        autoCapitalize="none"
        autoComplete="new-password"
        hint="Mínimo de 8 caracteres, com pelo menos uma letra e um número."
      />

      <TextField
        label="Confirmar nova senha"
        value={confirm}
        onChangeText={setConfirm}
        placeholder="Repita a nova senha"
        isPassword
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
      />

      <Button
        label="Redefinir senha"
        onPress={handleSubmit}
        loading={submitting}
        disabled={!token.trim() || !password || !confirm}
        fullWidth
        rightIcon={<ArrowRight size={15} color={palette.black} />}
      />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  success: {
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(52,211,153,0.28)",
    backgroundColor: palette.successWash,
    borderRadius: radii.lg,
    padding: spacing.xl,
  },
  successIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(52,211,153,0.10)",
    marginBottom: spacing.sm,
  },
  successText: {
    marginTop: spacing.xxs,
  },
  info: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    borderRadius: radii.md,
    padding: spacing.sm,
  },
  infoText: {
    flex: 1,
    lineHeight: 18,
  },
});
