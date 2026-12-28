# PRD — Shoply (E-Commerce App — Expo + Laravel)

**Status Dokumen:** Pending Review Owner  
**Basis Audit:** Repo `shoply` (branch `main`, commit `889f7f4`)  
**Stack:** Frontend Expo 58 (React Native 0.88 + Expo Router + NativeWind v4) · Backend Laravel 13 (Sanctum + SQLite dev / PostgreSQL prod)

---

## 1. Ringkasan Proyek

**Shoply** adalah aplikasi e-commerce lintas platform (Mobile + Expo Web) dengan backend Laravel REST API. Pengembangan ini berfokus pada **standar aplikasi e-commerce yang solid, aman, dan pragmatis (non-overkill)**: memperbaiki celah keamanan dan bug sinkronisasi data, menyatukan seluruh identitas merek ke **Shoply**, memenuhi standar UI/aksesibilitas `/better-interface` (WCAG 2.2 AA), serta memastikan kesiapan deployment produksi (**Vercel** untuk Expo Web dan **Railway** untuk Laravel API + PostgreSQL).

Dokumen terkait:
- Laporan Audit UI resmi: [better-interface-report.md](audit/better-interface-report.md)
- Roadmap & Breakdown Task Bernomor: [plan/README.md](plan/README.md)

---

## 2. Ringkasan Hasil Audit Teknis & UI

### A. Temuan Backend (`backend/`)
1. **[CRITICAL / SECURITY] Endpoint Produk Publik Mengizinkan Mutasi Tanpa Login (`backend/routes/api.php:85`)** — `Route::apiResource('products', ProductController::class)` berada di luar `auth:sanctum` sehingga siapa pun dapat melakukan `POST/PUT/PATCH/DELETE /api/products`. Route di dalam `auth:sanctum` (`routes/api.php:45-50`) juga belum mengecek role admin; tabel `users` belum punya kolom `role` dan `AuthController::formatUser()` (`AuthController.php:96`) meng-hardcode `'role' => 'Customer'`.
2. **[CRITICAL / SECURITY] Bug IDOR Lintas User di `CartController` (`backend/app/Features/Cart/CartController.php:76,102`)** — Query `$cart->items()->where('id', $itemId)->orWhere('product_id', $itemId)->first()` tanpa closure melanggar precedence SQL (`WHERE cart_id = ? AND id = ? OR product_id = ?`), sehingga User A dapat mengubah atau menghapus item keranjang milik User B.
3. **[HIGH] Tidak Ada Transaksi DB, Stok Produk, dan Validasi Ongkir di Server (`OrderController.php:74-137`)** — Tabel `products` belum memiliki kolom `stock`; `OrderController::store()` menerima `shipping_fee` langsung dari client (`$validated['shipping_fee'] ?? 12000`) sehingga rawan manipulasi menjadi `0`; pembuatan order, order items, dan pengosongan cart tidak dibungkus `DB::transaction()`.
4. **[HIGH] Tidak Ada Guard Transisi Status di `OrderController::complete()` (`OrderController.php:174-195`)** — User dapat langsung menandai order `pending_payment` atau `dibatalkan` menjadi `selesai` tanpa pernah membayar.
5. **[MEDIUM] Inkonsistensi Status & Timestamp di `PaymentController::pay()` (`PaymentController.php:70-74`)** — Kode mengeset `status => Order::STATUS_DIKEMAS`, namun mengisi `shipped_at => $paidAt`, tanpa transaksi DB dan tanpa endpoint transisi `dikemas -> dikirim`.
6. **[MEDIUM] Inkonsistensi Response Envelope & Duplikasi Field Resource** — Format JSON berbeda-beda antar controller (`AuthController`, `ProductController`/`CartController`, `OrderController`/`PaymentController`); `ProductResource.php:17-27` menggandakan field ke camelCase & snake_case; `CartResource.php:15` rawan null-pointer jika produk dihapus (`$item->product->price`).
7. **[MEDIUM] Fitur Standar E-Commerce Belum Tersedia** — Belum ada `GET /api/categories`, `PUT /api/auth/me`, CRUD `/api/addresses`, `/api/wishlist`, Feature Flag Level 1 (`GET /api/config`), dan rate limiting pada endpoint auth.
8. **[MEDIUM] Nol Automated Test Nyata** — `backend/tests/` hanya berisi `ExampleTest.php` (2 test dummy).

