# Indeks Hasil Implementasi — Shoply

**Progres Keseluruhan:** `27 / 28 Task Done` (`1 Pending`: rilis live & smoke test)  
**Dokumen Acuan:** [Master Roadmap & Task Plan](../plan/README.md) · [PRD.md](../PRD.md)

---

## Ringkasan Verifikasi

- **Backend (`3cbb39f`):** `35 PHPUnit tests / 266 assertions PASS`, `Pint --test 0 diff`
- **Frontend (`50d8865`):** `WCAG 2.2 AA 20/20 pairs >= 4.5:1 PASS`, `npx tsc --noEmit 0 errors`, `npx expo export --platform web 19 bundles PASS 0 errors`
- **Deploy Prep:** `railway.json` JSON & `route:list --path=up` PASS (`92d6501`); `app.json` `expo.web.output=single` & `npx expo export --platform web` PASS 19 bundles (`b92f8fd`)

---

## Backend Results (`docs/result/backend/` — 10/10 Done)

| ID | Result | Plan Terkait | Commit | Status |
| --- | --- | --- | --- | --- |
| BE-001 | [001-be-security-routes-and-envelope.md](backend/001-be-security-routes-and-envelope.md) | [Plan BE-001](../plan/backend/001-be-security-routes-and-envelope.md) | `032be43` | `Done` |
| BE-002 | [002-be-fix-cart-idor-and-validation.md](backend/002-be-fix-cart-idor-and-validation.md) | [Plan BE-002](../plan/backend/002-be-fix-cart-idor-and-validation.md) | `b2d2ab8` | `Done` |
| BE-003 | [003-be-product-stock-and-categories.md](backend/003-be-product-stock-and-categories.md) | [Plan BE-003](../plan/backend/003-be-product-stock-and-categories.md) | `000d919` | `Done` |
| BE-004 | [004-be-order-transaction-and-lifecycle.md](backend/004-be-order-transaction-and-lifecycle.md) | [Plan BE-004](../plan/backend/004-be-order-transaction-and-lifecycle.md) | `b1a5a45` | `Done` |
| BE-005 | [005-be-payment-consistency-and-ship-flow.md](backend/005-be-payment-consistency-and-ship-flow.md) | [Plan BE-005](../plan/backend/005-be-payment-consistency-and-ship-flow.md) | `f49946b` | `Done` |
| BE-006 | [006-be-user-profile-and-addresses.md](backend/006-be-user-profile-and-addresses.md) | [Plan BE-006](../plan/backend/006-be-user-profile-and-addresses.md) | `d0f6da9` | `Done` |
| BE-007 | [007-be-wishlist-persistence.md](backend/007-be-wishlist-persistence.md) | [Plan BE-007](../plan/backend/007-be-wishlist-persistence.md) | `5b2befb` | `Done` |
| BE-008 | [008-be-feature-flags-level1.md](backend/008-be-feature-flags-level1.md) | [Plan BE-008](../plan/backend/008-be-feature-flags-level1.md) | `9cac4f1` | `Done` |
| BE-009 | [009-be-production-db-and-cors-hardening.md](backend/009-be-production-db-and-cors-hardening.md) | [Plan BE-009](../plan/backend/009-be-production-db-and-cors-hardening.md) | `245ae75` | `Done` |
| BE-010 | [010-be-feature-test-suite.md](backend/010-be-feature-test-suite.md) | [Plan BE-010](../plan/backend/010-be-feature-test-suite.md) | `039f4e5` | `Done` |

---

## Frontend Results (`docs/result/frontend/` — 15/15 Done)

