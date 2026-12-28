# BE-001 — Security Routes, Role Admin & Standard JSON Envelope

**Batch:** Backend Batch 1 (Security, Core Fixes & Schema)  
**Status:** `Pending`  
**Prioritas:** `CRITICAL / SECURITY`  
**Referensi:** [PRD.md](../../PRD.md) · [plan/README.md](../README.md)

---

## 1. Masalah yang Diselesaikan
- `backend/routes/api.php:85` mendeklarasikan `Route::apiResource('products', ProductController::class);` di luar middleware `auth:sanctum`, sehingga siapa pun tanpa token bisa memanggil `POST/PUT/PATCH/DELETE /api/products`.
- Route di dalam `auth:sanctum` (`backend/routes/api.php:45-50`) tidak mengecek role admin; tabel `users` belum memiliki kolom `role`, dan `AuthController::formatUser()` (`AuthController.php:96`) meng-hardcode `'role' => 'Customer'`.
- Format response JSON tidak konsisten antar controller (`AuthController`, `ProductController`/`CartController`, `OrderController`/`PaymentController`).

## 2. Ruang Lingkup Perubahan
1. **Migrasi Role User:** Tambah kolom `role` (`string`, default `'customer'`, nilai valid: `customer`, `admin`) pada tabel `users`, perbarui model `User` (`$fillable` / helper `isAdmin()`), dan perbarui `AuthController::formatUser()` agar membaca `$user->role` asli.
2. **Middleware `admin`:** Buat middleware `EnsureUserIsAdmin` (alias `admin`) yang mengembalikan `403 Forbidden` dalam format envelope standar jika user bukan `admin`.
3. **Hardening `backend/routes/api.php`:**
   - Hapus `Route::apiResource('products', ProductController::class)` dari blok publik.
   - Ekspos hanya `GET /api/products` dan `GET /api/products/{id}` di blok publik.
   - Lindungi `POST/PUT/PATCH/DELETE /api/products` dengan `auth:sanctum` + `admin`.
4. **Standarisasi JSON Envelope:** Pastikan seluruh controller (`AuthController`, `ProductController`, `CartController`, `OrderController`, `PaymentController`) mengembalikan format seragam:
   - Sukses: `{ "success": true, "message": "...", "data": ... }`
   - Error: `{ "success": false, "message": "...", "errors": ... }`

## 3. Acceptance Criteria
- Request `POST/PUT/PATCH/DELETE /api/products` tanpa token mengembalikan `401`.
- Request `POST/PUT/PATCH/DELETE /api/products` dengan token `customer` mengembalikan `403`.
- Request `POST/PUT/PATCH/DELETE /api/products` dengan token `admin` berhasil (`200`/`201`).
- Seluruh endpoint mengembalikan struktur JSON envelope yang konsisten.
- `AuthController::formatUser()` mengembalikan role aktual dari database.

## 4. Verifikasi
- `cd backend && php -l routes/api.php && php artisan migrate:fresh --seed`
- Uji manual/otomatis status `401`, `403`, dan `200/201` pada endpoint produk.