### B. Temuan Frontend (`frontend/`)
1. **[HIGH] Filter Kategori Rusak Total (`CategoryChips.tsx:15-52` vs `ProductSeeder.php`)** — `CategoryChips` meng-hardcode ID `pulsa`, `food`, `vip`, `voucher`, `instant` tanpa chip `Semua` (`all`), sementara kategori aktual di DB adalah `Outdoor`, `Electronics`, `Fashion`. Memilih chip apa pun menghasilkan 0 produk tanpa cara reset.
2. **[HIGH] Sesi Login Tidak Persisten (`AuthContext.tsx:17-18`)** — `token` dan `user` hanya disimpan di `useState`; refresh di web atau menutup aplikasi langsung logout.
3. **[HIGH] Checkout Hardcode & Duplikasi Order Lokal vs Backend (`CartScreen.tsx:46-75`, `orderStorage.ts`, `OrdersScreen.tsx:76-144`)** — Tidak ada halaman Checkout; alamat (`"Alamat pengiriman default"`), metode bayar (`'transfer'`), dan ongkir (`12000`) di-hardcode. Order disimpan ke `localStorage` (`orderStorage.ts`) sekaligus ke backend dengan `orderNumber` berbeda sehingga memicu duplikasi di `OrdersScreen` dan tidak persisten di native.
4. **[HIGH] Bug Sinkronisasi Cart & Hack Harga (`CartContext.tsx:128,155,196`)** — `removeFromCart` & `updateQuantity` mengirim `productId` ke `/cart/items/{itemId}` (mengandalkan bug `orWhere` di backend) tanpa rollback saat request gagal. Hack `rawPrice < 1000 ? rawPrice * 1000 : rawPrice` tersebar di 4 file (`CartContext`, `ProductCard`, `ProductDetailScreen`, `CartScreen`).
5. **[HIGH] Branding Kacau & Konten Dummy/Hardcode** — Campuran `testing-app` (`app.json`, `package.json`), `LuxeCart` (`LoginScreen.tsx:82`, `RegisterScreen.tsx:72`, `AuthHeader.tsx:17`), `Toko Resmi Shopee`/`Shopee Mall Official`/`SPayLater` (`CartScreen.tsx:54`, `OrdersScreen.tsx:85,112`, `HeroBanner.tsx:67`), spesifikasi palsu `TrailTop Official / Max 150 KG / Pipa Baja` & `10RB+ Terjual` di semua produk (`ProductDetailScreen.tsx:167-178,139`), data dummy di `ProfileScreen.tsx` & `SettingsScreen.tsx`, serta campur bahasa Inggris di `CatalogScreen.tsx:39-40`.
6. **[BLOCK — UI Audit `/better-interface`]** — 15 temuan di 7 domain UI termasuk 6 pasangan warna gagal kontras WCAG 2.2 AA, tombol icon-only tanpa `accessibilityLabel`, hit target `24x24px`–`28x28px`, serta hapus item keranjang tanpa konfirmasi/undo. Lihat rincian lengkap di [better-interface-report.md](audit/better-interface-report.md).

---

## 3. Ruang Lingkup Produk (In-Scope vs Out-of-Scope)

