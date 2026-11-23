# Settings Domain — Development Rules

This document is the source of truth for **adding to or changing the settings system**. It captures the architecture decisions, conventions, and the exact step-by-step checklists to follow so new settings stay consistent. Read it fully before touching anything in `app/Domains/Settings`, `config/settings.php`, `client/src/features/settings`, or the branding assets.

---

## 1. Architecture Overview

The settings system is deliberately **two-repo**: branding lives in files, structured data lives in one typed database store.

- **Branding (files)** — scalar settings → one small JSON file per key under `config('settings.storage_path')` (default `storage/app/settings`), named `<key>.json`. Example: `storage/app/settings/branding.json`. Branding images → files on the dedicated `branding` filesystem disk (`storage/app/branding`, see `config/filesystems.php`). One file per image kind, named `<kind>.<uploaded-extension>` (e.g. `logo.svg`, `favicon.png`). The public URL has **no extension** — it is a fixed route path versioned by file mtime.
- **Structured settings (database)** — anything typed that other domains own (today: the AI provider/model/agent registry and its default pointers, via `App\Domains\Ai`) is stored in the **`system_settings`** table (migration `2026_10_03_000001_create_system_settings_table.php`) through `Repositories/DatabaseSystemSettingsRepository.php` + the `SystemSetting` model, behind the `SystemSettingsRepositoryInterface` contract. Values are typed Setting objects; secrets are encrypted at rest. **Branding is the only file-stored exception** — every new settings surface belongs in `system_settings` as a typed Setting class, without a migration of its own.

```
storage/app/settings/branding.json   ← scalar settings (name, colors, theme tokens)
storage/app/branding/logo.svg        ← uploaded image files (kind + extension)
storage/app/branding/theme.css       ← generated theme tokens (do not edit)
```

### Data flow (public SPA)

```
app.blade.php
  ├─ <link rel="preload"> the uploaded logo/logotype URLs (SVG + raster)
  ├─ <link rel="stylesheet" data-theme-stylesheet> the generated, versioned theme.css
  ├─ window.__BRANDING__ = @json(Branding::data())            (branding payload: URLs + logo_is_svg flags + theme tokens, no markup)
  └─ @vite bundle → useBranding() seeds React Query from window.__BRANDING__
       ├─ useBrandImage(url, is_svg) → fetches SVG markup from the immutable URL, recolors to currentColor
       └─ writeBranding() → syncThemeLink(theme_url) swaps the theme.css link after a save
```

- `resources/views/app.blade.php` renders server-side brand values directly (title, favicon link, og/twitter meta, preload links) and injects `window.__BRANDING__` **before** the bundle loads.
- The client hook `useBranding()` (`client/src/features/settings/hooks/use-branding.ts`) reads that injected payload with `initialData` + `staleTime: Infinity`. There is **no public GET settings endpoint** — the server injects once; admin mutations write their own response back into the cache.
- Theme tokens (brand colors, radius, density, font) live in a generated `theme.css` on the branding disk, served from the public immutable `settings/branding/theme` route. The URL version is a **hash of the stylesheet content**, so it changes exactly when the theme changes (even same-second saves) and stays stable otherwise. app.css consumes the variables through `--branding-*` var-indirection with literal fallbacks, so load order versus the Vite bundle never matters and a missing stylesheet degrades to defaults.
- Brand colors flow to Tailwind via `--color-brand: var(--brand)` (see `client/src/assets/styles/app.css`), so utilities like `text-brand`, `bg-brand` follow the stored color automatically.
- SVG marks are **not** in the HTML payload: the server sanitizes them at upload time (see `Support/SvgSanitizer.php`), and the SPA fetches the safe markup from the immutable, preloaded versioned URL when `logo_is_svg` / `logotype_is_svg` is set.

---

## 2. File Map

### Backend (`app/Domains/Settings`)

