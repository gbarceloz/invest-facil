import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { CheckCircle2, MailCheck } from "lucide-react-native";
import { Alert } from "@/components/ui/Alert";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { AuthScreen } from "@/features/auth/AuthScreen";
import { verifyEmailRequest } from "@/services/api/auth";
import { ApiError } from "@/services/api/client";
import { palette, radii, spacing } from "@/theme";

export default function VerifyEmailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string | string[] }>();
  const paramToken = Array.isArray(params.token) ? (params.token[0] ?? "") : (params.token ?? "");

  const [token, setToken] = useState(paramToken);
  const [state, setState] = useState<"idle" | "verifying" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!paramToken || started.current) return;
    started.current = true;
    void confirm(paramToken);
  }, [paramToken]);

  async function confirm(value: string) {
    if (!value.trim()) {
      setError("Informe o token de confirmação.");
      return;
    }

    setState("verifying");
    setError(null);

    try {
      await verifyEmailRequest(value.trim());
      setState("success");
    } catch (err) {
      setState("error");
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível confirmar o e-mail. Verifique o link e tente novamente.",
      );
    }
  }

  if (state === "success") {
    return (
      <AuthScreen
        title="E-mail confirmado"
        subtitle="Sua conta está ativa. Agora você pode entrar e continuar a jornada."
      >
        <View style={styles.success}>
          <View style={styles.successIcon}>
            <CheckCircle2 size={24} color={palette.success} />
          </View>
          <AppText variant="title" align="center">
            Tudo certo.
          </AppText>
          <AppText variant="small" color={palette.textSecondary} align="center" style={styles.successText}>
            A confirmação foi registrada com segurança.
          </AppText>
        </View>

        <Button label="Entrar na conta" onPress={() => router.replace("/(auth)/entrar")} fullWidth />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Confirmar e-mail"
      subtitle="Use o link recebido ou cole o token de confirmação para ativar sua conta."
      onBack={() => router.replace("/(auth)/entrar")}
    >
      {error ? <Alert>{error}</Alert> : null}

      <View style={styles.info}>
        <MailCheck size={17} color={palette.accent} />
        <AppText variant="small" color={palette.textSecondary} style={styles.infoText}>
          O link de confirmação é de uso único e expira em 24 horas.
        </AppText>
      </View>

      <TextField
        label="Token de confirmação"
        value={token}
        onChangeText={setToken}
        placeholder="Cole o token recebido"
        autoCapitalize="none"
        autoCorrect={false}
        multiline
      />

      <Button
        label="Confirmar e-mail"
        onPress={() => void confirm(token)}
        loading={state === "verifying"}
        disabled={!token.trim()}
        fullWidth
      />

      <Button
        label="Voltar para o login"
        variant="ghost"
        onPress={() => router.replace("/(auth)/entrar")}
        fullWidth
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
