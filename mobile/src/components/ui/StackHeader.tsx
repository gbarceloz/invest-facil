import { Pressable, StyleSheet, View } from "react-native";
import { ArrowLeft } from "lucide-react-native";
import { useRouter } from "expo-router";
import { AppText } from "./AppText";
import { palette, radii, spacing } from "@/theme";

interface StackHeaderProps {
  title: string;
  eyebrow?: string;
  right?: React.ReactNode;
  onBack?: () => void;
}

export function StackHeader({ title, eyebrow, right, onBack }: StackHeaderProps) {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Voltar"
        onPress={onBack ?? (() => router.back())}
        hitSlop={8}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}
      >
        <ArrowLeft size={20} color={palette.text} />
      </Pressable>

      <View style={styles.text}>
        {eyebrow ? (
          <AppText variant="caption" color={palette.textMuted} style={styles.eyebrow} numberOfLines={1}>
            {eyebrow}
          </AppText>
        ) : null}
        <AppText variant="title" numberOfLines={1} style={styles.title}>
          {title}
        </AppText>
      </View>

      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingTop: spacing.xs,
    paddingBottom: spacing.md,
  },
  back: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
  },
  pressed: {
    opacity: 0.7,
  },
  text: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 10,
    letterSpacing: 1,
  },
  title: {
    fontSize: 15,
  },
  right: {
    marginLeft: "auto",
  },
});

