# BE-009 — Production DB Compatibility (PostgreSQL/MySQL), CORS & Auth Rate Limiting

**Batch:** Backend Batch 2 (Standard E-Commerce Features & Quality Gate)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [001-be-security-routes-and-envelope.md](001-be-security-routes-and-envelope.md)

---

## 1. Masalah yang Diselesaikan
- Backend saat ini hanya diuji di SQLite lokal dan belum diverifikasi kompatibilitasnya untuk PostgreSQL/MySQL di Railway.
- Konfigurasi CORS belum disiapkan untuk domain produksi Vercel.
- Endpoint autentikasi (`POST /api/auth/login` dan `POST /api/auth/register`) belum memiliki rate limiting.

## 2. Ruang Lingkup Perubahan
1. **Kompatibilitas PostgreSQL/MySQL:**
   - Audit seluruh migrasi dan query (hindari syntax khusus SQLite seperti operator/fungsi non-portabel; pastikan pencarian case-insensitive kompatibel di SQLite & PostgreSQL).
   - Pastikan `DatabaseSeeder` dan `ProductSeeder` bersifat **idempotent** di PostgreSQL/MySQL (gunakan `firstOrCreate`/`updateOrCreate` agar aman dijalankan berulang kali tanpa duplikasi data).
   - Perbarui `backend/.env.example` dengan contoh variabel `DB_*` (`DB_CONNECTION=pgsql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`), `CORS_ALLOWED_ORIGINS`, dan `FEATURE_*` (tanpa nilai rahasia).
2. **CORS Production Hardening:**
   - Konfigurasi `backend/config/cors.php` agar membaca daftar origin dari env `CORS_ALLOWED_ORIGINS` (mendukung localhost dev & domain Vercel production) dengan header `Authorization` dan `Content-Type` diizinkan.
3. **Rate Limiting Auth:**
   - Terapkan `throttle` pada `POST /api/auth/login` dan `POST /api/auth/register` (misalnya `throttle:10,1` per IP/email) dengan response `429 Too Many Requests` dalam format envelope standar.

## 3. Acceptance Criteria
- Seluruh migrasi dan seeder (`DatabaseSeeder`/`ProductSeeder`) berjalan bersih dan idempotent di PostgreSQL/MySQL tanpa syntax khusus SQLite.
- `backend/.env.example` mencantumkan `CORS_ALLOWED_ORIGINS`, `DB_*`, dan `FEATURE_*` tanpa nilai rahasia.
- Preflight request (`OPTIONS`) dari origin yang terdaftar di `CORS_ALLOWED_ORIGINS` berhasil; origin tak dikenal ditolak.
- Request berulang ke `/api/auth/login` melebihi batas mengembalikan `429`.

## 4. Verifikasi
- `cd backend && php artisan migrate:fresh --seed`
- Uji preflight CORS dan rate limit pada `/api/auth/login`.
