# FE-010 — Cart Screen UI Polish, Safe Delete (Undo) & Checkout Navigation

**Batch:** Frontend Batch 2 (Home, Catalog, Product Detail & Cart)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [003-fe-fix-cart-sync-and-price-utils.md](003-fe-fix-cart-sync-and-price-utils.md), [004-fe-reusable-ui-primitives-and-a11y.md](004-fe-reusable-ui-primitives-and-a11y.md)  
**Referensi Audit:** [better-interface-report.md](../../audit/better-interface-report.md) (Findings #1, #2, #3, #10, #12)

---

## 1. Masalah yang Diselesaikan
- `CartScreen.tsx:46-75` meng-hardcode checkout (`"Alamat pengiriman default"`, `'transfer'`, ongkir `12000`) dan menyimpan order ke `orderStorage.ts` (`localStorage`) sekaligus ke backend, menyebabkan duplikasi order.
- `CartScreen.tsx:54` menampilkan branding `Toko Resmi Shopee`.
- `CartScreen.tsx:115` langsung menghapus item keranjang permanen tanpa konfirmasi atau Undo.
- Tombol stepper kuantitas `CartScreen.tsx:313-320` berukuran `24x24px` (di bawah `44x44px`) dan tombol icon-only (`CartScreen.tsx:115,127,136,154`) tidak punya `accessibilityLabel`.

## 2. Ruang Lingkup Perubahan
1. **Hapus `orderStorage.ts` & Hardcode Checkout:**
   - Hapus `orderStorage.ts` dan seluruh logika penyimpanan order lokal dari `CartScreen`.
   - Ganti label `Toko Resmi Shopee` menjadi **Shoply Official** (atau nama toko Shoply yang konsisten).
   - Arahkan tombol CTA `"Lanjut ke Checkout"` menuju halaman baru `/checkout` ([011-fe-checkout-screen.md](011-fe-checkout-screen.md)).
2. **Aksi Hapus Aman (Konfirmasi / Undo):**
   - Saat tombol hapus item ditekan, tampilkan konfirmasi verb-first (mis. `"Hapus dari Keranjang"` / `"Batal"`) atau hapus dengan `Toast` yang menyediakan tombol `"Urungkan"` (Undo).
3. **Perbaiki Hit Target & Aksesibilitas:**
   - Perbesar tombol stepper `-` / `+` dan tombol hapus ke target sentuh ≥ `44x44px` dengan `accessibilityRole="button"` dan `accessibilityLabel` (mis. `"Kurangi jumlah <produk>"`, `"Tambah jumlah <produk>"`, `"Hapus <produk> dari keranjang"`).
   - Gunakan `formatRupiah()` + `tabular-nums` pada harga item dan subtotal.
   - Tampilkan `EmptyState` dengan CTA `"Mulai Belanja"` saat keranjang kosong.

## 3. Acceptance Criteria
- `orderStorage.ts` dihapus dan tidak lagi diimpor di mana pun.
- Menghapus item keranjang tidak lagi terjadi diam-diam tanpa konfirmasi/undo.
- Stepper qty ≥ `44x44px`, tervalidasi terhadap stok, dan tombol Checkout menavigasi ke halaman Checkout.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit`
- Uji ubah qty, hapus item (konfirmasi/undo), dan navigasi ke Checkout.
