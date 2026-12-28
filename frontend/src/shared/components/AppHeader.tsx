import React from 'react';
import { Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '../theme/colors';

export interface AppHeaderAction {
  icon: keyof typeof Ionicons.glyphMap;
  accessibilityLabel: string;
  accessibilityHint?: string;
  onPress: () => void;
  badgeCount?: number;
}

export interface AppHeaderProps {
  title: string;
  onBack?: () => void;
  backAccessibilityLabel?: string;
  rightActions?: AppHeaderAction[];
  variant?: 'primary' | 'surface';
  style?: ViewStyle;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  title,
  onBack,
  backAccessibilityLabel = 'Kembali',
  rightActions = [],
  variant = 'primary',
  style,
}) => {
  const isPrimary = variant === 'primary';
  const fgColor = isPrimary ? COLORS.textLight : COLORS.textPrimary;

  return (
    <View
      style={[
        styles.container,
        isPrimary ? styles.primaryBg : styles.surfaceBg,
        style,
      ]}
    >
      <View style={styles.leftSlot}>
        {onBack ? (
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={backAccessibilityLabel}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
          >
            <Ionicons name="arrow-back" size={22} color={fgColor} />
          </Pressable>
        ) : (
          <View style={styles.placeholderSlot} />
        )}
      </View>

      <Text
        style={[styles.title, { color: fgColor }]}
        numberOfLines={1}
        accessibilityRole="header"
      >
        {title}
      </Text>

      <View style={styles.rightSlot}>
        {rightActions.length > 0 ? (
          rightActions.map((action, index) => (
            <Pressable
              key={`${action.icon}-${index}`}
              onPress={action.onPress}
              accessibilityRole="button"
              accessibilityLabel={action.accessibilityLabel}
              accessibilityHint={action.accessibilityHint}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
            >
              <Ionicons name={action.icon} size={22} color={fgColor} />
              {typeof action.badgeCount === 'number' && action.badgeCount > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {action.badgeCount > 99 ? '99+' : action.badgeCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          ))
        ) : (
          <View style={styles.placeholderSlot} />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  primaryBg: {
    backgroundColor: COLORS.primary,
  },
  surfaceBg: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  leftSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: TOUCH_TARGET.minSize,
  },
  rightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: TOUCH_TARGET.minSize,
  },
  placeholderSlot: {
    width: TOUCH_TARGET.minSize,
    height: TOUCH_TARGET.minSize,
  },
  iconBtn: {
    minWidth: TOUCH_TARGET.minSize,
    minHeight: TOUCH_TARGET.minSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    position: 'relative',
  },
  iconBtnPressed: {
    opacity: 0.75,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    ...TYPOGRAPHY.title,
    marginHorizontal: SPACING.xs,
  },
  badge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.discountBadgeBg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: COLORS.discountBadgeText,
    fontSize: 11,
    fontWeight: '700',
    ...TYPOGRAPHY.tabularNums,
  },
});
