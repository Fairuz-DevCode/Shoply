import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../shared/context/AuthContext';
import { useCart } from '../../../shared/context/CartContext';
import { useWishlist } from '../../../shared/context/WishlistContext';
import { AppHeader, Button, StatusBadge } from '../../../shared/components';
import { confirmAction } from '../../orders/utils/orderHelpers';
import {
  BORDER_RADIUS,
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';

const ORDER_SHORTCUTS: {
  label: string;
  tab: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { label: 'Belum Bayar', tab: 'Belum Bayar', icon: 'wallet-outline' },
  { label: 'Dikemas', tab: 'Dikemas', icon: 'cube-outline' },
  { label: 'Dikirim', tab: 'Dikirim', icon: 'car-outline' },
  { label: 'Selesai', tab: 'Selesai', icon: 'checkmark-circle-outline' },
];

export const ProfileScreen = () => {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { totalItemsCount } = useCart();
  const { wishlistIds } = useWishlist();
  const isAdmin = user?.role?.toLowerCase() === 'admin';

  const handleLogout = () => {
    confirmAction(
      'Keluar dari Akun',
      'Sesi Anda di perangkat ini akan diakhiri.',
      'Keluar dari Akun',
      async () => {
        await logout();
        router.replace('/(auth)/login');
      },
      true
    );
  };

  const orderShortcuts = isAdmin
    ? [
        { label: 'Perlu Dikirim', tab: 'Dikemas', icon: 'cube-outline' as const },
        { label: 'Belum Bayar', tab: 'Belum Bayar', icon: 'wallet-outline' as const },
        { label: 'Dikirim', tab: 'Dikirim', icon: 'car-outline' as const },
        { label: 'Selesai', tab: 'Selesai', icon: 'checkmark-circle-outline' as const },
      ]
    : ORDER_SHORTCUTS;

  const quickLinks: {
    id: string;
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle: string;
    onPress: () => void;
  }[] = isAdmin
    ? [
        {
          id: 'admin-orders',
          icon: 'clipboard-outline',
          title: 'Kelola Pesanan Masuk',
          subtitle: 'Terima, kirim, atau batalkan pesanan pelanggan',
          onPress: () => router.push('/orders?tab=Dikemas' as any),
        },
        {
          id: 'edit-profile',
          icon: 'person-outline',
          title: 'Edit Profil Admin',
          subtitle: 'Perbarui nama, email, dan nomor telepon',
          onPress: () => router.push('/settings?section=profile' as any),
        },
      ]
    : [
        {
          id: 'orders',
          icon: 'receipt-outline',
          title: 'Pesanan Saya',
          subtitle: 'Lihat riwayat dan status pesanan',
          onPress: () => router.push('/orders'),
        },
        {
          id: 'wishlist',
          icon: 'heart-outline',
          title: 'Wishlist Saya',
          subtitle: `${wishlistIds.length} produk disimpan`,
          onPress: () => router.push('/wishlist' as any),
        },
        {
          id: 'addresses',
          icon: 'location-outline',
          title: 'Alamat Pengiriman',
          subtitle: 'Kelola alamat pengiriman Anda',
          onPress: () => router.push('/settings?section=addresses' as any),
        },
        {
          id: 'edit-profile',
          icon: 'person-outline',
          title: 'Edit Profil',
          subtitle: 'Perbarui nama, email, dan nomor telepon',
          onPress: () => router.push('/settings?section=profile' as any),
        },
      ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="light" />
      <AppHeader
        title={isAdmin ? 'Panel Admin' : 'Profil Saya'}
        rightActions={[
          ...(!isAdmin
            ? [
                {
                  icon: 'cart-outline' as const,
                  accessibilityLabel: 'Buka keranjang belanja',
                  badgeCount: totalItemsCount,
                  onPress: () => router.push('/cart'),
                },
              ]
            : []),
          {
            icon: 'settings-outline',
            accessibilityLabel: 'Buka pengaturan akun',
            onPress: () => router.push('/settings'),
          },
        ]}
      />
      <View style={styles.bodyContainer}>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* User Identity Card */}
        <View style={styles.profileCard}>
          <Image
            source={{
              uri:
                user?.avatarUrl ||
                'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200&auto=format&fit=crop',
            }}
            style={styles.avatar}
          />
          <View style={styles.userInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.userName} numberOfLines={1}>
                {user?.name || 'Pengguna Shoply'}
              </Text>
              <StatusBadge label={user?.role || 'Customer'} variant="info" />
            </View>
            <Text style={styles.userEmail} numberOfLines={1}>
              {user?.email || '-'}
            </Text>
            {user?.phone ? (
              <Text style={styles.userPhone}>{user.phone}</Text>
            ) : null}
          </View>
        </View>

        {/* Order Status Shortcuts */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle} accessibilityRole="header">
              {isAdmin ? 'Kelola Pesanan' : 'Pesanan Saya'}
            </Text>
            <Pressable
              onPress={() => router.push('/orders')}
              accessibilityRole="button"
              accessibilityLabel="Lihat semua pesanan"
              style={({ pressed }) => [styles.seeAllBtn, pressed && styles.pressed]}
            >
              <Text style={styles.seeAllText}>Lihat Semua</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
            </Pressable>
          </View>

          <View style={styles.shortcutsGrid}>
            {orderShortcuts.map((item) => (
              <Pressable
                key={item.tab}
                onPress={() => router.push(`/orders?tab=${encodeURIComponent(item.tab)}` as any)}
                accessibilityRole="button"
                accessibilityLabel={`Lihat pesanan ${item.label}`}
                style={({ pressed }) => [styles.shortcutItem, pressed && styles.pressed]}
              >
                <View style={styles.shortcutIconCircle}>
                  <Ionicons name={item.icon} size={22} color={COLORS.primary} />
                </View>
                <Text style={styles.shortcutLabel} numberOfLines={1}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Account Quick Links */}
        <View style={styles.card}>
          <Text style={[styles.cardTitle, styles.menuSectionTitle]} accessibilityRole="header">
            {isAdmin ? 'Menu Admin' : 'Menu Akun'}
          </Text>
          {quickLinks.map((link, index) => (
            <React.Fragment key={link.id}>
              <Pressable
                onPress={link.onPress}
                accessibilityRole="button"
                accessibilityLabel={`${link.title}, ${link.subtitle}`}
                style={({ pressed }) => [styles.menuRow, pressed && styles.pressed]}
              >
                <View style={styles.menuIconBox}>
                  <Ionicons name={link.icon} size={20} color={COLORS.primary} />
                </View>
                <View style={styles.menuTextCol}>
                  <Text style={styles.menuTitle}>{link.title}</Text>
                  <Text style={styles.menuSubtitle}>{link.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
              </Pressable>
              {index < quickLinks.length - 1 ? <View style={styles.divider} /> : null}
            </React.Fragment>
          ))}
        </View>

        {/* Logout */}
        <View style={styles.logoutWrapper}>
          <Button
            title="Keluar dari Akun"
            variant="outline"
            leftIcon="log-out-outline"
            fullWidth
            onPress={handleLogout}
          />
        </View>
      </ScrollView>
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
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.md,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.surfaceSubtle,
  },
  userInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  userName: {
    ...TYPOGRAPHY.title,
    color: COLORS.textPrimary,
  },
  userEmail: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  userPhone: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
    ...TYPOGRAPHY.tabularNums,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  cardTitle: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
  },
  menuSectionTitle: {
    marginBottom: SPACING.sm,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: TOUCH_TARGET.minSize,
    paddingHorizontal: SPACING.xs,
  },
  seeAllText: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.primary,
  },
  shortcutsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  shortcutItem: {
    flex: 1,
    alignItems: 'center',
    minHeight: TOUCH_TARGET.minSize,
    paddingVertical: SPACING.xs,
  },
  shortcutIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  shortcutLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '500',
    textAlign: 'center',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm + 4,
  },
  menuIconBox: {
    width: 40,
    height: 40,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextCol: {
    flex: 1,
  },
  menuTitle: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  menuSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
  },
  logoutWrapper: {
    marginTop: SPACING.xs,
  },
  pressed: {
    opacity: 0.75,
  },
});
