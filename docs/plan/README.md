# Master Roadmap & Task Plan — Shoply

**Status Keseluruhan:** `In Progress` (`27 / 28 Done`, menunggu rilis live & smoke test `DEPLOY-003`)  
**Dokumen Acuan:** [PRD.md](../PRD.md) · [better-interface-report.md](../audit/better-interface-report.md) · [Indeks Hasil](../result/README.md)

---

## Ringkasan Eksekusi

Roadmap dibagi menjadi **28 task atomik** di tiga domain:
- **Backend (`docs/plan/backend/`):** 10 task (2 batch × 5 task) — `001` s.d. `010`
- **Frontend (`docs/plan/frontend/`):** 15 task (3 batch × 5 task) — `001` s.d. `015`
- **Deploy (`docs/plan/deploy/`):** 3 task (1 batch rilis produksi) — `001` s.d. `003`

---

## Kontrak API Ringkas

Seluruh response menggunakan JSON envelope konsisten (`success`, `message`, `data`, dan `errors` opsional saat validasi gagal).

| Grup | Method & Endpoint | Akses | Ringkasan |
| --- | --- | --- | --- |
| Config | `GET /api/config` | Publik | Feature Flag Level 1 (`config/features.php`) |
| Auth | `POST /api/auth/register`, `POST /api/auth/login` | Publik (Rate-limited) | Daftar & masuk, mengembalikan token Sanctum + user |
| Auth | `GET /api/auth/me`, `PUT /api/auth/me`, `POST /api/auth/logout` | `auth:sanctum` | Ambil/ubah profil user & logout |
| Catalog | `GET /api/categories`, `GET /api/products`, `GET /api/products/{id}` | Publik | Daftar kategori & katalog produk (termasuk `stock` & `specs`) |
| Catalog Admin | `POST /api/products`, `PUT /api/products/{id}`, `DELETE /api/products/{id}` | `auth:sanctum` + `admin` | CRUD produk khusus admin |
| Addresses | `GET/POST /api/addresses`, `PUT/DELETE /api/addresses/{id}` | `auth:sanctum` | CRUD alamat pengiriman milik user + `is_default` |
| Wishlist | `GET /api/wishlist`, `POST /api/wishlist/toggle` | `auth:sanctum` | Daftar & toggle produk favorit persisten |
| Cart | `GET /api/cart`, `POST /api/cart/items`, `PUT/DELETE /api/cart/items/{cartItemId}`, `DELETE /api/cart` | `auth:sanctum` | Keranjang anti-IDOR dengan validasi stok |
| Orders | `GET /api/orders`, `GET /api/orders/{id}`, `POST /api/orders` | `auth:sanctum` | Riwayat, detail, dan pembuatan order (`DB::transaction`, ongkir server) |
| Orders | `POST /api/orders/{id}/cancel`, `POST /api/orders/{id}/complete` | `auth:sanctum` | Batalkan (restore stok) & selesaikan (hanya dari `dikirim`) |
| Orders Admin | `POST /api/orders/{id}/ship` | `auth:sanctum` + `admin` | Transisi status `dikemas -> dikirim` + set `shipped_at` |
| Payments | `POST /api/payments/orders/{id}` | `auth:sanctum` | Pembayaran dalam `DB::transaction` (`pending_payment -> dikemas`) |

---

## Backend Plan (`docs/plan/backend/` — 10 Task)

### Batch 1 — Security, Core Fixes & Schema (`001–005`)
| ID | Task | Status | Result |
| --- | --- | --- | --- |
| BE-001 | [001-be-security-routes-and-envelope.md](backend/001-be-security-routes-and-envelope.md) — Hapus public `apiResource('products')`, tambah `role` (`customer`/`admin`) + middleware `admin`, standarisasi JSON envelope | `Done` | [Result](../result/backend/001-be-security-routes-and-envelope.md) |
| BE-002 | [002-be-fix-cart-idor-and-validation.md](backend/002-be-fix-cart-idor-and-validation.md) — Fix IDOR `orWhere` di `CartController`, null-safe `CartResource`, validasi qty terhadap stok | `Done` | [Result](../result/backend/002-be-fix-cart-idor-and-validation.md) |
| BE-003 | [003-be-product-stock-and-categories.md](backend/003-be-product-stock-and-categories.md) — Migrasi `stock` & `specs` pada `products`, rapikan `ProductResource` & `ProductSeeder`, tambah `GET /api/categories` | `Done` | [Result](../result/backend/003-be-product-stock-and-categories.md) |
| BE-004 | [004-be-order-transaction-and-lifecycle.md](backend/004-be-order-transaction-and-lifecycle.md) — `DB::transaction` + `lockForUpdate` stok di `OrderController::store`, hitung ongkir di server, status guard di `complete()`, restore stok di `cancel()` | `Done` | [Result](../result/backend/004-be-order-transaction-and-lifecycle.md) |
| BE-005 | [005-be-payment-consistency-and-ship-flow.md](backend/005-be-payment-consistency-and-ship-flow.md) — `DB::transaction` di `PaymentController::pay`, pisahkan `dikemas` vs `dikirim` (hapus `shipped_at` prematur), tambah `POST /api/orders/{id}/ship` | `Done` | [Result](../result/backend/005-be-payment-consistency-and-ship-flow.md) |

