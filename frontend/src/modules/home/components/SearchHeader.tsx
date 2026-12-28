import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '../../../shared/context/CartContext';
import { useWishlist } from '../../../shared/context/WishlistContext';
import { useRouter } from 'expo-router';
import {
  BORDER_RADIUS,
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';

interface SearchHeaderProps {
  searchQuery: string;
  onSearchChange: (text: string) => void;
  onCartPress?: () => void;
  onWishlistPress?: () => void;
  placeholder?: string;
}

export const SearchHeader: React.FC<SearchHeaderProps> = ({
  searchQuery,
  onSearchChange,
  onCartPress,
  onWishlistPress,
  placeholder = 'Cari produk di Shoply...',
}) => {
  const router = useRouter();
  const { totalItemsCount } = useCart();
  const { wishlistIds } = useWishlist();
  const handleWishlist = onWishlistPress || (() => router.push('/wishlist' as any));

  return (
    <View style={styles.header}>
      <View style={styles.searchRow}>
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={20} color={COLORS.primary} />
          <TextInput
            style={styles.searchInput}
            placeholder={placeholder}
            placeholderTextColor={COLORS.placeholder}
            value={searchQuery}
            onChangeText={onSearchChange}
            accessibilityLabel="Cari produk"
            returnKeyType="search"
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => onSearchChange('')}
              accessibilityRole="button"
              accessibilityLabel="Hapus pencarian"
              style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
            >
              <Ionicons name="close-circle" size={20} color={COLORS.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <Pressable
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          onPress={handleWishlist}
          accessibilityRole="button"
          accessibilityLabel={
            wishlistIds.length > 0
              ? `Buka wishlist, ${wishlistIds.length} produk disimpan`
              : 'Buka wishlist'
          }
        >
          <Ionicons name="heart-outline" size={23} color={COLORS.textLight} />
          {wishlistIds.length > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {wishlistIds.length > 99 ? '99+' : wishlistIds.length}
              </Text>
            </View>
          ) : null}
        </Pressable>

        {onCartPress ? (
          <Pressable
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            onPress={onCartPress}
            accessibilityRole="button"
            accessibilityLabel={
              totalItemsCount > 0
                ? `Buka keranjang belanja, ${totalItemsCount} item`
                : 'Buka keranjang belanja'
            }
          >
            <Ionicons name="cart-outline" size={24} color={COLORS.textLight} />
            {totalItemsCount > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {totalItemsCount > 99 ? '99+' : totalItemsCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm + 4,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.sm,
    paddingLeft: SPACING.sm + 4,
    paddingRight: SPACING.xs,
    minHeight: TOUCH_TARGET.minSize,
  },
  searchInput: {
    flex: 1,
    ...TYPOGRAPHY.input,
    color: COLORS.textPrimary,
    marginLeft: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  clearBtn: {
    minWidth: TOUCH_TARGET.minSize,
    minHeight: TOUCH_TARGET.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButton: {
    minWidth: TOUCH_TARGET.minSize,
    minHeight: TOUCH_TARGET.minSize,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderRadius: BORDER_RADIUS.full,
  },
  pressed: {
    opacity: 0.78,
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: COLORS.discountBadgeBg,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.discountBadgeText,
    textAlign: 'center',
    ...TYPOGRAPHY.tabularNums,
  },
});
