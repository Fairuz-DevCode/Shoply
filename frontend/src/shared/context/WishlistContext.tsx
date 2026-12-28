import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../services/api';
import { useAuth } from './AuthContext';

export interface ActionResult {
  success: boolean;
  message?: string;
}

interface WishlistContextType {
  wishlistIds: string[];
  isLoading: boolean;
  lastError: string | null;
  refreshWishlist: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<ActionResult>;
  isWishlisted: (productId: string) => boolean;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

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

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = useAuth();
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const refreshWishlist = useCallback(async () => {
    if (!token) {
      setWishlistIds([]);
      return;
    }

    try {
      setIsLoading(true);
      setLastError(null);
      const res = await apiFetch<any>('/wishlist', { method: 'GET' }, token);
      setWishlistIds(extractWishlistIds(res));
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
      setLastError(null);
    }
  }, [token, refreshWishlist]);

  const toggleWishlist = useCallback(
    async (productId: string): Promise<ActionResult> => {
      const normalizedId = String(productId);
      const previousIds = wishlistIds;
      const alreadyWishlisted = previousIds.includes(normalizedId);

      // Optimistic update
      setWishlistIds(
        alreadyWishlisted
          ? previousIds.filter((id) => id !== normalizedId)
          : [...previousIds, normalizedId]
      );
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
        }
        return { success: true };
      } catch (err: any) {
        // Automatic rollback on failure
        setWishlistIds(previousIds);
        const message = err?.message || 'Gagal memperbarui daftar favorit.';
        setLastError(message);
        return { success: false, message };
      }
    },
    [token, wishlistIds]
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(String(productId)),
    [wishlistIds]
  );

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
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
