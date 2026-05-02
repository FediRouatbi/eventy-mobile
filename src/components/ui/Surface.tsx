import { PropsWithChildren } from "react";
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";

import { useAppTheme } from "@/lib/theme/provider";

type SurfaceProps = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  tone?: "default" | "accent" | "muted";
}>;

export function Surface({ children, style, tone = "default" }: SurfaceProps) {
  const { colors, radius } = useAppTheme();

  const backgroundColor =
    tone === "accent" ? colors.accent : tone === "muted" ? colors.muted : colors.card;

  return (
    <View
      style={[
        styles.surface,
        {
          backgroundColor,
          borderColor: colors.border,
          borderRadius: radius.lg
        },
        style
      ]}
    >
      {children}
    </View>
  );
}

type SectionHeaderProps = {
  title: string;
  subtitle?: string;
  rightLabel?: string;
};

export function SectionHeader({ title, subtitle, rightLabel }: SectionHeaderProps) {
  const { colors, typography } = useAppTheme();

  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionText}>
        <Text style={[styles.sectionTitle, { color: colors.foreground, fontSize: typography.section }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.sectionSubtitle, { color: colors.mutedForeground, fontSize: typography.meta }]}>{subtitle}</Text>
        ) : null}
      </View>
      {rightLabel ? <Text style={[styles.sectionMeta, { color: colors.primary, fontSize: typography.meta }]}>{rightLabel}</Text> : null}
    </View>
  );
}

type StatBadgeProps = {
  label: string;
  value: string;
};

export function StatBadge({ label, value }: StatBadgeProps) {
  const { colors, radius, typography } = useAppTheme();

  return (
    <View
      style={[
        styles.statBadge,
        {
          backgroundColor: colors.background,
          borderColor: colors.border,
          borderRadius: radius.md
        }
      ]}
    >
      <Text style={[styles.statValue, { color: colors.foreground }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground, fontSize: typography.small }]}>{label}</Text>
    </View>
  );
}

type EmptyStateProps = {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ title, message, actionLabel, onAction }: EmptyStateProps) {
  const { colors, radius, typography } = useAppTheme();

  return (
    <Surface style={styles.emptyState} tone="muted">
      <Text style={[styles.emptyStateTitle, { color: colors.foreground, fontSize: typography.section }]}>{title}</Text>
      <Text style={[styles.emptyStateMessage, { color: colors.mutedForeground, fontSize: typography.body }]}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          style={[styles.emptyStateButton, { backgroundColor: colors.primary, borderRadius: radius.md }]}
        >
          <Text style={[styles.emptyStateButtonText, { color: colors.primaryForeground }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </Surface>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderWidth: 1,
    padding: 16,
    gap: 10,
    shadowColor: "#4c392e",
    shadowOffset: {
      width: 0,
      height: 6
    },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 12
  },
  sectionText: {
    flex: 1,
    gap: 2
  },
  sectionTitle: {
    fontWeight: "700"
  },
  sectionSubtitle: {
    lineHeight: 19
  },
  sectionMeta: {
    fontWeight: "700",
    flexShrink: 0
  },
  statBadge: {
    flexGrow: 1,
    minWidth: 92,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 2
  },
  statValue: {
    fontSize: 18,
    fontWeight: "700"
  },
  statLabel: {
    lineHeight: 16
  },
  emptyState: {
    gap: 8,
    paddingVertical: 18
  },
  emptyStateTitle: {
    fontWeight: "800"
  },
  emptyStateMessage: {
    lineHeight: 21
  },
  emptyStateButton: {
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  emptyStateButtonText: {
    textAlign: "center",
    fontWeight: "800"
  }
});