| ID | Result | Plan Terkait | Commit | Status |
| --- | --- | --- | --- | --- |
| FE-001 | [001-fe-app-identity-and-token-system.md](frontend/001-fe-app-identity-and-token-system.md) | [Plan FE-001](../plan/frontend/001-fe-app-identity-and-token-system.md) | `5dee188` | `Done` |
| FE-002 | [002-fe-persistent-auth-and-api-client.md](frontend/002-fe-persistent-auth-and-api-client.md) | [Plan FE-002](../plan/frontend/002-fe-persistent-auth-and-api-client.md) | `3dbcd61` | `Done` |
| FE-003 | [003-fe-fix-cart-sync-and-price-utils.md](frontend/003-fe-fix-cart-sync-and-price-utils.md) | [Plan FE-003](../plan/frontend/003-fe-fix-cart-sync-and-price-utils.md) | `aa18264` | `Done` |
| FE-004 | [004-fe-reusable-ui-primitives-and-a11y.md](frontend/004-fe-reusable-ui-primitives-and-a11y.md) | [Plan FE-004](../plan/frontend/004-fe-reusable-ui-primitives-and-a11y.md) | `c2fe340` | `Done` |
| FE-005 | [005-fe-auth-screens-ui-polish.md](frontend/005-fe-auth-screens-ui-polish.md) | [Plan FE-005](../plan/frontend/005-fe-auth-screens-ui-polish.md) | `1c1728b` | `Done` |
| FE-006 | [006-fe-home-and-categories-fix.md](frontend/006-fe-home-and-categories-fix.md) | [Plan FE-006](../plan/frontend/006-fe-home-and-categories-fix.md) | `0026630` | `Done` |
| FE-007 | [007-fe-catalog-search-sort-and-empty-state.md](frontend/007-fe-catalog-search-sort-and-empty-state.md) | [Plan FE-007](../plan/frontend/007-fe-catalog-search-sort-and-empty-state.md) | `de5dbd6` | `Done` |
| FE-008 | [008-fe-product-card-ui-polish.md](frontend/008-fe-product-card-ui-polish.md) | [Plan FE-008](../plan/frontend/008-fe-product-card-ui-polish.md) | `0abc5e7` | `Done` |
| FE-009 | [009-fe-product-detail-real-data-and-qty.md](frontend/009-fe-product-detail-real-data-and-qty.md) | [Plan FE-009](../plan/frontend/009-fe-product-detail-real-data-and-qty.md) | `8a2b0a0` | `Done` |
| FE-010 | [010-fe-cart-screen-ui-and-validation.md](frontend/010-fe-cart-screen-ui-and-validation.md) | [Plan FE-010](../plan/frontend/010-fe-cart-screen-ui-and-validation.md) | `a0eb462` | `Done` |
| FE-011 | [011-fe-checkout-screen.md](frontend/011-fe-checkout-screen.md) | [Plan FE-011](../plan/frontend/011-fe-checkout-screen.md) | `c43d218` | `Done` |
| FE-012 | [012-fe-orders-single-source-of-truth.md](frontend/012-fe-orders-single-source-of-truth.md) | [Plan FE-012](../plan/frontend/012-fe-orders-single-source-of-truth.md) | `1756c79` | `Done` |
| FE-013 | [013-fe-profile-and-address-management.md](frontend/013-fe-profile-and-address-management.md) | [Plan FE-013](../plan/frontend/013-fe-profile-and-address-management.md) | `52cf32d` | `Done` |
| FE-014 | [014-fe-wishlist-screen.md](frontend/014-fe-wishlist-screen.md) | [Plan FE-014](../plan/frontend/014-fe-wishlist-screen.md) | `ef83fd4` | `Done` |
| FE-015 | [015-fe-responsive-web-and-final-a11y-check.md](frontend/015-fe-responsive-web-and-final-a11y-check.md) | [Plan FE-015](../plan/frontend/015-fe-responsive-web-and-final-a11y-check.md) | `b92f8fd` | `Done` |

---

## Deploy Results (`docs/result/deploy/` — 2/3 Done)

| ID | Result | Plan Terkait | Commit | Status |
| --- | --- | --- | --- | --- |
| DEPLOY-001 | [001-deploy-railway-backend-prep.md](deploy/001-deploy-railway-backend-prep.md) | [Plan DEPLOY-001](../plan/deploy/001-deploy-railway-backend-prep.md) | `92d6501` | `Done` |
| DEPLOY-002 | [002-deploy-vercel-frontend-prep.md](deploy/002-deploy-vercel-frontend-prep.md) | [Plan DEPLOY-002](../plan/deploy/002-deploy-vercel-frontend-prep.md) | `b92f8fd` | `Done` |
| DEPLOY-003 | *(Menunggu URL produksi live)* | [Plan DEPLOY-003](../plan/deploy/003-deploy-release-and-smoke-test.md) | — | `Pending` |
