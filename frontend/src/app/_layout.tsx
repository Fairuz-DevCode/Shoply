import React from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../shared/context/AuthContext';
import { CartProvider } from '../shared/context/CartContext';
import { WishlistProvider } from '../shared/context/WishlistContext';
import { ToastProvider } from '../shared/components/Toast';
import { useReducedMotion } from '../shared/hooks/useReducedMotion';

export default function RootLayout() {
  const reducedMotion = useReducedMotion();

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
