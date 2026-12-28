import { Product } from '../../types';

const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=800&auto=format&fit=crop';

export function normalizeProduct(raw: any): Product {
  const rawOldPrice = raw?.oldPrice ?? raw?.old_price;
  const parsedOldPrice =
    rawOldPrice !== null && rawOldPrice !== undefined && Number(rawOldPrice) > 0
      ? Number(rawOldPrice)
      : undefined;

  return {
    id: String(raw?.id ?? ''),
    name: String(raw?.name ?? 'Produk'),
    category: String(raw?.category ?? 'Umum'),
    price: Number(raw?.price ?? 0),
    oldPrice: parsedOldPrice,
    rating: Number(raw?.rating ?? 0),
    reviewsCount: Number(raw?.reviewsCount ?? raw?.reviews_count ?? 0),
    imageUrl: raw?.imageUrl || raw?.image_url || FALLBACK_PRODUCT_IMAGE,
    badge: raw?.badge ?? undefined,
    description: String(raw?.description ?? ''),
    isPopular: Boolean(raw?.isPopular ?? raw?.is_popular ?? false),
    stock:
      raw?.stock !== null && raw?.stock !== undefined
        ? Number(raw.stock)
        : undefined,
    specs: raw?.specs ?? undefined,
  };
}

export function normalizeProducts(list: unknown): Product[] {
  return Array.isArray(list) ? list.map(normalizeProduct) : [];
}
