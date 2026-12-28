# FE-003 — Fix Cart Sync (`cart_item_id`), Wishlist Sync & Price Formatter

**Batch:** Frontend Batch 1 (Foundation, Branding, Tokens & Auth)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [002-be-fix-cart-idor-and-validation.md](../backend/002-be-fix-cart-idor-and-validation.md), [007-be-wishlist-persistence.md](../backend/007-be-wishlist-persistence.md), [002-fe-persistent-auth-and-api-client.md](002-fe-persistent-auth-and-api-client.md)

---

## 1. Masalah yang Diselesaikan
- `CartContext.tsx:128,155,196` mengirim `productId` ke `/cart/items/{itemId}` (mengandalkan bug `orWhere` di backend) dan tidak melakukan rollback state jika request gagal.
- Hack harga `rawPrice < 1000 ? rawPrice * 1000 : rawPrice` tersebar di 4 file (`CartContext`, `ProductCard`, `ProductDetailScreen`, `CartScreen`).
- Wishlist masih berupa state lokal hardcode (`['1', '4']`).

## 2. Ruang Lingkup Perubahan
1. **Single Price Formatter (`formatRupiah`):**
   - Buat utilitas tunggal `formatRupiah(amount: number)` di `frontend/src/shared/utils/currency.ts`.
   - Hapus seluruh hack `rawPrice < 1000 ? rawPrice * 1000 : rawPrice` di `CartContext`, `ProductCard`, `ProductDetailScreen`, dan `CartScreen`.
2. **Perbaiki `CartContext`:**
   - Simpan `cartItemId` (`id` dari item keranjang backend) pada setiap item cart.
   - `updateQuantity` dan `removeFromCart` wajib memanggil `/api/cart/items/{cartItemId}`.
   - Terapkan optimistic update dengan **rollback otomatis** + feedback error jika request gagal (mis. stok tidak mencukupi `422`).
3. **Sinkronisasi Wishlist ke Backend:**
   - Buat/perbarui `WishlistContext` agar memuat data dari `GET /api/wishlist` saat login dan memanggil `POST /api/wishlist/toggle` saat tombol favorit ditekan (dengan rollback jika gagal).

## 3. Acceptance Criteria
- Tidak ada lagi hack `* 1000` di seluruh codebase frontend.
- Perubahan qty dan hapus item cart menggunakan `cart_item_id` yang benar dan otomatis rollback bila API gagal.
- Wishlist tersinkronisasi penuh dengan `/api/wishlist` dan persisten setelah refresh.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit`
- Uji tambah/ubah/hapus cart dan toggle wishlist terhadap backend API.
