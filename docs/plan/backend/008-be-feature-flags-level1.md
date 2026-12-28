# BE-008 — Feature Flags Level 1 (`GET /api/config`)

**Batch:** Backend Batch 2 (Standard E-Commerce Features & Quality Gate)  
**Status:** `Pending`  
**Prioritas:** `MEDIUM`  
**Dependensi:** [001-be-security-routes-and-envelope.md](001-be-security-routes-and-envelope.md)

---

## 1. Masalah yang Diselesaikan
- Backend belum memiliki mekanisme Feature Flag Level 1 (`GET /api/config`) untuk mengontrol fitur yang aktif di client tanpa redeploy.

## 2. Ruang Lingkup Perubahan
1. **File Konfigurasi `backend/config/features.php`:**
   - Definisikan flag boolean berbasis environment variable (dengan nilai default aman), misalnya: `wishlist`, `cod_payment`, `ewallet_payment`, `promo_banner`.
2. **Helper `featureEnabled(string $key, bool $default = false): bool`:**
   - Sediakan helper/service terpusat yang membaca `config("features.{$key}", $default)`.
3. **Endpoint Publik `GET /api/config`:**
   - Mengembalikan daftar feature flags aktif dan konfigurasi publik non-sensitif (misalnya `shipping_fee_standard`, `currency: "IDR"`) dalam JSON envelope standar.
   - Pastikan **tidak ada** secret, token, atau kredensial yang terekspos di response.

## 3. Acceptance Criteria
- `GET /api/config` dapat diakses publik (`200 OK`) dan mengembalikan map `features` boolean.
- Mengubah nilai env `FEATURE_*` langsung tercermin di `featureEnabled()` dan response `GET /api/config`.

## 4. Verifikasi
- Uji `GET /api/config` dan pastikan struktur payload sesuai envelope standar tanpa data sensitif.
