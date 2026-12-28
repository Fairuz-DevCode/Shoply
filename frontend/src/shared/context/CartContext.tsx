import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CartItem, Product } from '../../types';
import { apiFetch } from '../services/api';
import { useAuth } from './AuthContext';
import { ActionResult, useWishlist } from './WishlistContext';

interface CartContextType {
  cartItems: CartItem[];
  isLoading: boolean;
  lastError: string | null;
  clearError: () => void;
  addToCart: (product: Product, quantity?: number) => Promise<ActionResult>;
  removeFromCart: (productId: string) => Promise<ActionResult>;
  updateQuantity: (productId: string, quantity: number) => Promise<ActionResult>;
  clearCart: () => Promise<ActionResult>;
  refreshCart: () => Promise<void>;
  totalAmount: number;
  totalItemsCount: number;
  wishlistIds: string[];
  toggleWishlist: (productId: string) => Promise<ActionResult>;
  isWishlisted: (productId: string) => boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1506521782023-6058fda68c83?q=80&w=500&auto=format&fit=crop';

const mapBackendItems = (backendItems: any[]): CartItem[] => {
  return backendItems.map((item: any) => {
    const prod = item.product || {};
    const numericPrice = Number(prod.price || 0);
    return {
      cartItemId: item.id !== undefined ? String(item.id) : undefined,
      quantity: Number(item.quantity || 1),
      product: {
        id: String(prod.id || item.product_id),
        name: prod.name || 'Produk',
        category: prod.category || 'Umum',
        price: numericPrice,
        oldPrice:
          prod.oldPrice || prod.old_price ? Number(prod.oldPrice || prod.old_price) : undefined,
        imageUrl: prod.imageUrl || prod.image_url || FALLBACK_PRODUCT_IMAGE,
        rating: Number(prod.rating || 4.8),
        reviewsCount: Number(prod.reviewsCount || prod.reviews_count || 100),
        badge: prod.badge,
        description: prod.description || '',
        isPopular: !!prod.is_popular,
      },
    };
  });
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token } = useAuth();
  const { wishlistIds, toggleWishlist, isWishlisted } = useWishlist();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [lastError, setLastError] = useState<string | null>(null);

  const clearError = useCallback(() => setLastError(null), []);

  const refreshCart = useCallback(async () => {
    if (!token) {
      setCartItems([]);
      return;
    }
    try {
      setIsLoading(true);
      setLastError(null);
      const res = await apiFetch<any>('/cart', { method: 'GET' }, token);
      const items = res?.data?.items ?? res?.items;
      if (Array.isArray(items)) {
        setCartItems(mapBackendItems(items));
      }
    } catch (err: any) {
      setLastError(err?.message || 'Gagal memuat keranjang.');
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      void refreshCart();
    } else {
      setCartItems([]);
      setLastError(null);
    }
  }, [token, refreshCart]);

  const addToCart = async (product: Product, quantity: number = 1): Promise<ActionResult> => {
    const qtyToAdd = Math.max(1, quantity);
    const previousItems = cartItems;
    setLastError(null);

    // Optimistic update
    setCartItems((prev) => {
      const existing = prev.find((item) => String(item.product.id) === String(product.id));
      if (existing) {
        return prev.map((item) =>
          String(item.product.id) === String(product.id)
            ? { ...item, quantity: item.quantity + qtyToAdd }
            : item
        );
      }
      return [...prev, { product, quantity: qtyToAdd }];
    });

    if (!token) {
      return { success: true };
    }

    try {
      const res = await apiFetch<any>(
        '/cart/items',
        {
          method: 'POST',
          body: JSON.stringify({
            product_id: product.id,
            quantity: qtyToAdd,
          }),
        },
        token
      );

      const items = res?.data?.items ?? res?.items;
      if (Array.isArray(items)) {
        setCartItems(mapBackendItems(items));
      }
      return { success: true };
    } catch (err: any) {
      // Automatic rollback on failure
      setCartItems(previousItems);
      const message = err?.message || 'Gagal menambahkan produk ke keranjang.';
      setLastError(message);
      return { success: false, message };
    }
  };

  const removeFromCart = async (productId: string): Promise<ActionResult> => {
    const previousItems = cartItems;
    const targetItem = previousItems.find(
      (item) => String(item.product.id) === String(productId) || item.cartItemId === String(productId)
    );
    setLastError(null);

    // Optimistic update
    setCartItems((prev) =>
      prev.filter(
        (item) => String(item.product.id) !== String(productId) && item.cartItemId !== String(productId)
      )
    );

    if (!token) {
      return { success: true };
    }

    const cartItemId = targetItem?.cartItemId;
    if (!cartItemId) {
      // Sync with server if cartItemId wasn't hydrated yet
      await refreshCart();
      return { success: true };
    }

    try {
      const res = await apiFetch<any>(`/cart/items/${cartItemId}`, { method: 'DELETE' }, token);
      const items = res?.data?.items ?? res?.items;
      if (Array.isArray(items)) {
        setCartItems(mapBackendItems(items));
      }
      return { success: true };
    } catch (err: any) {
      // Automatic rollback on failure
      setCartItems(previousItems);
      const message = err?.message || 'Gagal menghapus produk dari keranjang.';
      setLastError(message);
      return { success: false, message };
    }
  };

  const updateQuantity = async (productId: string, quantity: number): Promise<ActionResult> => {
    if (quantity <= 0) {
      return removeFromCart(productId);
    }

    const previousItems = cartItems;
    const targetItem = previousItems.find(
      (item) => String(item.product.id) === String(productId) || item.cartItemId === String(productId)
    );
    setLastError(null);

    // Optimistic update
    setCartItems((prev) =>
      prev.map((item) =>
        String(item.product.id) === String(productId) || item.cartItemId === String(productId)
          ? { ...item, quantity }
          : item
      )
    );

    if (!token) {
      return { success: true };
    }

    const cartItemId = targetItem?.cartItemId;
    if (!cartItemId) {
      await refreshCart();
      return { success: true };
    }

    try {
      const res = await apiFetch<any>(
        `/cart/items/${cartItemId}`,
        {
          method: 'PUT',
          body: JSON.stringify({ quantity }),
        },
        token
      );
      const items = res?.data?.items ?? res?.items;
      if (Array.isArray(items)) {
        setCartItems(mapBackendItems(items));
      }
      return { success: true };
    } catch (err: any) {
      // Automatic rollback on failure (e.g. 422 insufficient stock)
      setCartItems(previousItems);
      const message = err?.message || 'Gagal memperbarui jumlah produk.';
      setLastError(message);
      return { success: false, message };
    }
  };

  const clearCart = async (): Promise<ActionResult> => {
    const previousItems = cartItems;
    setLastError(null);
    setCartItems([]);

    if (!token) {
      return { success: true };
    }

    try {
      await apiFetch('/cart', { method: 'DELETE' }, token);
      return { success: true };
    } catch (err: any) {
      setCartItems(previousItems);
      const message = err?.message || 'Gagal mengosongkan keranjang.';
      setLastError(message);
      return { success: false, message };
    }
  };

  const totalAmount = cartItems.reduce((sum, item) => {
    const price = Number(item.product.price) || 0;
    return sum + price * item.quantity;
  }, 0);

  const totalItemsCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        isLoading,
        lastError,
        clearError,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        refreshCart,
        totalAmount,
        totalItemsCount,
        wishlistIds,
        toggleWishlist,
        isWishlisted,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
