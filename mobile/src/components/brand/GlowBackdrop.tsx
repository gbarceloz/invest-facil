import { StyleSheet, View } from "react-native";
import { Circle, Defs, RadialGradient, Stop, Svg } from "react-native-svg";
import { palette } from "@/theme";

/**
 * Fundo da marca: preto com dois halos amarelos muito discretos,
 * equivalentes aos gradientes radiais do site.
 */
export function GlowBackdrop() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={styles.top}>
        <Svg width={460} height={460}>
          <Defs>
            <RadialGradient id="glowTop" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={palette.accent} stopOpacity={0.13} />
              <Stop offset="0.55" stopColor={palette.accent} stopOpacity={0.04} />
              <Stop offset="1" stopColor={palette.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={230} cy={230} r={230} fill="url(#glowTop)" />
        </Svg>
      </View>

      <View style={styles.bottom}>
        <Svg width={340} height={340}>
          <Defs>
            <RadialGradient id="glowBottom" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={palette.accent} stopOpacity={0.06} />
              <Stop offset="1" stopColor={palette.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={170} cy={170} r={170} fill="url(#glowBottom)" />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    position: "absolute",
    top: -230,
    right: -170,
  },
  bottom: {
    position: "absolute",
    bottom: -170,
    left: -170,
  },
});
