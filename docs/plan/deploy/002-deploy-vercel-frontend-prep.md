# DEPLOY-002 — Persiapan Vercel Frontend (`app.json` SPA Output, `vercel.json` & Dry-Run Build)

**Batch:** Deploy & Release (`001–003`)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [FE-001](../frontend/001-fe-app-identity-and-token-system.md), [FE-015](../frontend/015-fe-responsive-web-and-final-a11y-check.md)

---

## 1. Masalah yang Diselesaikan
- `frontend/app.json` saat ini menggunakan `expo.web.output: "static"` (SSG), padahal aplikasi memiliki dynamic routes seperti `/product/[id]` dan `/orders/[id]` yang bergantung pada data API runtime sehingga rawan gagal saat `expo export --platform web` atau menghasilkan 404 saat diakses langsung.
- Perlu verifikasi menyeluruh bahwa `frontend/vercel.json`, `frontend/.env.example`, dan hasil build lokal `dist/` kompatibel untuk hosting SPA di Vercel.

## 2. Ruang Lingkup Perubahan
1. **Ubah Output Web di `frontend/app.json`:**
   - Ubah `expo.web.output` dari `"static"` menjadi `"single"` (Single-Page Application) agar Expo Router menangani dynamic routes (`/product/[id]`, `/orders/[id]`) secara client-side tanpa kegagalan static pre-rendering.
2. **Verifikasi `frontend/vercel.json` & `frontend/.env.example`:**
   - Pastikan `frontend/vercel.json` memiliki `buildCommand: "npx expo export --platform web"`, `outputDirectory: "dist"`, serta SPA rewrite `{ "source": "/(.*)", "destination": "/index.html" }` agar refresh langsung pada URL dalam (deep link) tidak mengembalikan `404`.
   - Pastikan `frontend/.env.example` mencantumkan `EXPO_PUBLIC_API_URL` dengan contoh development lokal dan placeholder URL produksi Railway (tanpa rahasia).
3. **Dry-Run Build Lokal:**
   - Jalankan `npx expo export --platform web` di `frontend/` dan pastikan direktori `dist/` terbentuk bersih berisi `index.html` dan bundle aset tanpa error.

## 3. Acceptance Criteria
- `frontend/app.json` menggunakan `"output": "single"` di bawah `expo.web`.
- `frontend/vercel.json` memiliki konfigurasi build & SPA fallback rewrite ke `/index.html`.
- `frontend/.env.example` mendokumentasikan `EXPO_PUBLIC_API_URL` secara jelas tanpa nilai sensitif.
- Dry-run `cd frontend && npx expo export --platform web` selesai dengan exit code `0` dan menghasilkan `dist/index.html`.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit && npx expo export --platform web`
- Verifikasi keberadaan `frontend/dist/index.html` dan uji lokal routing langsung ke `/product/1` serta `/orders/1` tidak menghasilkan 404.