| File | Responsibility |
|------|----------------|
| `Repositories/SettingsRepositoryInterface.php` | Persistence contract (`get`, `set`, `lastModified`, `flush`) — branding's file store |
| `Repositories/FileSettingsRepository.php` | JSON file implementation (atomic temp-file writes, request-scoped in-memory cache) |
| `Repositories/SystemSettingsRepositoryInterface.php` | Persistence contract for the typed `system_settings` store (put/get typed Setting objects, encrypted secrets) |
| `Repositories/DatabaseSystemSettingsRepository.php` | Database implementation over the `SystemSetting` model |
| `Models/SystemSetting.php` | Eloquent model behind `system_settings` — the one model of this domain, owned by the typed store, not by branding |
| `Services/SettingsService.php` | The single service: `branding()`, `updateBranding()`, `uploadImage()`, `deleteImage()`, `serveImage()`, `flush()`. Bound as a **singleton** in `AppServiceProvider`. |
| `Support/BrandingSettings.php` | Immutable DTO; `toArray()` **is** the JSON contract sent to the client. |
| `Support/Branding.php` | Static read facade for Blade (`name()`, `logoUrl()`, `data()`, …). |
| `Support/SvgSanitizer.php` | Allowlist SVG sanitizer used by `uploadImage()`; rejects malformed XML / DOCTYPE with a 422. |
| `Support/ThemeStylesheet.php` | Pure renderer: stored theme tokens → `theme.css` content (guards every value; font stacks come from the config allowlist). |
| `Enums/BrandingImageType.php` | One case per image kind; `filename()`, `routeName()`, `config($key, $default)`. |
| `Controllers/BrandingController.php` | Thin HTTP adapter over the service; one upload/delete/serve trio per image kind. |
| `Requests/UpdateBrandingRequest.php` | Validation for scalar fields. |
| `Requests/UploadBrandingImageRequest.php` | Validation for image uploads; derives the kind from the **last URL segment**. |
| `Resources/BrandingResource.php` | Wraps `BrandingSettings` as `{ data: { … } }`. |
| `routes/api.php` | Public + admin routes; required from root `routes/api.php`. |

Supporting config: `config/settings.php` (storage path + per-kind rules), `config/filesystems.php` (`branding` disk), `config/company.php` (default colors), `config/permissions.php` (`branding` group), `database/seeders/AuthorizationSeeder.php` (grant to admin role). The `settings:sanitize-branding-svg` command (`app/Console/Commands/SanitizeBrandingSvgCommand.php`) re-sanitizes SVG files stored before the upload allowlist existed.

### Client (`client/src/features/settings`)

| File | Responsibility |
|------|----------------|
| `types.ts` | `BrandingSettings` (must mirror DTO `toArray()` keys), `UpdateBrandingData`. |
| `api.ts` | `updateBranding`, `uploadBrandingImage(kind, file)`, `deleteBrandingImage(kind)`; `BrandingImageKind` union. |
| `hooks/use-branding.ts` | `useBranding()` (seeds from `window.__BRANDING__`), mutations + `writeBranding`, `useBrandingImage(kind)`. |
| `theme-link.ts` | `syncThemeLink(themeUrl)` → swaps the `<link data-theme-stylesheet>` after a save so theme changes apply without a reload. |
| `pages/settings-page.tsx` | Tabbed `/settings` page (tabs driven by permissions). |
| `pages/branding-settings-page.tsx` | The branding form; `IMAGE_SLOTS` config array + `BrandingImageSlot`. |

Shared pieces: `client/src/components/shared/image-upload.tsx` (generic upload surface), `client/src/components/navigation/logo.tsx` (`Logo`, `LogoType`, `useBrandImage`, `recolorSvgContent`, `sanitizeSvgContent`), `client/src/components/shared/qr-code.tsx`.

Other touch points: `resources/views/app.blade.php`, `client/vite-env.d.ts`, `client/src/lib/query-keys.ts`, `client/src/lib/permissions.ts`, `client/src/routes/_protected/settings.tsx`, sidebar nav (`nav-main.tsx`), and every component that renders `Logo`/`LogoType` or brand text.

---

## 3. Core Conventions (invariants)

