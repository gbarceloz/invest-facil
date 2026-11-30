import { forwardRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { AppText } from "./AppText";
import { palette, radii, spacing, fonts } from "@/theme";

export interface TextFieldProps extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string | null;
  leftIcon?: React.ReactNode;
  isPassword?: boolean;
  containerStyle?: ViewStyle;
}

export const TextField = forwardRef<React.ComponentRef<typeof TextInput>, TextFieldProps>(
  function TextField(
  {
    label,
    hint,
    error,
    leftIcon,
    isPassword = false,
    containerStyle,
    style,
    onFocus,
    onBlur,
    editable = true,
    ...rest
  },
  ref,
) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View style={containerStyle}>
      {label ? (
        <AppText variant="label" color={palette.textSecondary} style={styles.label}>
          {label}
        </AppText>
      ) : null}

      <View
        style={[
          styles.field,
          focused && styles.fieldFocused,
          !!error && styles.fieldError,
          !editable && styles.fieldDisabled,
        ]}
      >
        {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}
        <TextInput
          ref={ref}
          {...rest}
          editable={editable}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          placeholderTextColor={palette.textFaint}
          selectionColor={palette.accent}
          secureTextEntry={isPassword ? hidden : rest.secureTextEntry}
          accessibilityLabel={rest.accessibilityLabel ?? label}
          style={[
            styles.input,
            leftIcon ? styles.inputWithIcon : null,
            isPassword ? styles.inputWithAction : null,
            rest.multiline && styles.multiline,
            style,
          ]}
        />
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Mostrar senha" : "Ocultar senha"}
            onPress={() => setHidden((current) => !current)}
            hitSlop={10}
            style={styles.action}
          >
            {hidden ? (
              <Eye size={18} color={palette.textMuted} />
            ) : (
              <EyeOff size={18} color={palette.textMuted} />
            )}
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <AppText variant="small" color={palette.danger} style={styles.helper}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="small" color={palette.textMuted} style={styles.helper}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  label: {
    marginBottom: spacing.xs,
    textTransform: "none",
    letterSpacing: 0,
    fontSize: 12,
  },
  field: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surfaceMuted,
    paddingHorizontal: spacing.sm,
  },
  fieldFocused: {
    borderColor: "rgba(250,204,21,0.55)",
    backgroundColor: "#101010",
  },
  fieldError: {
    borderColor: "rgba(248,113,113,0.55)",
  },
  fieldDisabled: {
    opacity: 0.55,
  },
  leftIcon: {
    marginRight: spacing.xs,
  },
  input: {
    flex: 1,
    minHeight: 50,
    color: palette.text,
    fontFamily: fonts.regular,
    fontSize: 14,
    paddingVertical: spacing.sm,
    paddingHorizontal: 0,
  },
  inputWithIcon: {
    paddingLeft: 0,
  },
  inputWithAction: {
    paddingRight: spacing.xs,
  },
  multiline: {
    minHeight: 104,
    textAlignVertical: "top",
    paddingTop: spacing.sm,
  },
  action: {
    padding: spacing.xs,
  },
  helper: {
    marginTop: spacing.xxs,
    marginLeft: 2,
  },
});
