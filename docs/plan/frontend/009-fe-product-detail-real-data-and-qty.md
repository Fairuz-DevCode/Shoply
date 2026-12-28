# FE-009 — Product Detail: Real Specs, Stock, Qty Selector & Wishlist

**Batch:** Frontend Batch 2 (Home, Catalog, Product Detail & Cart)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [003-be-product-stock-and-categories.md](../backend/003-be-product-stock-and-categories.md), [003-fe-fix-cart-sync-and-price-utils.md](003-fe-fix-cart-sync-and-price-utils.md), [004-fe-reusable-ui-primitives-and-a11y.md](004-fe-reusable-ui-primitives-and-a11y.md)  
**Referensi Audit:** [better-interface-report.md](../../audit/better-interface-report.md) (Findings #1, #4, #7, #12, #13)

---

## 1. Masalah yang Diselesaikan
- `ProductDetailScreen.tsx:167-178,139` menampilkan spesifikasi palsu (`TrailTop Official / Max 150 KG / Pipa Baja`) dan teks dummy `10RB+ Terjual` pada SEMUA produk (termasuk headphone/sepatu).
- Tombol icon-only di header (`ProductDetailScreen.tsx:83,90,94`) tidak memiliki `accessibilityLabel` & `accessibilityRole="button"`.
- Badge diskon `ProductDetailScreen.tsx:319` memakai `#EE4D2D` di atas `#FFE600` (**2.89:1**).
- Belum ada selector kuantitas tervalidasi stok dan loading/error state yang baik.

## 2. Ruang Lingkup Perubahan
1. **Hapus Data Palsu:** Hapus seluruh hardcode `TrailTop Official / Max 150 KG / Pipa Baja` dan `10RB+ Terjual`.
2. **Tampilkan Data Nyata dari API:**
   - Render kategori, stok tersedia (`Stok: X` atau badge `Stok Habis`), rating produk, deskripsi, dan daftar `specs` dinamis dari `GET /api/products/{id}` (sembunyikan bagian spesifikasi jika `specs` kosong).
3. **Selector Kuantitas & Aksi:**
   - Tambah selector qty (`-` / angka `tabular-nums` / `+`) dengan tombol ≥ `44x44px`, dibatasi `1 .. product.stock`.
   - Hubungkan tombol wishlist ke `WishlistContext` (`/api/wishlist/toggle`) dan tombol `"Tambah ke Keranjang"` ke `CartContext` dengan feedback `Toast`.
4. **Header Aksesibel & Loading/Error State:**
   - Gunakan `AppHeader` / tombol ikon dengan `accessibilityLabel` & hit target ≥ `44x44px`.
   - Tampilkan loading indicator saat fetch dan `EmptyState` dengan tombol `Coba Lagi` jika gagal memuat produk.

## 3. Acceptance Criteria
- Setiap produk menampilkan spesifikasi dan stok aktual dari database (tidak ada lagi `TrailTop`).
- Selector qty tidak dapat melebihi stok dan menonaktifkan tambah ke keranjang jika stok 0.
- Seluruh tombol header memiliki `accessibilityLabel` dan kontras badge lolos WCAG AA.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit`
- Uji buka beberapa produk berbeda kategori (`Outdoor`, `Electronics`, `Fashion`) dan pastikan spesifikasi berbeda sesuai DB.