### Batch 2 — Standard E-Commerce Features & Quality Gate (`006–010`)
| ID | Task | Status | Result |
| --- | --- | --- | --- |
| BE-006 | [006-be-user-profile-and-addresses.md](backend/006-be-user-profile-and-addresses.md) — `PUT /api/auth/me` & CRUD `/api/addresses` (`user_addresses` dengan `is_default`) | `Done` | [Result](../result/backend/006-be-user-profile-and-addresses.md) |
| BE-007 | [007-be-wishlist-persistence.md](backend/007-be-wishlist-persistence.md) — Tabel `wishlists` + `GET /api/wishlist` & `POST /api/wishlist/toggle` | `Done` | [Result](../result/backend/007-be-wishlist-persistence.md) |
| BE-008 | [008-be-feature-flags-level1.md](backend/008-be-feature-flags-level1.md) — `config/features.php`, helper `featureEnabled()`, endpoint `GET /api/config` | `Done` | [Result](../result/backend/008-be-feature-flags-level1.md) |
| BE-009 | [009-be-production-db-and-cors-hardening.md](backend/009-be-production-db-and-cors-hardening.md) — Kompatibilitas PostgreSQL/MySQL, CORS production Vercel, rate limiting auth | `Done` | [Result](../result/backend/009-be-production-db-and-cors-hardening.md) |
| BE-010 | [010-be-feature-test-suite.md](backend/010-be-feature-test-suite.md) — PHPUnit Feature Tests lengkap (Auth, Product/Category, Cart anti-IDOR, Order/Stock, Payment, Address, Wishlist) + Pint PASS | `Done` | [Result](../result/backend/010-be-feature-test-suite.md) |

---

## Frontend Plan (`docs/plan/frontend/` — 15 Task)

### Batch 1 — Foundation, Branding, Tokens & Auth (`001–005`)
| ID | Task | Status | Result |
| --- | --- | --- | --- |
| FE-001 | [001-fe-app-identity-and-token-system.md](frontend/001-fe-app-identity-and-token-system.md) — Rebrand penuh ke Shoply + upgrade `colors.ts` lolos kontras WCAG 2.2 AA & token spacing/tipografi | `Done` | [Result](../result/frontend/001-fe-app-identity-and-token-system.md) |
| FE-002 | [002-fe-persistent-auth-and-api-client.md](frontend/002-fe-persistent-auth-and-api-client.md) — Persist token/user (AsyncStorage/web storage), bootstrap `/auth/me`, auto-logout 401, rapikan error `apiFetch` | `Done` | [Result](../result/frontend/002-fe-persistent-auth-and-api-client.md) |
| FE-003 | [003-fe-fix-cart-sync-and-price-utils.md](frontend/003-fe-fix-cart-sync-and-price-utils.md) — Single `formatRupiah()`, fix `CartContext` pakai `cart_item_id` + rollback error, sinkron `wishlist` ke `/api/wishlist` | `Done` | [Result](../result/frontend/003-fe-fix-cart-sync-and-price-utils.md) |
| FE-004 | [004-fe-reusable-ui-primitives-and-a11y.md](frontend/004-fe-reusable-ui-primitives-and-a11y.md) — Komponen dasar (`AppHeader`, `Button`, `InputField`, `EmptyState`, `StatusBadge`, `Toast`) dengan a11y label, min 44px touch target, 16px input, `tabular-nums`, reduced-motion | `Done` | [Result](../result/frontend/004-fe-reusable-ui-primitives-and-a11y.md) |
| FE-005 | [005-fe-auth-screens-ui-polish.md](frontend/005-fe-auth-screens-ui-polish.md) — Polish `LoginScreen` & `RegisterScreen` (a11y, kontras error, hapus pre-filled default kecuali tombol Demo, hapus dead code) | `Done` | [Result](../result/frontend/005-fe-auth-screens-ui-polish.md) |

