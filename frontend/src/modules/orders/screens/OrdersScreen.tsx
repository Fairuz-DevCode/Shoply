import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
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
import { useCart } from '../../../shared/context/CartContext';
import { apiFetch } from '../../../shared/services/api';
import {
  AppHeader,
  Button,
  EmptyState,
  StatusBadge,
  useToast,
} from '../../../shared/components';
import { formatRupiah } from '../../../shared/utils/currency';
import {
  BORDER_RADIUS,
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';
import {
  confirmAction,
  mapOrderFromApi,
  ORDER_TABS,
  OrderRecord,
} from '../utils/orderHelpers';

interface OrdersScreenProps {
  initialTab?: string;
  hideBack?: boolean;
}

export const OrdersScreen: React.FC<OrdersScreenProps> = ({
  initialTab = 'Semua',
  hideBack = false,
}) => {
  const router = useRouter();
  const { user, token } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const isAdmin = user?.role?.toLowerCase() === 'admin';

  const validInitial = (ORDER_TABS as readonly string[]).includes(initialTab)
    ? initialTab
    : 'Semua';
  const [activeTab, setActiveTab] = useState<string>(validInitial);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionOrderId, setActionOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (initialTab && (ORDER_TABS as readonly string[]).includes(initialTab)) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const loadOrders = useCallback(
    async (refreshing = false) => {
      if (!token) {
        setOrders([]);
        setIsLoading(false);
        setIsRefreshing(false);
        return;
      }

      try {
        if (refreshing) {
          setIsRefreshing(true);
        } else {
          setIsLoading(true);
        }
        setErrorMessage(null);
        const res = await apiFetch<any>('/orders', { method: 'GET' }, token);
        const rawList = res?.data?.orders ?? res?.data ?? res?.orders ?? [];
        if (Array.isArray(rawList)) {
          setOrders(rawList.map(mapOrderFromApi));
        } else {
          setOrders([]);
        }
      } catch (err: any) {
        setErrorMessage(err?.message || 'Gagal memuat daftar pesanan.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [token]
  );

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handlePayOrder = async (order: OrderRecord) => {
    if (!token) return;
    setActionOrderId(order.id);
    try {
      await apiFetch(
        `/payments/orders/${order.id}`,
        {
          method: 'POST',
          body: JSON.stringify({ payment_method: order.paymentMethod || 'transfer' }),
        },
        token
      );
      showToast({ message: `Pembayaran ${order.orderNumber} berhasil.`, variant: 'success' });
      await loadOrders(true);
    } catch (err: any) {
      showToast({
        message: err?.message || 'Gagal memproses pembayaran.',
        variant: 'error',
      });
    } finally {
      setActionOrderId(null);
    }
  };

  const handleCancelOrder = (order: OrderRecord) => {
    confirmAction(
      'Batalkan Pesanan',
      `Pesanan ${order.orderNumber} akan dibatalkan dan stok produk akan dikembalikan.`,
      'Batalkan Pesanan',
      async () => {
        if (!token) return;
        setActionOrderId(order.id);
        try {
          await apiFetch(`/orders/${order.id}/cancel`, { method: 'POST' }, token);
          showToast({ message: `Pesanan ${order.orderNumber} dibatalkan.`, variant: 'default' });
          await loadOrders(true);
        } catch (err: any) {
          showToast({
            message: err?.message || 'Gagal membatalkan pesanan.',
            variant: 'error',
          });
        } finally {
          setActionOrderId(null);
        }
      },
      true
    );
  };

  const handleShipOrder = (order: OrderRecord) => {
    confirmAction(
      'Terima & Kirim Pesanan',
      `Tandai pesanan ${order.orderNumber} sebagai dikirim ke pelanggan?`,
      'Kirim Pesanan',
      async () => {
        if (!token) return;
        setActionOrderId(order.id);
        try {
          await apiFetch(`/orders/${order.id}/ship`, { method: 'POST' }, token);
          showToast({
            message: `Pesanan ${order.orderNumber} berhasil dikirim.`,
            variant: 'success',
          });
          await loadOrders(true);
        } catch (err: any) {
          showToast({
            message: err?.message || 'Gagal mengirim pesanan.',
            variant: 'error',
          });
        } finally {
          setActionOrderId(null);
        }
      }
    );
  };

  const handleCompleteOrder = (order: OrderRecord) => {
    confirmAction(
      'Konfirmasi Pesanan Diterima',
      `Tandai pesanan ${order.orderNumber} sebagai diterima dan selesai.`,
      'Terima Pesanan',
      async () => {
        if (!token) return;
        setActionOrderId(order.id);
        try {
          await apiFetch(`/orders/${order.id}/complete`, { method: 'POST' }, token);
          showToast({ message: `Pesanan ${order.orderNumber} selesai.`, variant: 'success' });
          await loadOrders(true);
        } catch (err: any) {
          showToast({
            message: err?.message || 'Gagal menyelesaikan pesanan.',
            variant: 'error',
          });
        } finally {
          setActionOrderId(null);
        }
      }
    );
  };

  const handleBuyAgain = async (order: OrderRecord) => {
    if (order.items.length === 0) return;
    setActionOrderId(order.id);
    try {
      for (const item of order.items) {
        if (!item.productId) continue;
        await addToCart(
          {
            id: item.productId,
            name: item.productName,
            category: 'Umum',
            price: item.unitPrice,
            rating: 4.8,
            reviewsCount: 0,
            imageUrl: item.productImage,
            description: '',
          },
          item.quantity
        );
      }
      showToast({ message: 'Produk ditambahkan kembali ke keranjang.', variant: 'success' });
      router.push('/cart');
    } catch {
      showToast({ message: 'Gagal menambahkan produk ke keranjang.', variant: 'error' });
    } finally {
      setActionOrderId(null);
    }
  };

  const filteredOrders =
    activeTab === 'Semua'
      ? orders
      : orders.filter((order) => order.statusLabel === activeTab);

  const renderOrderCard = ({ item }: { item: OrderRecord }) => {
    const firstItem = item.items[0];
    const extraCount = Math.max(0, item.items.length - 1);
    const isBusy = actionOrderId === item.id;

    return (
      <View style={styles.orderCard}>
        <Pressable
          onPress={() => router.push(`/orders/${item.id}` as any)}
          accessibilityRole="button"
          accessibilityLabel={`Lihat detail pesanan ${item.orderNumber}, status ${item.statusLabel}`}
          style={({ pressed }) => [pressed && styles.pressed]}
        >
          <View style={styles.cardHeader}>
            <View style={styles.orderNumberRow}>
              <Ionicons
                name="receipt-outline"
                size={16}
                color={COLORS.primary}
                style={styles.orderIcon}
              />
              <Text
                style={styles.orderNumber}
                numberOfLines={1}
                ellipsizeMode="middle"
              >
                {item.orderNumber}
              </Text>
            </View>
            <View style={styles.badgeWrap}>
              <StatusBadge label={item.statusLabel} variant={item.badgeVariant} />
            </View>
          </View>

          {isAdmin && item.customerName ? (
            <View style={styles.customerRow}>
              <Ionicons name="person-outline" size={14} color={COLORS.textSecondary} />
              <Text style={styles.customerText} numberOfLines={1}>
                Pelanggan: {item.customerName}
                {item.customerEmail ? ` (${item.customerEmail})` : ''}
              </Text>
            </View>
          ) : null}

          {firstItem ? (
            <View style={styles.itemRow}>
              <Image
                source={{ uri: firstItem.productImage }}
                style={styles.itemImage}
                resizeMode="cover"
              />
              <View style={styles.itemInfo}>
                <Text style={styles.itemName} numberOfLines={2}>
                  {firstItem.productName}
                </Text>
                <Text style={styles.itemMeta}>
                  {firstItem.quantity} x {formatRupiah(firstItem.unitPrice)}
                </Text>
                {extraCount > 0 ? (
                  <Text style={styles.extraItemsText}>+{extraCount} produk lainnya</Text>
                ) : null}
              </View>
            </View>
          ) : null}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Pesanan</Text>
            <Text style={styles.totalValue}>{formatRupiah(item.totalAmount)}</Text>
          </View>
        </Pressable>

        {isAdmin ? (
          (item.status === 'dikemas' || item.status === 'pending_payment') && (
            <View style={styles.actionRow}>
              <View style={styles.actionBtnHalf}>
                <Button
                  title="Batalkan"
                  accessibilityLabel={`Batalkan pesanan ${item.orderNumber}`}
                  variant="outline"
                  fullWidth
                  disabled={isBusy}
                  onPress={() => handleCancelOrder(item)}
                />
              </View>
              {item.status === 'dikemas' && (
                <View style={styles.actionBtnHalf}>
                  <Button
                    title="Terima & Kirim"
                    variant="primary"
                    fullWidth
                    loading={isBusy}
                    disabled={isBusy}
                    onPress={() => handleShipOrder(item)}
                  />
                </View>
              )}
            </View>
          )
        ) : (
          <View style={styles.actionRow}>
            {item.status === 'pending_payment' && (
              <>
                <View style={styles.actionBtnHalf}>
                  <Button
                    title="Batalkan"
                    accessibilityLabel={`Batalkan pesanan ${item.orderNumber}`}
                    variant="outline"
                    fullWidth
                    disabled={isBusy}
                    onPress={() => handleCancelOrder(item)}
                  />
                </View>
                <View style={styles.actionBtnHalf}>
                  <Button
                    title="Bayar Sekarang"
                    variant="primary"
                    fullWidth
                    loading={isBusy}
                    disabled={isBusy}
                    onPress={() => void handlePayOrder(item)}
                  />
                </View>
              </>
            )}

            {item.status === 'dikemas' && (
              <View style={styles.actionBtnFull}>
                <Button
                  title="Batalkan Pesanan"
                  variant="outline"
                  fullWidth
                  loading={isBusy}
                  disabled={isBusy}
                  onPress={() => handleCancelOrder(item)}
                />
              </View>
            )}

            {item.status === 'dikirim' && (
              <View style={styles.actionBtnFull}>
                <Button
                  title="Pesanan Diterima"
                  variant="primary"
                  fullWidth
                  loading={isBusy}
                  disabled={isBusy}
                  onPress={() => handleCompleteOrder(item)}
                />
              </View>
            )}

            {(item.status === 'selesai' || item.status === 'dibatalkan') && (
              <View style={styles.actionBtnFull}>
                <Button
                  title="Beli Lagi"
                  variant="secondary"
                  fullWidth
                  loading={isBusy}
                  disabled={isBusy}
                  onPress={() => void handleBuyAgain(item)}
                />
              </View>
            )}
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="light" />
      <AppHeader
        title={isAdmin ? 'Kelola Pesanan' : 'Pesanan Saya'}
        onBack={hideBack ? undefined : () => router.back()}
        backAccessibilityLabel="Kembali ke halaman sebelumnya"
      />
      <View style={styles.bodyContainer}>

      {/* Status Filter Tabs */}
      <View style={styles.tabsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsContent}
        >
          {ORDER_TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`Filter pesanan ${tab}`}
                style={({ pressed }) => [
                  styles.tabItem,
                  isActive && styles.tabItemActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{tab}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Memuat pesanan...</Text>
        </View>
      ) : errorMessage ? (
        <View style={styles.centerBox}>
          <EmptyState
            icon="cloud-offline-outline"
            title="Gagal Memuat Pesanan"
            description={errorMessage}
            actionLabel="Coba Lagi"
            onAction={() => void loadOrders()}
          />
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={(item) => item.id}
          renderItem={renderOrderCard}
          contentContainerStyle={[
            styles.listContent,
            filteredOrders.length === 0 && styles.emptyListContent,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void loadOrders(true)}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="receipt-outline"
              title="Belum Ada Pesanan"
              description={
                activeTab === 'Semua'
                  ? 'Anda belum memiliki pesanan. Mulai belanja untuk melihat riwayat pesanan di sini.'
                  : `Tidak ada pesanan dengan status "${activeTab}".`
              }
              actionLabel="Mulai Belanja"
              onAction={() => router.replace('/(tabs)')}
            />
          }
        />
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
  tabsWrapper: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  tabsContent: {
    paddingHorizontal: SPACING.sm,
    gap: SPACING.xs,
  },
  tabItem: {
    minHeight: TOUCH_TARGET.minSize,
    paddingHorizontal: SPACING.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: COLORS.primary,
  },
  tabText: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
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
  orderCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 4,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: SPACING.sm,
    marginBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    gap: SPACING.sm,
  },
  orderNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    minWidth: 0,
  },
  orderIcon: {
    flexShrink: 0,
  },
  orderNumber: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
    flexShrink: 1,
    ...TYPOGRAPHY.tabularNums,
  },
  badgeWrap: {
    flexShrink: 0,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: SPACING.sm,
  },
  customerText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    flex: 1,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 4,
    marginBottom: SPACING.sm,
  },
  itemImage: {
    width: 64,
    height: 64,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.background,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  itemMeta: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    ...TYPOGRAPHY.tabularNums,
  },
  extraItemsText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  totalLabel: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
  totalValue: {
    ...TYPOGRAPHY.subtitle,
    fontWeight: '800',
    color: COLORS.primary,
    ...TYPOGRAPHY.tabularNums,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  actionBtnHalf: {
    flex: 1,
    minWidth: 0,
  },
  actionBtnFull: {
    flex: 1,
  },
  pressed: {
    opacity: 0.8,
  },
});
