# BE-002 — Fix Cart IDOR, Null-Safe CartResource & Stock Validation

**Batch:** Backend Batch 1 (Security, Core Fixes & Schema)  
**Status:** `Pending`  
**Prioritas:** `CRITICAL / SECURITY`  
**Dependensi:** [001-be-security-routes-and-envelope.md](001-be-security-routes-and-envelope.md)

---

## 1. Masalah yang Diselesaikan
- `backend/app/Features/Cart/CartController.php:76,102` menjalankan query `$cart->items()->where('id', $itemId)->orWhere('product_id', $itemId)->first()` tanpa closure, melanggar precedence SQL (`WHERE cart_id = ? AND id = ? OR product_id = ?`). Akibatnya User A dapat mengubah atau menghapus item keranjang milik User B (IDOR).
- `CartResource.php:15` mengakses `$item->product->price` tanpa null-safety sehingga rawan null-pointer error jika produk sudah dihapus.
- Penambahan/perubahan kuantitas item keranjang belum divalidasi terhadap stok produk.

## 2. Ruang Lingkup Perubahan
1. **Fix Query Scope di `CartController`:**
   - Ganti lookup item pada `updateItem` dan `removeItem` agar ketat terikat ke `$cart->id` (lookup berdasarkan `cart_item_id`: `$cart->items()->whereKey($itemId)->firstOrFail()` atau `where('id', $itemId)` di dalam relasi tanpa `orWhere` bocor).
   - Pastikan item milik user lain selalu mengembalikan `404 Not Found`.
2. **Null-Safe `CartResource`:**
   - Lindungi akses `$item->product` (hindari crash jika produk tidak ditemukan / soft-deleted) dan hitung subtotal secara aman.
3. **Validasi Kuantitas terhadap Stok:**
   - Validasi `quantity >= 1` dan tidak melebihi `product->stock` saat `POST /api/cart/items` dan `PUT /api/cart/items/{cartItemId}`; kembalikan `422 Unprocessable Entity` jika stok tidak mencukupi.

## 3. Acceptance Criteria
- User A tidak dapat membaca, mengubah, atau menghapus item keranjang User B (mengembalikan `404`).
- `CartResource` tidak melempar exception jika ada item dengan produk yang sudah dihapus.
- Request tambah/ubah qty melebihi stok produk ditolak dengan `422` dan pesan jelas.

## 4. Verifikasi
- Uji skenario 2 user berbeda (User A vs User B) pada `PUT/DELETE /api/cart/items/{cartItemId}`.
- Uji tambah/ubah qty melebihi `product.stock`.
