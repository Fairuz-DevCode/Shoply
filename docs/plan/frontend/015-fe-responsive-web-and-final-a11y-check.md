# FE-015 — Responsive Expo Web, Focus States, Reduced Motion & Final A11y Check

**Batch:** Frontend Batch 3 (Checkout, Orders, Profile, Wishlist & Web Polish)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** Seluruh task Frontend [001](001-fe-app-identity-and-token-system.md) s.d. [014](014-fe-wishlist-screen.md)  
**Referensi Audit:** [better-interface-report.md](../../audit/better-interface-report.md) (Findings #9, #15 & Verification section)

---

## 1. Masalah yang Diselesaikan
- Layout tidak memiliki `maxWidth` container untuk Expo Web desktop sehingga kartu produk dan form melar ekstrem di layar lebar.
- Fokus keyboard (`focus-visible`) pada Expo Web dan `prefers-reduced-motion` pada transisi layar (`_layout.tsx:12`) belum diverifikasi menyeluruh.
- Audit awal belum mencakup verifikasi runtime (320px reflow, 200% zoom, keyboard tab order di Expo Web, dan build produksi `expo export --platform web`).

## 2. Ruang Lingkup Perubahan
1. **Responsive Container untuk Expo Web:**
   - Terapkan wrapper container `maxWidth` (mis. `1024px` untuk katalog/home dan `640px` untuk form/checkout/auth, centered) agar tampilan desktop proporsional tanpa merusak tampilan mobile.
   - Pastikan grid produk beradaptasi responsif (2 kolom di mobile, 3–4 kolom di layar lebar).
2. **Keyboard Focus & Reduced Motion:**
   - Pastikan seluruh tombol, tautan, tab, dan input memiliki indikator fokus jelas di Expo Web (`focus-visible`) dan urutan tab logis.
   - Verifikasi `useReducedMotion` mematikan/menyederhanakan animasi transisi di `frontend/src/app/_layout.tsx` dan press scale.
3. **Verifikasi Akhir & Build Check:**
   - Uji reflow pada lebar `320px` dan zoom `200%` di Expo Web tanpa horizontal overflow atau teks terpotong.
   - Verifikasi `frontend/app.json` menggunakan `expo.web.output = "single"` (agar dynamic routes `/product/[id]` dan `/orders/[id]` aman di Expo Web SPA).
   - Jalankan dry-run `cd frontend && npx tsc --noEmit` dan `cd frontend && npx expo export --platform web` untuk memastikan build SPA Vercel (`dist/`) sukses bersih.
   - Perbarui status audit UI untuk memastikan seluruh temuan `HIGH` & `MEDIUM` pada [better-interface-report.md](../../audit/better-interface-report.md) telah terselesaikan.

## 3. Acceptance Criteria
- Tampilan Expo Web rapi di desktop maupun mobile (`320px` reflow & `200%` zoom tanpa overflow).
- `frontend/app.json` terverifikasi menggunakan `expo.web.output: "single"`.
- `npx tsc --noEmit` lulus dengan 0 error.
- Dry-run `npx expo export --platform web` menghasilkan folder `dist/` tanpa error.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit && npx expo export --platform web`
- Checklist runtime: 320px reflow, 200% zoom, keyboard tab order, dan `prefers-reduced-motion`.
