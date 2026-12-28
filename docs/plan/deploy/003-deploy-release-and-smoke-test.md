# DEPLOY-003 — Runbook & Checklist Rilis Produksi (Railway + Vercel + E2E Smoke Test)

**Batch:** Deploy & Release (`001–003`)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [DEPLOY-001](001-deploy-railway-backend-prep.md), [DEPLOY-002](002-deploy-vercel-frontend-prep.md)

---

## 1. Masalah yang Diselesaikan
- Dibutuhkan urutan langkah rilis produksi yang jelas dan dapat diulang agar tidak terjadi kesalahan urutan konfigurasi antara Railway (Backend API + Database) dan Vercel (Frontend Expo Web), khususnya terkait `EXPO_PUBLIC_API_URL` dan `CORS_ALLOWED_ORIGINS`.
- Perlu checklist smoke test E2E live untuk memastikan seluruh alur inti e-commerce berjalan tanpa error CORS atau regresi setelah deploy.

## 2. Ruang Lingkup & Urutan Rilis (Runbook)
1. **Langkah 1 — Deploy Backend & Database di Railway:**
   - Provision database managed (PostgreSQL/MySQL) di project Railway dan hubungkan service backend (`rootDirectory: backend`).
   - Atur environment variables di Railway (tanpa menyimpan rahasia di repo): `APP_ENV=production`, `APP_DEBUG=false`, `APP_KEY`, `APP_URL`, `DB_*` (dari database Railway), `FEATURE_*`, dan sementara `CORS_ALLOWED_ORIGINS` (akan diperbarui pada Langkah 3).
   - Deploy backend dan pastikan `GET https://<domain-backend-railway>/up` mengembalikan `200 OK` serta `GET https://<domain-backend-railway>/api/products` mengembalikan daftar produk hasil seed.
2. **Langkah 2 — Deploy Frontend di Vercel:**
   - Hubungkan repo di Vercel dengan `Root Directory: frontend`.
   - Atur Environment Variable di Vercel: `EXPO_PUBLIC_API_URL=https://<domain-backend-railway>/api` (tanpa trailing slash).
   - Trigger deployment dan catat domain produksi aktual Vercel (`https://<domain-frontend-vercel>`).
3. **Langkah 3 — Sinkronisasi CORS di Railway:**
   - Perbarui `CORS_ALLOWED_ORIGINS` di Railway agar mencantumkan domain Vercel produksi aktual (dan preview domain bila diperlukan), lalu redeploy/restart service backend agar cache konfigurasi diperbarui.
4. **Langkah 4 — Smoke Test E2E Live:**
   - Buka aplikasi di domain Vercel produksi dengan DevTools Network & Console terbuka.
   - Verifikasi seluruh skenario pada checklist di bawah berjalan sukses dengan **0 CORS error**.

## 3. Acceptance Criteria (Checklist Smoke Test E2E Live)
- [ ] `GET https://<domain-backend-railway>/up` mengembalikan `200 OK`.
- [ ] `GET https://<domain-backend-railway>/api/products` mengembalikan envelope JSON standar berisi daftar produk.
- [ ] Buka domain Vercel: Beranda & Katalog memuat kategori dan produk dari API Railway tanpa error CORS di Console/Network.
- [ ] Login / Register berhasil, dan sesi autentikasi tetap persisten setelah hard refresh halaman (`F5`).
- [ ] Tambah produk ke keranjang, ubah kuantitas, dan hapus item bekerja sinkron dengan `/api/cart`.
- [ ] Halaman Checkout dapat membuat pesanan (`POST /api/orders`) dan memproses pembayaran (`POST /api/payments/orders/{id}`).
- [ ] Halaman Pesanan (`/orders`) dan detail pesanan (`/orders/[id]`) menampilkan riwayat pesanan nyata serta dapat diakses langsung saat refresh tanpa `404`.
- [ ] Console & Network tab menunjukkan **0 CORS error** dan **0 unhandled 5xx error**.

## 4. Verifikasi
- Catat hasil checklist smoke test E2E di atas pada log rilis / PR deployment.
- Pastikan tidak ada file `.env` atau kredensial produksi yang ikut ter-commit ke repositori.
