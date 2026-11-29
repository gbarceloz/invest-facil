import { Pressable, StyleSheet, View } from "react-native";
import { useRouter } from "expo-router";
import {
  Bitcoin,
  BookOpen,
  Calculator,
  ChevronRight,
} from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { palette, radii, spacing } from "@/theme";

const LINKS = [
  {
    key: "biblioteca",
    title: "Biblioteca",
    description: "Artigos com contexto e fontes",
    icon: BookOpen,
    href: "/biblioteca",
  },
  {
    key: "bitcoin",
    title: "Bitcoin",
    description: "Cotação, gráfico e contexto",
    icon: Bitcoin,
    href: "/bitcoin",
  },
  {
    key: "simulador",
    title: "Simulador",
    description: "Juros compostos e cenários",
    icon: Calculator,
    href: "/simulador",
  },
] as const;

export function ExploreLinks() {
  const router = useRouter();

  return (
    <View>
      <SectionTitle title="Explorar" />
      <View style={styles.list}>
        {LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Pressable
              key={item.key}
              accessibilityRole="button"
              accessibilityLabel={`${item.title}. ${item.description}`}
              onPress={() => router.push(item.href)}
              android_ripple={{ color: "rgba(255,255,255,0.04)" }}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            >
              <View style={styles.icon}>
                <Icon size={17} color={palette.accent} />
              </View>
              <View style={styles.text}>
                <AppText variant="title" style={styles.title}>
                  {item.title}
                </AppText>
                <AppText variant="caption" color={palette.textMuted} style={styles.description}>
                  {item.description}
                </AppText>
              </View>
              <ChevronRight size={16} color={palette.textMuted} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 62,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  pressed: {
    backgroundColor: "rgba(255,255,255,0.035)",
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: palette.accentBorder,
    backgroundColor: palette.accentWash,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    flex: 1,
  },
  title: {
    fontSize: 13,
  },
  description: {
    fontSize: 10,
    marginTop: 1,
    letterSpacing: 0.2,
  },
});
