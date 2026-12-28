# BE-010 — PHPUnit Feature Test Suite & Pint Quality Gate

**Batch:** Backend Batch 2 (Standard E-Commerce Features & Quality Gate)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** Seluruh task Backend [001](001-be-security-routes-and-envelope.md) s.d. [009](009-be-production-db-and-cors-hardening.md)

---

## 1. Masalah yang Diselesaikan
- `backend/tests/` saat ini hanya berisi `ExampleTest.php` (2 test dummy) sehingga regresi keamanan dan bisnis tidak terdeteksi otomatis.

## 2. Ruang Lingkup Perubahan
Tulis PHPUnit Feature Tests nyata di `backend/tests/Feature/` yang mencakup:
1. **AuthTest:** Register, login, rate limiting, `GET/PUT /api/auth/me`, logout, dan role `customer` vs `admin`.
2. **ProductAndCategoryTest:** `GET /api/categories`, `GET /api/products` (filter, search, sort), serta verifikasi proteksi `401`/`403` untuk non-admin dan `201`/`200` untuk admin pada CRUD produk.
3. **CartSecurityTest:** Tambah/ubah/hapus item, validasi stok (`422`), null-safe resource, dan **uji anti-IDOR lintas user** (User A gagal mengubah/menghapus cart item User B -> `404`).
4. **OrderAndPaymentLifecycleTest:** Checkout sukses dengan pengurangan stok & ongkir dari server (abaikan manipulasi `shipping_fee: 0`), rollback saat stok habis, `pay` (`pending_payment -> dikemas`, `shipped_at` null), `ship` (`dikemas -> dikirim`, admin only), `complete` (hanya dari `dikirim`), dan `cancel` (restore stok).
5. **AddressWishlistAndConfigTest:** CRUD `/api/addresses` + `is_default` + anti-IDOR, toggle `/api/wishlist`, dan `GET /api/config`.
6. **Code Style:** Jalankan Laravel Pint (`./vendor/bin/pint --test`).

## 3. Acceptance Criteria
- Seluruh Feature Test lulus 100% (`php artisan test`).
- `./vendor/bin/pint --test` lulus tanpa pelanggaran format.

## 4. Verifikasi
- `cd backend && php artisan test && ./vendor/bin/pint --test`
