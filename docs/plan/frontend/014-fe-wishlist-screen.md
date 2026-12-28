# FE-014 — Wishlist Screen (`wishlist.tsx`)

**Batch:** Frontend Batch 3 (Checkout, Orders, Profile, Wishlist & Web Polish)  
**Status:** `Pending`  
**Prioritas:** `MEDIUM`  
**Dependensi:** [007-be-wishlist-persistence.md](../backend/007-be-wishlist-persistence.md), [003-fe-fix-cart-sync-and-price-utils.md](003-fe-fix-cart-sync-and-price-utils.md), [008-fe-product-card-ui-polish.md](008-fe-product-card-ui-polish.md)

---

## 1. Masalah yang Diselesaikan
- Belum ada layar khusus untuk melihat dan mengelola produk yang disimpan di Wishlist.

## 2. Ruang Lingkup Perubahan
Buat halaman baru `frontend/src/app/wishlist.tsx` (dapat diakses dari Profil dan ikon hati di Header):
1. **Daftar Produk Wishlist:**
   - Ambil data dari `WishlistContext` (`GET /api/wishlist`) dengan pull-to-refresh dan loading state.
   - Render produk menggunakan kartu konsisten (`formatRupiah()`, `tabular-nums`, indikator stok habis).
2. **Aksi Cepat:**
   - Tombol `"Pindah ke Keranjang"` (tambah ke `CartContext` jika stok > 0 + tampilkan `Toast`).
   - Tombol hapus dari wishlist (`POST /api/wishlist/toggle`) dengan `accessibilityLabel` dan hit target ≥ `44x44px`.
3. **Empty State:**
   - Jika wishlist kosong, tampilkan `EmptyState` dengan CTA `"Jelajahi Produk"` menuju Katalog.

## 3. Acceptance Criteria
- Layar `wishlist.tsx` menampilkan produk favorit persisten dari backend.
- User dapat memindahkan produk ke keranjang atau menghapusnya dari wishlist dengan feedback jelas.
- Empty state memiliki tombol aksi lanjutan menuju Katalog.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit`
- Uji toggle wishlist dari Home/Detail -> cek di `wishlist.tsx` -> pindahkan ke keranjang -> hapus dari wishlist.