### In-Scope (Standar E-Commerce App)
| Modul | Fitur | Kriteria Selesai (Acceptance Criteria) |
| --- | --- | --- |
| **1. Autentikasi & Akun** | Register, Login, Logout, Persistent Session, Edit Profil, Alamat Pengiriman | Token tersimpan persisten (AsyncStorage/web storage) dengan bootstrap `/api/auth/me` & auto-logout saat 401; user dapat memperbarui profil (`PUT /api/auth/me`) dan mengelola alamat pengiriman (`/api/addresses` + `is_default`). |
| **2. Beranda & Katalog** | Banner Promo Shoply, Kategori Dinamis (+ Semua), Search, Sorting, Detail Produk | Kategori diambil dari `GET /api/categories` + chip `Semua`; pencarian & sorting (`Terbaru`, `Termurah`, `Termahal`, `Rating`); Detail Produk menampilkan stok, kategori, spesifikasi nyata (`specs`), deskripsi, dan selector qty. |
| **3. Wishlist** | Simpan/Hapus Favorit & Layar Wishlist | Tersinkronisasi ke DB (`GET /api/wishlist`, `POST /api/wishlist/toggle`); tersedia halaman `wishlist.tsx` dengan aksi pindah ke keranjang dan empty state. |
| **4. Keranjang (Cart)** | Tambah, Ubah Qty (validasi stok), Hapus Item (konfirmasi/undo), Subtotal | Sinkron dengan `/api/cart` menggunakan `cart_item_id` + rollback saat gagal; tidak ada lagi `orderStorage.ts` maupun hack harga. |
| **5. Checkout** | Halaman Checkout Khusus | Pilih/isi alamat pengiriman, pilih metode bayar (`Transfer Bank`, `E-Wallet`, `COD`), catatan pesanan, ringkasan subtotal + ongkir dari server, buat order (`POST /api/orders`) dan proses bayar (`POST /api/payments/orders/{id}`). |
| **6. Pesanan (Orders)** | Single Source of Truth `/api/orders`, Tab Status, Detail Pesanan, Aksi Nyata | Tab status (`Semua`, `Belum Bayar`, `Dikemas`, `Dikirim`, `Selesai`, `Dibatalkan`); halaman detail `orders/[id].tsx`; aksi nyata: `Bayar Sekarang`, `Batalkan` (dengan konfirmasi + restore stok), `Pesanan Diterima` (hanya dari `dikirim`), `Beli Lagi`. |
| **7. UI/UX (`/better-interface`)** | Rebrand Penuh Shoply & Perbaikan Audit UI | Seluruh temuan `HIGH` dan `MEDIUM` pada [better-interface-report.md](audit/better-interface-report.md) terselesaikan: kontras WCAG 2.2 AA, aksesibilitas, hit target ≥ 44px, tipografi ≥ 16px pada input, `tabular-nums`, copywriting Bahasa Indonesia konsisten, responsif mobile + Expo Web. |
| **8. Keamanan & Deploy** | Proteksi Admin, Anti-IDOR, DB Transaction, Feature Flag Level 1, Deploy Ready | CRUD produk dilindungi role `admin`, Cart anti-IDOR, Order & Payment dalam `DB::transaction`, `GET /api/config` untuk feature flags, kompatibel PostgreSQL/MySQL, CORS Vercel, rate limit auth, dan PHPUnit Feature Test Suite lulus. |

### Out-of-Scope (Dihindari agar Tidak Overkill)
- Multi-vendor / Seller marketplace
- Live chat WebSocket
- Payment gateway pihak ketiga real (Midtrans/Xendit webhook)
- Loyalty coins / PayLater (`SPayLater`)
- Pulsa / Tagihan / Tiket
- Live streaming
- Review/rating CRUD kompleks (cukup tampilkan rating produk yang sudah ada)

---

## 4. Kontrak API Ringkas (`/api/*`)

