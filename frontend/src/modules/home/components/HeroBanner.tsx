import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  BORDER_RADIUS,
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';

interface HeroBannerProps {
  onPressBanner?: () => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ onPressBanner }) => {
  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [styles.bannerWrapper, pressed && styles.pressed]}
        onPress={onPressBanner}
        accessibilityRole="button"
        accessibilityLabel="Promo Shoply, diskon hingga 50 persen. Buka katalog produk."
      >
        <Image
          source={{
            uri: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?q=80&w=800&auto=format&fit=crop',
          }}
          style={styles.bannerImg}
          resizeMode="cover"
        />

        <View style={styles.bannerContent}>
          <View style={styles.badgeRow}>
            <View style={styles.promoBadge}>
              <Text style={styles.promoBadgeText}>PROMO SHOPLY</Text>
            </View>
            <Text style={styles.brandSubtitle}>Pilihan Terbaik Hari Ini</Text>
          </View>

          <Text style={styles.headline}>Hemat s.d. 50% Koleksi Pilihan</Text>
          <Text style={styles.subheadline}>
            Outdoor, Elektronik, dan Fashion berkualitas dengan pengiriman cepat.
          </Text>

          <View style={styles.ctaRow}>
            <Text style={styles.ctaText}>Jelajahi Katalog</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.discountBadgeText} />
          </View>
        </View>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.sm + 4,
  },
  bannerWrapper: {
    borderRadius: BORDER_RADIUS.md,
    overflow: 'hidden',
    minHeight: 144,
    backgroundColor: COLORS.primary,
    position: 'relative',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.92,
  },
  bannerImg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.22,
  },
  bannerContent: {
    zIndex: 2,
    padding: SPACING.md,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  promoBadge: {
    backgroundColor: COLORS.discountBadgeBg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.xs,
  },
  promoBadgeText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '800',
    color: COLORS.discountBadgeText,
    letterSpacing: 0.4,
  },
  brandSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textLight,
    fontWeight: '600',
  },
  headline: {
    ...TYPOGRAPHY.title,
    color: COLORS.textLight,
    marginBottom: 4,
  },
  subheadline: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textLight,
    marginBottom: SPACING.sm + 4,
  },
  ctaRow: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.discountBadgeBg,
    minHeight: TOUCH_TARGET.minSize - 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.sm,
    gap: 6,
  },
  ctaText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.discountBadgeText,
  },
});