1. **Two stores, one rule each.** Branding is JSON files + the `branding` disk — never move it into the database. Every other settings surface is a typed Setting class in `system_settings` (no new tables; the store is general) — never a new JSON file. Do not add ad-hoc tables/models for settings.
2. **snake_case** for JSON keys, API fields, URL segments, and config keys. The DTO property is camelCase (`logoUrl`), `toArray()` emits snake_case (`logo_url`).
3. **`toArray()` is the contract.** Any field you want the client (or Blade) to read must be added to `BrandingSettings::toArray()`, the PHPDoc array shape, the client `BrandingSettings` type, and `vite-env.d.ts`.
4. **`branding()` is memoized per request.** `SettingsService` caches it; every mutation reassigns `$this->brandingCache = $this->buildBranding()`. `flush()` clears both service + repository caches.
5. **Public image URLs are immutable & versioned.** GET routes serve with `Cache-Control: public, max-age=31536000, immutable` and the URL includes `?v=<file mtime>`. A re-upload → new mtime → new URL → never stale. Never change these routes to be mutable.
6. **The URL segment IS the enum value.** `UploadBrandingImageRequest::imageType()` does `BrandingImageType::tryFrom(end($segments))`. That is why the OG image uses `og_image` (underscore) in routes, config, and enum — **the segment must match the enum case exactly** or the upload 422s.
7. **Client must never detect SVG by URL extension.** The public URL (`…/settings/branding/logo`) has no extension. SVG-vs-raster is decided server-side and communicated via the `logo_is_svg` / `logotype_is_svg` flags.
8. **SVG logos are sanitized at upload, then fetched from their immutable URL.** `uploadImage()` runs every SVG through `SvgSanitizer` (element/attribute allowlist, DOM-based) before it touches the disk, so only safe markup is stored, served, and inlined. The SPA fetches the markup from the versioned URL (preloaded by Blade → warm HTTP cache) and rewrites fixed `fill`/`stroke`/`stop-color` to `currentColor` inside a `text-brand` element. The client-side regex sanitize (`sanitizeSvgContent`) stays only as a second line of defense for files stored before this gate existed — never as the primary mechanism.
9. **No image upload/delete endpoint is public.** All mutations sit behind `auth:sanctum` + `permission:branding.manage`. Public GETs are unauthenticated (serving images).
10. **Admin mutations return the full new `BrandingSettings`** (not a 204). The client writes that response into the React Query cache so the same tab updates instantly.
11. **Theme tokens come from the generated theme.css.** Blade links the versioned stylesheet (`<link data-theme-stylesheet>`); saving swaps the URL via `syncThemeLink`. Never inline CSS variables in Blade again, and never set `--branding-*` from the client — the stylesheet is the single source. Values are injected only through `var(--branding-*, fallback)` indirection in app.css, so stylesheet/bundle load order is irrelevant and a missing file degrades to the built-in defaults.

---

## 4. Adding a New Branding Image Kind (checklist)

This is the favicon/og_image playbook. Say the kind is `mark` (a stamp):

1. **`config/settings.php`** — add a block:
   ```php
   'mark' => [
       'filename' => 'mark',
       'allowed_types' => ['jpg', 'jpeg', 'png', 'webp', 'svg'],
       'max_size_kb' => 2048,
   ],
   ```
2. **`BrandingImageType` enum** — add `case Mark = 'mark';`. That string becomes the route segment, config key, and API kind all at once. Nothing else to implement (the trio methods are shared).
3. **`SettingsService::buildBranding()`** — resolve the file (`findImageFile`), URL (`imageUrl`), and — only if the client renders it inline — the `isSvgFile()` flag, then pass them to the DTO.
4. **`BrandingSettings` DTO** — add `markUrl` and (if inline-rendered) `markIsSvg` fields in **constructor order**, extend `toArray()` + its PHPDoc, and update `Branding::data()` PHPDoc. Add a `Branding::markUrl()` accessor only if Blade needs it.
5. **`BrandingController`** — add `uploadMark`, `deleteMark`, `mark` (serve) methods.
6. **`routes/api.php`** — add the public GET (`settings/branding/mark`) + admin POST/DELETE. The URL segment must be `mark`.
7. **Blade (`app.blade.php`)** — add whatever the kind needs (favicon → `<link rel="icon">`, og_image → og meta; a stamp may need nothing).
8. **Client** — `types.ts`, `vite-env.d.ts`, `FALLBACK_BRANDING`/`getInitialBranding`, `BrandingImageKind` union in `api.ts`, and an `IMAGE_SLOTS` entry in `branding-settings-page.tsx` (url accessor, placeholder, container className). If it is rendered inline anywhere, wire it through `useBrandImage(url, data?.mark_is_svg)`.
9. **Tests** — in `BrandingSettingsTest.php`, mirror the favicon tests: upload (asserts URL + `mark_is_svg` for SVG uploads), delete (asserts URL + flag false), immutable serve, 404-when-missing, invalid-type 422. Raster upload → `mark_is_svg` stays false. SVG upload asserts the stored file passed through `SvgSanitizer`.
10. **Verification** — see §7.

### Rules for `allowed_types` per kind
- `svg` and `ico` are NOT acceptable for the social-share (`og_image`) kind — keep its list to `jpg, jpeg, png, webp`.
- If a kind is not rendered inline, do not add the `*IsSvg` DTO field.

