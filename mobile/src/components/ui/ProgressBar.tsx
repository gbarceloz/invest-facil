import { StyleSheet, View } from "react-native";
import { palette, radii } from "@/theme";
import { clamp } from "@/utils/format";

interface ProgressBarProps {
  value: number;
  height?: number;
  tone?: "accent" | "success";
  trackColor?: string;
  accessibilityLabel?: string;
}

export function ProgressBar({
  value,
  height = 6,
  tone = "accent",
  trackColor = "rgba(255,255,255,0.10)",
  accessibilityLabel = "Progresso",
}: ProgressBarProps) {
  const safe = clamp(value, 0, 100);

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(safe) }}
      style={[styles.track, { height, backgroundColor: trackColor }]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${safe}%`,
            backgroundColor: tone === "success" ? palette.success : palette.accent,
            borderRadius: height / 2,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: "100%",
    borderRadius: radii.pill,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
  },
});
