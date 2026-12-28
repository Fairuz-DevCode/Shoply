import React from 'react';
import { CatalogScreen } from '../../modules/catalog/screens/CatalogScreen';
import { AdminProductsScreen } from '../../modules/admin/screens/AdminProductsScreen';
import { useAuth } from '../../shared/context/AuthContext';

export default function CatalogRoute() {
  const { user } = useAuth();
  if (user?.role?.toLowerCase() === 'admin') {
    return <AdminProductsScreen />;
  }
  return <CatalogScreen />;
}
