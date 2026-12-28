# FE-008 — ProductCard UI Polish, Hit Targets & Stock Indicator

**Batch:** Frontend Batch 2 (Home, Catalog, Product Detail & Cart)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [003-fe-fix-cart-sync-and-price-utils.md](003-fe-fix-cart-sync-and-price-utils.md), [004-fe-reusable-ui-primitives-and-a11y.md](004-fe-reusable-ui-primitives-and-a11y.md)  
**Referensi Audit:** [better-interface-report.md](../../audit/better-interface-report.md) (Findings #1, #3, #4, #12, #13, #14)

---

## 1. Masalah yang Diselesaikan
- Tombol wishlist & add-to-cart pada `ProductCard.tsx:46,88,163-173,221-228` berukuran `28x28px` (jauh di bawah target sentuh `44x44px`) dan tidak memiliki `accessibilityLabel` & `accessibilityRole="button"`.
- Badge diskon `ProductCard.tsx:138` memakai `#EE4D2D` di atas `#FFE600` (**2.89:1**, gagal AA).
- Harga belum memakai `fontVariant: ['tabular-nums']` dan masih ada teks `8px–10px`.
- Belum menampilkan indikator saat stok produk habis (`stock === 0`).

## 2. Ruang Lingkup Perubahan
1. **Perbaiki Hit Target & Aksesibilitas:**
   - Perbesar tombol wishlist dan add-to-cart ke minimal `40–44px` (atau gunakan `hitSlop` + area visual yang jelas) dengan `accessibilityRole="button"` dan `accessibilityLabel` deskriptif (mis. `"Tambahkan <nama produk> ke keranjang"`, `"Simpan <nama produk> ke wishlist"`).
2. **Tipografi & Kontras:**
   - Gunakan `formatRupiah()` + `fontVariant: ['tabular-nums']` pada harga.
   - Ganti warna badge diskon dengan pasangan token WCAG AA dari `colors.ts` dan naikkan ukuran teks minimum ke `12px`.
3. **Indikator Stok & Feedback:**
   - Tampilkan `StatusBadge` `"Stok Habis"` dan nonaktifkan tombol tambah ke keranjang jika `product.stock <= 0`.
   - Tampilkan `Toast` singkat saat item berhasil ditambahkan ke keranjang atau wishlist.

## 3. Acceptance Criteria
- Semua tombol pada `ProductCard` memiliki `accessibilityLabel`, `accessibilityRole="button"`, dan target sentuh ≥ `40–44px`.
- Badge diskon dan seluruh teks lolos kontras WCAG 2.2 AA; tidak ada teks `8px–10px`.
- Produk dengan `stock === 0` tidak dapat ditambahkan ke keranjang.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit`
