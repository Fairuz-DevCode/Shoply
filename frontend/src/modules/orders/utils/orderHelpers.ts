import { Alert, Platform } from 'react-native';
import { StatusBadgeVariant } from '../../../shared/components';

export type OrderStatusKey =
  | 'pending_payment'
  | 'dikemas'
  | 'dikirim'
  | 'selesai'
  | 'dibatalkan';

export interface OrderItemRecord {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  status: OrderStatusKey;
  statusLabel: string;
  badgeVariant: StatusBadgeVariant;
  items: OrderItemRecord[];
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  shippingAddress: string;
  paymentMethod: string;
  customerName?: string;
  customerEmail?: string;
  notes?: string;
  createdAt?: string;
  paidAt?: string;
  shippedAt?: string;
  completedAt?: string;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=500&auto=format&fit=crop';

export const ORDER_TABS = [
  'Semua',
  'Belum Bayar',
  'Dikemas',
  'Dikirim',
  'Selesai',
  'Dibatalkan',
] as const;

export const normalizeOrderStatus = (
  rawStatus?: string,
  rawLabel?: string
): { key: OrderStatusKey; label: string; variant: StatusBadgeVariant } => {
  const s = (rawStatus || '').toLowerCase().trim();
  const l = (rawLabel || '').toLowerCase().trim();

  if (s === 'pending_payment' || s === 'pending' || s === 'unpaid' || l === 'belum bayar') {
    return { key: 'pending_payment', label: 'Belum Bayar', variant: 'pending' };
  }
  if (s === 'dikirim' || s === 'shipped' || s === 'in_transit' || l === 'dikirim') {
    return { key: 'dikirim', label: 'Dikirim', variant: 'shipped' };
  }
  if (s === 'selesai' || s === 'completed' || s === 'delivered' || l === 'selesai') {
    return { key: 'selesai', label: 'Selesai', variant: 'delivered' };
  }
  if (s === 'dibatalkan' || s === 'cancelled' || s === 'canceled' || l === 'dibatalkan') {
    return { key: 'dibatalkan', label: 'Dibatalkan', variant: 'cancelled' };
  }
  return { key: 'dikemas', label: 'Dikemas', variant: 'processing' };
};

export const mapOrderFromApi = (raw: any): OrderRecord => {
  const normalized = normalizeOrderStatus(raw?.status, raw?.status_label);
  const rawItems = Array.isArray(raw?.items) ? raw.items : [];

  const items: OrderItemRecord[] = rawItems.map((it: any, index: number) => {
    const qty = Number(it?.quantity || 1);
    const unitPrice = Number(it?.unit_price ?? it?.price ?? it?.product?.price ?? 0);
    return {
      id: String(it?.id ?? index),
      productId: String(it?.product_id ?? it?.product?.id ?? ''),
      productName: it?.product_name || it?.product?.name || 'Produk',
      productImage:
        it?.product_image || it?.product?.image_url || it?.product?.imageUrl || FALLBACK_IMAGE,
      quantity: qty,
      unitPrice,
      subtotal: Number(it?.subtotal ?? unitPrice * qty),
    };
  });

  const computedSubtotal = items.reduce((sum, it) => sum + it.subtotal, 0);
  const totalAmount = Number(raw?.total_amount ?? raw?.total ?? computedSubtotal);
  const shippingFee = Number(
    raw?.shipping_fee ?? Math.max(0, totalAmount - computedSubtotal)
  );

  return {
    id: String(raw?.id ?? ''),
    orderNumber: raw?.order_number || `ORD-${raw?.id ?? ''}`,
    status: normalized.key,
    statusLabel: normalized.label,
    badgeVariant: normalized.variant,
    items,
    subtotal: Number(raw?.subtotal ?? computedSubtotal),
    shippingFee,
    totalAmount,
    shippingAddress: raw?.shipping_address || '-',
    paymentMethod: raw?.payment_method || 'transfer',
    customerName: raw?.customer?.name || raw?.user?.name || undefined,
    customerEmail: raw?.customer?.email || raw?.user?.email || undefined,
    notes: raw?.notes || undefined,
    createdAt: raw?.created_at || undefined,
    paidAt: raw?.paid_at || raw?.payment?.paid_at || undefined,
    shippedAt: raw?.shipped_at || undefined,
    completedAt: raw?.completed_at || undefined,
  };
};

export const formatPaymentMethodLabel = (method?: string): string => {
  const m = (method || '').toLowerCase();
  if (m === 'cod') return 'Bayar di Tempat (COD)';
  if (m === 'ewallet' || m === 'e-wallet') return 'E-Wallet';
  return 'Transfer Bank';
};

export const formatOrderDate = (iso?: string): string => {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const confirmAction = (
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void,
  destructive = false
) => {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: 'Batal', style: 'cancel' },
    {
      text: confirmLabel,
      style: destructive ? 'destructive' : 'default',
      onPress: onConfirm,
    },
  ]);
};