### Batch 2 — Home, Catalog, Product Detail & Cart (`006–010`)
| ID | Task | Status | Result |
| --- | --- | --- | --- |
| FE-006 | [006-fe-home-and-categories-fix.md](frontend/006-fe-home-and-categories-fix.md) — Kategori dinamis dari `/api/categories` + chip "Semua", bersihkan `SearchHeader` & `HeroBanner` dari dummy Shopee/SPayLater, aktifkan "Lihat Semua" | `Done` | [Result](../result/frontend/006-fe-home-and-categories-fix.md) |
| FE-007 | [007-fe-catalog-search-sort-and-empty-state.md](frontend/007-fe-catalog-search-sort-and-empty-state.md) — Bahasa Indonesia konsisten, search, filter kategori, sort (`Terbaru`/`Termurah`/`Termahal`/`Rating`), pull-to-refresh, empty state + reset filter | `Done` | [Result](../result/frontend/007-fe-catalog-search-sort-and-empty-state.md) |
| FE-008 | [008-fe-product-card-ui-polish.md](frontend/008-fe-product-card-ui-polish.md) — Polish `ProductCard` (hit target ≥ 40–44px, `accessibilityLabel`, `tabular-nums`, indikator stok habis, kontras badge, toast feedback) | `Done` | [Result](../result/frontend/008-fe-product-card-ui-polish.md) |
| FE-009 | [009-fe-product-detail-real-data-and-qty.md](frontend/009-fe-product-detail-real-data-and-qty.md) — Hapus spesifikasi hardcoded `TrailTop`, tampilkan stok/spesifikasi nyata, render selector qty, tombol wishlist, loading/error state | `Done` | [Result](../result/frontend/009-fe-product-detail-real-data-and-qty.md) |
| FE-010 | [010-fe-cart-screen-ui-and-validation.md](frontend/010-fe-cart-screen-ui-and-validation.md) — Hapus `orderStorage.ts`, konfirmasi/undo hapus item, perbaiki ukuran stepper qty & a11y, arahkan CTA ke halaman Checkout | `Done` | [Result](../result/frontend/010-fe-cart-screen-ui-and-validation.md) |

### Batch 3 — Checkout, Orders, Profile, Wishlist & Web Polish (`011–015`)
| ID | Task | Status | Result |
| --- | --- | --- | --- |
| FE-011 | [011-fe-checkout-screen.md](frontend/011-fe-checkout-screen.md) — Halaman baru `checkout.tsx`: pilih/isi alamat, pilih metode bayar (`Transfer`/`E-Wallet`/`COD`), catatan, ringkasan biaya, proses order + bayar | `Done` | [Result](../result/frontend/011-fe-checkout-screen.md) |
| FE-012 | [012-fe-orders-single-source-of-truth.md](frontend/012-fe-orders-single-source-of-truth.md) — `OrdersScreen` 100% dari `/api/orders`, hapus dummy Shopee/coin/chat, aksi nyata (Bayar, Batalkan dengan konfirmasi, Pesanan Diterima, Beli Lagi) + halaman detail `orders/[id].tsx` | `Done` | [Result](../result/frontend/012-fe-orders-single-source-of-truth.md) |
| FE-013 | [013-fe-profile-and-address-management.md](frontend/013-fe-profile-and-address-management.md) — Bersihkan dummy `ProfileScreen` & `SettingsScreen`, tampilkan info akun nyata, edit profil, CRUD alamat pengiriman, tombol logout jelas | `Done` | [Result](../result/frontend/013-fe-profile-and-address-management.md) |
| FE-014 | [014-fe-wishlist-screen.md](frontend/014-fe-wishlist-screen.md) — Halaman `wishlist.tsx` terhubung ke `/api/wishlist` + aksi pindah ke keranjang & empty state | `Done` | [Result](../result/frontend/014-fe-wishlist-screen.md) |
| FE-015 | [015-fe-responsive-web-and-final-a11y-check.md](frontend/015-fe-responsive-web-and-final-a11y-check.md) — Max-width container Expo Web, `focus-visible`, reduced-motion check, verifikasi `app.json` (`output: "single"`), `tsc --noEmit` & `expo export --platform web` | `Done` | [Result](../result/frontend/015-fe-responsive-web-and-final-a11y-check.md) |

---

## Deploy Plan (`docs/plan/deploy/` — 3 Task)

### Release Batch — Railway Backend, Vercel Frontend & Smoke Test (`001–003`)
| ID | Task | Status | Result |
| --- | --- | --- | --- |
| DEPLOY-001 | [001-deploy-railway-backend-prep.md](deploy/001-deploy-railway-backend-prep.md) — Perbarui `backend/railway.json` (migrasi + idempotent seed + `config:cache`/`route:cache`), lengkapi `backend/.env.example`, verifikasi `/up` & `trustProxies` | `Done` | [Result](../result/deploy/001-deploy-railway-backend-prep.md) |
| DEPLOY-002 | [002-deploy-vercel-frontend-prep.md](deploy/002-deploy-vercel-frontend-prep.md) — Ubah `frontend/app.json` `expo.web.output` ke `"single"`, verifikasi `vercel.json` & `.env.example`, dry-run `npx expo export --platform web` | `Done` | [Result](../result/deploy/002-deploy-vercel-frontend-prep.md) |
| DEPLOY-003 | [003-deploy-release-and-smoke-test.md](deploy/003-deploy-release-and-smoke-test.md) — Runbook rilis Railway + Vercel, sinkronisasi `CORS_ALLOWED_ORIGINS`, dan checklist smoke test E2E live | `Pending` | — |
