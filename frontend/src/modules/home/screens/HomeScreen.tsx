import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import { SearchHeader } from '../components/SearchHeader';
import { HeroBanner } from '../components/HeroBanner';
import { CategoryChips } from '../components/CategoryChips';
import { ProductCard } from '../components/ProductCard';
import { MOCK_PRODUCTS } from '../data/mockHomeData';
import { EmptyState } from '../../../shared/components';
import { apiFetch } from '../../../shared/services/api';
import { normalizeProducts } from '../../../shared/utils/product';
import { Product } from '../../../types';
import { COLORS, SPACING, TOUCH_TARGET, TYPOGRAPHY } from '../../../shared/theme/colors';
import { useResponsiveLayout } from '../../../shared/hooks/useResponsiveLayout';

export const HomeScreen = () => {
  const router = useRouter();
  const { numColumns, maxContentWidth } = useResponsiveLayout();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [products, setProducts] = useState<Product[]>(MOCK_PRODUCTS);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchProducts = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMessage(null);
      const res = await apiFetch<any>('/products');
      if (res && Array.isArray(res.data)) {
        setProducts(normalizeProducts(res.data));
      }
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'Gagal memuat produk. Menampilkan data tersimpan.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const availableCategories = useMemo(() => {
    const names = products
      .map((p) => p.category?.trim())
      .filter((c): c is string => Boolean(c));
    return Array.from(new Set(names));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchesSearch =
        !normalizedQuery ||
        product.name.toLowerCase().includes(normalizedQuery) ||
        product.category.toLowerCase().includes(normalizedQuery);

      const matchesCategory =
        selectedCategory.toLowerCase() === 'all' ||
        product.category.toLowerCase() === selectedCategory.toLowerCase();

      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  const hasActiveFilter =
    searchQuery.trim().length > 0 || selectedCategory.toLowerCase() !== 'all';

  const handleResetFilter = () => {
    setSearchQuery('');
    setSelectedCategory('all');
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <CategoryChips
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        categories={availableCategories.length > 0 ? availableCategories : undefined}
      />

      <HeroBanner onPressBanner={() => router.push('/(tabs)/catalog')} />

      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleRow}>
          <View style={styles.titleIndicator} />
          <Text style={styles.sectionTitleText} accessibilityRole="header">
            Rekomendasi
          </Text>
        </View>

        <Pressable
          onPress={() => router.push('/(tabs)/catalog')}
          accessibilityRole="button"
          accessibilityLabel="Lihat semua produk di katalog"
          style={({ pressed }) => [styles.seeAllBtn, pressed && styles.pressed]}
        >
          <Text style={styles.seeAllText}>Lihat Semua</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
        </Pressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="light" />

      <SearchHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onCartPress={() => router.push('/cart')}
      />

      {loading && products.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Memuat produk...</Text>
        </View>
      ) : (
        <FlatList
          key={`home-grid-${numColumns}`}
          data={filteredProducts}
          keyExtractor={(item) => item.id.toString()}
          numColumns={numColumns}
          columnWrapperStyle={styles.columnWrapper}
          ListHeaderComponent={renderHeader}
          contentContainerStyle={[
            styles.listContent,
            { maxWidth: maxContentWidth, width: '100%', alignSelf: 'center' },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void fetchProducts(true)}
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
                description="Coba ubah kata kunci pencarian atau pilih kategori lain."
                actionLabel="Reset Filter"
                onAction={handleResetFilter}
              />
            ) : (
              <EmptyState
                icon="cloud-offline-outline"
                title="Belum ada produk"
                description={
                  errorMessage || 'Produk sedang tidak tersedia saat ini.'
                }
                actionLabel="Coba Lagi"
                onAction={() => void fetchProducts()}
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
  headerContainer: {
    marginBottom: SPACING.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  titleIndicator: {
    width: 4,
    height: 18,
    backgroundColor: COLORS.primary,
    borderRadius: 2,
    marginRight: SPACING.sm,
  },
  sectionTitleText: {
    ...TYPOGRAPHY.subtitle,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: 0.3,
  },
  seeAllBtn: {
    minHeight: TOUCH_TARGET.minSize,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: SPACING.sm,
  },
  seeAllText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.primary,
    fontWeight: '600',
    marginRight: 2,
  },
  pressed: {
    opacity: 0.75,
  },
  columnWrapper: {
    justifyContent: 'flex-start',
    paddingHorizontal: 6,
  },
  gridItem: {
    paddingHorizontal: SPACING.xs,
  },
  listContent: {
    paddingBottom: 30,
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
    fontWeight: '500',
  },
});
