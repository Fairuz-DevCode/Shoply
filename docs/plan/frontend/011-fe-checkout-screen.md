# FE-011 — Dedicated Checkout Screen (`checkout.tsx`)

**Batch:** Frontend Batch 3 (Checkout, Orders, Profile, Wishlist & Web Polish)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [004-be-order-transaction-and-lifecycle.md](../backend/004-be-order-transaction-and-lifecycle.md), [005-be-payment-consistency-and-ship-flow.md](../backend/005-be-payment-consistency-and-ship-flow.md), [006-be-user-profile-and-addresses.md](../backend/006-be-user-profile-and-addresses.md), [010-fe-cart-screen-ui-and-validation.md](010-fe-cart-screen-ui-and-validation.md)

---

## 1. Masalah yang Diselesaikan
- Aplikasi belum memiliki halaman Checkout; sebelumnya `CartScreen` langsung menembak order dengan alamat hardcode `"Alamat pengiriman default"`, metode bayar `'transfer'`, dan ongkir hardcode `12000`.

## 2. Ruang Lingkup Perubahan
Buat halaman baru `frontend/src/app/checkout.tsx` (beserta screen/komponen di `frontend/src/modules/checkout/`):
1. **Alamat Pengiriman:**
   - Muat alamat tersimpan dari `GET /api/addresses` dan pilih otomatis alamat `is_default`.
   - Sediakan opsi memilih alamat lain atau mengisi alamat baru langsung jika user belum memiliki alamat.
2. **Metode Pembayaran:**
   - Pilihan radio aksesibel (`accessibilityRole="radio"`, `accessibilityState={{ checked }}`) untuk `Transfer Bank`, `E-Wallet`, dan `COD` (menghormati feature flags dari `GET /api/config` bila tersedia).
3. **Catatan Pesanan & Ringkasan Biaya:**
   - Input catatan opsional (`InputField` `fontSize: 16`).
   - Tampilkan ringkasan item keranjang, subtotal, ongkir standar dari konfigurasi server (`/api/config`), dan total akhir dengan `formatRupiah()` + `tabular-nums`.
4. **Proses Order & Pembayaran:**
   - Tombol `"Buat Pesanan & Bayar"` (atau `"Buat Pesanan"` untuk COD) memanggil `POST /api/orders`, lalu memproses `POST /api/payments/orders/{id}` jika non-COD.
   - Setelah sukses, refresh `CartContext` (keranjang kosong) dan arahkan user ke detail pesanan atau halaman Pesanan.

## 3. Acceptance Criteria
- User dapat memilih/mengisi alamat, memilih metode pembayaran, menambah catatan, dan melihat ringkasan biaya akurat sebelum membuat order.
- Tidak ada lagi hardcode `"Alamat pengiriman default"` atau ongkir dari client yang bisa dimanipulasi.
- Error stok/jaringan ditampilkan jelas tanpa kehilangan input user.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit`
- Uji alur end-to-end: Cart -> Checkout -> Buat Pesanan -> Bayar -> muncul di Orders.
