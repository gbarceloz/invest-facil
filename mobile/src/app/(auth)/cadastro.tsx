import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight, Mail, ShieldCheck, UserRound } from "lucide-react-native";
import { Alert } from "@/components/ui/Alert";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { AuthScreen } from "@/features/auth/AuthScreen";
import {
  registerRequest,
  verifyEmailRequest,
} from "@/services/api/auth";
import { ApiError } from "@/services/api/client";
import { palette, radii, spacing } from "@/theme";
import type { RegisterResponse } from "@/types/api";

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirm?: string;
}

export default function RegisterScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<RegisterResponse | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verified, setVerified] = useState(false);

  function validate(): FieldErrors {
    const next: FieldErrors = {};

    if (name.trim().length < 2) next.name = "Informe seu nome completo.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Informe um e-mail válido.";
    }
    if (password.length < 8 || password.length > 72) {
      next.password = "A senha deve ter entre 8 e 72 caracteres.";
    } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      next.password = "A senha precisa ter ao menos uma letra e um número.";
    }
    if (confirm !== password) next.confirm = "As senhas não coincidem.";

    return next;
  }

  async function handleRegister() {
    const nextErrors = validate();
    setErrors(nextErrors);
    setError(null);

    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);

    try {
      const response = await registerRequest({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      setResult(response);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível criar sua conta. Tente novamente.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerify() {
    const token = result?.devVerificationToken;
    if (!token) return;

    setVerifying(true);
    setError(null);

    try {
      await verifyEmailRequest(token);
      setVerified(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível confirmar o e-mail.",
      );
    } finally {
      setVerifying(false);
    }
  }

  if (result) {
    return (
      <AuthScreen
        title="Confira seu e-mail"
        subtitle="A conta foi criada. Confirme o endereço para liberar o acesso."
        onBack={() => router.replace("/(auth)/entrar")}
      >
        <Alert tone="success">{result.message}</Alert>

        {result.devVerificationToken ? (
          <View style={styles.devBox}>
            <View style={styles.devHeader}>
              <ShieldCheck size={15} color={palette.accent} />
              <AppText variant="caption" color={palette.accent}>
                Ambiente local
              </AppText>
            </View>
            <AppText variant="small" color={palette.textSecondary}>
              O envio de e-mail está desativado. Use o token abaixo para confirmar a conta
              neste ambiente de desenvolvimento.
            </AppText>
            <AppText
              variant="small"
              color={palette.text}
              selectable
              style={styles.token}
            >
              {result.devVerificationToken}
            </AppText>
          </View>
        ) : (
          <View style={styles.infoBox}>
            <Mail size={17} color={palette.accent} />
            <AppText variant="small" color={palette.textSecondary} style={styles.infoText}>
              Abra o link enviado para o seu e-mail para ativar a conta. Depois volte e entre.
            </AppText>
          </View>
        )}

        {verified ? (
          <Alert tone="success">E-mail confirmado. Sua conta está ativa.</Alert>
        ) : null}

        {error ? <Alert>{error}</Alert> : null}

        {result.devVerificationToken && !verified ? (
          <Button
            label="Confirmar e-mail"
            onPress={handleVerify}
            loading={verifying}
            fullWidth
            rightIcon={<ArrowRight size={15} color={palette.black} />}
          />
        ) : null}

        <Button
          label={verified ? "Ir para o login" : "Já confirmei, ir para o login"}
          variant={verified ? "primary" : "secondary"}
          onPress={() => router.replace("/(auth)/entrar")}
          fullWidth
        />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Criar sua conta"
      subtitle="Comece pelo próximo passo. A jornada se adapta ao seu ritmo."
      onBack={() => router.replace("/(auth)/entrar")}
    >
      {error ? <Alert>{error}</Alert> : null}

      <TextField
        label="Nome"
        value={name}
        onChangeText={setName}
        placeholder="Como podemos chamar você?"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        leftIcon={<UserRound size={17} color={palette.textMuted} />}
        error={errors.name}
      />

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
        error={errors.email}
      />

      <TextField
        label="Senha"
        value={password}
        onChangeText={setPassword}
        placeholder="Crie uma senha"
        isPassword
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="newPassword"
        hint="Mínimo de 8 caracteres, com pelo menos uma letra e um número."
        error={errors.password}
      />

      <TextField
        label="Confirmar senha"
        value={confirm}
        onChangeText={setConfirm}
        placeholder="Repita a senha"
        isPassword
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="new-password"
        textContentType="newPassword"
        error={errors.confirm}
        returnKeyType="go"
        onSubmitEditing={handleRegister}
      />

      <Button
        label="Criar conta"
        onPress={handleRegister}
        loading={submitting}
        fullWidth
        rightIcon={<ArrowRight size={15} color={palette.black} />}
      />

      <View style={styles.footerRow}>
        <AppText variant="small" color={palette.textMuted}>
          Já tem conta?
        </AppText>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace("/(auth)/entrar")}
          hitSlop={8}
        >
          <AppText variant="small" color={palette.accent} style={styles.linkBold}>
            Entrar
          </AppText>
        </Pressable>
      </View>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  devBox: {
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    borderRadius: radii.md,
    padding: spacing.sm,
    gap: spacing.xs,
  },
  devHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  token: {
    fontSize: 11,
    lineHeight: 17,
    backgroundColor: palette.surfaceMuted,
    borderRadius: radii.sm,
    padding: spacing.xs,
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    borderRadius: radii.md,
    padding: spacing.sm,
  },
  infoText: {
    flex: 1,
    lineHeight: 18,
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
