import { StyleSheet, View } from "react-native";
import { useEffect } from "react";
import { useRouter } from "expo-router";
import { ArrowRight, ShieldCheck } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/brand/Logo";
import { palette, spacing } from "@/theme";
import { useAuthStore } from "@/stores/auth-store";

export default function NotFoundScreen() {
  const router = useRouter();
  const status = useAuthStore((state) => state.status);

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/(tabs)");
    }
  }, [status, router]);

  return (
    <View style={styles.container}>
      <Logo />
      <AppText variant="display" align="center" style={styles.title}>
        Esta página não existe.
      </AppText>
      <AppText variant="small" color={palette.textSecondary} align="center" style={styles.text}>
        O caminho pode ter sido movido. Volte para o início e continue sua jornada.
      </AppText>
      <View style={styles.actions}>
        <Button
          label="Ir para o início"
          rightIcon={<ArrowRight size={15} color={palette.black} />}
          onPress={() => router.replace("/(tabs)")}
        />
      </View>
      <View style={styles.safe}>
        <ShieldCheck size={14} color={palette.accent} />
        <AppText variant="caption" color={palette.textMuted} style={styles.safeText}>
          Ambiente educacional
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.background,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.xl,
  },
  title: {
    marginTop: spacing.xl,
    fontSize: 26,
  },
  text: {
    marginTop: spacing.sm,
    maxWidth: 320,
  },
  actions: {
    marginTop: spacing.xl,
    width: "100%",
    maxWidth: 320,
  },
  safe: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: spacing.xxl,
  },
  safeText: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
});

