import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import { AlertTriangle, ShieldCheck } from "lucide-react-native";
import { Alert } from "@/components/ui/Alert";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { StackHeader } from "@/components/ui/StackHeader";
import { TextField } from "@/components/ui/TextField";
import { api, ApiError } from "@/services/api/client";
import { useAuthStore } from "@/stores/auth-store";
import { palette, radii, spacing } from "@/theme";

export default function DeleteAccountScreen() {
  const router = useRouter();
  const logout = useAuthStore((state) => state.logout);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const confirmed = confirmation.trim() === "EXCLUIR";

  async function submit() {
    if (!confirmed || busy) return;
    setBusy(true);
    setError(null);
    try {
      await api.delete<void>("/api/v1/users/me", {
        password: password.trim() ? password : null,
        confirmation: "EXCLUIR",
      });
      await logout();
      router.replace("/(auth)/entrar");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Não foi possível excluir a conta. Tente novamente.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <StackHeader title="Excluir minha conta" eyebrow="PRIVACIDADE E DADOS" />

      <Card style={styles.warning}>
        <View style={styles.iconWrap}>
          <AlertTriangle size={20} color={palette.danger} />
        </View>
        <View style={styles.warningText}>
          <AppText variant="title">Esta ação é permanente.</AppText>
          <AppText variant="small" color={palette.textSecondary}>
            Sua conta será anonimizada e você perderá o acesso. Não é possível
            desfazer.
          </AppText>
        </View>
      </Card>

      <Card style={styles.card}>
        <AppText variant="title">O que será removido</AppText>
        <AppText variant="small" color={palette.textSecondary}>
          Nome, e-mail, senha, foto, MFA, sessões, dispositivos de push e dados
          financeiros informados no onboarding e no simulador.
        </AppText>
      </Card>

      <Card style={styles.card}>
        <View style={styles.keepHeader}>
          <ShieldCheck size={17} color={palette.success} />
          <AppText variant="title">O que permanece anonimizado</AppText>
        </View>
        <AppText variant="small" color={palette.textSecondary}>
          Seu histórico de aprendizagem (aulas, XP, conquistas e resultados de
          quiz) permanece sem vínculo com seus dados pessoais, para preservar a
          integridade do progresso e métricas agregadas. Registros de segurança
          podem ser retidos pelo prazo legal aplicável.
        </AppText>
      </Card>

      {error ? <Alert>{error}</Alert> : null}

      <View style={styles.form}>
        <TextField
          label="Senha atual"
          hint="Contas Google podem deixar em branco."
          value={password}
          onChangeText={setPassword}
          isPassword
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
        />
        <TextField
          label="Digite EXCLUIR para confirmar"
          value={confirmation}
          onChangeText={(value) => setConfirmation(value.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="EXCLUIR"
        />
      </View>

      <View style={styles.actions}>
        <Button
          label="Excluir definitivamente"
          variant="danger"
          onPress={() => void submit()}
          disabled={!confirmed}
          loading={busy}
          fullWidth
        />
        <Button
          label="Cancelar"
          variant="ghost"
          onPress={() => router.back()}
          fullWidth
        />
      </View>

      <AppText variant="caption" color={palette.textMuted} align="center">
        A exclusão segue a LGPD. Para dúvidas, consulte a Política de Privacidade
        no website.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  warning: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    borderColor: "rgba(248,113,113,0.30)",
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.dangerWash,
  },
  warningText: { flex: 1, gap: 2 },
  card: { gap: spacing.xs },
  keepHeader: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  form: { gap: spacing.sm },
  actions: { gap: spacing.xs, marginTop: spacing.sm },
});
