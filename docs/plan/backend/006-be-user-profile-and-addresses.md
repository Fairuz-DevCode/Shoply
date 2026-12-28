# BE-006 — User Profile Update & Shipping Address CRUD

**Batch:** Backend Batch 2 (Standard E-Commerce Features & Quality Gate)  
**Status:** `Pending`  
**Prioritas:** `MEDIUM`  
**Dependensi:** [001-be-security-routes-and-envelope.md](001-be-security-routes-and-envelope.md)

---

## 1. Masalah yang Diselesaikan
- Belum ada endpoint untuk memperbarui profil user (`PUT /api/auth/me`).
- Belum ada penyimpanan alamat pengiriman di database (`/api/addresses`), sehingga sebelumnya alamat di-hardcode di frontend (`"Alamat pengiriman default"`).

## 2. Ruang Lingkup Perubahan
1. **Endpoint `PUT /api/auth/me`:**
   - Validasi `name`, `phone` (opsional), dan `email` (unique kecuali user saat ini).
   - Kembalikan data user terbaru menggunakan format envelope standar.
2. **Migrasi & Model `user_addresses`:**
   - Kolom: `id`, `user_id` (FK cascade), `label` (mis. Rumah/Kantor), `recipient_name`, `phone`, `address_line`, `city`, `postal_code`, `is_default` (boolean, default `false`), timestamps.
3. **CRUD `/api/addresses` (`auth:sanctum`):**
   - `GET /api/addresses` — Daftar alamat milik user (urutkan `is_default` desc).
   - `POST /api/addresses` — Tambah alamat; jika `is_default` true (atau ini alamat pertama), set alamat lain milik user menjadi `is_default = false` dalam transaksi.
   - `PUT /api/addresses/{id}` — Ubah alamat milik user sendiri (anti-IDOR: scope ke `auth()->id()`).
   - `DELETE /api/addresses/{id}` — Hapus alamat milik user sendiri; jika yang dihapus adalah default, promosikan alamat tersisa terbaru sebagai default.

## 3. Acceptance Criteria
- User dapat memperbarui profil via `PUT /api/auth/me`.
- User dapat menambah, melihat, mengubah, dan menghapus alamat pengirimannya sendiri.
- User A tidak dapat mengubah atau menghapus alamat milik User B (`404`).
- Selalu maksimal satu alamat `is_default = true` per user.

## 4. Verifikasi
- Uji `PUT /api/auth/me` dan seluruh operasi CRUD `/api/addresses` termasuk perpindahan `is_default`.
