# FE-004 — Reusable UI Primitives & Accessibility Foundation

**Batch:** Frontend Batch 1 (Foundation, Branding, Tokens & Auth)  
**Status:** `Pending`  
**Prioritas:** `HIGH`  
**Dependensi:** [001-fe-app-identity-and-token-system.md](001-fe-app-identity-and-token-system.md)  
**Referensi Audit:** [better-interface-report.md](../../audit/better-interface-report.md) (Findings #1, #3, #11, #12, #14, #15)

---

## 1. Masalah yang Diselesaikan
- Tombol icon-only tidak memiliki `accessibilityLabel` & `accessibilityRole="button"`.
- Hit target tombol kecil (`24x24px`–`28x28px`) di bawah standar mobile `44x44px`.
- `TextInput` menggunakan `fontSize` 12–14px yang memicu auto-zoom di iOS Safari (Expo Web).
- Gaya header tidak konsisten antar layar, tidak ada `Toast` untuk feedback non-blocking/undo, dan tidak ada `useReducedMotion` maupun press scale konsisten (`0.96`).

## 2. Ruang Lingkup Perubahan
Buat komponen bersama di `frontend/src/shared/components/`:
1. **`AppHeader`:** Gaya header seragam untuk seluruh layar Shoply, tombol kembali/aksi dengan `minWidth: 44, minHeight: 44`, `accessibilityRole="button"`, dan `accessibilityLabel` wajib.
2. **`Button`:** Varian (`primary`, `secondary`, `outline`, `danger`, `ghost`), tinggi minimal `44px`, press scale `0.96` (dinonaktifkan bila `useReducedMotion()` aktif), loading state, dan warna token WCAG AA.
3. **`InputField`:** Label terkait eksplisit (`accessibilityLabel`), `fontSize: 16` (cegah auto-zoom iOS Safari), pesan error dengan kontras AA, serta support `autoComplete`/`textContentType` dan `ref` untuk fokus ke error pertama.
4. **`EmptyState`:** Ilustrasi/ikon, judul, deskripsi Bahasa Indonesia, dan tombol CTA lanjutan (`Reset Filter`, `Mulai Belanja`, `Coba Lagi`).
5. **`StatusBadge`:** Badge status pesanan/stok dengan kontras WCAG AA dan ukuran teks minimal `12px`.
6. **`Toast` (Provider + Hook):** Notifikasi non-blocking dengan dukungan tombol aksi (mis. `Urungkan` / Undo untuk hapus item keranjang).
7. **Helper `tabular-nums` & `useReducedMotion`:** Pastikan angka harga/kuantitas mendukung `fontVariant: ['tabular-nums']` dan transisi layar di `_layout.tsx` menghormati reduced motion.

## 3. Acceptance Criteria
- Seluruh komponen primitif memenuhi target sentuh ≥ `44x44px`, kontras WCAG 2.2 AA, `fontSize >= 16` pada input, dan props aksesibilitas lengkap.
- `Toast` mendukung pesan singkat + aksi Undo.

## 4. Verifikasi
- `cd frontend && npx tsc --noEmit`
