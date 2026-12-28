# FE-006 — Home Screen, Dynamic Categories & Clean Hero/SearchHeader

**Batch:** Frontend Batch 2 (Home, Catalog, Product Detail & Cart)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [003-be-product-stock-and-categories.md](../backend/003-be-product-stock-and-categories.md), [004-fe-reusable-ui-primitives-and-a11y.md](004-fe-reusable-ui-primitives-and-a11y.md)  
**Referensi Audit:** [better-interface-report.md](../../audit/better-interface-report.md) (Findings #1, #4, #6, #9, #10, #11, #12, #13)

---

## 1. Masalah yang Diselesaikan
- `CategoryChips.tsx:15-52` meng-hardcode ID `pulsa`, `food`, `vip`, `voucher`, `instant` tanpa chip `Semua` (`all`), sementara DB hanya punya `Outdoor`, `Electronics`, `Fashion`. Memilih chip apa pun menghilangkan semua produk tanpa cara reset.
- `HomeScreen.tsx:75-78` ("Lihat Semua") hanya `<View>` statis bukan tombol.
- `HeroBanner.tsx:67,85,140` berisi konten dummy `SPayLater`, memakai fixed `height: 126` (rawan potong teks), dan kontras badge `#EE4D2D` di atas `#FFE600` (**2.89:1**).
- `SearchHeader.tsx:37,44,53,88` memiliki tombol icon-only tanpa `accessibilityLabel` dan `TextInput` dengan `fontSize: 12`.
- `HomeScreen.tsx:119` empty state tidak menyediakan tombol `Reset Filter`.

## 2. Ruang Lingkup Perubahan
1. **Kategori Dinamis (`CategoryChips`):**
   - Ambil kategori dari `GET /api/categories` dan selalu tampilkan chip pertama `Semua` (`all`) untuk reset filter.
   - Ukuran teks chip minimal `12px–13px` dengan target sentuh nyaman (tinggi ≥ `44px`).
2. **Bersihkan `HeroBanner`:**
   - Ganti konten `SPayLater`/Shopee menjadi banner promo **Shoply** yang menavigasi ke halaman Katalog.
   - Ganti fixed `height: 126` menjadi `minHeight` agar teks tidak terpotong saat font scale membesar; perbaiki kontras badge sesuai token `colors.ts`.
3. **Perbaiki `SearchHeader`:**
   - Beri `accessibilityLabel`, `accessibilityRole="button"`, dan hit target ≥ `44x44px` pada semua tombol ikon (`SearchHeader.tsx:37,44,53`).
   - Ubah `fontSize` `TextInput` pencarian menjadi `16px`.
4. **Aktifkan "Lihat Semua" & Empty State:**
   - Ubah `HomeScreen.tsx:75-78` ("Lihat Semua") menjadi `Pressable` yang menavigasi ke tab Katalog.
   - Gunakan komponen `EmptyState` dengan tombol `Reset Filter` / `Coba Lagi`.

## 3. Acceptance Criteria
- Memilih kategori (`Outdoor`, `Electronics`, `Fashion`) menampilkan produk sesuai DB, dan memilih `Semua` mengembalikan seluruh produk.
- Tidak ada referensi `SPayLater`/`Shopee`/`pulsa`/`voucher` di Home.
- Tombol "Lihat Semua" membuka halaman Katalog; `SearchHeader` memakai input `16px` dan tombol aksesibel.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit`
- Uji filter kategori, reset ke `Semua`, pencarian, dan klik "Lihat Semua".
