import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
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
import { useAuth } from '../../../shared/context/AuthContext';
import { apiFetch } from '../../../shared/services/api';
import {
  AppHeader,
  Button,
  EmptyState,
  InputField,
  StatusBadge,
  useToast,
} from '../../../shared/components';
import { formatRupiah } from '../../../shared/utils/currency';
import { normalizeProducts } from '../../../shared/utils/product';
import { confirmAction } from '../../orders/utils/orderHelpers';
import { Product } from '../../../types';
import {
  BORDER_RADIUS,
  COLORS,
  SPACING,
  TOUCH_TARGET,
  TYPOGRAPHY,
} from '../../../shared/theme/colors';

const DEFAULT_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=800&auto=format&fit=crop';

export const AdminProductsScreen = () => {
  const { token } = useAuth();
  const { showToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Add / Edit form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Outdoor');
  const [price, setPrice] = useState('');
  const [oldPrice, setOldPrice] = useState('');
  const [stock, setStock] = useState('10');
  const [badge, setBadge] = useState('');
  const [imageUrl, setImageUrl] = useState(DEFAULT_PRODUCT_IMAGE);
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadProducts = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const res = await apiFetch<any>('/products');
      if (res && Array.isArray(res.data)) {
        setProducts(normalizeProducts(res.data));
      }
    } catch {
      showToast({ message: 'Gagal memuat daftar produk.', variant: 'error' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('Outdoor');
    setPrice('');
    setOldPrice('');
    setStock('10');
    setBadge('');
    setImageUrl(DEFAULT_PRODUCT_IMAGE);
    setDescription('');
    setFormError(null);
    setShowForm(false);
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setCategory(product.category);
    setPrice(String(product.price));
    setOldPrice(product.oldPrice ? String(product.oldPrice) : '');
    setStock(String(product.stock ?? 0));
    setBadge(product.badge || '');
    setImageUrl(product.imageUrl || DEFAULT_PRODUCT_IMAGE);
    setDescription(product.description || '');
    setFormError(null);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!token) return;
    const parsedPrice = Number(price);
    const parsedStock = Number(stock);
    if (!name.trim() || !category.trim() || Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      setFormError('Nama produk, kategori, dan harga (> 0) wajib diisi.');
      return;
    }
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      setFormError('Stok harus berupa angka 0 atau lebih.');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        category: category.trim(),
        price: parsedPrice,
        old_price: oldPrice.trim() ? Number(oldPrice) : null,
        stock: Math.floor(parsedStock),
        badge: badge.trim() || null,
        image_url: imageUrl.trim() || DEFAULT_PRODUCT_IMAGE,
        description: description.trim() || null,
      };

      if (editingId) {
        await apiFetch(
          `/products/${editingId}`,
          { method: 'PUT', body: JSON.stringify(payload) },
          token
        );
        showToast({ message: 'Produk berhasil diperbarui.', variant: 'success' });
      } else {
        await apiFetch(
          '/products',
          { method: 'POST', body: JSON.stringify(payload) },
          token
        );
        showToast({ message: 'Produk baru berhasil ditambahkan.', variant: 'success' });
      }
      resetForm();
      await loadProducts(true);
    } catch (err: any) {
      const msg = err?.message || 'Gagal menyimpan produk.';
      setFormError(msg);
      showToast({ message: msg, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleAdjustStock = async (product: Product, delta: number) => {
    if (!token) return;
    const nextStock = Math.max(0, (product.stock ?? 0) + delta);
    setBusyId(product.id);
    try {
      await apiFetch(
        `/products/${product.id}`,
        { method: 'PATCH', body: JSON.stringify({ stock: nextStock }) },
        token
      );
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock: nextStock } : p))
      );
    } catch (err: any) {
      showToast({ message: err?.message || 'Gagal memperbarui stok.', variant: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (product: Product) => {
    confirmAction(
      'Hapus Produk',
      `Produk "${product.name}" akan dihapus permanen dari katalog.`,
      'Hapus Produk',
      async () => {
        if (!token) return;
        setBusyId(product.id);
        try {
          await apiFetch(`/products/${product.id}`, { method: 'DELETE' }, token);
          showToast({ message: 'Produk berhasil dihapus.', variant: 'default' });
          await loadProducts(true);
        } catch (err: any) {
          showToast({
            message: err?.message || 'Produk tidak bisa dihapus karena masih terhubung dengan pesanan.',
            variant: 'error',
          });
        } finally {
          setBusyId(null);
        }
      },
      true
    );
  };

  const renderProduct = ({ item }: { item: Product }) => {
    const currentStock = item.stock ?? 0;
    const isBusy = busyId === item.id;
    const stockVariant =
      currentStock <= 0 ? 'error' : currentStock <= 15 ? 'warning' : 'success';

    return (
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Image source={{ uri: item.imageUrl }} style={styles.thumb} resizeMode="cover" />
          <View style={styles.infoCol}>
            <Text style={styles.productName} numberOfLines={2}>
              {item.name}
            </Text>
            <Text style={styles.categoryText}>{item.category}</Text>
            <View style={styles.priceRow}>
              <Text style={styles.priceText}>{formatRupiah(item.price)}</Text>
              {item.oldPrice && item.oldPrice > item.price ? (
                <Text style={styles.oldPriceText}>{formatRupiah(item.oldPrice)}</Text>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.stockRow}>
          <StatusBadge
            label={currentStock <= 0 ? 'Stok Habis' : `Stok: ${currentStock}`}
            variant={stockVariant}
          />
          <View style={styles.stockStepper}>
            <Pressable
              onPress={() => void handleAdjustStock(item, -1)}
              disabled={isBusy || currentStock <= 0}
              accessibilityRole="button"
              accessibilityLabel={`Kurangi stok ${item.name}`}
              style={({ pressed }) => [
                styles.stepBtn,
                (isBusy || currentStock <= 0) && styles.stepBtnDisabled,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="remove" size={18} color={COLORS.textPrimary} />
            </Pressable>
            <Text style={styles.stepVal}>{currentStock}</Text>
            <Pressable
              onPress={() => void handleAdjustStock(item, 1)}
              disabled={isBusy}
              accessibilityRole="button"
              accessibilityLabel={`Tambah stok ${item.name}`}
              style={({ pressed }) => [
                styles.stepBtn,
                isBusy && styles.stepBtnDisabled,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="add" size={18} color={COLORS.textPrimary} />
            </Pressable>
          </View>
        </View>

        <View style={styles.cardActions}>
          <View style={styles.actionHalf}>
            <Button
              title="Ubah"
              variant="outline"
              leftIcon="create-outline"
              fullWidth
              disabled={isBusy}
              onPress={() => openEditForm(item)}
            />
          </View>
          <View style={styles.actionHalf}>
            <Button
              title="Hapus"
              variant="danger"
              leftIcon="trash-outline"
              fullWidth
              disabled={isBusy}
              onPress={() => handleDelete(item)}
            />
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar style="light" />
      <AppHeader
        title="Kelola Produk"
        rightActions={[
          {
            icon: showForm ? 'close-outline' : 'add-outline',
            accessibilityLabel: showForm ? 'Tutup form produk' : 'Tambah produk baru',
            onPress: () => (showForm ? resetForm() : openAddForm()),
          },
        ]}
      />

      <View style={styles.bodyContainer}>
        {showForm ? (
          <KeyboardAvoidingView
            style={styles.flex}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              contentContainerStyle={styles.formScroll}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.card}>
                <Text style={styles.formTitle} accessibilityRole="header">
                  {editingId ? 'Ubah Produk' : 'Tambah Produk Baru'}
                </Text>
                <InputField
                  label="Nama Produk"
                  placeholder="Contoh: Tas Carrier 45L"
                  value={name}
                  onChangeText={setName}
                />
                <InputField
                  label="Kategori"
                  placeholder="Outdoor / Electronics / Fashion"
                  value={category}
                  onChangeText={setCategory}
                />
                <View style={styles.rowInputs}>
                  <View style={styles.flex}>
                    <InputField
                      label="Harga (Rp)"
                      placeholder="150000"
                      value={price}
                      onChangeText={setPrice}
                      keyboardType="number-pad"
                    />
                  </View>
                  <View style={styles.flex}>
                    <InputField
                      label="Harga Coret (opsional)"
                      placeholder="250000"
                      value={oldPrice}
                      onChangeText={setOldPrice}
                      keyboardType="number-pad"
                    />
                  </View>
                </View>
                <View style={styles.rowInputs}>
                  <View style={styles.flex}>
                    <InputField
                      label="Stok"
                      placeholder="20"
                      value={stock}
                      onChangeText={setStock}
                      keyboardType="number-pad"
                    />
                  </View>
                  <View style={styles.flex}>
                    <InputField
                      label="Badge (opsional)"
                      placeholder="BESTSELLER"
                      value={badge}
                      onChangeText={setBadge}
                    />
                  </View>
                </View>
                <InputField
                  label="URL Gambar"
                  placeholder="https://images.unsplash.com/..."
                  value={imageUrl}
                  onChangeText={setImageUrl}
                  autoCapitalize="none"
                />
                <InputField
                  label="Deskripsi"
                  placeholder="Deskripsi singkat produk..."
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  numberOfLines={3}
                />

                {formError ? (
                  <Text style={styles.errorText} accessibilityRole="alert">
                    {formError}
                  </Text>
                ) : null}

                <View style={styles.cardActions}>
                  <View style={styles.actionHalf}>
                    <Button title="Batal" variant="outline" fullWidth onPress={resetForm} />
                  </View>
                  <View style={styles.actionHalf}>
                    <Button
                      title="Simpan"
                      variant="primary"
                      fullWidth
                      loading={saving}
                      disabled={saving}
                      onPress={() => void handleSave()}
                    />
                  </View>
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        ) : (
          <>
            <View style={styles.searchWrap}>
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Cari nama produk atau kategori..."
                  placeholderTextColor={COLORS.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  returnKeyType="search"
                />
                {searchQuery.length > 0 ? (
                  <Pressable
                    onPress={() => setSearchQuery('')}
                    accessibilityRole="button"
                    accessibilityLabel="Hapus pencarian"
                    style={styles.clearBtn}
                  >
                    <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
                  </Pressable>
                ) : null}
              </View>
            </View>

            {loading && products.length === 0 ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Memuat produk...</Text>
              </View>
            ) : (
              <FlatList
                data={filteredProducts}
                keyExtractor={(item) => item.id}
                renderItem={renderProduct}
                contentContainerStyle={[
                  styles.listContent,
                  filteredProducts.length === 0 && styles.emptyListContent,
                ]}
                showsVerticalScrollIndicator={false}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={() => void loadProducts(true)}
                    colors={[COLORS.primary]}
                    tintColor={COLORS.primary}
                  />
                }
                ListEmptyComponent={
                  <EmptyState
                    icon="cube-outline"
                    title="Belum Ada Produk"
                    description="Tambahkan produk pertama untuk mulai berjualan."
                    actionLabel="Tambah Produk"
                    onAction={openAddForm}
                  />
                }
              />
            )}
          </>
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
  searchWrap: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceVariant,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.sm + 4,
    minHeight: TOUCH_TARGET.minSize,
    gap: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    ...TYPOGRAPHY.input,
    color: COLORS.textPrimary,
    paddingVertical: SPACING.xs,
  },
  clearBtn: {
    minWidth: TOUCH_TARGET.minSize - 8,
    minHeight: TOUCH_TARGET.minSize - 8,
    alignItems: 'center',
    justifyContent: 'center',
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
  formScroll: {
    padding: SPACING.md,
    paddingBottom: SPACING.xl,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  formTitle: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.error,
    fontWeight: '600',
    marginBottom: SPACING.sm,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 4,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  cardTop: {
    flexDirection: 'row',
    gap: SPACING.sm + 4,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.background,
  },
  infoCol: {
    flex: 1,
    minWidth: 0,
  },
  productName: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  categoryText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  priceText: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.primary,
    fontWeight: '800',
    ...TYPOGRAPHY.tabularNums,
  },
  oldPriceText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    textDecorationLine: 'line-through',
    ...TYPOGRAPHY.tabularNums,
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm + 4,
    paddingTop: SPACING.sm + 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  stockStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.sm,
    overflow: 'hidden',
  },
  stepBtn: {
    minWidth: 38,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceVariant,
  },
  stepBtnDisabled: {
    opacity: 0.4,
  },
  stepVal: {
    minWidth: 36,
    textAlign: 'center',
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '700',
    color: COLORS.textPrimary,
    ...TYPOGRAPHY.tabularNums,
  },
  cardActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  actionHalf: {
    flex: 1,
    minWidth: 0,
  },
  pressed: {
    opacity: 0.75,
  },
});
