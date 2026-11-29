import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from "react-native";
import { ArrowLeft, ShieldCheck } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Screen } from "@/components/ui/Screen";
import { Logo } from "@/components/brand/Logo";
import { palette, radii, spacing } from "@/theme";

interface AuthScreenProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  onBack?: () => void;
}

export function AuthScreen({ title, subtitle, children, onBack }: AuthScreenProps) {
  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen edges={["top", "bottom"]} contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <Logo />
          {onBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Voltar"
              onPress={onBack}
              hitSlop={8}
              style={styles.back}
            >
              <ArrowLeft size={14} color={palette.textSecondary} />
              <AppText variant="small" color={palette.textSecondary} style={styles.backText}>
                Voltar
              </AppText>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.header}>
          <View style={styles.eyebrow}>
            <View style={styles.eyebrowDot} />
            <AppText variant="caption" color={palette.accent} style={styles.eyebrowText}>
              Invest Fácil
            </AppText>
          </View>
          <AppText variant="display" style={styles.title}>
            {title}
          </AppText>
          <AppText variant="small" color={palette.textSecondary} style={styles.subtitle}>
            {subtitle}
          </AppText>
        </View>

        <View style={styles.form}>{children}</View>

        <View style={styles.footer}>
          <View style={styles.safeRow}>
            <ShieldCheck size={14} color={palette.accent} />
            <AppText variant="caption" color={palette.textMuted} style={styles.safeText}>
              Ambiente educacional seguro. Nenhuma operação real é executada.
            </AppText>
          </View>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.sm,
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 5,
  },
  backText: {
    fontSize: 11,
  },
  header: {
    marginTop: spacing.xxl,
  },
  eyebrow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 5,
  },
  eyebrowDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: palette.accent,
  },
  eyebrowText: {
    fontSize: 10,
    letterSpacing: 1,
  },
  title: {
    marginTop: spacing.md,
    fontSize: 29,
    lineHeight: 35,
  },
  subtitle: {
    marginTop: spacing.xs,
    lineHeight: 19,
    maxWidth: 380,
  },
  form: {
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  footer: {
    marginTop: "auto",
    paddingTop: spacing.xxl,
  },
  safeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  safeText: {
    fontSize: 10,
    letterSpacing: 0.3,
    flex: 1,
  },
});

