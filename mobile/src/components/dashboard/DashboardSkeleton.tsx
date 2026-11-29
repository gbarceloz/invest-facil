import { StyleSheet, View } from "react-native";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { palette, radii, spacing } from "@/theme";

export function DashboardSkeleton() {
  return (
    <View style={styles.container}>
      <Card tone="accent">
        <Skeleton width={128} height={24} radius={radii.sm} />
        <Skeleton width="78%" height={28} style={{ marginTop: spacing.md }} />
        <Skeleton width="58%" height={14} style={{ marginTop: spacing.sm }} />
        <Skeleton width="100%" height={48} style={{ marginTop: spacing.lg }} />
      </Card>

      <Card>
        <Skeleton width={112} height={18} />
        <View style={styles.row}>
          <Skeleton width={58} height={58} radius={radii.md} />
          <View style={styles.rowText}>
            <Skeleton width="60%" height={16} />
            <Skeleton width="80%" height={12} />
            <Skeleton width="100%" height={6} radius={3} />
          </View>
        </View>
        <Skeleton width="100%" height={54} style={{ marginTop: spacing.lg }} />
      </Card>

      <Card>
        <Skeleton width={128} height={18} />
        <Skeleton width="55%" height={30} style={{ marginTop: spacing.lg }} />
        <Skeleton width="38%" height={13} />
        <Skeleton width="100%" height={54} style={{ marginTop: spacing.md }} />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  rowText: {
    flex: 1,
    gap: spacing.xs,
  },
  card: {
    height: 120,
    backgroundColor: palette.surface,
  },
});
