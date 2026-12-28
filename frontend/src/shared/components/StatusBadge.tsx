import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { BORDER_RADIUS, COLORS, TYPOGRAPHY } from '../theme/colors';

export type StatusBadgeVariant =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'discount';

export interface StatusBadgeProps {
  label: string;
  variant?: StatusBadgeVariant;
  style?: ViewStyle;
}

const BADGE_PALETTE: Record<StatusBadgeVariant, { bg: string; text: string }> = {
  pending: { bg: COLORS.statusPendingBg, text: COLORS.statusPendingText },
  processing: { bg: COLORS.statusProcessingBg, text: COLORS.statusProcessingText },
  shipped: { bg: COLORS.statusShippedBg, text: COLORS.statusShippedText },
  delivered: { bg: COLORS.statusDeliveredBg, text: COLORS.statusDeliveredText },
  cancelled: { bg: COLORS.statusCancelledBg, text: COLORS.statusCancelledText },
  success: { bg: COLORS.successLight, text: COLORS.success },
  warning: { bg: COLORS.warningLight, text: COLORS.warning },
  error: { bg: COLORS.errorLight, text: COLORS.error },
  info: { bg: COLORS.infoLight, text: COLORS.info },
  discount: { bg: COLORS.discountBadgeBg, text: COLORS.discountBadgeText },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  variant = 'info',
  style,
}) => {
  const colors = BADGE_PALETTE[variant];

  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }, style]}>
      <Text style={[styles.text, { color: colors.text }]}>{label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  text: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
  },
});
