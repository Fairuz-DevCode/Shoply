# BE-003 — Product Stock, Specs, Clean Resource & Categories Endpoint

**Batch:** Backend Batch 1 (Security, Core Fixes & Schema)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [001-be-security-routes-and-envelope.md](001-be-security-routes-and-envelope.md)

---

## 1. Masalah yang Diselesaikan
- Tabel `products` belum memiliki kolom `stock` dan `specs` (sehingga frontend menampilkan spesifikasi palsu `TrailTop Official / Max 150 KG / Pipa Baja` untuk semua produk).
- `ProductResource.php:17-27` menggandakan setiap field ke camelCase dan snake_case.
- Belum ada endpoint `GET /api/categories` untuk daftar kategori dinamis dari database.

## 2. Ruang Lingkup Perubahan
1. **Migrasi `products`:** Tambah kolom `stock` (`unsignedInteger`, default `0`) dan `specs` (`json`, nullable) pada tabel `products`.
2. **Perbarui `ProductSeeder`:** Isi nilai `stock` yang realistis dan `specs` yang relevan untuk setiap produk (`Outdoor`, `Electronics`, `Fashion`) serta pastikan harga bersih dalam satuan Rupiah penuh (tanpa perlu hack `* 1000` di frontend).
3. **Rapikan `ProductResource`:** Hapus duplikasi field camelCase/snake_case, gunakan satu konvensi konsisten (snake_case sesuai standar Laravel REST API), dan sertakan `stock` serta `specs`.
4. **Endpoint `GET /api/categories`:** Tambah endpoint publik yang mengembalikan daftar kategori unik dari database (termasuk slug/nama dan jumlah produk).
5. **Filter & Sort `GET /api/products`:** Pastikan mendukung query `category`, `search`, dan `sort` (`latest`, `price_asc`, `price_desc`, `rating`).

## 3. Acceptance Criteria
- `GET /api/categories` mengembalikan kategori aktual (`Outdoor`, `Electronics`, `Fashion`).
- `GET /api/products` dan `GET /api/products/{id}` mengembalikan `stock` dan `specs` tanpa duplikasi key camelCase/snake_case.
- Filtering kategori, pencarian nama, dan sorting bekerja akurat di database.

## 4. Verifikasi
- `cd backend && php artisan migrate:fresh --seed`
- Verifikasi payload `GET /api/categories` dan `GET /api/products?category=Outdoor&sort=price_asc`.
