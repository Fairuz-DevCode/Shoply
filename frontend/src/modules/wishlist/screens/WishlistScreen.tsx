import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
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
import { formatRupiah } from '../../../shared/utils/currency';
import { Product } from '../../../types';
import {
  BORDER_RADIUS,
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';

export const WishlistScreen = () => {
  const router = useRouter();
  const { addToCart, totalItemsCount } = useCart();
  const { wishlistProducts, isLoading, refreshWishlist, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);

  useEffect(() => {
    void refreshWishlist();
  }, [refreshWishlist]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await refreshWishlist();
    setIsRefreshing(false);
  }, [refreshWishlist]);

  const handleMoveToCart = async (product: Product) => {
    if (typeof product.stock === 'number' && product.stock <= 0) {
      showToast({ message: 'Stok produk sedang habis.', variant: 'warning' });
      return;
    }

    setBusyProductId(product.id);
    const result = await addToCart(product, 1);
    setBusyProductId(null);

    if (result.success) {
      showToast({
        message: `${product.name} ditambahkan ke keranjang.`,
        variant: 'success',
      });
    } else {
      showToast({
        message: result.message || 'Gagal menambahkan produk ke keranjang.',
        variant: 'error',
      });
    }
  };

  const handleRemoveWishlist = async (product: Product) => {
    setBusyProductId(product.id);
    const result = await toggleWishlist(product.id);
    setBusyProductId(null);

    if (result.success) {
      showToast({
        message: `${product.name} dihapus dari wishlist.`,
        variant: 'default',
      });
    } else {
      showToast({
        message: result.message || 'Gagal menghapus produk dari wishlist.',
        variant: 'error',
      });
    }
  };

  const renderItem = ({ item }: { item: Product }) => {
    const isOutOfStock = typeof item.stock === 'number' && item.stock <= 0;
    const isBusy = busyProductId === item.id;

    return (
      <View style={styles.card}>
        <View style={styles.row}>
          <Pressable
            onPress={() => router.push(`/product/${item.id}`)}
            accessibilityRole="button"
            accessibilityLabel={`Lihat detail ${item.name}`}
            style={({ pressed }) => [pressed && styles.pressed]}
          >
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.productImage}
              resizeMode="cover"
            />
          </Pressable>

          <View style={styles.infoCol}>
            <View style={styles.titleRow}>
              <Pressable
                style={styles.flex}
                onPress={() => router.push(`/product/${item.id}`)}
                accessibilityRole="button"
                accessibilityLabel={`Lihat detail ${item.name}`}
              >
                <Text style={styles.productName} numberOfLines={2}>
                  {item.name}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => void handleRemoveWishlist(item)}
                disabled={isBusy}
                accessibilityRole="button"
                accessibilityLabel={`Hapus ${item.name} dari wishlist`}
                style={({ pressed }) => [styles.removeBtn, pressed && styles.pressed]}
              >
                <Ionicons name="trash-outline" size={20} color={COLORS.error} />
              </Pressable>
            </View>

            <Text style={styles.category}>{item.category}</Text>
            <Text style={styles.price}>{formatRupiah(Number(item.price) || 0)}</Text>

            {isOutOfStock ? (
              <StatusBadge label="Stok Habis" variant="error" style={styles.stockBadge} />
            ) : null}

            <View style={styles.actionRow}>
              <Button
                title={isOutOfStock ? 'Stok Habis' : 'Pindah ke Keranjang'}
                variant="primary"
                leftIcon="cart-outline"
                disabled={isOutOfStock || isBusy}
                loading={isBusy}
                onPress={() => void handleMoveToCart(item)}
                style={styles.cartBtn}
              />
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
        title={`Wishlist Saya (${wishlistProducts.length})`}
        onBack={() => router.back()}
        backAccessibilityLabel="Kembali ke halaman sebelumnya"
        rightActions={[
          {
            icon: 'cart-outline',
            accessibilityLabel: 'Buka keranjang belanja',
            badgeCount: totalItemsCount,
            onPress: () => router.push('/cart'),
          },
        ]}
      />

      {isLoading && wishlistProducts.length === 0 ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Memuat wishlist...</Text>
        </View>
      ) : (
        <FlatList
          data={wishlistProducts}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={[
            styles.listContent,
            wishlistProducts.length === 0 && styles.emptyListContent,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void handleRefresh()}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="heart-outline"
              title="Wishlist Masih Kosong"
              description="Simpan produk favorit Anda agar mudah ditemukan dan dibeli kapan saja."
              actionLabel="Jelajahi Produk"
              onAction={() => router.replace('/(tabs)/catalog')}
            />
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  listContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 4,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm + 4,
  },
  productImage: {
    width: 92,
    height: 92,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.background,
  },
  infoCol: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  productName: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  removeBtn: {
    minWidth: TOUCH_TARGET.minSize,
    minHeight: TOUCH_TARGET.minSize,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -8,
    marginRight: -8,
  },
  category: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  price: {
    ...TYPOGRAPHY.subtitle,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 4,
    ...TYPOGRAPHY.tabularNums,
  },
  stockBadge: {
    marginTop: SPACING.xs,
  },
  actionRow: {
    marginTop: SPACING.sm,
  },
  cartBtn: {
    alignSelf: 'flex-start',
  },
  pressed: {
    opacity: 0.75,
  },
});
