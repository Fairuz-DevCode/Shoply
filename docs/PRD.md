# PRD — Shoply (E-Commerce App - Expo + Laravel)

## 1. Ringkasan Proyek
Aplikasi E-Commerce berbasis **Expo (React Native + Expo Router)** dengan backend **Laravel REST API**. Fokus pada **fitur dasar e-commerce** yang stabil, terhubung ke backend secara konsisten, dan siap di-deploy versi web-nya ke **Vercel**.

---

## 2. Daftar Kekurangan Project Saat Ini (Hasil Scan)

### A. Frontend (`frontend/`)
1. **Tidak ada konfigurasi Environment (`.env`)**
   - `frontend/src/shared/services/api.ts` masih meng-hardcode IP lokal (`http://192.168.100.10:8000/api` / `10.0.2.2:8000/api`). Saat di-deploy ke Vercel, request API akan gagal karena tidak membaca `EXPO_PUBLIC_API_URL`.
2. **Sesi Login Tidak Persisten**
   - `frontend/src/shared/context/AuthContext.tsx` menyimpan `token` & `user` hanya di React state (`useState`). Saat app di-refresh (di web/Vercel) atau ditutup (di HP), user langsung logout.
3. **Checkout Masih Hardcode & Tanpa Halaman Checkout**
   - Di `frontend/src/modules/cart/screens/CartScreen.tsx`, alamat pengiriman di-hardcode (`"Alamat pengiriman default"`), ongkir fixed `Rp12.000`, dan metode pembayaran langsung hardcode `'transfer'` tanpa pilihan user.
4. **Duplikasi Data Order (Lokal vs Backend)**
   - `CartScreen.tsx` menyimpan order ke `localStorage` (`orderStorage.ts`) sekaligus mengirim ke backend, lalu `OrdersScreen.tsx` menggabungkan keduanya. Ini berisiko menampilkan pesanan ganda dan `window.localStorage` tidak bekerja persisten di HP (hanya di web).
5. **Bug Potensial di Cart Sync**
   - `frontend/src/shared/context/CartContext.tsx` mengirim `productId` ke endpoint `/cart/items/{itemId}` (yang di backend mengharapkan `cart_item_id`, bukan `product_id`).
6. **Wishlist & Beberapa Fitur Masih Dummy**
   - Wishlist hanya disimpan di state lokal (`['1', '4']`), tombol pesan (`Alert.alert`) & banner promo belum terhubung ke aksi nyata.
7. **Identitas App & Konfigurasi Deploy Belum Siap**
   - `frontend/app.json` masih bernama `testing-app`, belum ada `vercel.json` (untuk SPA rewrite Expo Router agar refresh halaman tidak 404).

### B. Backend (`backend/`)
1. **Database Masih SQLite Lokal**
   - Cocok untuk development lokal, tapi untuk production/deploy perlu database persisten (PostgreSQL/MySQL seperti Neon/Supabase/Railway).
2. **CORS untuk Production**
   - Perlu memastikan domain Vercel diizinkan pada konfigurasi CORS Laravel agar tidak kena error `CORS policy` saat diakses dari browser.

---

## 3. PRD — Fitur Dasar E-Commerce (MVP)

| Modul | Fitur Dasar | Kriteria Selesai (Acceptance Criteria) |
|---|---|---|
| **1. Autentikasi** | Register, Login, Logout, Persist Session | User bisa daftar, login, logout, dan tetap login setelah refresh halaman / buka ulang app (simpan token di storage). |
| **2. Katalog & Home** | List Produk, Search, Filter Kategori, Detail Produk | Produk diambil dari API `/products`, bisa dicari berdasarkan nama, difilter kategori, dan diklik ke halaman detail produk. |
| **3. Keranjang (Cart)** | Tambah ke Cart, Ubah Qty, Hapus Item, Hitung Subtotal | Sinkron dengan API `/cart` saat login; total harga & jumlah item akurat. |
| **4. Checkout** | Input Alamat Pengiriman, Pilih Metode Bayar, Ringkasan Biaya | User mengisi alamat & memilih metode bayar (Transfer / COD / E-Wallet), lalu membuat order ke `POST /orders` dan bayar ke `POST /payments/orders/{id}`. |
| **5. Pesanan (Orders)** | Riwayat Pesanan, Filter Status, Batalkan / Selesaikan Pesanan | Data diambil dari API `/orders` (single source of truth), user bisa lihat status (`Belum Bayar`, `Dikemas`, `Dikirim`, `Selesai`, `Dibatalkan`) dan klik *Pesanan Diterima*. |
| **6. Profil** | Info Akun & Logout | Menampilkan nama, email, akses cepat ke Riwayat Pesanan, dan tombol Logout. |

---

## 4. Rencana Environment & Deployment ke Vercel

### Arsitektur Deployment
- **Frontend (Expo Web)** → Deploy ke **Vercel** (Static Site dari `npx expo export --platform web`, output folder `dist/`).
- **Backend (Laravel API)** → Deploy ke **Railway / Render / Fly.io** (karena Vercel berfokus pada frontend & serverless JS/TS, bukan PHP/Laravel stateful dengan SQLite).
- **Mobile (Android APK — opsional untuk demo HP)** → Build via **EAS Build** atau jalankan lewat Expo Go dengan pointing ke URL backend production.

### Environment Variables yang Dibutuhkan
#### Frontend (`frontend/.env.example`)
```env
# URL Backend API (tanpa trailing slash)
EXPO_PUBLIC_API_URL=http://localhost:8000/api
```
Di dashboard **Vercel → Project Settings → Environment Variables**, isi:
- `EXPO_PUBLIC_API_URL` = `https://<domain-backend-kamu>/api`

#### Konfigurasi Vercel (`frontend/vercel.json`)
```json
{
  "buildCommand": "npx expo export --platform web",
  "outputDirectory": "dist",
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```
