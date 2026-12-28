# FE-002 — Persistent Auth Session & Clean API Client

**Batch:** Frontend Batch 1 (Foundation, Branding, Tokens & Auth)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [001-be-security-routes-and-envelope.md](../backend/001-be-security-routes-and-envelope.md)  
**Referensi Audit:** [better-interface-report.md](../../audit/better-interface-report.md) (Finding #7)

---

## 1. Masalah yang Diselesaikan
- `AuthContext.tsx:17-18` menyimpan `token` dan `user` hanya di `useState`; refresh di Expo Web atau menutup app langsung logout.
- `frontend/src/shared/services/api.ts` masih meng-hardcode IP lokal dan pada `api.ts:65` menampilkan instruksi developer (`php artisan serve --host=0.0.0.0`) ke end-user saat request gagal.

## 2. Ruang Lingkup Perubahan
1. **Persistent Storage Helper:** Buat utilitas storage lintas platform (AsyncStorage untuk native + `localStorage` aman untuk web) untuk menyimpan dan membaca `auth_token` dan snapshot `user`.
2. **Bootstrap Sesi di `AuthContext`:**
   - Saat aplikasi dimulai, baca token dari storage, panggil `GET /api/auth/me` untuk memvalidasi sesi, dan tampilkan state `isHydrating` agar layar tidak berkedip.
   - Tangani response `401 Unauthorized` secara global dengan auto-logout dan membersihkan token tersimpan.
3. **Rapikan `apiFetch` (`frontend/src/shared/services/api.ts`):**
   - Baca base URL dari `process.env.EXPO_PUBLIC_API_URL` dengan fallback development yang bersih.
   - Parse JSON envelope standar (`success`, `message`, `data`, `errors`).
   - Ganti pesan error teknis/developer (`php artisan serve --host=0.0.0.0`) dengan pesan Bahasa Indonesia ramah pengguna (mis. `"Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi."`).

## 3. Acceptance Criteria
- User tetap login setelah refresh halaman di Expo Web maupun buka ulang aplikasi di native.
- Token kedaluwarsa/tidak valid (`401`) otomatis membersihkan sesi dan mengarahkan ke login.
- Tidak ada instruksi developer yang muncul pada pesan error UI.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit`
- Uji login -> refresh web -> sesi tetap aktif -> logout -> sesi terhapus.
