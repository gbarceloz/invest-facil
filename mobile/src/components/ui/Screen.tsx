import { RefreshControl, ScrollView, StyleSheet, View, type ViewStyle } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";
import { GlowBackdrop } from "@/components/brand/GlowBackdrop";
import { layout, palette, spacing } from "@/theme";

interface ScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  refreshing?: boolean;
  onRefresh?: () => void;
  contentContainerStyle?: ViewStyle;
  style?: ViewStyle;
  keyboardShouldPersistTaps?: "always" | "handled" | "never";
}

export function Screen({
  children,
  scroll = true,
  edges = ["top"],
  refreshing = false,
  onRefresh,
  contentContainerStyle,
  style,
  keyboardShouldPersistTaps = "handled",
}: ScreenProps) {
  const content = (
    <View style={styles.content}>
      <View style={[styles.inner, contentContainerStyle]}>{children}</View>
    </View>
  );

  return (
    <SafeAreaView edges={edges} style={[styles.safe, style]}>
      <GlowBackdrop />
      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          contentContainerStyle={styles.scroll}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={palette.accent}
                colors={[palette.accent]}
                progressBackgroundColor={palette.surfaceRaised}
              />
            ) : undefined
          }
        >
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: palette.background,
  },
  scroll: {
    flexGrow: 1,
    paddingBottom: spacing.xxxl,
  },
  content: {
    flexGrow: 1,
    paddingTop: spacing.xs,
    paddingHorizontal: layout.screenPadding,
  },
  inner: {
    width: "100%",
    maxWidth: layout.maxContentWidth,
    alignSelf: "center",
    flexGrow: 1,
  },
});
