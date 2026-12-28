# BE-004 — Order DB Transaction, Stock Lock, Server Shipping Fee & Status Guard

**Batch:** Backend Batch 1 (Security, Core Fixes & Schema)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [002-be-fix-cart-idor-and-validation.md](002-be-fix-cart-idor-and-validation.md), [003-be-product-stock-and-categories.md](003-be-product-stock-and-categories.md)

---

## 1. Masalah yang Diselesaikan
- `OrderController.php:74-137` menerima `shipping_fee` langsung dari client (`$validated['shipping_fee'] ?? 12000`) sehingga rawan manipulasi menjadi `0`.
- Pembuatan order, order items, pengurangan stok, dan pengosongan cart tidak dibungkus `DB::transaction()`.
- `OrderController::complete()` (`OrderController.php:174-195`) tidak memiliki guard transisi status sehingga user bisa menandai order `pending_payment` atau `dibatalkan` menjadi `selesai` tanpa pernah membayar.
- Pembatalan order belum mengembalikan stok produk.

## 2. Ruang Lingkup Perubahan
1. **Transaksi & Stock Lock di `OrderController::store()`:**
   - Bungkus proses checkout dalam `DB::transaction()`.
   - Gunakan `Product::whereIn(...)->lockForUpdate()->get()` untuk memeriksa stok terbaru; tolak dengan `422` jika stok kurang.
   - Kurangi `stock` produk secara atomik dan kosongkan cart user hanya jika seluruh proses berhasil.
2. **Hitung Ongkir di Server:**
   - Abaikan nilai `shipping_fee` dari payload client; hitung ongkir di server (misalnya tarif standar berdasarkan konfigurasi server / metode pengiriman) dan hitung `subtotal` + `total` sepenuhnya di server.
3. **Status Guard di `OrderController::complete()`:**
   - Hanya izinkan transisi ke `selesai` jika status order saat ini adalah `dikirim`. Selain itu, kembalikan `422 Unprocessable Entity`.
4. **Restore Stok di `OrderController::cancel()`:**
   - Bungkus `cancel()` dalam `DB::transaction()`, hanya izinkan pembatalan dari status `pending_payment` atau `dikemas`, dan kembalikan stok tiap `order_item` ke tabel `products`.

## 3. Acceptance Criteria
- Manipulasi `shipping_fee: 0` dari client tidak memengaruhi total ongkir order yang tersimpan.
- Jika salah satu produk stoknya habis saat checkout, seluruh transaksi rollback (order tidak terbuat, cart tidak kosong).
- `POST /api/orders/{id}/complete` pada order `pending_payment` atau `dibatalkan` ditolak (`422`).
- `POST /api/orders/{id}/cancel` mengembalikan stok produk secara akurat.

## 4. Verifikasi
- Uji checkout sukses, checkout stok kurang, complete dari status tidak valid, dan cancel dengan pengecekan perubahan `products.stock`.
