import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCart } from '../../../shared/context/CartContext';
import { useWishlist } from '../../../shared/context/WishlistContext';
import {
  AppHeader,
  Button,
  EmptyState,
  StatusBadge,
  useToast,
} from '../../../shared/components';
import { Product, ProductSpecItem } from '../../../types';
import { apiFetch } from '../../../shared/services/api';
import { formatRupiah } from '../../../shared/utils/currency';
import {
  BORDER_RADIUS,
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';

interface ProductDetailScreenProps {
  productId?: string;
}

const SPEC_LABELS_ID: Record<string, string> = {
  brand: 'Merek',
  material: 'Bahan',
  max_load: 'Beban Maksimal',
  weight: 'Berat',
  display: 'Layar',
  water_resistance: 'Ketahanan Air',
  battery_life: 'Daya Tahan Baterai',
  connectivity: 'Konektivitas',
  driver: 'Driver Audio',
  noise_cancelling: 'Peredam Bising',
  charging: 'Pengisian Daya',
  capacity: 'Kapasitas',
  waterproof_rating: 'Tingkat Tahan Air',
  frame: 'Rangka',
  sizes: 'Ukuran',
  feature: 'Fitur Utama',
  upper: 'Bagian Atas',
  outsole: 'Sol Luar',
  film_type: 'Tipe Film',
  flash: 'Lampu Kilat (Flash)',
  warranty: 'Garansi',
  lens: 'Lensa',
  gender: 'Pengguna',
  insulation: 'Isolasi Suhu',
};

const formatSpecLabel = (rawKey: string): string => {
  const key = rawKey.trim().toLowerCase();
  if (SPEC_LABELS_ID[key]) {
    return SPEC_LABELS_ID[key];
  }
  return rawKey
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const normalizeSpecs = (
  specs?: Record<string, string> | ProductSpecItem[]
): ProductSpecItem[] => {
  if (!specs) return [];
  if (Array.isArray(specs)) {
    return specs
      .filter((item) => item && item.label && item.value)
      .map((item) => ({
        label: formatSpecLabel(item.label),
        value: String(item.value),
      }));
  }
  if (typeof specs === 'object') {
    return Object.entries(specs)
      .filter(([, val]) => val !== null && val !== undefined && String(val).trim() !== '')
      .map(([label, val]) => ({
        label: formatSpecLabel(label),
        value: String(val),
      }));
  }
  return [];
};

const normalizeProduct = (raw: any): Product => ({
  id: String(raw.id),
  name: raw.name || 'Produk',
  category: raw.category || 'Umum',
  price: Number(raw.price || 0),
  oldPrice:
    raw.oldPrice || raw.old_price
      ? Number(raw.oldPrice || raw.old_price)
      : undefined,
  rating: Number(raw.rating || 0),
  reviewsCount: Number(raw.reviewsCount ?? raw.reviews_count ?? 0),
  imageUrl: raw.imageUrl || raw.image_url || '',
  badge: raw.badge,
  description: raw.description || '',
  isPopular: Boolean(raw.isPopular ?? raw.is_popular),
  stock:
    raw.stock !== undefined && raw.stock !== null ? Number(raw.stock) : undefined,
  specs: raw.specs ?? raw.specifications,
});

export const ProductDetailScreen: React.FC<ProductDetailScreenProps> = ({
  productId,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { addToCart, totalItemsCount } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [submitting, setSubmitting] = useState(false);

  const fetchProduct = useCallback(async () => {
    if (!productId) {
      setErrorMessage('ID produk tidak valid.');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setErrorMessage(null);
      const cleanId = String(productId).replace('prod_', '');
      const res = await apiFetch<any>(`/products/${cleanId}`);
      if (res && res.data) {
        const normalized = normalizeProduct(res.data);
        setProduct(normalized);
        setSelectedQuantity(1);
      } else {
        setErrorMessage('Produk tidak ditemukan.');
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal memuat detail produk.');
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void fetchProduct();
  }, [fetchProduct]);

  const specsList = useMemo(() => normalizeSpecs(product?.specs), [product?.specs]);
  const hasStockField = typeof product?.stock === 'number';
  const availableStock = hasStockField ? Math.max(0, product!.stock!) : 99;
  const isOutOfStock = hasStockField && availableStock <= 0;
  const wishlisted = product ? isWishlisted(product.id) : false;

  const discountPercent =
    product?.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;

  const handleDecreaseQty = () => {
    setSelectedQuantity((prev) => Math.max(1, prev - 1));
  };

  const handleIncreaseQty = () => {
    setSelectedQuantity((prev) => Math.min(availableStock, prev + 1));
  };

  const handleToggleWishlist = async () => {
    if (!product) return;
    const result = await toggleWishlist(product.id);
    if (result.success) {
      showToast({
        message: wishlisted
          ? 'Dihapus dari wishlist'
          : 'Disimpan ke wishlist',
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
    if (!product || isOutOfStock || submitting) return;
    setSubmitting(true);
    const result = await addToCart(product, selectedQuantity);
    setSubmitting(false);

    if (result.success) {
      showToast({
        message: `${selectedQuantity}x ${product.name} ditambahkan ke keranjang`,
        variant: 'success',
      });
    } else {
      showToast({
        message: result.message || 'Gagal menambahkan produk ke keranjang.',
        variant: 'error',
      });
    }
  };

  const handleBuyNow = async () => {
    if (!product || isOutOfStock || submitting) return;
    setSubmitting(true);
    const result = await addToCart(product, selectedQuantity);
    setSubmitting(false);

    if (result.success) {
      router.push('/cart');
    } else {
      showToast({
        message: result.message || 'Gagal memproses pembelian.',
        variant: 'error',
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="light" />

      <AppHeader
        title="Detail Produk"
        onBack={() => router.back()}
        backAccessibilityLabel="Kembali ke halaman sebelumnya"
        rightActions={[
          ...(product
            ? [
                {
                  icon: (wishlisted ? 'heart' : 'heart-outline') as keyof typeof Ionicons.glyphMap,
                  accessibilityLabel: wishlisted
                    ? `Hapus ${product.name} dari wishlist`
                    : `Simpan ${product.name} ke wishlist`,
                  onPress: () => void handleToggleWishlist(),
                },
              ]
            : []),
          {
            icon: 'cart-outline',
            accessibilityLabel:
              totalItemsCount > 0
                ? `Buka keranjang belanja, ${totalItemsCount} item`
                : 'Buka keranjang belanja',
            badgeCount: totalItemsCount,
            onPress: () => router.push('/cart'),
          },
        ]}
      />

      <View style={styles.bodyContainer}>
      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Memuat detail produk...</Text>
        </View>
      ) : errorMessage || !product ? (
        <View style={styles.centerState}>
          <EmptyState
            icon="alert-circle-outline"
            title="Gagal memuat produk"
            description={errorMessage || 'Produk tidak ditemukan.'}
            actionLabel="Coba Lagi"
            onAction={() => void fetchProduct()}
          />
        </View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Product Main Image */}
            <View style={styles.imageContainer}>
              <Image
                source={{ uri: product.imageUrl }}
                style={[styles.productImg, isOutOfStock && styles.imageOutOfStock]}
                resizeMode="cover"
              />
              {isOutOfStock ? (
                <View style={styles.outOfStockBadge}>
                  <StatusBadge label="Stok Habis" variant="error" />
                </View>
              ) : null}
            </View>

            {/* Pricing & Discount */}
            <View style={styles.sectionCard}>
              <View style={styles.priceRow}>
                <Text style={styles.currentPrice}>
                  {formatRupiah(product.price)}
                </Text>
                {product.oldPrice && product.oldPrice > product.price ? (
                  <Text style={styles.oldPrice}>
                    {formatRupiah(product.oldPrice)}
                  </Text>
                ) : null}
                {discountPercent > 0 ? (
                  <StatusBadge label={`-${discountPercent}%`} variant="discount" />
                ) : null}
              </View>

              <Text style={styles.productTitle}>{product.name}</Text>

              <View style={styles.metaRow}>
                <View style={styles.ratingBox}>
                  <Ionicons name="star" size={16} color={COLORS.star} />
                  <Text style={styles.ratingVal}>
                    {Number(product.rating || 0).toFixed(1)}
                  </Text>
                </View>
                <Text style={styles.separator}>•</Text>
                <Text style={styles.metaText}>
                  {product.reviewsCount || 0} ulasan
                </Text>
                <Text style={styles.separator}>•</Text>
                <Text style={styles.categoryText}>{product.category}</Text>
              </View>

              <View style={styles.stockRow}>
                {isOutOfStock ? (
                  <StatusBadge label="Stok Habis" variant="error" />
                ) : (
                  <StatusBadge
                    label={hasStockField ? `Stok: ${availableStock}` : 'Stok Tersedia'}
                    variant="success"
                  />
                )}
              </View>
            </View>

            {/* Quantity Selector */}
            <View style={styles.sectionCard}>
              <View style={styles.qtyContainer}>
                <View>
                  <Text style={styles.sectionHeadingNoMargin}>Jumlah</Text>
                  {hasStockField && !isOutOfStock ? (
                    <Text style={styles.qtyHint}>
                      Maksimal {availableStock} item
                    </Text>
                  ) : null}
                </View>

                <View style={styles.stepper}>
                  <Pressable
                    onPress={handleDecreaseQty}
                    disabled={isOutOfStock || selectedQuantity <= 1}
                    accessibilityRole="button"
                    accessibilityLabel="Kurangi jumlah produk"
                    accessibilityState={{
                      disabled: isOutOfStock || selectedQuantity <= 1,
                    }}
                    style={({ pressed }) => [
                      styles.stepperBtn,
                      (isOutOfStock || selectedQuantity <= 1) && styles.stepperBtnDisabled,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      name="remove"
                      size={20}
                      color={
                        isOutOfStock || selectedQuantity <= 1
                          ? COLORS.borderDark
                          : COLORS.textPrimary
                      }
                    />
                  </Pressable>

                  <Text
                    style={styles.qtyValue}
                    accessibilityLabel={`Jumlah dipilih ${selectedQuantity}`}
                  >
                    {selectedQuantity}
                  </Text>

                  <Pressable
                    onPress={handleIncreaseQty}
                    disabled={isOutOfStock || selectedQuantity >= availableStock}
                    accessibilityRole="button"
                    accessibilityLabel="Tambah jumlah produk"
                    accessibilityState={{
                      disabled: isOutOfStock || selectedQuantity >= availableStock,
                    }}
                    style={({ pressed }) => [
                      styles.stepperBtn,
                      (isOutOfStock || selectedQuantity >= availableStock) &&
                        styles.stepperBtnDisabled,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Ionicons
                      name="add"
                      size={20}
                      color={
                        isOutOfStock || selectedQuantity >= availableStock
                          ? COLORS.borderDark
                          : COLORS.textPrimary
                      }
                    />
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Dynamic Specifications (hidden when empty) */}
            {specsList.length > 0 ? (
              <View style={styles.sectionCard}>
                <Text style={styles.sectionHeading} accessibilityRole="header">
                  Spesifikasi Produk
                </Text>
                {specsList.map((spec, idx) => (
                  <View
                    key={`${spec.label}-${idx}`}
                    style={[
                      styles.specRow,
                      idx < specsList.length - 1 && styles.specBorder,
                    ]}
                  >
                    <Text style={styles.specLabel}>{spec.label}</Text>
                    <Text style={styles.specValue}>{spec.value}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {/* Description */}
            <View style={styles.sectionCard}>
              <Text style={styles.sectionHeading} accessibilityRole="header">
                Deskripsi Produk
              </Text>
              <Text style={styles.descText}>
                {product.description || 'Deskripsi produk belum tersedia.'}
              </Text>
            </View>
          </ScrollView>

          {/* Sticky Bottom Action Bar */}
          <View
            style={[
              styles.bottomBar,
              { paddingBottom: Math.max(insets.bottom, SPACING.sm + 2) },
            ]}
          >
            <View style={styles.bottomActionHalf}>
              <Button
                title="Keranjang"
                variant="secondary"
                leftIcon="cart-outline"
                disabled={isOutOfStock}
                loading={submitting}
                fullWidth
                style={styles.bottomActionBtn}
                onPress={() => void handleAddToCart()}
                accessibilityLabel={
                  isOutOfStock
                    ? 'Stok produk habis'
                    : `Tambah ${selectedQuantity} ${product.name} ke keranjang`
                }
              />
            </View>

            <View style={styles.bottomActionHalf}>
              <Button
                title={isOutOfStock ? 'Stok Habis' : 'Beli Sekarang'}
                variant="primary"
                disabled={isOutOfStock}
                loading={submitting}
                fullWidth
                style={styles.bottomActionBtn}
                onPress={() => void handleBuyNow()}
              />
            </View>
          </View>
        </>
      )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.primary,
  },
  bodyContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
  },
  loadingText: {
    marginTop: SPACING.sm,
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
  scrollContent: {
    paddingBottom: 96,
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    aspectRatio: 1,
    backgroundColor: COLORS.surface,
  },
  productImg: {
    width: '100%',
    height: '100%',
  },
  imageOutOfStock: {
    opacity: 0.6,
  },
  outOfStockBadge: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  currentPrice: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    color: COLORS.primary,
    ...TYPOGRAPHY.tabularNums,
  },
  oldPrice: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
    ...TYPOGRAPHY.tabularNums,
  },
  productTitle: {
    ...TYPOGRAPHY.title,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: SPACING.sm,
  },
  ratingBox: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingVal: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginLeft: 4,
    ...TYPOGRAPHY.tabularNums,
  },
  separator: {
    color: COLORS.borderDark,
    marginHorizontal: SPACING.sm,
  },
  metaText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
  categoryText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.primary,
    fontWeight: '600',
  },
  stockRow: {
    marginTop: SPACING.xs,
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionHeadingNoMargin: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
  },
  qtyHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.sm,
    overflow: 'hidden',
  },
  stepperBtn: {
    minWidth: TOUCH_TARGET.minSize,
    minHeight: TOUCH_TARGET.minSize,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceVariant,
  },
  stepperBtnDisabled: {
    backgroundColor: COLORS.surfaceSubtle,
  },
  pressed: {
    opacity: 0.75,
  },
  qtyValue: {
    minWidth: 44,
    textAlign: 'center',
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabularNums,
  },
  sectionHeading: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm + 2,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  specBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  specLabel: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textMuted,
    flex: 1,
  },
  specValue: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textPrimary,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  descText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    gap: SPACING.sm,
  },
  bottomActionHalf: {
    flex: 1,
    minWidth: 0,
  },
  bottomActionBtn: {
    minHeight: 48,
    paddingHorizontal: SPACING.sm + 4,
  },
});
