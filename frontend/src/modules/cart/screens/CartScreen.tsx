import React, { useEffect } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCart } from '../../../shared/context/CartContext';
import {
  AppHeader,
  Button,
  EmptyState,
  useToast,
} from '../../../shared/components';
import { formatRupiah } from '../../../shared/utils/currency';
import { CartItem } from '../../../types';
import {
  BORDER_RADIUS,
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';

export const CartScreen = () => {
  const router = useRouter();
  const {
    cartItems,
    addToCart,
    updateQuantity,
    removeFromCart,
    totalAmount,
    refreshCart,
  } = useCart();
  const { showToast } = useToast();

  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  const subtotalRupiah = Math.round(totalAmount);

  const handleRemoveWithUndo = async (item: CartItem) => {
    const result = await removeFromCart(item.product.id);
    if (!result.success) {
      showToast({
        message: result.message || 'Gagal menghapus produk dari keranjang.',
        variant: 'error',
      });
      return;
    }

    showToast({
      message: `${item.product.name} dihapus dari keranjang`,
      variant: 'default',
      actionLabel: 'Urungkan',
      onAction: () => {
        void addToCart(item.product, item.quantity);
      },
    });
  };

  const handleDecreaseQty = async (item: CartItem) => {
    if (item.quantity <= 1) {
      await handleRemoveWithUndo(item);
      return;
    }
    const result = await updateQuantity(item.product.id, item.quantity - 1);
    if (!result.success) {
      showToast({
        message: result.message || 'Gagal memperbarui jumlah produk.',
        variant: 'error',
      });
    }
  };

  const handleIncreaseQty = async (item: CartItem) => {
    const maxStock =
      typeof item.product.stock === 'number' ? item.product.stock : undefined;
    if (maxStock !== undefined && item.quantity >= maxStock) {
      showToast({
        message: `Stok ${item.product.name} hanya tersisa ${maxStock}`,
        variant: 'warning',
      });
      return;
    }

    const result = await updateQuantity(item.product.id, item.quantity + 1);
    if (!result.success) {
      showToast({
        message: result.message || 'Gagal memperbarui jumlah produk.',
        variant: 'error',
      });
    }
  };

  const handleProceedToCheckout = () => {
    if (cartItems.length === 0) return;
    router.push('/checkout' as any);
  };

  const renderCartItem = ({ item }: { item: CartItem }) => {
    const maxStock =
      typeof item.product.stock === 'number' ? item.product.stock : undefined;
    const isAtMaxStock = maxStock !== undefined && item.quantity >= maxStock;

    return (
      <View style={styles.cartCard}>
        <View style={styles.shopRow}>
          <Ionicons name="storefront-outline" size={16} color={COLORS.primary} />
          <Text style={styles.shopName}>Shoply Official</Text>
        </View>

        <View style={styles.cartItemRow}>
          <Pressable
            onPress={() => router.push(`/product/${item.product.id}`)}
            accessibilityRole="button"
            accessibilityLabel={`Lihat detail ${item.product.name}`}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <Image
              source={{ uri: item.product.imageUrl }}
              style={styles.cartItemImg}
              resizeMode="cover"
            />
          </Pressable>

          <View style={styles.itemDetails}>
            <View style={styles.titleRow}>
              <Pressable
                style={styles.itemNameBtn}
                onPress={() => router.push(`/product/${item.product.id}`)}
                accessibilityRole="button"
                accessibilityLabel={`Lihat detail ${item.product.name}`}
              >
                <Text style={styles.itemName} numberOfLines={2}>
                  {item.product.name}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleRemoveWithUndo(item)}
                accessibilityRole="button"
                accessibilityLabel={`Hapus ${item.product.name} dari keranjang`}
                style={({ pressed }) => [styles.trashBtn, pressed && styles.pressed]}
              >
                <Ionicons name="trash-outline" size={20} color={COLORS.error} />
              </Pressable>
            </View>

            <Text style={styles.itemCategory}>{item.product.category}</Text>
            <Text style={styles.itemPrice}>
              {formatRupiah(Number(item.product.price) || 0)}
            </Text>

            {/* Accessible Quantity Controls (>= 44x44px) */}
            <View style={styles.qtyRow}>
              {maxStock !== undefined ? (
                <Text style={styles.stockHint}>Stok: {maxStock}</Text>
              ) : (
                <View />
              )}

              <View style={styles.qtyContainer}>
                <Pressable
                  style={({ pressed }) => [styles.qtyBtn, pressed && styles.pressed]}
                  onPress={() => void handleDecreaseQty(item)}
                  accessibilityRole="button"
                  accessibilityLabel={`Kurangi jumlah ${item.product.name}`}
                >
                  <Ionicons name="remove" size={18} color={COLORS.textPrimary} />
                </Pressable>

                <Text
                  style={styles.qtyText}
                  accessibilityLabel={`Jumlah ${item.quantity}`}
                >
                  {item.quantity}
                </Text>

                <Pressable
                  style={({ pressed }) => [
                    styles.qtyBtn,
                    isAtMaxStock && styles.qtyBtnDisabled,
                    pressed && !isAtMaxStock && styles.pressed,
                  ]}
                  onPress={() => void handleIncreaseQty(item)}
                  disabled={isAtMaxStock}
                  accessibilityRole="button"
                  accessibilityLabel={`Tambah jumlah ${item.product.name}`}
                  accessibilityState={{ disabled: isAtMaxStock }}
                >
                  <Ionicons
                    name="add"
                    size={18}
                    color={isAtMaxStock ? COLORS.borderDark : COLORS.textPrimary}
                  />
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="light" />

      <AppHeader
        title={`Keranjang Saya (${cartItems.length})`}
        onBack={() => router.back()}
        backAccessibilityLabel="Kembali ke halaman sebelumnya"
      />

      {cartItems.length === 0 ? (
        <View style={styles.emptyWrapper}>
          <EmptyState
            icon="cart-outline"
            title="Keranjang Belanja Kosong"
            description="Belum ada produk di keranjang Anda. Jelajahi katalog Shoply untuk mulai berbelanja."
            actionLabel="Mulai Belanja"
            onAction={() => router.replace('/(tabs)')}
          />
        </View>
      ) : (
        <>
          <FlatList
            data={cartItems}
            keyExtractor={(item) => item.cartItemId || String(item.product.id)}
            renderItem={renderCartItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />

          <View style={styles.footer}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal Produk</Text>
              <Text style={styles.totalValue}>{formatRupiah(subtotalRupiah)}</Text>
            </View>
            <Text style={styles.footerNote}>
              Ongkos kirim dan metode pembayaran dipilih pada halaman Checkout.
            </Text>

            <Button
              title="Lanjut ke Checkout"
              variant="primary"
              rightIcon="arrow-forward"
              fullWidth
              onPress={handleProceedToCheckout}
            />
          </View>
        </>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  emptyWrapper: {
    flex: 1,
    justifyContent: 'center',
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  cartCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 4,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  shopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingBottom: SPACING.sm,
    marginBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  shopName: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cartItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cartItemImg: {
    width: 84,
    height: 84,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.background,
  },
  itemDetails: {
    flex: 1,
    marginLeft: SPACING.sm + 4,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  itemNameBtn: {
    flex: 1,
    marginRight: SPACING.xs,
  },
  itemName: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  trashBtn: {
    minWidth: TOUCH_TARGET.minSize,
    minHeight: TOUCH_TARGET.minSize,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -8,
    marginRight: -8,
  },
  itemCategory: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  itemPrice: {
    ...TYPOGRAPHY.subtitle,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 4,
    ...TYPOGRAPHY.tabularNums,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
  },
  stockHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    ...TYPOGRAPHY.tabularNums,
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  qtyBtn: {
    minWidth: TOUCH_TARGET.minSize,
    minHeight: TOUCH_TARGET.minSize,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceVariant,
  },
  qtyBtnDisabled: {
    backgroundColor: COLORS.surfaceSubtle,
  },
  qtyText: {
    minWidth: 36,
    textAlign: 'center',
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabularNums,
  },
  pressed: {
    opacity: 0.75,
  },
  footer: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  totalLabel: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
  },
  totalValue: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    color: COLORS.primary,
    ...TYPOGRAPHY.tabularNums,
  },
  footerNote: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginBottom: SPACING.md,
  },
});
