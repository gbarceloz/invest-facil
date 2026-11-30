import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { ArrowRight, Mail } from "lucide-react-native";
import { Alert } from "@/components/ui/Alert";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { AuthScreen } from "@/features/auth/AuthScreen";
import { forgotPasswordRequest } from "@/services/api/auth";
import { ApiError } from "@/services/api/client";
import { palette, radii, spacing } from "@/theme";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Informe um e-mail válido.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const response = await forgotPasswordRequest(email.trim());
      setMessage(response.message);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível solicitar a recuperação.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthScreen
      title="Recuperar seu acesso"
      subtitle="Informe o e-mail da conta. Enviaremos as instruções para redefinir a senha."
      onBack={() => router.replace("/(auth)/entrar")}
    >
      {error ? <Alert>{error}</Alert> : null}

      {message ? (
        <View style={styles.success}>
          <View style={styles.icon}>
            <Mail size={18} color={palette.success} />
          </View>
          <AppText variant="small" color={palette.textSecondary} style={styles.successText}>
            {message} Abra o link recebido para redefinir a senha. Depois volte ao app e entre
            com a nova senha.
          </AppText>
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
        returnKeyType="send"
        onSubmitEditing={handleSubmit}
      />

      <Button
        label="Enviar instruções"
        onPress={handleSubmit}
        loading={submitting}
        fullWidth
        rightIcon={<ArrowRight size={15} color={palette.black} />}
      />

      <Button
        label="Já tenho um token de redefinição"
        variant="secondary"
        onPress={() => router.push("/(auth)/redefinir-senha")}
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
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: "rgba(52,211,153,0.28)",
    backgroundColor: palette.successWash,
    borderRadius: radii.md,
    padding: spacing.sm,
  },
  icon: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(52,211,153,0.08)",
  },
  successText: {
    flex: 1,
    lineHeight: 18,
  },
});
