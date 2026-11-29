import { StyleSheet, View } from "react-native";
import { Circle, Svg } from "react-native-svg";
import { AppText } from "@/components/ui/AppText";
import { palette, spacing } from "@/theme";
import { clamp } from "@/utils/format";

interface LevelRingProps {
  percent: number;
  level: number;
  xp: number;
  size?: number;
}

export function LevelRing({ percent, level, xp, size = 168 }: LevelRingProps) {
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const safe = clamp(percent, 0, 100);
  const offset = circumference - (safe / 100) * circumference;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Nível ${level}, ${Math.round(xp)} XP, ${Math.round(safe)}% para o próximo nível`}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(safe) }}
      style={{ width: size, height: size }}
    >
      <Svg width={size} height={size} style={styles.svg}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.09)"
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={palette.accent}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={offset}
        />
      </Svg>

      <View style={styles.center}>
        <AppText variant="caption" color={palette.textMuted} style={styles.level}>
          Nível {level}
        </AppText>
        <AppText variant="h1" style={styles.xp}>
          {Math.round(xp).toLocaleString("pt-BR")}
        </AppText>
        <AppText variant="caption" color={palette.textMuted} style={styles.xpLabel}>
          XP
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  svg: {
    transform: [{ rotate: "-90deg" }],
  },
  center: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  level: {
    fontSize: 10,
    letterSpacing: 1,
  },
  xp: {
    fontSize: 24,
    lineHeight: 29,
    marginTop: spacing.xxs,
  },
  xpLabel: {
    fontSize: 10,
    letterSpacing: 1.1,
  },
});

