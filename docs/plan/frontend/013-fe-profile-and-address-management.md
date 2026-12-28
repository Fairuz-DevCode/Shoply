# FE-013 — Profile, Edit Profil & Shipping Address Management

**Batch:** Frontend Batch 3 (Checkout, Orders, Profile, Wishlist & Web Polish)  
**Status:** `Pending`  
**Prioritas:** `MEDIUM`  
**Dependensi:** [006-be-user-profile-and-addresses.md](../backend/006-be-user-profile-and-addresses.md), [004-fe-reusable-ui-primitives-and-a11y.md](004-fe-reusable-ui-primitives-and-a11y.md)  
**Referensi Audit:** [better-interface-report.md](../../audit/better-interface-report.md) (Findings #1, #7, #10, #11)

---

## 1. Masalah yang Diselesaikan
- `ProfileScreen.tsx:25,70,77,85,145,155` menampilkan data dummy/palsu: fallback `f41ruzzz`, `0 Mengikuti`, `VIP+`, badge chat `3`, badge review `2`, dan menu `Pulsa & Tagihan` tanpa aksi.
- `SettingsScreen.tsx:39-58,87` hanya memunculkan `Alert.alert('Fitur sedang dalam pengembangan')` dengan data palsu `3 Alamat Tersimpan` dan `Visa **** 4021`.
- Tombol icon-only (`ProfileScreen.tsx:36,40,49`, `SettingsScreen.tsx:68`) tidak memiliki `accessibilityLabel`, dan konfirmasi logout (`SettingsScreen.tsx:22`) memakai `"Apakah Anda yakin..."`.

## 2. Ruang Lingkup Perubahan
1. **Bersihkan `ProfileScreen`:**
   - Hapus seluruh data dummy (`f41ruzzz`, `0 Mengikuti`, `VIP+`, badge chat/review, `Pulsa & Tagihan`).
   - Tampilkan nama, email, dan role akun nyata dari `AuthContext`, tautan cepat nyata ke **Pesanan Saya**, **Wishlist Saya**, **Alamat Pengiriman**, dan **Edit Profil**, serta tombol **Keluar** yang jelas dengan konfirmasi verb-first (`"Keluar dari Akun"` / `"Batal"`).
2. **Edit Profil (`PUT /api/auth/me`):**
   - Form edit nama, email, dan nomor telepon menggunakan `InputField` (`fontSize: 16`) dengan validasi dan feedback `Toast`.
3. **Manajemen Alamat Pengiriman (`/api/addresses`):**
   - Ganti menu palsu di `SettingsScreen` (atau layar dedicated Alamat) dengan CRUD alamat pengiriman nyata: daftar alamat, tambah alamat, ubah alamat, set sebagai default (`is_default`), dan hapus alamat dengan konfirmasi verb-first.
   - Hapus item palsu `Visa **** 4021` dan seluruh `Alert.alert('Fitur sedang dalam pengembangan')`.

## 3. Acceptance Criteria
- Tidak ada lagi data dummy (`f41ruzzz`, `VIP+`, `Pulsa & Tagihan`, `Visa **** 4021`) maupun `Alert.alert` placeholder.
- User dapat memperbarui profil dan mengelola alamat pengiriman yang langsung tersimpan di database dan tersedia di halaman Checkout.
- Semua tombol ikon memiliki `accessibilityLabel` dan target sentuh ≥ `44x44px`.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit`
- Uji edit profil, tambah/edit/set-default/hapus alamat, dan logout.
