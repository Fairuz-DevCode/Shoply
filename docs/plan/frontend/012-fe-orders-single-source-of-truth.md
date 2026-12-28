# FE-012 — Orders Single Source of Truth & Order Detail Screen (`orders/[id].tsx`)

**Batch:** Frontend Batch 3 (Checkout, Orders, Profile, Wishlist & Web Polish)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [004-be-order-transaction-and-lifecycle.md](../backend/004-be-order-transaction-and-lifecycle.md), [005-be-payment-consistency-and-ship-flow.md](../backend/005-be-payment-consistency-and-ship-flow.md), [011-fe-checkout-screen.md](011-fe-checkout-screen.md)  
**Referensi Audit:** [better-interface-report.md](../../audit/better-interface-report.md) (Findings #1, #7, #10, #11, #12, #13, #14)

---

## 1. Masalah yang Diselesaikan
- `OrdersScreen.tsx:76-144` menggabungkan data lokal (`orderStorage.ts`) dengan backend sehingga memicu duplikasi pesanan.
- `OrdersScreen.tsx:85,112` menampilkan branding `Shopee Mall Official`, dan `OrdersScreen.tsx:267-314` memiliki tombol aksi dummy (`Alert.alert`) seperti chat/koin.
- `OrdersScreen.tsx:155` memakai copy `"Apakah Anda yakin..."` dan tombol non-verb-first; `OrdersScreen.tsx:334` empty state tanpa CTA; `OrdersScreen.tsx:362,369,373` tombol ikon tanpa `accessibilityLabel`; `OrdersScreen.tsx:415` header putih tidak konsisten dengan layar lain.

## 2. Ruang Lingkup Perubahan
1. **100% Single Source of Truth (`/api/orders`):**
   - Ambil seluruh daftar pesanan langsung dari `GET /api/orders` dengan pull-to-refresh dan tab status (`Semua`, `Belum Bayar`, `Dikemas`, `Dikirim`, `Selesai`, `Dibatalkan`).
   - Hapus seluruh branding `Shopee`, koin, dan tombol chat/alert dummy.
2. **Aksi Nyata Sesuai Status:**
   - `pending_payment`: tombol `"Bayar Sekarang"` (`POST /api/payments/orders/{id}`) & `"Batalkan Pesanan"` (`POST /api/orders/{id}/cancel` dengan konfirmasi verb-first).
   - `dikemas`: tombol `"Batalkan Pesanan"` (dengan konfirmasi verb-first).
   - `dikirim`: tombol `"Pesanan Diterima"` (`POST /api/orders/{id}/complete` dengan konfirmasi verb-first).
   - `selesai` / `dibatalkan`: tombol `"Beli Lagi"` (tambahkan item ke keranjang dan arahkan ke Cart).
3. **Halaman Detail Pesanan (`frontend/src/app/orders/[id].tsx`):**
   - Tampilkan nomor pesanan, `StatusBadge`, timeline timestamp (`created_at`, `paid_at`, `shipped_at`, `completed_at`), alamat pengiriman, metode bayar, daftar item, dan rincian biaya (`tabular-nums`).
4. **UI Polish:**
   - Gunakan `AppHeader` seragam, `EmptyState` dengan CTA `"Mulai Belanja"`, dan `accessibilityLabel` pada semua tombol ikon.

## 3. Acceptance Criteria
- Tidak ada duplikasi order dan tidak ada lagi `Alert.alert` dummy atau teks `Shopee`.
- Seluruh aksi status terhubung ke endpoint backend nyata dengan konfirmasi verb-first.
- Halaman `orders/[id].tsx` menampilkan detail lengkap pesanan dari `GET /api/orders/{id}`.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit`
- Uji seluruh transisi status di UI (`Bayar`, `Batalkan`, `Pesanan Diterima`, `Beli Lagi`).
