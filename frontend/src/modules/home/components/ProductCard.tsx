import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../../../types';
import { useCart } from '../../../shared/context/CartContext';
import { StatusBadge, useToast } from '../../../shared/components';
import {
  BORDER_RADIUS,
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';
import { formatRupiah } from '../../../shared/utils/currency';

interface ProductCardProps {
  product: Product;
  onPress?: () => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onPress }) => {
  const { addToCart, isWishlisted, toggleWishlist } = useCart();
  const { showToast } = useToast();
  const wishlisted = isWishlisted(product.id);
  const isOutOfStock = typeof product.stock === 'number' && product.stock <= 0;

  const discountPercent =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;

  const handleToggleWishlist = async () => {
    const result = await toggleWishlist(product.id);
    if (result.success) {
      showToast({
        message: wishlisted
          ? `${product.name} dihapus dari wishlist`
          : `${product.name} disimpan ke wishlist`,
        variant: 'default',
      });
    } else {
      showToast({
        message: result.message || 'Gagal memperbarui wishlist.',
        variant: 'error',
      });
    }
  };

  const handleAddToCart = async () => {
    if (isOutOfStock) return;
    const result = await addToCart(product, 1);
    if (result.success) {
      showToast({
        message: `${product.name} ditambahkan ke keranjang`,
        variant: 'success',
      });
    } else {
      showToast({
        message: result.message || 'Gagal menambahkan ke keranjang.',
        variant: 'error',
      });
    }
  };

  return (
    <View style={styles.card}>
      {/* Product Image & Badges */}
      <View style={styles.imageContainer}>
        <Pressable
          style={({ pressed }) => [styles.imagePressable, pressed && styles.cardPressed]}
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`Lihat detail ${product.name}`}
        >
          <Image
            source={{ uri: product.imageUrl }}
            style={[styles.image, isOutOfStock && styles.imageOutOfStock]}
            resizeMode="cover"
          />
        </Pressable>

        {discountPercent > 0 ? (
          <View style={styles.discountBadgeWrap} pointerEvents="none">
            <StatusBadge label={`-${discountPercent}%`} variant="discount" />
          </View>
        ) : null}

        {isOutOfStock ? (
          <View style={styles.stockBadgeWrap} pointerEvents="none">
            <StatusBadge label="Stok Habis" variant="error" />
          </View>
        ) : null}

        <Pressable
          style={({ pressed }) => [styles.wishlistBtn, pressed && styles.btnPressed]}
          onPress={() => void handleToggleWishlist()}
          accessibilityRole="button"
          accessibilityLabel={
            wishlisted
              ? `Hapus ${product.name} dari wishlist`
              : `Simpan ${product.name} ke wishlist`
          }
          accessibilityState={{ selected: wishlisted }}
        >
          <Ionicons
            name={wishlisted ? 'heart' : 'heart-outline'}
            size={20}
            color={wishlisted ? COLORS.primary : COLORS.textSecondary}
          />
        </Pressable>
      </View>

      {/* Product Details */}
      <View style={styles.detailsContainer}>
        <Pressable
          onPress={onPress}
          accessibilityRole="button"
          accessibilityLabel={`Lihat detail ${product.name}`}
          style={({ pressed }) => [pressed && styles.cardPressed]}
        >
          <Text style={styles.productName} numberOfLines={2}>
            {product.name}
          </Text>

          {product.badge ? (
            <View style={styles.badgeContainer}>
              <Text style={styles.badgeText} numberOfLines={1}>
                {product.badge}
              </Text>
            </View>
          ) : null}
        </Pressable>

        {/* Pricing & Add to Cart Action */}
        <View style={styles.footerContainer}>
          <View style={styles.priceRow}>
            <View style={styles.priceWrapper}>
              <Text style={styles.priceText} numberOfLines={1}>
                {formatRupiah(product.price)}
              </Text>
              {product.oldPrice && product.oldPrice > product.price ? (
                <Text style={styles.oldPriceText} numberOfLines={1}>
                  {formatRupiah(product.oldPrice)}
                </Text>
              ) : null}
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.cartBtn,
                isOutOfStock && styles.cartBtnDisabled,
                pressed && !isOutOfStock && styles.btnPressed,
              ]}
              onPress={() => void handleAddToCart()}
              disabled={isOutOfStock}
              accessibilityRole="button"
              accessibilityLabel={
                isOutOfStock
                  ? `Stok ${product.name} habis`
                  : `Tambahkan ${product.name} ke keranjang`
              }
              accessibilityState={{ disabled: isOutOfStock }}
            >
              <Ionicons name="cart-outline" size={20} color={COLORS.textLight} />
            </Pressable>
          </View>

          {/* Rating & Reviews */}
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={14} color={COLORS.star} />
            <Text style={styles.ratingText}>
              {Number(product.rating || 0).toFixed(1)}
            </Text>
            <Text style={styles.reviewsText} numberOfLines={1}>
              ({product.reviewsCount || 0} ulasan)
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.sm,
    overflow: 'hidden',
    marginBottom: SPACING.sm + 2,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    flex: 1,
    width: '100%',
  },
  cardPressed: {
    opacity: 0.94,
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    aspectRatio: 1,
    backgroundColor: COLORS.background,
  },
  imagePressable: {
    width: '100%',
    height: '100%',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageOutOfStock: {
    opacity: 0.55,
  },
  discountBadgeWrap: {
    position: 'absolute',
    top: SPACING.xs + 2,
    right: SPACING.xs + 2,
  },
  stockBadgeWrap: {
    position: 'absolute',
    top: SPACING.xs + 2,
    left: SPACING.xs + 2,
  },
  wishlistBtn: {
    position: 'absolute',
    bottom: SPACING.xs,
    right: SPACING.xs,
    minWidth: TOUCH_TARGET.minSize,
    minHeight: TOUCH_TARGET.minSize,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  btnPressed: {
    opacity: 0.78,
  },
  detailsContainer: {
    padding: SPACING.sm + 2,
    justifyContent: 'space-between',
    flex: 1,
  },
  productName: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  badgeContainer: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.xs,
    marginTop: SPACING.xs,
  },
  badgeText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.primary,
  },
  footerContainer: {
    marginTop: SPACING.sm,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  priceWrapper: {
    flex: 1,
  },
  priceText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: COLORS.primary,
    ...TYPOGRAPHY.tabularNums,
  },
  oldPriceText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
    ...TYPOGRAPHY.tabularNums,
  },
  cartBtn: {
    minWidth: TOUCH_TARGET.minSize,
    minHeight: TOUCH_TARGET.minSize,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBtnDisabled: {
    backgroundColor: COLORS.borderDark,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs + 2,
    paddingTop: SPACING.xs + 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  ratingText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    marginLeft: 4,
    fontWeight: '600',
    ...TYPOGRAPHY.tabularNums,
  },
  reviewsText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginLeft: 4,
    flexShrink: 1,
  },
});
