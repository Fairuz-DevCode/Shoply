# BE-005 — Payment Transaction Consistency & Order Ship Flow

**Batch:** Backend Batch 1 (Security, Core Fixes & Schema)  
**Status:** `Pending`  
**Prioritas:** `MEDIUM`  
**Dependensi:** [004-be-order-transaction-and-lifecycle.md](004-be-order-transaction-and-lifecycle.md)

---

## 1. Masalah yang Diselesaikan
- `PaymentController::pay()` (`PaymentController.php:70-74`) memiliki inkonsistensi: komentar menyebut pindah ke `dikirim`, kode mengeset `status => Order::STATUS_DIKEMAS`, tetapi mengisi `shipped_at => $paidAt`.
- Proses pembayaran belum dibungkus `DB::transaction()`.
- Belum ada endpoint untuk memindahkan status order dari `dikemas` ke `dikirim`.

## 2. Ruang Lingkup Perubahan
1. **Perbaiki `PaymentController::pay()`:**
   - Bungkus seluruh proses pembayaran dalam `DB::transaction()`.
   - Pastikan hanya order dengan status `pending_payment` milik user yang dapat dibayar (tolak status lain dengan `422`).
   - Set `status => Order::STATUS_DIKEMAS` dan `paid_at => now()`; **hapus** pengisian `shipped_at` prematur pada tahap pembayaran.
2. **Tambah Endpoint `POST /api/orders/{id}/ship`:**
   - Lindungi dengan `auth:sanctum` + middleware `admin` (atau simulasi pengiriman terotorisasi).
   - Validasi status order saat ini wajib `dikemas` (tolak selain itu dengan `422`).
   - Ubah status ke `dikirim` dan isi `shipped_at => now()` dalam `DB::transaction()`.

## 3. Acceptance Criteria
- Setelah `POST /api/payments/orders/{id}`, status order menjadi `dikemas`, `paid_at` terisi, dan `shipped_at` tetap `null`.
- Membayar ulang order yang sudah dibayar/dibatalkan ditolak dengan `422`.
- `POST /api/orders/{id}/ship` (oleh admin) mengubah status `dikemas -> dikirim` dan mengisi `shipped_at`.
- Setelah status `dikirim`, user dapat memanggil `POST /api/orders/{id}/complete` hingga status `selesai`.

## 4. Verifikasi
- Uji alur lengkap lifecycle order: `pending_payment` -> `pay` (`dikemas`) -> `ship` (`dikirim`) -> `complete` (`selesai`).
