import { StyleSheet, Text, View } from "react-native";
import { Path, Svg } from "react-native-svg";
import { fonts, palette, radii } from "@/theme";

interface BrandMarkProps {
  size?: number;
  /** Remove a moldura para usar dentro de botões ou cabeçalhos compactos. */
  plain?: boolean;
}

export function BrandMark({ size = 36, plain = false }: BrandMarkProps) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.mark,
        {
          width: size,
          height: size,
          borderRadius: size * 0.28,
          backgroundColor: plain ? "transparent" : palette.backgroundDeep,
          borderWidth: plain ? 0 : 1,
        },
      ]}
    >
      <Svg width={size} height={size} viewBox="0 0 40 40">
        <Path
          d="M9 14.8 L29 5.2 L29 12.6 C29 14.5 27.7 15.9 26.0 16.5 L9 22.5 Z"
          fill={palette.accent}
        />
        <Path
          d="M9 23.7 L23 17.8 L23 25.0 C23 26.9 21.7 28.3 20.0 28.9 L9 33.0 Z"
          fill={palette.accent}
        />
        <Path d="M9 14.8 L12.8 13.2 L12.8 33.8 L9 35.2 Z" fill={palette.accentDark} />
      </Svg>
    </View>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <View style={styles.logo} accessibilityLabel="Invest Fácil">
      <BrandMark />
      {!compact ? (
        <Text style={styles.wordmark}>
          Invest <Text style={styles.accent}>Fácil</Text>
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    alignItems: "center",
    justifyContent: "center",
    borderColor: "rgba(255,255,255,0.10)",
    overflow: "hidden",
  },
  logo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  wordmark: {
    color: palette.text,
    fontFamily: fonts.extraBold,
    fontSize: 17,
    letterSpacing: -0.55,
  },
  accent: {
    color: palette.accent,
  },
});
