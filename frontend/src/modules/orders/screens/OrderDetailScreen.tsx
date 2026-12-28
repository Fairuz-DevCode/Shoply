import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
  TYPOGRAPHY,
} from '../../../shared/theme/colors';
import {
  confirmAction,
  formatOrderDate,
  formatPaymentMethodLabel,
  mapOrderFromApi,
  OrderRecord,
} from '../utils/orderHelpers';

export const OrderDetailScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user, token } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const isAdmin = user?.role?.toLowerCase() === 'admin';

  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const loadOrder = useCallback(
    async (refreshing = false) => {
      if (!token || !id) {
        setIsLoading(false);
        return;
      }

      try {
        if (refreshing) setIsRefreshing(true);
        else setIsLoading(true);
        setErrorMessage(null);

        const res = await apiFetch<any>(`/orders/${id}`, { method: 'GET' }, token);
        const raw = res?.data?.order ?? res?.data ?? res?.order ?? res;
        if (raw && raw.id) {
          setOrder(mapOrderFromApi(raw));
        } else {
          setErrorMessage('Data pesanan tidak ditemukan.');
        }
      } catch (err: any) {
        setErrorMessage(err?.message || 'Gagal memuat detail pesanan.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [id, token]
  );

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const handlePay = async () => {
    if (!order || !token) return;
    setIsBusy(true);
    try {
      await apiFetch(
        `/payments/orders/${order.id}`,
        {
          method: 'POST',
          body: JSON.stringify({ payment_method: order.paymentMethod || 'transfer' }),
        },
        token
      );
      showToast({ message: 'Pembayaran berhasil diproses.', variant: 'success' });
      await loadOrder(true);
    } catch (err: any) {
      showToast({ message: err?.message || 'Gagal memproses pembayaran.', variant: 'error' });
    } finally {
      setIsBusy(false);
    }
  };

  const handleCancel = () => {
    if (!order || !token) return;
    confirmAction(
      'Batalkan Pesanan',
      `Pesanan ${order.orderNumber} akan dibatalkan dan stok produk akan dikembalikan.`,
      'Batalkan Pesanan',
      async () => {
        setIsBusy(true);
        try {
          await apiFetch(`/orders/${order.id}/cancel`, { method: 'POST' }, token);
          showToast({ message: 'Pesanan berhasil dibatalkan.', variant: 'default' });
          await loadOrder(true);
        } catch (err: any) {
          showToast({ message: err?.message || 'Gagal membatalkan pesanan.', variant: 'error' });
        } finally {
          setIsBusy(false);
        }
      },
      true
    );
  };

  const handleShip = () => {
    if (!order || !token) return;
    confirmAction(
      'Terima & Kirim Pesanan',
      `Tandai pesanan ${order.orderNumber} sebagai dikirim ke pelanggan?`,
      'Kirim Pesanan',
      async () => {
        setIsBusy(true);
        try {
          await apiFetch(`/orders/${order.id}/ship`, { method: 'POST' }, token);
          showToast({ message: 'Pesanan berhasil dikirim.', variant: 'success' });
          await loadOrder(true);
        } catch (err: any) {
          showToast({ message: err?.message || 'Gagal mengirim pesanan.', variant: 'error' });
        } finally {
          setIsBusy(false);
        }
      }
    );
  };

  const handleComplete = () => {
    if (!order || !token) return;
    confirmAction(
      'Konfirmasi Pesanan Diterima',
      `Tandai pesanan ${order.orderNumber} sebagai diterima dan selesai.`,
      'Terima Pesanan',
      async () => {
        setIsBusy(true);
        try {
          await apiFetch(`/orders/${order.id}/complete`, { method: 'POST' }, token);
          showToast({ message: 'Pesanan telah ditandai selesai.', variant: 'success' });
          await loadOrder(true);
        } catch (err: any) {
          showToast({ message: err?.message || 'Gagal menyelesaikan pesanan.', variant: 'error' });
        } finally {
          setIsBusy(false);
        }
      }
    );
  };

  const handleBuyAgain = async () => {
    if (!order) return;
    setIsBusy(true);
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
      setIsBusy(false);
    }
  };

  const timelineSteps = order
    ? [
        { label: 'Pesanan Dibuat', time: order.createdAt, done: Boolean(order.createdAt) },
        { label: 'Pembayaran Diterima', time: order.paidAt, done: Boolean(order.paidAt) },
        { label: 'Pesanan Dikirim', time: order.shippedAt, done: Boolean(order.shippedAt) },
        { label: 'Pesanan Selesai', time: order.completedAt, done: Boolean(order.completedAt) },
      ]
    : [];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="light" />
      <AppHeader
        title="Detail Pesanan"
        onBack={() => router.back()}
        backAccessibilityLabel="Kembali ke daftar pesanan"
      />
      <View style={styles.bodyContainer}>

      {isLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Memuat detail pesanan...</Text>
        </View>
      ) : errorMessage || !order ? (
        <View style={styles.centerBox}>
          <EmptyState
            icon="alert-circle-outline"
            title="Pesanan Tidak Ditemukan"
            description={errorMessage || 'Detail pesanan tidak dapat dimuat.'}
            actionLabel="Coba Lagi"
            onAction={() => void loadOrder()}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void loadOrder(true)}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
        >
          {/* Header & Status */}
          <View style={styles.card}>
            <View style={styles.orderHeaderTopRow}>
              <Text style={styles.labelMuted}>Nomor Pesanan</Text>
              <View style={styles.badgeWrap}>
                <StatusBadge label={order.statusLabel} variant={order.badgeVariant} />
              </View>
            </View>
            <Text style={styles.orderNumber} selectable>
              {order.orderNumber}
            </Text>
          </View>

          {/* Timeline */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Riwayat Status
            </Text>
            <View style={styles.timeline}>
              {timelineSteps.map((step, idx) => (
                <View key={step.label} style={styles.timelineRow}>
                  <View style={styles.timelineMarkerCol}>
                    <View
                      style={[
                        styles.timelineDot,
                        step.done ? styles.timelineDotDone : styles.timelineDotPending,
                      ]}
                    />
                    {idx < timelineSteps.length - 1 ? <View style={styles.timelineLine} /> : null}
                  </View>
                  <View style={styles.timelineContent}>
                    <Text
                      style={[
                        styles.timelineLabel,
                        !step.done && styles.timelineLabelPending,
                      ]}
                    >
                      {step.label}
                    </Text>
                    <Text style={styles.timelineTime}>
                      {step.time ? formatOrderDate(step.time) : 'Menunggu'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          {/* Shipping & Payment Info */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Informasi Pengiriman & Pembayaran
            </Text>
            {isAdmin && order.customerName ? (
              <View style={styles.infoRow}>
                <Ionicons name="person-outline" size={18} color={COLORS.primary} />
                <View style={styles.flex}>
                  <Text style={styles.labelMuted}>Pelanggan</Text>
                  <Text style={styles.infoValue}>
                    {order.customerName}
                    {order.customerEmail ? ` (${order.customerEmail})` : ''}
                  </Text>
                </View>
              </View>
            ) : null}
            <View style={styles.infoRow}>
              <Ionicons name="location-outline" size={18} color={COLORS.primary} />
              <View style={styles.flex}>
                <Text style={styles.labelMuted}>Alamat Pengiriman</Text>
                <Text style={styles.infoValue}>{order.shippingAddress}</Text>
              </View>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="card-outline" size={18} color={COLORS.primary} />
              <View style={styles.flex}>
                <Text style={styles.labelMuted}>Metode Pembayaran</Text>
                <Text style={styles.infoValue}>
                  {formatPaymentMethodLabel(order.paymentMethod)}
                </Text>
              </View>
            </View>
            {order.notes ? (
              <View style={styles.infoRow}>
                <Ionicons name="document-text-outline" size={18} color={COLORS.primary} />
                <View style={styles.flex}>
                  <Text style={styles.labelMuted}>Catatan</Text>
                  <Text style={styles.infoValue}>{order.notes}</Text>
                </View>
              </View>
            ) : null}
          </View>

          {/* Items & Cost Breakdown */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Daftar Produk ({order.items.length})
            </Text>
            {order.items.map((item) => (
              <View key={item.id} style={styles.itemRow}>
                <Image
                  source={{ uri: item.productImage }}
                  style={styles.itemImage}
                  resizeMode="cover"
                />
                <View style={styles.flex}>
                  <Text style={styles.itemName}>{item.productName}</Text>
                  <Text style={styles.itemMeta}>
                    {item.quantity} x {formatRupiah(item.unitPrice)}
                  </Text>
                </View>
                <Text style={styles.itemSubtotal}>{formatRupiah(item.subtotal)}</Text>
              </View>
            ))}

            <View style={styles.divider} />

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal Produk</Text>
              <Text style={styles.summaryValue}>{formatRupiah(order.subtotal)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Ongkos Kirim</Text>
              <Text style={styles.summaryValue}>
                {order.shippingFee === 0 ? 'Gratis' : formatRupiah(order.shippingFee)}
              </Text>
            </View>
            <View style={[styles.summaryRow, styles.grandTotalRow]}>
              <Text style={styles.grandTotalLabel}>Total Pembayaran</Text>
              <Text style={styles.grandTotalValue}>{formatRupiah(order.totalAmount)}</Text>
            </View>
          </View>

          {/* Contextual Actions */}
          <View style={styles.actionsContainer}>
            {isAdmin ? (
              <>
                {order.status === 'dikemas' && (
                  <Button
                    title="Terima & Kirim Pesanan"
                    variant="primary"
                    fullWidth
                    loading={isBusy}
                    disabled={isBusy}
                    onPress={handleShip}
                  />
                )}
                {(order.status === 'pending_payment' || order.status === 'dikemas') && (
                  <Button
                    title="Batalkan Pesanan"
                    variant="outline"
                    fullWidth
                    disabled={isBusy}
                    onPress={handleCancel}
                  />
                )}
              </>
            ) : (
              <>
                {order.status === 'pending_payment' && (
                  <>
                    <Button
                      title="Bayar Sekarang"
                      variant="primary"
                      fullWidth
                      loading={isBusy}
                      disabled={isBusy}
                      onPress={() => void handlePay()}
                    />
                    <Button
                      title="Batalkan Pesanan"
                      variant="outline"
                      fullWidth
                      disabled={isBusy}
                      onPress={handleCancel}
                    />
                  </>
                )}

                {order.status === 'dikemas' && (
                  <Button
                    title="Batalkan Pesanan"
                    variant="outline"
                    fullWidth
                    loading={isBusy}
                    disabled={isBusy}
                    onPress={handleCancel}
                  />
                )}

                {order.status === 'dikirim' && (
                  <Button
                    title="Pesanan Diterima"
                    variant="primary"
                    fullWidth
                    loading={isBusy}
                    disabled={isBusy}
                    onPress={handleComplete}
                  />
                )}

                {(order.status === 'selesai' || order.status === 'dibatalkan') && (
                  <Button
                    title="Beli Lagi"
                    variant="primary"
                    fullWidth
                    loading={isBusy}
                    disabled={isBusy}
                    onPress={() => void handleBuyAgain()}
                  />
                )}
              </>
            )}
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
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  orderHeaderTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs + 2,
  },
  badgeWrap: {
    flexShrink: 0,
  },
  labelMuted: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  orderNumber: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabularNums,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  timeline: {
    gap: 2,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm + 4,
  },
  timelineMarkerCol: {
    alignItems: 'center',
    width: 16,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
  },
  timelineDotDone: {
    backgroundColor: COLORS.success,
  },
  timelineDotPending: {
    backgroundColor: COLORS.borderDark,
  },
  timelineLine: {
    width: 2,
    height: 28,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: SPACING.sm,
  },
  timelineLabel: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  timelineLabelPending: {
    color: COLORS.textMuted,
    fontWeight: '400',
  },
  timelineTime: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    ...TYPOGRAPHY.tabularNums,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm + 4,
    marginBottom: SPACING.sm + 4,
  },
  infoValue: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 4,
    marginBottom: SPACING.sm + 4,
  },
  itemImage: {
    width: 56,
    height: 56,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.background,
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
  itemSubtotal: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flexShrink: 0,
    ...TYPOGRAPHY.tabularNums,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: SPACING.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs + 2,
  },
  summaryLabel: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
  summaryValue: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabularNums,
  },
  grandTotalRow: {
    marginTop: SPACING.xs,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    marginBottom: 0,
  },
  grandTotalLabel: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
  },
  grandTotalValue: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '800',
    color: COLORS.primary,
    ...TYPOGRAPHY.tabularNums,
  },
  actionsContainer: {
    gap: SPACING.sm,
  },
});