---

## 5. Adding / Changing a Scalar Setting

Example: add an `address` field to branding.

1. **`SettingsService::updateBranding()`** — add `'address'` to the field loop.
2. **`UpdateBrandingRequest`** — add `'address' => ['sometimes', 'nullable', 'string', 'max:255']` (Persian messages only if you need custom ones; keep hex regex rules for colors).
3. **`BrandingSettings` DTO** — add `address` (constructor, `toArray`, PHPDoc).
4. **Facade** — add `Branding::address()` if Blade renders it.
5. **Blade** — render it where appropriate (title/meta/header).
6. **Client** — `types.ts`, `vite-env.d.ts`, fallback seed, and the form field + schema on the branding page (use the existing `FormColorField`/`FormTextField` patterns). Use `writeBranding` response as the source of truth.
7. **Tests** — assert the update persists the value and the validation rejects bad input.

Rules:
- Every scalar lives in the **same `branding` JSON key** unless you are genuinely building a second settings group (see §6).
- Colors are **hex only** (`#rgb` or `#rrggbb`), validated server- and client-side.
- Theme tokens (`radius` `0–2rem`/`0–32px`, `density` `12–20px`, `font` key from `settings.branding.fonts`) are re-validated in `ThemeStylesheet` before they reach the CSS — a tampered settings file degrades to defaults instead of injecting styles.
- Do not store computed/derived values (`version`, image URLs, `theme_url`, SVG content) — those are derived at read time in `buildBranding()`.

---

## 6. Adding a New Settings Section / Tab

1. **Permission** (if section-gated): add a group to `config/permissions.php`, grant it to roles in `database/seeders/AuthorizationSeeder.php`, add the const to `client/src/lib/permissions.ts`, and re-run `php artisan db:seed --class=AuthorizationSeeder` (then `php artisan optimize:clear`). The settings route guard + tab gating read these permissions.
2. **Route** — extend `client/src/routes/_protected/settings.tsx` `validateSearch` enum with the new tab and add it to the `beforeLoad` permission list.
3. **Page** — add the section component and a `TabsTrigger`/`TabsContent` pair in `settings-page.tsx`, wrapped in `PermissionGuard`. Add a sidebar item in `nav-main.tsx` using `search: { tab: "…" }`.
4. Follow §4/§5 for whatever the section manages.

---

## 7. Verification (run all before finishing)

```bash
vendor/bin/pint --dirty --format agent          # PHP style (fixes, not --test)
php artisan test --compact --filter=Branding    # branding feature tests
npx tsc --noEmit                                # from client/ — TS types
npm run build                                   # from client/ — bundle
```

- Every PHP change is covered by a test — add/update `BrandingSettingsTest.php` alongside the change.
- **Windows gotcha:** `UploadedFile::fake()->create(...)` produces a 0-byte temp file on Windows. Use `UploadedFile::fake()->image('favicon.png', 32, 32)` for raster uploads or `UploadedFile::fake()->createWithContent('logo.svg', '<svg…>')` for SVG content assertions.
- After changing `config/permissions.php` or the seeder, re-seed and clear config/route caches before testing.

---

## 8. Frequent Mistakes to Avoid

- ❌ Detecting SVG from the URL (`/\.svg/` on the public URL) — the URL has no extension. Use the `logo_is_svg` / `logotype_is_svg` flags.
- ❌ Shipping SVG markup inside the HTML payload again (`logo_svg` / `logotype_svg` keys) — every response bloats and the markup bypasses the upload-time allowlist story. The SPA fetches the sanitized file from its immutable URL.
- ❌ Trusting the client-side regex `sanitizeSvgContent` as the security boundary — it is a fallback for legacy files only; `SvgSanitizer` at upload time is the real gate.
- ❌ A route segment that doesn't match the enum value (e.g. `og-image` vs `og_image`) — uploads 422.
- ❌ Forgetting to add a new field to both `toArray()` and the client `BrandingSettings`/`vite-env.d.ts` — the field silently never reaches the SPA.
- ❌ Making public image routes mutable or dropping the `?v=mtime` versioning — browsers cache forever and show stale logos.
- ❌ Adding a DTO `*IsSvg` field for kinds that are never rendered inline (e.g. `og_image`).
- ❌ Editing settings JSON by hand while a server is running — the service caches per request; prefer `php artisan tinker` or the admin UI, then hard-refresh.