Seluruh endpoint menggunakan format JSON envelope standar (`success`, `message`, `data`, dan `errors` saat validasi gagal). Detail kontrak lengkap tersedia di [plan/README.md](plan/README.md#kontrak-api-ringkas).

- **Publik:**
  - `GET /api/config` — Konfigurasi Feature Flag Level 1
  - `POST /api/auth/register`, `POST /api/auth/login` (dengan rate limiting)
  - `GET /api/categories`, `GET /api/products`, `GET /api/products/{id}`
- **Authenticated (`auth:sanctum`):**
  - `GET /api/auth/me`, `PUT /api/auth/me`, `POST /api/auth/logout`
  - `GET /api/addresses`, `POST /api/addresses`, `PUT /api/addresses/{id}`, `DELETE /api/addresses/{id}`
  - `GET /api/wishlist`, `POST /api/wishlist/toggle`
  - `GET /api/cart`, `POST /api/cart/items`, `PUT /api/cart/items/{cartItemId}`, `DELETE /api/cart/items/{cartItemId}`, `DELETE /api/cart`
  - `GET /api/orders`, `GET /api/orders/{id}`, `POST /api/orders`, `POST /api/orders/{id}/cancel`, `POST /api/orders/{id}/complete`
  - `POST /api/payments/orders/{id}`
- **Admin (`auth:sanctum` + middleware `admin`):**
  - `POST /api/products`, `PUT /api/products/{id}`, `DELETE /api/products/{id}`
  - `POST /api/orders/{id}/ship` (transisi `dikemas -> dikirim`)

---

## 5. Standar UI `/better-interface`

Seluruh perubahan antarmuka di `frontend/` wajib mematuhi aturan berikut:
1. **Warna & Kontras (WCAG 2.2 AA):** Semua teks normal wajib ≥ **4.5:1** dan teks besar/komponen UI ≥ **3:1**. Tidak ada warna hardcoded di luar token `frontend/src/shared/theme/colors.ts`.
2. **Aksesibilitas:** Setiap tombol icon-only wajib memiliki `accessibilityLabel` dan `accessibilityRole="button"`; aksi destruktif (hapus item cart, batalkan pesanan) wajib memiliki konfirmasi atau Undo; target sentuh minimal **44×44px**; form mengaitkan label, `autoComplete`/`textContentType`, dan fokus ke field error pertama.
3. **Tipografi:** Semua `TextInput` minimal `fontSize: 16` (mencegah auto-zoom iOS Safari pada Expo Web); harga dan angka kuantitas wajib `fontVariant: ['tabular-nums']`; hindari teks UI penting berukuran `8px–10px`.
4. **Layout & Responsif:** Sediakan `maxWidth` container untuk Expo Web desktop; hindari fixed height yang memotong teks saat font scale membesar; setiap filter memiliki opsi reset (`Semua`).
5. **Copywriting & Branding:** 100% **Shoply** dalam Bahasa Indonesia yang konsisten; tombol konfirmasi verb-first; pesan error ramah pengguna dengan aksi pemulihan (`Coba Lagi`), tanpa pesan debug developer; empty state selalu menyediakan CTA lanjutan.
6. **Motion:** Hormati `prefers-reduced-motion` (`useReducedMotion`) untuk transisi layar dan berikan feedback press scale (`0.96`) yang konsisten pada tombol aksi utama.

---

## 6. Kesiapan Environment & Deployment (Vercel + Railway)

### Arsitektur Deployment
- **Frontend (Expo Web)** → **Vercel** (SPA dari `npx expo export --platform web` dengan `expo.web.output: "single"`, output `dist/`).
- **Backend (Laravel API)** → **Railway** (PHP/Laravel + PostgreSQL/MySQL managed).
- **Mobile (Opsional untuk demo perangkat)** → Expo Go / EAS Build dengan pointing ke URL backend produksi.
- **Rencana Eksekusi Deploy (3 Task):** [DEPLOY-001](plan/deploy/001-deploy-railway-backend-prep.md) · [DEPLOY-002](plan/deploy/002-deploy-vercel-frontend-prep.md) · [DEPLOY-003](plan/deploy/003-deploy-release-and-smoke-test.md) — bagian dari total **28 task** (10 BE + 15 FE + 3 Deploy) di [plan/README.md](plan/README.md).

### Environment Variables (Contoh Tanpa Rahasia)
- **Frontend (`frontend/.env.example`):**
  ```env
  EXPO_PUBLIC_API_URL=http://localhost:8000/api
  ```
  Di **Vercel → Project Settings → Environment Variables**, atur `EXPO_PUBLIC_API_URL=https://<domain-backend-railway>/api`.
- **Backend (`backend/.env.example`):**
  - Konfigurasi koneksi PostgreSQL (`DB_CONNECTION=pgsql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`).
  - Konfigurasi CORS produksi (`CORS_ALLOWED_ORIGINS` mencakup domain Vercel).
  - Konfigurasi Feature Flags Level 1 (`FEATURE_*`).

### Konfigurasi Vercel (`frontend/vercel.json`)
```json
{
  "buildCommand": "npx expo export --platform web",
  "outputDirectory": "dist",
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```
