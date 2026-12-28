# Laporan Audit UI `/better-interface` — Shoply

**Verdict:** `Block`  
**Tanggal Audit:** 2026-12-28  
**Repositori:** `shoply` (branch `main`, commit `889f7f4`)

---

## 1. Scope & Stack

- **Scope:** Seluruh layar dan komponen frontend Shoply (`frontend/src/app/**`, `frontend/src/modules/**`, `frontend/src/shared/theme/colors.ts`).
- **Stack:** Expo 58, React Native 0.88, Expo Router, React Native `StyleSheet` + NativeWind v4 (`tailwind.config.js` terpasang, namun layar menggunakan `StyleSheet.create` + `COLORS`/`SPACING`/`BORDER_RADIUS` di `colors.ts`).
- **Convention docs ditemukan:** `README.md`, `backend/AGENTS.md`, `backend/CLAUDE.md`, `docs/PRD.md` (belum ada design-system doc atau UI ADR).

---

## 2. Coverage Table (7 Domain)

| Domain | Evidence Inspected | Result |
| --- | --- | --- |
| Accessibility | `SearchHeader.tsx`, `ProductCard.tsx`, `ProductDetailScreen.tsx`, `CartScreen.tsx`, `OrdersScreen.tsx`, `ProfileScreen.tsx`, `SettingsScreen.tsx`, `LoginScreen.tsx`, `RegisterScreen.tsx`, `(tabs)/_layout.tsx` | 4 findings (3 HIGH triggers, 1 MEDIUM) |
| Layout | `HomeScreen.tsx`, `CatalogScreen.tsx`, `CategoryChips.tsx`, `HeroBanner.tsx`, `ProductCard.tsx`, `ProductDetailScreen.tsx`, `CartScreen.tsx`, `OrdersScreen.tsx` | 2 findings (1 HIGH trigger, 1 MEDIUM) |
| Writing | Semua layar (`LoginScreen`, `RegisterScreen`, `HomeScreen`, `CatalogScreen`, `ProductDetailScreen`, `CartScreen`, `OrdersScreen`, `ProfileScreen`, `SettingsScreen`) | 3 findings (1 HIGH trigger, 2 MEDIUM) |
| Typography | `colors.ts`, `SearchHeader.tsx`, `LoginScreen.tsx`, `RegisterScreen.tsx`, `ProductCard.tsx`, `ProductDetailScreen.tsx`, `CartScreen.tsx`, `OrdersScreen.tsx` | 2 findings (2 MEDIUM) |
| Colors | `src/shared/theme/colors.ts` + pengukuran kontras exact WCAG 2.2 AA pada seluruh pasangan foreground/background | 2 findings (2 HIGH triggers) |
| UI Polish | `ProductCard.tsx`, `HeroBanner.tsx`, `CartScreen.tsx`, `OrdersScreen.tsx`, `ProfileScreen.tsx`, `SettingsScreen.tsx` | 1 finding (1 LOW) |
| Motion | `src/app/_layout.tsx`, seluruh layar (tidak ada `useReducedMotion` / press scale konsisten) | 1 finding (1 LOW) |

---

## 3. Ranked Findings (15 Findings)

1. **[HIGH — Accessibility | Trigger: No accessible name]**  
   Semua tombol icon-only (`SearchHeader.tsx:37,44,53`, `ProductCard.tsx:46,88`, `ProductDetailScreen.tsx:83,90,94`, `CartScreen.tsx:115,127,136,154`, `OrdersScreen.tsx:362,369,373`, `ProfileScreen.tsx:36,40,49`, `SettingsScreen.tsx:68`, `LoginScreen.tsx:200`, `RegisterScreen.tsx:88,216,260`) tidak memiliki `accessibilityLabel` & `accessibilityRole="button"`.

2. **[HIGH — Accessibility | Trigger: Destructive action without confirmation/undo]**  
   `CartScreen.tsx:115` (`removeFromCart(item.product.id)`) langsung menghapus item keranjang permanen saat ikon sampah ditekan tanpa konfirmasi atau Undo.

3. **[HIGH — Accessibility | Trigger: Minimum hit target / touch target]**  
   Tombol stepper kuantitas `24x24px` (`CartScreen.tsx:313-320`), tombol wishlist & add-to-cart `28x28px` (`ProductCard.tsx:163-173,221-228`), dan tombol header `padding: 4` (~30px) berada jauh di bawah target sentuh mobile `44x44px` dan berisiko salah tekan.

4. **[HIGH — Colors | Trigger: Failing text contrast WCAG 1.4.3 AA]**  
   - `COLORS.textMuted` (`#9E9E9E`) di atas `#FFFFFF`: **2.68:1** (wajib ≥ 4.5:1)
   - Placeholder `#A0A0A0` di atas `#F9FAFB`: **2.50:1** (wajib ≥ 4.5:1)
   - `#EE4D2D` di atas `#FFE600` (badge diskon `ProductCard.tsx:138`, `ProductDetailScreen.tsx:319`, `HeroBanner.tsx:140`): **2.89:1** (wajib ≥ 4.5:1)

