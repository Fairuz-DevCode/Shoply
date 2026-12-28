import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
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
  InputField,
  useToast,
} from '../../../shared/components';
import { formatRupiah } from '../../../shared/utils/currency';
import { Address, PaymentMethod } from '../../../types';
import {
  BORDER_RADIUS,
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  label: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    id: 'transfer',
    label: 'Transfer Bank',
    description: 'Virtual Account BCA, Mandiri, BNI, BRI',
    icon: 'business-outline',
  },
  {
    id: 'ewallet',
    label: 'E-Wallet',
    description: 'GoPay, OVO, DANA, QRIS',
    icon: 'wallet-outline',
  },
  {
    id: 'cod',
    label: 'Bayar di Tempat (COD)',
    description: 'Bayar tunai saat pesanan diterima',
    icon: 'cash-outline',
  },
];

const mapAddress = (raw: any): Address => ({
  id: String(raw.id),
  label: raw.label || 'Rumah',
  recipientName: raw.recipient_name || raw.recipientName || '',
  phone: raw.phone || '',
  street: raw.address_line || raw.street || raw.address || raw.full_address || '',
  city: raw.city || '',
  postalCode: raw.postal_code || raw.postalCode || '',
  isDefault: Boolean(raw.is_default ?? raw.isDefault),
});

const formatFullAddress = (addr: Address): string => {
  const parts = [
    addr.recipientName ? `${addr.recipientName}${addr.phone ? ` (${addr.phone})` : ''}` : '',
    addr.street,
    [addr.city, addr.postalCode].filter(Boolean).join(' '),
  ].filter(Boolean);
  return parts.join(', ');
};

