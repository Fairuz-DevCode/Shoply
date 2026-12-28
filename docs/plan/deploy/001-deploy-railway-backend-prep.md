# DEPLOY-001 — Persiapan Railway Backend (`railway.json`, `.env.example`, Healthcheck & Proxy)

**Batch:** Deploy & Release (`001–003`)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [BE-008](../backend/008-be-feature-flags-level1.md), [BE-009](../backend/009-be-production-db-and-cors-hardening.md), [BE-010](../backend/010-be-feature-test-suite.md)

---

## 1. Masalah yang Diselesaikan
- `backend/railway.json` saat ini hanya menjalankan `php artisan migrate --force` tanpa optimasi cache produksi (`config:cache`, `route:cache`) dan tanpa seeding awal yang idempotent ketika database produksi baru masih kosong.
- `backend/.env.example` belum mendokumentasikan variabel penting untuk deployment produksi (`CORS_ALLOWED_ORIGINS`, konfigurasi `DB_*` PostgreSQL/MySQL, serta `FEATURE_*` untuk Feature Flag Level 1).
- Konfigurasi reverse proxy (`trustProxies`) dan endpoint healthcheck `/up` perlu diverifikasi agar HTTPS/rate-limiting di belakang proxy Railway bekerja akurat.

## 2. Ruang Lingkup Perubahan
1. **Perbarui `backend/railway.json`:**
   - Sesuaikan `deploy.startCommand` agar menjalankan migrasi, seeding awal secara idempotent (hanya saat DB baru/kosong atau menggunakan seeder idempotent tanpa duplikasi data), cache konfigurasi & route (`php artisan config:cache && php artisan route:cache`), lalu menjalankan server di `0.0.0.0:${PORT:-8000}`.
   - Pertahankan `healthcheckPath: "/up"` dan `restartPolicyType: "ON_FAILURE"`.
2. **Lengkapi `backend/.env.example` (Tanpa Nilai Rahasia):**
   - Tambahkan contoh variabel `DB_*` untuk PostgreSQL/MySQL (`DB_CONNECTION=pgsql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`).
   - Tambahkan `CORS_ALLOWED_ORIGINS` (contoh localhost dev & placeholder domain Vercel).
   - Tambahkan variabel Feature Flag Level 1 (`FEATURE_*` sesuai `config/features.php`).
3. **Verifikasi Healthcheck `/up` & `trustProxies`:**
   - Pastikan route healthcheck bawaan Laravel `/up` merespons `200 OK` tanpa memerlukan autentikasi.
   - Verifikasi konfigurasi `trustProxies` di `backend/bootstrap/app.php` (mis. `at: '*'`) agar IP client asli (untuk rate limiting) dan skema HTTPS terbaca benar di balik proxy Railway.

## 3. Acceptance Criteria
- `backend/railway.json` memuat `startCommand` dengan `migrate --force`, idempotent seed awal, `config:cache`, `route:cache`, serta `healthcheckPath: "/up"`.
- Menjalankan perintah startup lebih dari sekali pada database yang sama tidak menduplikasi produk/user/kategori.
- `backend/.env.example` lengkap dengan `CORS_ALLOWED_ORIGINS`, `DB_*` (PostgreSQL/MySQL), dan `FEATURE_*` tanpa menyimpan rahasia/token asli.
- `GET /up` mengembalikan HTTP `200` dan `trustProxies` terkonfigurasi untuk reverse proxy Railway.

## 4. Verifikasi
- `cd backend && php artisan migrate --force && php artisan db:seed --force && php artisan config:cache && php artisan route:cache`
- Jalankan ulang `php artisan db:seed --force` untuk memastikan tidak ada error duplikasi data.
- `curl -i http://localhost:8000/up` menghasilkan status `200 OK`.