5. **[HIGH — Colors | Trigger: Failing primary & error text contrast WCAG 1.4.3 AA]**  
   - `COLORS.primary` (`#EE4D2D`) dengan `#FFFFFF`: **3.66:1** (gagal AA 4.5:1 pada semua tombol CTA & header text 12–16px)
   - `#EE4D2D` di atas `#FFF0ED`: **3.30:1** (wajib ≥ 4.5:1)
   - `COLORS.error` (`#EF4444`) di atas `#FFFFFF`: **3.76:1** (wajib ≥ 4.5:1)
   - `COLORS.textSecondary` (`#757575`) di atas `#F5F5F5`: **4.23:1** (wajib ≥ 4.5:1)

6. **[HIGH — Layout | Trigger: Content/control clipped or unreachable / dead filter]**  
   `CategoryChips.tsx:15-52` tidak memiliki opsi reset `Semua` dan menggunakan ID kategori yang tidak ada di DB (`pulsa`, `food`, dll.), sehingga setelah user tap kategori apa pun seluruh produk hilang tanpa jalan kembali. Selain itu `HomeScreen.tsx:75-78` ("Lihat Semua") hanya `<View>` statis bukan tombol.

7. **[HIGH — Writing | Trigger: Misleading / dead-end error & fake data]**  
   `ProductDetailScreen.tsx:167-178` menampilkan spesifikasi palsu ("TrailTop Official / Max 150 KG") untuk semua produk; `OrdersScreen.tsx:267-314` & `SettingsScreen.tsx:87` memiliki tombol aksi yang hanya memunculkan `Alert.alert` dummy; error API di `api.ts:65` menampilkan instruksi developer (`php artisan serve --host=0.0.0.0`) ke end-user tanpa tombol Coba Lagi.

8. **[MEDIUM — Accessibility]**  
   Form `LoginScreen.tsx` & `RegisterScreen.tsx` tidak mengaitkan label ke `TextInput` (`accessibilityLabel`), tidak memakai `autoComplete`/`textContentType`, dan tidak memindahkan fokus ke field error pertama saat validasi gagal.

9. **[MEDIUM — Layout]**  
   Layout tidak memiliki `maxWidth` container untuk Expo Web desktop, sehingga kartu produk & form melar ekstrem di layar lebar; `HeroBanner.tsx:85` memakai fixed `height: 126` yang berisiko memotong teks saat font scale membesar.

10. **[MEDIUM — Writing]**  
    Inkonsistensi merek (`Shoply` vs `testing-app` vs `LuxeCart` vs `Shopee` vs `SPayLater`) dan campur bahasa (`CatalogScreen.tsx:39-40` memakai bahasa Inggris di tengah UI bahasa Indonesia).

11. **[MEDIUM — Writing]**  
    Copy dialog konfirmasi memakai `"Apakah Anda yakin..."` (`OrdersScreen.tsx:155`, `SettingsScreen.tsx:22`), tombol tidak verb-first, dan empty state di `HomeScreen.tsx:119` & `OrdersScreen.tsx:334` tidak menyediakan tombol aksi lanjutan (`Reset Filter` / `Mulai Belanja`).

12. **[MEDIUM — Typography]**  
    Semua `TextInput` menggunakan `fontSize: 12` (`SearchHeader.tsx:88`) dan `fontSize: 14` (`LoginScreen.tsx:425`, `RegisterScreen.tsx:425`) yang memicu auto-zoom di iOS Safari (Expo Web); harga & jumlah produk belum menggunakan `fontVariant: ['tabular-nums']`.

13. **[MEDIUM — Typography]**  
    Banyak teks UI penting menggunakan ukuran sangat kecil `8px–10px` (`HeroBanner.tsx`, `CategoryChips.tsx`, `ProductCard.tsx`, `ProductDetailScreen.tsx`, `OrdersScreen.tsx`) sehingga sulit dibaca di layar mobile.

14. **[LOW — UI Polish]**  
    Inkonsistensi gaya header antar layar (`OrdersScreen.tsx:415` header putih, layar lain header merah `COLORS.primary`) serta duplikasi badge/card border hardcoded `#F0F0F0`/`#D0011B`/`#FFE600` di luar `colors.ts`.

15. **[LOW — Motion]**  
    Tidak ada pengecekan `prefers-reduced-motion` (`useReducedMotion`) untuk transisi layar (`_layout.tsx:12`) dan belum ada feedback press scale konsisten (`0.96`) pada tombol aksi utama.

---

## 4. Verification

- `cd frontend && npx tsc --noEmit`: **PASS** (0 error).
- `cd backend && php -l routes/api.php && php artisan test`: **PASS** (2/2 `ExampleTest`).
- Perhitungan kontras WCAG 2.2 AA (Python exact luminance math): **6 pasangan warna GAGAL**.
- **Not verified:** Runtime visual inspection di browser/emulator (320px reflow, 200% zoom, keyboard tab order di Expo Web, screen-reader announcement) — wajib diverifikasi saat eksekusi [015-fe-responsive-web-and-final-a11y-check.md](../plan/frontend/015-fe-responsive-web-and-final-a11y-check.md).

---

## 5. Verdict

**`Block`** — Terdapat **7 temuan `HIGH`** lintas domain Accessibility, Colors, Layout, dan Writing (termasuk kegagalan kontras WCAG 2.2 AA pada warna primer/muted/error, tombol icon-only tanpa nama aksesibel, hit target di bawah 44px, filter kategori mati, dan data/error menyesatkan). Rilis diblokir hingga seluruh temuan `HIGH` dan `MEDIUM` diselesaikan sesuai roadmap di [plan/README.md](../plan/README.md).
