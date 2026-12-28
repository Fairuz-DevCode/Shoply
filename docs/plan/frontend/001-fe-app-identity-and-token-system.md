# FE-001 — App Identity (Shoply Rebrand) & WCAG 2.2 AA Token System

**Batch:** Frontend Batch 1 (Foundation, Branding, Tokens & Auth)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Referensi Audit:** [better-interface-report.md](../../audit/better-interface-report.md) (Findings #4, #5, #10, #13, #14)

---

## 1. Masalah yang Diselesaikan
- Identitas aplikasi masih tercampur: `testing-app` (`frontend/app.json`, `frontend/package.json`), `LuxeCart`, `Shopee`, dan `SPayLater`.
- 6 pasangan warna pada `frontend/src/shared/theme/colors.ts` gagal kontras WCAG 2.2 AA:
  - `COLORS.textMuted` (`#9E9E9E`) di atas `#FFFFFF`: **2.68:1**
  - Placeholder `#A0A0A0` di atas `#F9FAFB`: **2.50:1**
  - `#EE4D2D` di atas `#FFE600`: **2.89:1**
  - `COLORS.primary` (`#EE4D2D`) dengan `#FFFFFF`: **3.66:1**
  - `#EE4D2D` di atas `#FFF0ED`: **3.30:1**
  - `COLORS.error` (`#EF4444`) di atas `#FFFFFF`: **3.76:1**
  - `COLORS.textSecondary` (`#757575`) di atas `#F5F5F5`: **4.23:1**
- Masih banyak warna hardcoded (`#F0F0F0`, `#D0011B`, `#FFE600`) di luar `colors.ts` dan belum ada konfigurasi `frontend/vercel.json` & `frontend/.env.example`.

## 2. Ruang Lingkup Perubahan
1. **Rebrand Identitas App:** Perbarui `frontend/app.json` (`name: "Shoply"`, `slug: "shoply"`, `scheme: "shoply"`) dan `frontend/package.json` (`name: "shoply-frontend"`).
2. **Upgrade `frontend/src/shared/theme/colors.ts`:**
   - Gelapkan `COLORS.primary`, `COLORS.error`, `COLORS.textSecondary`, `COLORS.textMuted`, warna placeholder, dan pasangan warna badge diskon hingga **seluruh pasangan teks normal ≥ 4.5:1** dan komponen UI ≥ 3:1 sesuai WCAG 2.2 AA.
   - Tambah token semantik untuk surface, border, badge diskon, dan status pesanan agar tidak ada hex hardcoded di layar.
   - Tambah skala tipografi minimum (body ≥ 14px, label/caption ≥ 12px, input ≥ 16px — tidak ada teks UI penting 8px–10px) serta token `SPACING` dan `BORDER_RADIUS`.
3. **Kesiapan Deploy Vercel:** Tambah `frontend/.env.example` (`EXPO_PUBLIC_API_URL=http://localhost:8000/api`) dan `frontend/vercel.json` (SPA rewrite ke `/index.html`).

## 3. Acceptance Criteria
- Seluruh pasangan warna teks/latar di `colors.ts` lolos rasio kontras WCAG 2.2 AA (≥ 4.5:1) terverifikasi matematis.
- Tidak ada lagi nama `testing-app` pada konfigurasi app.
- `frontend/vercel.json` dan `frontend/.env.example` tersedia tanpa rahasia.

## 4. Verifikasi
- Jalankan cek kontras WCAG 2.2 AA terhadap seluruh pasangan token di `colors.ts`.
- `cd frontend && npx tsc --noEmit`
