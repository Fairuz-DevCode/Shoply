import React from 'react';
import { HomeScreen } from '../../modules/home/screens/HomeScreen';
import { AdminDashboardScreen } from '../../modules/admin/screens/AdminDashboardScreen';
import { useAuth } from '../../shared/context/AuthContext';

export default function HomeRoute() {
  const { user } = useAuth();
  if (user?.role?.toLowerCase() === 'admin') {
    return <AdminDashboardScreen />;
  }
  return <HomeScreen />;
}
