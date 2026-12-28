import React from 'react';
import { StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../shared/context/AuthContext';
import { COLORS } from '../../shared/theme/colors';

export default function TabsLayout() {
  const { user } = useAuth();
  const isAdmin = user?.role?.toLowerCase() === 'admin';

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: '#757575',
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.labelStyle,
        tabBarIcon: ({ focused, color }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'home';

          if (route.name === 'index') {
            iconName = isAdmin
              ? focused
                ? 'stats-chart'
                : 'stats-chart-outline'
              : focused
                ? 'home'
                : 'home-outline';
          } else if (route.name === 'catalog') {
            iconName = isAdmin
              ? focused
                ? 'cube'
                : 'cube-outline'
              : focused
                ? 'grid'
                : 'grid-outline';
          } else if (route.name === 'admin-orders') {
            iconName = focused ? 'receipt' : 'receipt-outline';
          } else if (route.name === 'profile') {
            iconName = isAdmin
              ? focused
                ? 'shield-checkmark'
                : 'shield-checkmark-outline'
              : focused
                ? 'person'
                : 'person-outline';
          }

          return (
            <Ionicons
              name={iconName}
              size={22}
              color={typeof color === 'string' ? color : undefined}
            />
          );
        },
      })}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: isAdmin ? 'Dashboard' : 'Beranda',
        }}
      />
      <Tabs.Screen
        name="catalog"
        options={{
          title: isAdmin ? 'Produk' : 'Katalog',
        }}
      />
      <Tabs.Screen
        name="admin-orders"
        options={{
          title: 'Pesanan',
          href: isAdmin ? '/(tabs)/admin-orders' : null,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: isAdmin ? 'Admin' : 'Saya',
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    height: 56,
    paddingBottom: 6,
    paddingTop: 4,
    elevation: 8,
  },
  labelStyle: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: -2,
  },
  badgeStyle: {
    backgroundColor: COLORS.error,
    color: COLORS.textLight,
    fontSize: 10,
    fontWeight: '700',
  },
});
