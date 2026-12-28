import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { CategoryChips } from '../../home/components/CategoryChips';
import { ProductCard } from '../../home/components/ProductCard';
import { MOCK_PRODUCTS } from '../../home/data/mockHomeData';
import { AppHeader, EmptyState } from '../../../shared/components';
import { useCart } from '../../../shared/context/CartContext';
import { apiFetch } from '../../../shared/services/api';
import { normalizeProducts } from '../../../shared/utils/product';
import { Product } from '../../../types';
import {
  BORDER_RADIUS,
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';
import { useResponsiveLayout } from '../../../shared/hooks/useResponsiveLayout';

type SortOptionKey = 'newest' | 'price_asc' | 'price_desc' | 'rating';

const SORT_OPTIONS: Array<{ key: SortOptionKey; label: string }> = [
  { key: 'newest', label: 'Terbaru' },
  { key: 'price_asc', label: 'Termurah' },
  { key: 'price_desc', label: 'Termahal' },
  { key: 'rating', label: 'Rating' },
];

export const CatalogScreen = () => {
  const router = useRouter();
  const { totalItemsCount } = useCart();
  const { numColumns, maxContentWidth } = useResponsiveLayout();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState<SortOptionKey>('newest');
  const [products, setProducts] = useState<Product[]>(MOCK_PRODUCTS);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchProducts = useCallback(
    async (sort: SortOptionKey, isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setErrorMessage(null);
        const query = `?sort=${encodeURIComponent(sort)}`;
        const res = await apiFetch<any>(`/products${query}`);
        if (res && Array.isArray(res.data)) {
          setProducts(normalizeProducts(res.data));
        }
      } catch (err: any) {
        setErrorMessage(
          err?.message || 'Gagal memuat katalog produk. Silakan coba lagi.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchProducts(sortBy);
  }, [fetchProducts, sortBy]);

  const availableCategories = useMemo(() => {
    const names = products
      .map((p) => p.category?.trim())
      .filter((c): c is string => Boolean(c));
    return Array.from(new Set(names));
  }, [products]);

  const displayedProducts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    const filtered = products.filter((p) => {
      const matchesCategory =
        selectedCategory.toLowerCase() === 'all' ||
        p.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchesSearch =
        !normalizedQuery ||
        p.name.toLowerCase().includes(normalizedQuery) ||
        p.category.toLowerCase().includes(normalizedQuery);
      return matchesCategory && matchesSearch;
    });

    const sorted = [...filtered];
    switch (sortBy) {
      case 'price_asc':
        sorted.sort((a, b) => Number(a.price) - Number(b.price));
        break;
      case 'price_desc':
        sorted.sort((a, b) => Number(b.price) - Number(a.price));
        break;
      case 'rating':
        sorted.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
        break;
      case 'newest':
      default:
        break;
    }

    return sorted;
  }, [products, searchQuery, selectedCategory, sortBy]);

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    selectedCategory.toLowerCase() !== 'all' ||
    sortBy !== 'newest';

  const handleResetFilter = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSortBy('newest');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="light" />

      <AppHeader
        title="Katalog Produk"
        rightActions={[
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

      <View style={styles.subHeader}>
        <Text style={styles.subtitleText}>Temukan produk pilihan Shoply</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color={COLORS.primary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Cari nama atau kategori produk..."
            placeholderTextColor={COLORS.placeholder}
            value={searchQuery}
            onChangeText={setSearchQuery}
            accessibilityLabel="Cari produk di katalog"
            returnKeyType="search"
          />
          {searchQuery.length > 0 ? (
            <Pressable
              onPress={() => setSearchQuery('')}
              accessibilityRole="button"
              accessibilityLabel="Hapus kata kunci pencarian"
              style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
            >
              <Ionicons name="close-circle" size={20} color={COLORS.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <CategoryChips
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        categories={availableCategories.length > 0 ? availableCategories : undefined}
      />

      <View style={styles.sortBar}>
        <Text style={styles.sortLabel}>Urutkan:</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sortList}
        >
          {SORT_OPTIONS.map((option) => {
            const isSelected = sortBy === option.key;
            return (
              <Pressable
                key={option.key}
                onPress={() => setSortBy(option.key)}
                accessibilityRole="button"
                accessibilityLabel={`Urutkan ${option.label}`}
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.sortChip,
                  isSelected && styles.sortChipSelected,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.sortChipText,
                    isSelected && styles.sortChipTextSelected,
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading && products.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Memuat katalog produk...</Text>
        </View>
      ) : (
        <FlatList
          key={`catalog-grid-${numColumns}`}
          data={displayedProducts}
          keyExtractor={(item) => String(item.id)}
          numColumns={numColumns}
          columnWrapperStyle={styles.columnWrapper}
          contentContainerStyle={[
            styles.listContent,
            { maxWidth: maxContentWidth, width: '100%', alignSelf: 'center' },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void fetchProducts(sortBy, true)}
              colors={[COLORS.primary]}
              tintColor={COLORS.primary}
            />
          }
          renderItem={({ item }) => (
            <View style={[styles.gridItem, { width: `${100 / numColumns}%` }]}>
              <ProductCard
                product={item}
                onPress={() => router.push(`/product/${item.id}`)}
              />
            </View>
          )}
          ListEmptyComponent={
            hasActiveFilter ? (
              <EmptyState
                icon="search-outline"
                title="Produk tidak ditemukan"
                description="Tidak ada produk yang cocok dengan pencarian atau filter Anda."
                actionLabel="Reset Filter"
                onAction={handleResetFilter}
              />
            ) : (
              <EmptyState
                icon="cloud-offline-outline"
                title="Gagal memuat produk"
                description={
                  errorMessage || 'Katalog produk sedang tidak tersedia saat ini.'
                }
                actionLabel="Coba Lagi"
                onAction={() => void fetchProducts(sortBy)}
              />
            )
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
  subHeader: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm + 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  subtitleText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceVariant,
    borderWidth: 1,
    borderColor: COLORS.border,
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
  sortBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.xs + 2,
    paddingLeft: SPACING.md,
    marginBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  sortLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginRight: SPACING.sm,
  },
  sortList: {
    paddingRight: SPACING.md,
    gap: SPACING.xs + 2,
    alignItems: 'center',
  },
  sortChip: {
    minHeight: TOUCH_TARGET.minSize - 4,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.surfaceSubtle,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sortChipSelected: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  sortChipText: {
    ...TYPOGRAPHY.caption,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  sortChipTextSelected: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
  columnWrapper: {
    justifyContent: 'flex-start',
    paddingHorizontal: 6,
  },
  gridItem: {
    paddingHorizontal: SPACING.xs,
  },
  listContent: {
    paddingBottom: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: SPACING.sm,
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
});
