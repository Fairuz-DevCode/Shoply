# FE-007 — Catalog Screen: Bahasa Indonesia, Search, Sort & Empty State

**Batch:** Frontend Batch 2 (Home, Catalog, Product Detail & Cart)  
**Status:** `Pending`  
**Prioritas:** `MEDIUM`  
**Dependensi:** [003-be-product-stock-and-categories.md](../backend/003-be-product-stock-and-categories.md), [006-fe-home-and-categories-fix.md](006-fe-home-and-categories-fix.md)  
**Referensi Audit:** [better-interface-report.md](../../audit/better-interface-report.md) (Findings #6, #10, #11)

---

## 1. Masalah yang Diselesaikan
- `CatalogScreen.tsx:39-40` masih mencampur bahasa Inggris (`Product Catalog`, `Discover our complete inventory`) di tengah UI Bahasa Indonesia.
- Belum ada fitur sorting produk (`Terbaru`, `Termurah`, `Termahal`, `Rating`), pull-to-refresh yang konsisten, maupun empty state dengan tombol reset filter.

## 2. Ruang Lingkup Perubahan
1. **Lokalisasi Penuh Bahasa Indonesia:** Ubah seluruh judul, subjudul, placeholder, dan label di `CatalogScreen` ke Bahasa Indonesia konsisten (mis. `"Katalog Produk"`, `"Temukan produk pilihan Shoply"`).
2. **Search, Filter Kategori & Sorting:**
   - Integrasikan `CategoryChips` dinamis (termasuk `Semua`) dan input pencarian `fontSize: 16`.
   - Tambah kontrol sorting (`Terbaru`, `Termurah`, `Termahal`, `Rating`) yang terhubung ke parameter `sort` pada `GET /api/products`.
3. **Pull-to-Refresh, Loading & Empty State:**
   - Dukung pull-to-refresh untuk memuat ulang produk.
   - Tampilkan `EmptyState` dengan tombol `Reset Filter` saat pencarian/filter tidak menemukan hasil, dan tombol `Coba Lagi` saat terjadi error jaringan.

## 3. Acceptance Criteria
- 100% copy di `CatalogScreen` berbahasa Indonesia.
- Search, filter kategori, dan 4 opsi sort bekerja akurat dan dapat di-reset dengan 1 klik.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit`
- Uji kombinasi search + filter kategori + sort + reset filter.
