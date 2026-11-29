import { StyleSheet, View } from "react-native";
import { AlertCircle } from "lucide-react-native";
import { AppText } from "./AppText";
import { Button } from "./Button";
import { palette, radii, spacing } from "@/theme";

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Algo saiu do caminho",
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <View style={styles.container}>
      <View style={styles.icon}>
        <AlertCircle size={22} color={palette.danger} />
      </View>
      <AppText variant="title" align="center">
        {title}
      </AppText>
      <AppText variant="small" color={palette.textSecondary} align="center" style={styles.message}>
        {message}
      </AppText>
      {onRetry ? (
        <Button
          label="Tentar novamente"
          variant="secondary"
          size="sm"
          onPress={onRetry}
          style={styles.action}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.22)",
    backgroundColor: "rgba(248,113,113,0.04)",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.dangerWash,
    marginBottom: spacing.md,
  },
  message: {
    marginTop: spacing.xs,
    maxWidth: 320,
  },
  action: {
    marginTop: spacing.lg,
  },
});
