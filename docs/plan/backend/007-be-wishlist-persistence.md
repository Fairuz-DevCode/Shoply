# BE-007 — Persistent Wishlist API

**Batch:** Backend Batch 2 (Standard E-Commerce Features & Quality Gate)  
**Status:** `Pending`  
**Prioritas:** `MEDIUM`  
**Dependensi:** [001-be-security-routes-and-envelope.md](001-be-security-routes-and-envelope.md), [003-be-product-stock-and-categories.md](003-be-product-stock-and-categories.md)

---

## 1. Masalah yang Diselesaikan
- Wishlist sebelumnya hanya disimpan di state lokal frontend (`['1', '4']`) dan hilang saat aplikasi di-refresh atau berpindah perangkat.

## 2. Ruang Lingkup Perubahan
1. **Migrasi & Model `wishlists`:**
   - Kolom: `id`, `user_id` (FK cascade), `product_id` (FK cascade), timestamps.
   - Unique index gabungan pada `(user_id, product_id)`.
2. **Endpoint Wishlist (`auth:sanctum`):**
   - `GET /api/wishlist` — Mengembalikan daftar produk favorit milik user (menggunakan `ProductResource`).
   - `POST /api/wishlist/toggle` — Menerima `product_id` (validasi `exists:products,id`); jika belum ada maka tambahkan (`wishlisted: true`), jika sudah ada maka hapus (`wishlisted: false`).

## 3. Acceptance Criteria
- `POST /api/wishlist/toggle` bersifat idempotent untuk toggle tambah/hapus tanpa duplikasi baris.
- `GET /api/wishlist` hanya mengembalikan produk milik user yang sedang login.
- Menghapus produk dari database otomatis membersihkan entri wishlist terkait (cascade).

## 4. Verifikasi
- Uji toggle tambah, cek `GET /api/wishlist`, lalu toggle hapus dan pastikan produk hilang dari daftar.
