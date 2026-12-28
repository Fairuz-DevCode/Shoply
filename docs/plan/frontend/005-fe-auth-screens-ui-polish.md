# FE-005 — Auth Screens UI Polish (`LoginScreen` & `RegisterScreen`)

**Batch:** Frontend Batch 1 (Foundation, Branding, Tokens & Auth)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [002-fe-persistent-auth-and-api-client.md](002-fe-persistent-auth-and-api-client.md), [004-fe-reusable-ui-primitives-and-a11y.md](004-fe-reusable-ui-primitives-and-a11y.md)  
**Referensi Audit:** [better-interface-report.md](../../audit/better-interface-report.md) (Findings #1, #5, #8, #10, #12)

---

## 1. Masalah yang Diselesaikan
- `LoginScreen.tsx:82`, `RegisterScreen.tsx:72`, dan `AuthHeader.tsx:17` masih memakai merek `LuxeCart`.
- Tombol icon-only toggle password / kembali (`LoginScreen.tsx:200`, `RegisterScreen.tsx:88,216,260`) tidak memiliki `accessibilityLabel` & `accessibilityRole="button"`.
- Form tidak mengaitkan label ke `TextInput`, tidak memakai `autoComplete`/`textContentType`, memakai `fontSize: 14` (`LoginScreen.tsx:425`, `RegisterScreen.tsx:425`), dan tidak memindahkan fokus ke field error pertama saat validasi gagal.

## 2. Ruang Lingkup Perubahan
1. **Rebrand ke Shoply:** Ganti seluruh teks `LuxeCart` di `LoginScreen`, `RegisterScreen`, dan `AuthHeader` menjadi **Shoply** dengan copy Bahasa Indonesia yang konsisten.
2. **Gunakan `InputField` & `Button`:**
   - Input minimal `fontSize: 16`, label terkait, `autoComplete` (`email`, `password`, `name`), `textContentType`, dan kontras error WCAG AA.
   - Saat validasi gagal, tampilkan pesan error spesifik dan pindahkan fokus (`ref.focus()`) ke field error pertama.
   - Beri `accessibilityLabel` & `accessibilityRole="button"` serta hit area ≥ `44x44px` pada tombol toggle password dan tombol kembali.
3. **Hapus Pre-filled Default & Dead Code:** Kosongkan nilai awal input email/password (sisakan tombol sekunder opsional *"Isi Akun Demo"* bila diperlukan untuk demo lokal, tanpa hardcode kredensial rahasia) dan bersihkan kode mati.

## 3. Acceptance Criteria
- Tidak ada referensi `LuxeCart` pada layar autentikasi.
- Semua input memakai `fontSize: 16`, `autoComplete`/`textContentType`, dan fokus otomatis ke field error pertama.
- Semua tombol icon-only memiliki `accessibilityLabel` dan hit target ≥ `44x44px`.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit`
- Uji validasi form kosong, login salah, login sukses, dan registrasi baru.
