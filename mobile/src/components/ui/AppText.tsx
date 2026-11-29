import { Text, type TextProps, type TextStyle } from "react-native";
import { palette, typography } from "@/theme";

type Variant = keyof typeof typography;

export interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: string;
  align?: TextStyle["textAlign"];
}

export function AppText({
  variant = "body",
  color = palette.text,
  align,
  style,
  ...rest
}: AppTextProps) {
  return (
    <Text
      {...rest}
      style={[typography[variant] as TextStyle, { color, textAlign: align }, style]}
    />
  );
}