export const CheckoutScreen = () => {
  const router = useRouter();
  const { token, user } = useAuth();
  const { cartItems, totalAmount, refreshCart } = useCart();
  const { showToast } = useToast();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [useManualAddress, setUseManualAddress] = useState(false);

  // Manual / new address fields
  const [recipientName, setRecipientName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [addressError, setAddressError] = useState<string | null>(null);

  // Server config
  const [shippingFee, setShippingFee] = useState<number>(0);
  const [shippingFeeLoaded, setShippingFeeLoaded] = useState(false);
  const [enabledMethods, setEnabledMethods] = useState<PaymentMethod[]>([
    'transfer',
    'ewallet',
    'cod',
  ]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('transfer');

  // Notes & submission
  const [notes, setNotes] = useState('');
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadCheckoutData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [addrRes, cfgRes] = await Promise.allSettled([
        token ? apiFetch<any>('/addresses', { method: 'GET' }, token) : Promise.resolve(null),
        apiFetch<any>('/config', { method: 'GET' }, token),
      ]);

      if (addrRes.status === 'fulfilled' && addrRes.value) {
        const rawList =
          addrRes.value?.data?.addresses ??
          addrRes.value?.data ??
          addrRes.value?.addresses ??
          [];
        if (Array.isArray(rawList) && rawList.length > 0) {
          const mapped = rawList.map(mapAddress);
          setAddresses(mapped);
          const defaultAddr = mapped.find((a) => a.isDefault) || mapped[0];
          setSelectedAddressId(defaultAddr.id);
          setUseManualAddress(false);
        } else {
          setAddresses([]);
          setUseManualAddress(true);
        }
      } else {
        setAddresses([]);
        setUseManualAddress(true);
      }

      if (cfgRes.status === 'fulfilled' && cfgRes.value) {
        const cfg = cfgRes.value?.data ?? cfgRes.value;
        const serverShipping = Number(
          cfg?.shipping_fee ?? cfg?.default_shipping_fee ?? cfg?.shipping?.standard_fee ?? 0
        );
        if (!Number.isNaN(serverShipping) && serverShipping >= 0) {
          setShippingFee(serverShipping);
          setShippingFeeLoaded(true);
        }

        const serverMethods = cfg?.payment_methods ?? cfg?.features?.payment_methods;
        if (Array.isArray(serverMethods) && serverMethods.length > 0) {
          const valid = serverMethods.filter((m: string): m is PaymentMethod =>
            ['transfer', 'ewallet', 'cod'].includes(m)
          );
          if (valid.length > 0) {
            setEnabledMethods(valid);
            if (!valid.includes(paymentMethod)) {
              setPaymentMethod(valid[0]);
            }
          }
        }
      }
    } finally {
      setIsLoadingData(false);
    }
  }, [token]);

  useEffect(() => {
    void loadCheckoutData();
  }, [loadCheckoutData]);

  const subtotal = Math.round(totalAmount);
  const grandTotal = subtotal + shippingFee;

  const resolveShippingAddress = (): { valid: boolean; text: string; addressId?: string } => {
    if (!useManualAddress && selectedAddressId) {
      const selected = addresses.find((a) => a.id === selectedAddressId);
      if (selected) {
        return {
          valid: true,
          text: formatFullAddress(selected),
          addressId: selected.id,
        };
      }
    }

    if (!recipientName.trim() || !street.trim() || !city.trim()) {
      setAddressError('Lengkapi nama penerima, alamat jalan, dan kota tujuan.');
      return { valid: false, text: '' };
    }

    setAddressError(null);
    const manualAddress = formatFullAddress({
      id: 'manual',
      label: 'Alamat Pengiriman',
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      street: street.trim(),
      city: city.trim(),
      postalCode: postalCode.trim(),
      isDefault: false,
    });
    return { valid: true, text: manualAddress };
  };

  const handleSubmitOrder = async () => {
    if (!token) {
      showToast({
        message: 'Silakan masuk terlebih dahulu untuk membuat pesanan.',
        variant: 'error',
      });
      router.push('/(auth)/login');
      return;
    }

    const resolved = resolveShippingAddress();
    if (!resolved.valid) {
      showToast({
        message: 'Lengkapi alamat pengiriman terlebih dahulu.',
        variant: 'error',
      });
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const orderPayload: Record<string, any> = {
        shipping_address: resolved.text,
        payment_method: paymentMethod,
      };
      if (resolved.addressId) {
        orderPayload.address_id = resolved.addressId;
      }
      if (notes.trim()) {
        orderPayload.notes = notes.trim();
      }

      const orderRes = await apiFetch<any>(
        '/orders',
        {
          method: 'POST',
          body: JSON.stringify(orderPayload),
        },
        token
      );

      const createdOrder = orderRes?.data?.order ?? orderRes?.data ?? orderRes?.order ?? orderRes;
      const orderId = createdOrder?.id ? String(createdOrder.id) : null;

      if (orderId && paymentMethod !== 'cod') {
        try {
          await apiFetch<any>(
            `/payments/orders/${orderId}`,
            {
              method: 'POST',
              body: JSON.stringify({ payment_method: paymentMethod }),
            },
            token
          );
        } catch (payErr: any) {
          await refreshCart();
          showToast({
            message:
              payErr?.message ||
              'Pesanan dibuat, namun pembayaran belum selesai. Anda dapat membayar dari halaman Pesanan.',
            variant: 'warning',
          });
          router.replace((orderId ? `/orders/${orderId}` : '/orders') as any);
          return;
        }
      }

      await refreshCart();
      showToast({
        message:
          paymentMethod === 'cod'
            ? 'Pesanan COD berhasil dibuat.'
            : 'Pesanan berhasil dibuat dan pembayaran diproses.',
        variant: 'success',
      });

      if (orderId) {
        router.replace(`/orders/${orderId}` as any);
      } else {
        router.replace('/orders');
      }
    } catch (err: any) {
      const msg = err?.message || 'Gagal memproses pesanan. Silakan coba lagi.';
      setSubmitError(msg);
      showToast({ message: msg, variant: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (cartItems.length === 0 && !isSubmitting) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StatusBar style="light" />
        <AppHeader
          title="Checkout"
          onBack={() => router.back()}
          backAccessibilityLabel="Kembali ke keranjang"
        />
        <View style={styles.emptyWrapper}>
          <EmptyState
            icon="bag-check-outline"
            title="Keranjang Masih Kosong"
            description="Tambahkan produk ke keranjang sebelum melanjutkan ke checkout."
            actionLabel="Mulai Belanja"
            onAction={() => router.replace('/(tabs)')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="light" />
      <AppHeader
        title="Checkout"
        onBack={() => router.back()}
        backAccessibilityLabel="Kembali ke keranjang"
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {isLoadingData ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Memuat data checkout...</Text>
          </View>
        ) : (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* 1. Shipping Address Section */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="location-outline" size={20} color={COLORS.primary} />
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  Alamat Pengiriman
                </Text>
              </View>

              {addresses.length > 0 && (
                <View style={styles.addressList}>
                  {addresses.map((addr) => {
                    const isSelected = !useManualAddress && selectedAddressId === addr.id;
                    return (
                      <Pressable
                        key={addr.id}
                        onPress={() => {
                          setSelectedAddressId(addr.id);
                          setUseManualAddress(false);
                          setAddressError(null);
                        }}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: isSelected }}
                        accessibilityLabel={`Alamat ${addr.label}, ${addr.recipientName}, ${addr.street}`}
                        style={({ pressed }) => [
                          styles.radioCard,
                          isSelected && styles.radioCardSelected,
                          pressed && styles.pressed,
                        ]}
                      >
                        <View style={styles.radioIndicator}>
                          <Ionicons
                            name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                            size={22}
                            color={isSelected ? COLORS.primary : COLORS.textMuted}
                          />
                        </View>
                        <View style={styles.radioContent}>
                          <View style={styles.addressTitleRow}>
                            <Text style={styles.radioTitle}>{addr.label}</Text>
                            {addr.isDefault ? (
                              <View style={styles.defaultBadge}>
                                <Text style={styles.defaultBadgeText}>Utama</Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={styles.radioSubtitle}>
                            {addr.recipientName}
                            {addr.phone ? ` • ${addr.phone}` : ''}
                          </Text>
                          <Text style={styles.radioSubtitle}>
                            {addr.street}, {addr.city} {addr.postalCode}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}

                  <Pressable
                    onPress={() => {
                      setUseManualAddress((prev) => !prev);
                      setAddressError(null);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={
                      useManualAddress ? 'Pilih dari alamat tersimpan' : 'Gunakan alamat baru'
                    }
                    style={({ pressed }) => [styles.toggleAddressBtn, pressed && styles.pressed]}
                  >
                    <Ionicons
                      name={useManualAddress ? 'list-outline' : 'add-circle-outline'}
                      size={18}
                      color={COLORS.primary}
                    />
                    <Text style={styles.toggleAddressText}>
                      {useManualAddress ? 'Pilih Alamat Tersimpan' : 'Kirim ke Alamat Lain'}
                    </Text>
                  </Pressable>
                </View>
              )}

              {useManualAddress && (
                <View style={styles.manualForm}>
                  <InputField
                    label="Nama Penerima"
                    placeholder="Contoh: Budi Santoso"
                    value={recipientName}
                    onChangeText={(v) => {
                      setRecipientName(v);
                      setAddressError(null);
                    }}
                    autoComplete="name"
                    textContentType="name"
                  />
                  <InputField
                    label="Nomor Telepon"
                    placeholder="Contoh: 081234567890"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                    autoComplete="tel"
                    textContentType="telephoneNumber"
                  />
                  <InputField
                    label="Alamat Lengkap"
                    placeholder="Nama jalan, nomor rumah, RT/RW"
                    value={street}
                    onChangeText={(v) => {
                      setStreet(v);
                      setAddressError(null);
                    }}
                    multiline
                    numberOfLines={2}
                  />
                  <View style={styles.rowInputs}>
                    <View style={styles.flex}>
                      <InputField
                        label="Kota / Kabupaten"
                        placeholder="Jakarta Selatan"
                        value={city}
                        onChangeText={(v) => {
                          setCity(v);
                          setAddressError(null);
                        }}
                      />
                    </View>
                    <View style={styles.postalInput}>
                      <InputField
                        label="Kode Pos"
                        placeholder="12345"
                        value={postalCode}
                        onChangeText={setPostalCode}
                        keyboardType="number-pad"
                      />
                    </View>
                  </View>
                  {addressError ? (
                    <Text style={styles.errorText} accessibilityRole="alert">
                      {addressError}
                    </Text>
                  ) : null}
                </View>
              )}
            </View>

            {/* 2. Payment Method Section */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="card-outline" size={20} color={COLORS.primary} />
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  Metode Pembayaran
                </Text>
              </View>

              <View accessibilityRole="radiogroup" style={styles.paymentList}>
                {PAYMENT_OPTIONS.filter((opt) => enabledMethods.includes(opt.id)).map((opt) => {
                  const isChecked = paymentMethod === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => setPaymentMethod(opt.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isChecked }}
                      accessibilityLabel={`${opt.label}, ${opt.description}`}
                      style={({ pressed }) => [
                        styles.radioCard,
                        isChecked && styles.radioCardSelected,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.radioIndicator}>
                        <Ionicons
                          name={isChecked ? 'radio-button-on' : 'radio-button-off'}
                          size={22}
                          color={isChecked ? COLORS.primary : COLORS.textMuted}
                        />
                      </View>
                      <Ionicons
                        name={opt.icon}
                        size={22}
                        color={isChecked ? COLORS.primary : COLORS.textSecondary}
                        style={styles.paymentIcon}
                      />
                      <View style={styles.radioContent}>
                        <Text style={styles.radioTitle}>{opt.label}</Text>
                        <Text style={styles.radioSubtitle}>{opt.description}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 3. Order Notes */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="document-text-outline" size={20} color={COLORS.primary} />
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  Catatan Pesanan
                </Text>
              </View>
              <InputField
                label="Catatan untuk Penjual (Opsional)"
                placeholder="Contoh: Tolong bungkus dengan bubble wrap"
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={2}
                containerStyle={styles.noBottomMargin}
              />
            </View>

            {/* 4. Order Items & Cost Summary */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="receipt-outline" size={20} color={COLORS.primary} />
                <Text style={styles.sectionTitle} accessibilityRole="header">
                  Ringkasan Pesanan ({cartItems.length} Produk)
                </Text>
              </View>

              {cartItems.map((item) => (
                <View key={item.cartItemId || item.product.id} style={styles.itemRow}>
                  <Image
                    source={{ uri: item.product.imageUrl }}
                    style={styles.itemImage}
                    resizeMode="cover"
                  />
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName} numberOfLines={2}>
                      {item.product.name}
                    </Text>
                    <Text style={styles.itemQtyPrice}>
                      {item.quantity} x {formatRupiah(Number(item.product.price) || 0)}
                    </Text>
                  </View>
                  <Text style={styles.itemSubtotal}>
                    {formatRupiah((Number(item.product.price) || 0) * item.quantity)}
                  </Text>
                </View>
              ))}

              <View style={styles.divider} />

              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Subtotal Produk</Text>
                <Text style={styles.summaryValue}>{formatRupiah(subtotal)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Ongkos Kirim</Text>
                <Text style={styles.summaryValue}>
                  {shippingFeeLoaded
                    ? shippingFee === 0
                      ? 'Gratis'
                      : formatRupiah(shippingFee)
                    : 'Dihitung server'}
                </Text>
              </View>
              <View style={[styles.summaryRow, styles.grandTotalRow]}>
                <Text style={styles.grandTotalLabel}>Total Pembayaran</Text>
                <Text style={styles.grandTotalValue}>{formatRupiah(grandTotal)}</Text>
              </View>
            </View>

            {submitError ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Ionicons name="alert-circle" size={18} color={COLORS.error} />
                <Text style={styles.errorBannerText}>{submitError}</Text>
              </View>
            ) : null}
          </ScrollView>
        )}

        {!isLoadingData && (
          <View style={styles.footer}>
            <View style={styles.footerSummary}>
              <Text style={styles.footerLabel}>Total</Text>
              <Text style={styles.footerTotal}>{formatRupiah(grandTotal)}</Text>
            </View>
            <Button
              title={paymentMethod === 'cod' ? 'Buat Pesanan' : 'Buat Pesanan & Bayar'}
              variant="primary"
              fullWidth
              loading={isSubmitting}
              disabled={isSubmitting}
              onPress={() => void handleSubmitOrder()}
            />
          </View>
        )}
      </KeyboardAvoidingView>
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
  emptyWrapper: {
    flex: 1,
    justifyContent: 'center',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
  },
  addressList: {
    gap: SPACING.sm,
  },
  paymentList: {
    gap: SPACING.sm,
  },
  radioCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: SPACING.sm + 4,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    minHeight: TOUCH_TARGET.minSize,
  },
  radioCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  radioIndicator: {
    marginRight: SPACING.sm,
    marginTop: 1,
  },
  paymentIcon: {
    marginRight: SPACING.sm,
    marginTop: 1,
  },
  radioContent: {
    flex: 1,
  },
  addressTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: 2,
  },
  radioTitle: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  radioSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  defaultBadge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.xs,
  },
  defaultBadgeText: {
    color: COLORS.textLight,
    fontSize: 11,
    fontWeight: '700',
  },
  toggleAddressBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    minHeight: TOUCH_TARGET.minSize,
    paddingVertical: SPACING.sm,
  },
  toggleAddressText: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.primary,
  },
  manualForm: {
    marginTop: SPACING.sm,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  postalInput: {
    width: 120,
  },
  noBottomMargin: {
    marginBottom: 0,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm + 4,
    gap: SPACING.sm + 4,
  },
  itemImage: {
    width: 56,
    height: 56,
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
  itemQtyPrice: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    ...TYPOGRAPHY.tabularNums,
  },
  itemSubtotal: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.textPrimary,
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
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    fontWeight: '600',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.errorLight,
    borderWidth: 1,
    borderColor: COLORS.error,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.sm + 4,
    marginBottom: SPACING.md,
  },
  errorBannerText: {
    flex: 1,
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.error,
    fontWeight: '500',
  },
  pressed: {
    opacity: 0.8,
  },
  footer: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    padding: SPACING.md,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  footerSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: SPACING.sm,
  },
  footerLabel: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  footerTotal: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
    color: COLORS.primary,
    ...TYPOGRAPHY.tabularNums,
  },
});
