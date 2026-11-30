import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight, KeyRound, Mail } from "lucide-react-native";
import { Alert } from "@/components/ui/Alert";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { AuthScreen } from "@/features/auth/AuthScreen";
import { resendVerificationRequest } from "@/services/api/auth";
import { ApiError } from "@/services/api/client";
import { useAuthStore } from "@/stores/auth-store";
import { palette, radii, spacing } from "@/theme";

export default function LoginScreen() {
  const router = useRouter();
  const challenge = useAuthStore((state) => state.challengeToken);
  const login = useAuthStore((state) => state.login);
  const verifyMfa = useAuthStore((state) => state.verifyMfa);
  const cancelMfa = useAuthStore((state) => state.cancelMfa);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password) {
      setError("Informe seu e-mail e sua senha.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setNeedsVerification(false);
    setResendMessage(null);

    try {
      await login(email, password);
      // A navegação pós-login (incluindo deep link pendente) é centralizada no
      // RootLayout, que só redireciona depois de a sessão estar autenticada.
      // Não navegar aqui evita perder o destino capturado pelo deep link.
    } catch (err) {
      if (err instanceof ApiError && err.code === "EMAIL_NOT_VERIFIED") {
        setNeedsVerification(true);
      }
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível entrar. Tente novamente.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMfa() {
    if (code.length !== 6) return;

    setSubmitting(true);
    setError(null);

    try {
      await verifyMfa(code);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Código inválido. Tente novamente.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    setResendMessage(null);
    setError(null);
    try {
      await resendVerificationRequest(email.trim());
      setResendMessage("Se o cadastro existir, um novo link de confirmação foi enviado.");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível reenviar o e-mail.",
      );
    }
  }

  if (challenge) {
    return (
      <AuthScreen
        title="Verificação em duas etapas"
        subtitle="Abra seu app autenticador e informe o código de 6 dígitos para concluir o acesso."
        onBack={() => {
          cancelMfa();
          setCode("");
          setError(null);
        }}
      >
        <View style={styles.mfaHint}>
          <View style={styles.mfaIcon}>
            <KeyRound size={18} color={palette.accent} />
          </View>
          <AppText variant="small" color={palette.textSecondary} style={styles.mfaText}>
            O código muda a cada 30 segundos. Nunca compartilhe esse número.
          </AppText>
        </View>

        {error ? <Alert>{error}</Alert> : null}

        <TextField
          label="Código de 6 dígitos"
          value={code}
          onChangeText={(value) => setCode(value.replace(/\D/g, "").slice(0, 6))}
          placeholder="000000"
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          maxLength={6}
          autoFocus
          style={styles.codeInput}
        />

        <Button
          label="Confirmar código"
          onPress={handleMfa}
          loading={submitting}
          disabled={code.length !== 6}
          fullWidth
          rightIcon={<ArrowRight size={15} color={palette.black} />}
        />

        <Button
          label="Voltar para o login"
          variant="ghost"
          onPress={() => {
            cancelMfa();
            setCode("");
            setError(null);
          }}
          fullWidth
        />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Entrar na sua jornada"
      subtitle="Continue de onde parou. Seu progresso, XP e conquistas estão esperando."
    >
      {error ? <Alert>{error}</Alert> : null}

      {needsVerification ? (
        <View style={styles.verification}>
          {resendMessage ? (
            <AppText variant="small" color={palette.success}>
              {resendMessage}
            </AppText>
          ) : (
            <>
              <AppText variant="small" color={palette.textSecondary} style={styles.verificationText}>
                Precisa de um novo link de confirmação?
              </AppText>
              <Pressable
                accessibilityRole="button"
                onPress={handleResend}
                hitSlop={8}
              >
                <AppText variant="small" color={palette.accent} style={styles.linkBold}>
                  Reenviar e-mail
                </AppText>
              </Pressable>
            </>
          )}
        </View>
      ) : null}

      <TextField
        label="E-mail"
        value={email}
        onChangeText={setEmail}
        placeholder="voce@email.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        leftIcon={<Mail size={17} color={palette.textMuted} />}
        returnKeyType="next"
      />

      <View>
        <View style={styles.passwordHeader}>
          <AppText variant="label" color={palette.textSecondary} style={styles.passwordLabel}>
            Senha
          </AppText>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/(auth)/recuperar-senha")}
            hitSlop={8}
          >
            <AppText variant="small" color={palette.accent} style={styles.forgot}>
              Esqueci minha senha
            </AppText>
          </Pressable>
        </View>
        <TextField
          value={password}
          onChangeText={setPassword}
          placeholder="Sua senha"
          isPassword
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={handleLogin}
          accessibilityLabel="Senha"
        />
      </View>

      <Button
        label="Entrar"
        onPress={handleLogin}
        loading={submitting}
        fullWidth
        rightIcon={<ArrowRight size={15} color={palette.black} />}
        style={styles.submit}
      />

      <View style={styles.footerRow}>
        <AppText variant="small" color={palette.textMuted}>
          Ainda não tem conta?
        </AppText>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/(auth)/cadastro")}
          hitSlop={8}
        >
          <AppText variant="small" color={palette.accent} style={styles.linkBold}>
            Criar agora
          </AppText>
        </Pressable>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  mfaHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    borderRadius: radii.md,
    padding: spacing.sm,
  },
  mfaIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(250,204,21,0.08)",
  },
  mfaText: {
    flex: 1,
    lineHeight: 18,
  },
  codeInput: {
    textAlign: "center",
    fontSize: 24,
    letterSpacing: 10,
    fontFamily: "PlusJakartaSans_700Bold",
  },
  verification: {
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    borderRadius: radii.md,
    padding: spacing.sm,
    gap: spacing.xxs,
  },
  verificationText: {
    lineHeight: 18,
  },
  passwordHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  passwordLabel: {
    fontSize: 12,
    letterSpacing: 0,
    textTransform: "none",
  },
  forgot: {
    fontSize: 11,
  },
  submit: {
    marginTop: spacing.xs,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xxs,
    paddingTop: spacing.xs,
  },
  linkBold: {
    fontSize: 11,
    fontFamily: "PlusJakartaSans_700Bold",
  },
});
