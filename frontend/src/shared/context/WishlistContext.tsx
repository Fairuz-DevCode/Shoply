import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Product } from '../../types';
import { apiFetch } from '../services/api';
import { useAuth } from './AuthContext';

export interface ActionResult {
  success: boolean;
  message?: string;
}

interface WishlistContextType {
  wishlistIds: string[];
  wishlistProducts: Product[];
  isLoading: boolean;
  lastError: string | null;
  refreshWishlist: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<ActionResult>;
  isWishlisted: (productId: string) => boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1506521782023-6058fda68c83?q=80&w=500&auto=format&fit=crop';

const extractWishlistIds = (payload: any): string[] => {
  const list = payload?.data?.items ?? payload?.data ?? payload?.items ?? payload;
  if (!Array.isArray(list)) return [];
  return list
    .map((entry: any) => {
      if (typeof entry === 'string' || typeof entry === 'number') {
        return String(entry);
      }
      if (entry?.product_id !== undefined) return String(entry.product_id);
      if (entry?.product?.id !== undefined) return String(entry.product.id);
      if (entry?.id !== undefined) return String(entry.id);
      return '';
    })
    .filter(Boolean);
};

const extractWishlistProducts = (payload: any): Product[] => {
  const list = payload?.data?.items ?? payload?.data ?? payload?.items ?? payload;
  if (!Array.isArray(list)) return [];
  return list
    .map((entry: any): Product | null => {
      const prod = entry?.product ?? (entry?.name ? entry : null);
      if (!prod || !prod.id) return null;
      return {
        id: String(prod.id),
        name: prod.name || 'Produk',
        category: prod.category || 'Umum',
        price: Number(prod.price || 0),
        oldPrice:
          prod.oldPrice || prod.old_price ? Number(prod.oldPrice || prod.old_price) : undefined,
        rating: Number(prod.rating || 4.8),
        reviewsCount: Number(prod.reviewsCount || prod.reviews_count || 0),
        imageUrl: prod.imageUrl || prod.image_url || FALLBACK_PRODUCT_IMAGE,
        badge: prod.badge,
        description: prod.description || '',
        isPopular: Boolean(prod.is_popular ?? prod.isPopular),
        stock: typeof prod.stock === 'number' ? prod.stock : undefined,
      };
    })
    .filter((p): p is Product => p !== null);
};

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = useAuth();
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const refreshWishlist = useCallback(async () => {
    if (!token) {
      setWishlistIds([]);
      setWishlistProducts([]);
      return;
    }

    try {
      setIsLoading(true);
      setLastError(null);
      const res = await apiFetch<any>('/wishlist', { method: 'GET' }, token);
      setWishlistIds(extractWishlistIds(res));
      setWishlistProducts(extractWishlistProducts(res));
    } catch (err: any) {
      setLastError(err?.message || 'Gagal memuat daftar favorit.');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      void refreshWishlist();
    } else {
      setWishlistIds([]);
      setWishlistProducts([]);
      setLastError(null);
    }
  }, [token, refreshWishlist]);

  const toggleWishlist = useCallback(
    async (productId: string): Promise<ActionResult> => {
      const normalizedId = String(productId);
      const previousIds = wishlistIds;
      const previousProducts = wishlistProducts;
      const alreadyWishlisted = previousIds.includes(normalizedId);

      // Optimistic update
      setWishlistIds(
        alreadyWishlisted
          ? previousIds.filter((id) => id !== normalizedId)
          : [...previousIds, normalizedId]
      );
      if (alreadyWishlisted) {
        setWishlistProducts(previousProducts.filter((p) => String(p.id) !== normalizedId));
      }
      setLastError(null);

      if (!token) {
        return { success: true };
      }

      try {
        const res = await apiFetch<any>(
          '/wishlist/toggle',
          {
            method: 'POST',
            body: JSON.stringify({ product_id: normalizedId }),
          },
          token
        );

        const synced = extractWishlistIds(res);
        if (synced.length > 0 || Array.isArray(res?.data) || Array.isArray(res?.data?.items)) {
          setWishlistIds(synced);
          const syncedProducts = extractWishlistProducts(res);
          if (syncedProducts.length > 0 || synced.length === 0) {
            setWishlistProducts(syncedProducts);
          }
        }
        return { success: true };
      } catch (err: any) {
        // Automatic rollback on failure
        setWishlistIds(previousIds);
        setWishlistProducts(previousProducts);
        const message = err?.message || 'Gagal memperbarui daftar favorit.';
        setLastError(message);
        return { success: false, message };
      }
    },
    [token, wishlistIds, wishlistProducts]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(String(productId)),
    [wishlistIds]
  );

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistProducts,
        isLoading,
        lastError,
        refreshWishlist,
        toggleWishlist,
        isWishlisted,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
};
