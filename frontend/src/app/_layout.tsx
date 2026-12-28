import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../shared/context/AuthContext';
import { CartProvider } from '../shared/context/CartContext';
import { WishlistProvider } from '../shared/context/WishlistContext';
import { ToastProvider } from '../shared/components/Toast';
import { useReducedMotion } from '../shared/hooks/useReducedMotion';

export default function RootLayout() {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const styleId = 'shoply-web-a11y-styles';
    if (document.getElementById(styleId)) return;

    const styleEl = document.createElement('style');
    styleEl.id = styleId;
    styleEl.textContent = `
      *:focus-visible {
        outline: 2px solid #C83216 !important;
        outline-offset: 2px !important;
      }
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after {
          animation-duration: 0.01ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: 0.01ms !important;
          scroll-behavior: auto !important;
        }
      }
    `;
    document.head.appendChild(styleEl);
  }, []);

  return (
    <SafeAreaProvider>
      <ToastProvider>
        <AuthProvider>
          <WishlistProvider>
            <CartProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  animation: reducedMotion ? 'none' : 'fade',
                }}
              >
                <Stack.Screen name="index" options={{ headerShown: false }} />
                <Stack.Screen name="(auth)" options={{ headerShown: false }} />
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="product/[id]" options={{ headerShown: false }} />
                <Stack.Screen name="cart" options={{ headerShown: false }} />
                <Stack.Screen name="checkout" options={{ headerShown: false }} />
                <Stack.Screen name="orders" options={{ headerShown: false }} />
                <Stack.Screen name="orders/[id]" options={{ headerShown: false }} />
                <Stack.Screen name="settings" options={{ headerShown: false }} />
                <Stack.Screen name="wishlist" options={{ headerShown: false }} />
              </Stack>
            </CartProvider>
          </WishlistProvider>
        </AuthProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}
