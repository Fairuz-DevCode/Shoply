import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../shared/context/AuthContext';
import { apiFetch } from '../../../shared/services/api';
import { AppHeader, StatusBadge } from '../../../shared/components';
import { formatRupiah } from '../../../shared/utils/currency';
import { normalizeProducts } from '../../../shared/utils/product';
import { mapOrderFromApi, OrderRecord } from '../../orders/utils/orderHelpers';
import { Product } from '../../../types';
import {
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';

const CARD_ELEVATION = Platform.select({
  ios: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  android: {
    elevation: 2,
  },
  default: {
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05), 0 4px 12px rgba(0, 0, 0, 0.04)',
  } as any,
});

export const AdminDashboardScreen = () => {
  const router = useRouter();
  const { token } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        const [prodRes, ordRes] = await Promise.allSettled([
          apiFetch<any>('/products'),
          token ? apiFetch<any>('/orders', { method: 'GET' }, token) : Promise.resolve(null),
        ]);

        if (prodRes.status === 'fulfilled' && Array.isArray(prodRes.value?.data)) {
          setProducts(normalizeProducts(prodRes.value.data));
        }

        if (ordRes.status === 'fulfilled' && ordRes.value) {
          const rawOrders = ordRes.value?.data?.orders ?? ordRes.value?.data ?? [];
          if (Array.isArray(rawOrders)) {
            setOrders(rawOrders.map(mapOrderFromApi));
          }
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token]
  );

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const stats = useMemo(() => {
    const lowStockCount = products.filter((p) => (p.stock ?? 0) <= 15).length;
    const totalStock = products.reduce((sum, p) => sum + (p.stock ?? 0), 0);
    const needToShip = orders.filter((o) => o.status === 'dikemas').length;
    const unpaidCount = orders.filter((o) => o.status === 'pending_payment').length;
    const paidOrdersCount = orders.filter((o) =>
      ['dikemas', 'dikirim', 'selesai'].includes(o.status)
    ).length;
    const revenue = orders
      .filter((o) => ['dikemas', 'dikirim', 'selesai'].includes(o.status))
      .reduce((sum, o) => sum + o.totalAmount, 0);

    return {
      totalProducts: products.length,
      lowStockCount,
      totalStock,
      needToShip,
      unpaidCount,
      paidOrdersCount,
      totalOrders: orders.length,
      revenue,
    };
  }, [products, orders]);

  const recentOrders = useMemo(() => orders.slice(0, 4), [orders]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="light" />
      <AppHeader
        title="Ringkasan Toko"
        rightActions={[
          {
            icon: 'refresh-outline',
            accessibilityLabel: 'Muat ulang ringkasan toko',
            onPress: () => void loadDashboard(true),
          },
        ]}
      />

      <View style={styles.bodyContainer}>
        {loading && products.length === 0 && orders.length === 0 ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Memuat data toko...</Text>
          </View>
        ) : (
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => void loadDashboard(true)}
                colors={[COLORS.primary]}
                tintColor={COLORS.primary}
              />
            }
          >
            {/* Primary Revenue & Operational Strip */}
            <View style={styles.surfaceCard}>
              <View style={styles.revenueTop}>
                <Text style={styles.metricEyebrow}>OMZET TERBAYAR</Text>
                <Text style={styles.revenueFigure}>{formatRupiah(stats.revenue)}</Text>
                <Text style={styles.revenueSub}>
                  {stats.paidOrdersCount} pesanan lunas • {stats.totalStock} unit stok tersedia
                </Text>
              </View>

              <View style={styles.metricsDivider} />

              <View style={styles.metricsStrip}>
                <Pressable
                  style={({ pressed }) => [styles.metricCell, pressed && styles.pressed]}
                  onPress={() => router.push('/(tabs)/admin-orders' as any)}
                  accessibilityRole="button"
                  accessibilityLabel={`${stats.needToShip} pesanan perlu dikirim`}
                >
                  <Text
                    style={[
                      styles.metricNum,
                      stats.needToShip > 0 && styles.metricNumAlert,
                    ]}
                  >
                    {stats.needToShip}
                  </Text>
                  <Text style={styles.metricLabel}>Perlu Dikirim</Text>
                </Pressable>

                <View style={styles.metricVertDivider} />

                <Pressable
                  style={({ pressed }) => [styles.metricCell, pressed && styles.pressed]}
                  onPress={() => router.push('/(tabs)/admin-orders' as any)}
                  accessibilityRole="button"
                  accessibilityLabel={`${stats.unpaidCount} pesanan belum bayar`}
                >
                  <Text style={styles.metricNum}>{stats.unpaidCount}</Text>
                  <Text style={styles.metricLabel}>Belum Bayar</Text>
                </Pressable>

                <View style={styles.metricVertDivider} />

                <Pressable
                  style={({ pressed }) => [styles.metricCell, pressed && styles.pressed]}
                  onPress={() => router.push('/(tabs)/catalog')}
                  accessibilityRole="button"
                  accessibilityLabel={`${stats.lowStockCount} produk stok menipis`}
                >
                  <Text
                    style={[
                      styles.metricNum,
                      stats.lowStockCount > 0 && styles.metricNumWarn,
                    ]}
                  >
                    {stats.lowStockCount}
                  </Text>
                  <Text style={styles.metricLabel}>Stok Menipis</Text>
                </Pressable>
              </View>
            </View>

            {/* Urgent Action Banner — only shown when orders await shipping */}
            {stats.needToShip > 0 ? (
              <Pressable
                onPress={() => router.push('/(tabs)/admin-orders' as any)}
                accessibilityRole="button"
                accessibilityLabel={`Proses ${stats.needToShip} pesanan yang menunggu dikirim`}
                style={({ pressed }) => [styles.actionBanner, pressed && styles.pressed]}
              >
                <View style={styles.actionBannerLeft}>
                  <View style={styles.liveDot} />
                  <View style={styles.flex}>
                    <Text style={styles.actionBannerTitle}>
                      {stats.needToShip} pesanan menunggu pengiriman
                    </Text>
                    <Text style={styles.actionBannerSub}>
                      Konfirmasi dan kirim pesanan pelanggan sekarang
                    </Text>
                  </View>
                </View>
                <View style={styles.actionBannerCta}>
                  <Text style={styles.actionBannerCtaText}>Proses</Text>
                  <Ionicons name="arrow-forward" size={14} color={COLORS.textLight} />
                </View>
              </Pressable>
            ) : null}

            {/* Inventory & Price Ledger */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  Inventaris & Harga
                </Text>
                <Pressable
                  onPress={() => router.push('/(tabs)/catalog')}
                  accessibilityRole="button"
                  accessibilityLabel="Kelola semua produk"
                  style={({ pressed }) => [styles.linkBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.linkBtnText}>Kelola ({stats.totalProducts})</Text>
                  <Ionicons name="chevron-forward" size={15} color={COLORS.primary} />
                </Pressable>
              </View>

              <View style={styles.surfaceCardFlush}>
                {products.map((product, idx) => {
                  const stock = product.stock ?? 0;
                  const dotColor =
                    stock <= 0
                      ? COLORS.error
                      : stock <= 15
                        ? COLORS.warning
                        : COLORS.success;

                  return (
                    <Pressable
                      key={product.id}
                      onPress={() => router.push('/(tabs)/catalog')}
                      accessibilityRole="button"
                      accessibilityLabel={`${product.name}, ${formatRupiah(product.price)}, stok ${stock}`}
                      style={({ pressed }) => [
                        styles.inventoryRow,
                        idx < products.length - 1 && styles.rowHairline,
                        pressed && styles.rowPressed,
                      ]}
                    >
                      <Image
                        source={{ uri: product.imageUrl }}
                        style={styles.thumb}
                        resizeMode="cover"
                      />
                      <View style={styles.flex}>
                        <Text style={styles.itemTitle} numberOfLines={1}>
                          {product.name}
                        </Text>
                        <View style={styles.itemSubRow}>
                          <Text style={styles.itemPrice}>{formatRupiah(product.price)}</Text>
                          <Text style={styles.dotSep}>·</Text>
                          <Text style={styles.itemCategory} numberOfLines={1}>
                            {product.category}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.stockIndicator}>
                        <View style={[styles.stockDot, { backgroundColor: dotColor }]} />
                        <Text
                          style={[
                            styles.stockCount,
                            stock <= 0 && styles.stockCountOut,
                          ]}
                        >
                          {stock <= 0 ? 'Habis' : `${stock}`}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Recent Orders Ledger */}
            <View style={styles.sectionBlock}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  Pesanan Masuk
                </Text>
                <Pressable
                  onPress={() => router.push('/(tabs)/admin-orders' as any)}
                  accessibilityRole="button"
                  accessibilityLabel="Lihat semua pesanan masuk"
                  style={({ pressed }) => [styles.linkBtn, pressed && styles.pressed]}
                >
                  <Text style={styles.linkBtnText}>Semua ({stats.totalOrders})</Text>
                  <Ionicons name="chevron-forward" size={15} color={COLORS.primary} />
                </Pressable>
              </View>

              <View style={styles.surfaceCardFlush}>
                {recentOrders.length === 0 ? (
                  <View style={styles.emptyBox}>
                    <Text style={styles.emptyText}>Belum ada pesanan masuk.</Text>
                  </View>
                ) : (
                  recentOrders.map((order, idx) => (
                    <Pressable
                      key={order.id}
                      onPress={() => router.push(`/orders/${order.id}` as any)}
                      accessibilityRole="button"
                      accessibilityLabel={`Pesanan ${order.orderNumber}, ${order.statusLabel}`}
                      style={({ pressed }) => [
                        styles.orderRow,
                        idx < recentOrders.length - 1 && styles.rowHairline,
                        pressed && styles.rowPressed,
                      ]}
                    >
                      <View style={styles.flex}>
                        <Text
                          style={styles.orderNumber}
                          numberOfLines={1}
                          ellipsizeMode="middle"
                        >
                          {order.orderNumber}
                        </Text>
                        <Text style={styles.orderSub} numberOfLines={1}>
                          {order.customerName || 'Pelanggan'} · {formatRupiah(order.totalAmount)}
                        </Text>
                      </View>
                      <View style={styles.badgeWrap}>
                        <StatusBadge label={order.statusLabel} variant={order.badgeVariant} />
                      </View>
                    </Pressable>
                  ))
                )}
              </View>
            </View>
          </ScrollView>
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
  flex: {
    flex: 1,
    minWidth: 0,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  // Elevated card: shadow for depth, 1px transparent/ultra-subtle border for forced-colors
  surfaceCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
    overflow: 'hidden',
    ...CARD_ELEVATION,
  },
  surfaceCardFlush: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
    overflow: 'hidden',
    ...CARD_ELEVATION,
  },
  revenueTop: {
    paddingHorizontal: SPACING.md + 2,
    paddingTop: SPACING.md + 2,
    paddingBottom: SPACING.md,
  },
  metricEyebrow: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 0.7,
    color: COLORS.textMuted,
  },
  revenueFigure: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 6,
    letterSpacing: -0.4,
    ...TYPOGRAPHY.tabularNums,
  },
  revenueSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 4,
    ...TYPOGRAPHY.tabularNums,
  },
  metricsDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.border,
  },
  metricsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricCell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 6,
    minHeight: 64,
  },
  metricVertDivider: {
    width: StyleSheet.hairlineWidth,
    height: 32,
    backgroundColor: COLORS.border,
  },
  metricNum: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabularNums,
  },
  metricNumAlert: {
    color: COLORS.primary,
  },
  metricNumWarn: {
    color: COLORS.warning,
  },
  metricLabel: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '500',
    color: COLORS.textSecondary,
    marginTop: 3,
    textAlign: 'center',
  },
  // Concentric action banner: outerRadius 16 = innerRadius 8 + padding 8..12
  actionBanner: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    paddingVertical: 12,
    paddingLeft: 14,
    paddingRight: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: 'rgba(200, 50, 22, 0.22)',
    ...CARD_ELEVATION,
  },
  actionBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.primary,
    flexShrink: 0,
  },
  actionBannerTitle: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  actionBannerSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  actionBannerCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingLeft: 12,
    paddingRight: 10, // optical alignment: 2px less padding on icon side
    minHeight: 36,
    flexShrink: 0,
  },
  actionBannerCtaText: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '700',
    color: COLORS.textLight,
  },
  sectionBlock: {
    marginTop: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs + 2,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.1,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOUCH_TARGET.minSize,
    paddingLeft: SPACING.sm,
    gap: 2,
  },
  linkBtnText: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.primary,
  },
  inventoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 68,
  },
  rowHairline: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  rowPressed: {
    backgroundColor: COLORS.surfaceSubtle,
  },
  // Exact better-ui image outline: 1px pure black at 10% opacity + concentric radius
  thumb: {
    width: 46,
    height: 46,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.1)',
    flexShrink: 0,
  },
  itemTitle: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  itemSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  itemPrice: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabularNums,
  },
  dotSep: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  itemCategory: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    flexShrink: 1,
  },
  stockIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
    paddingLeft: 8,
  },
  stockDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  stockCount: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.textPrimary,
    minWidth: 26,
    textAlign: 'right',
    ...TYPOGRAPHY.tabularNums,
  },
  stockCountOut: {
    color: COLORS.error,
  },
  orderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 60,
  },
  orderNumber: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabularNums,
  },
  orderSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    ...TYPOGRAPHY.tabularNums,
  },
  badgeWrap: {
    flexShrink: 0,
  },
  emptyBox: {
    padding: SPACING.md,
    alignItems: 'center',
  },
  emptyText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textMuted,
  },
  pressed: {
    opacity: 0.78,
  },
});
