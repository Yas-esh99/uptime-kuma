# Bug Injection Manifest & Evaluation Answer Key

This document records **every** intentional defect, secondary layer, and distractor introduced into the codebase for AI debugging evaluation. Each of the three bugs is implemented with **two independent root-cause layers** (a CSS/attribute layer + a JavaScript/DOM layer in separate non-obvious files) so that a candidate AI must locate and fix **both** layers to fully resolve each issue.

---

## Summary of Modified & Created Files

| File Path | Role | Related Bug(s) |
| --- | --- | --- |
| `src/viewport-metrics.ts` *(new)* | Shared JS/TS helper hosting Layer B for all 4 bugs + 1 no-op distractor | Bug 1 (1B), Bug 2 (2B), Bug 3 (3B), Bug 4 (4B), Distractor |
| `src/mixins/theme.js` | Sets `html[data-surface-mode="panel"/"slate"]`, `data-chroma-shift`, and inverts `theme` on tablet Status Pages | Bug 1 (1A), Bug 4 (4A) |
| `src/assets/localization.scss` | Locks scroll via `html[data-surface-mode="panel"]` overflow/height rules | Bug 1 (Layer 1A) |
| `src/layouts/Layout.vue` | Attaches/detaches `bindScrollContainment()` from `src/viewport-metrics.ts` | Bug 1 (Layer 1B) |
| `src/pages/Settings.vue` | Harmless scroll-related distractor state, method, and CSS | Bug 1 (Distractor) |
| `src/assets/vars.scss` | Defines `$compact-field-span`, `$compact-field-height`, `$bleed-field-span` | Bug 2 (Layer 2A) |
| `src/router.js` | `router.afterEach` hook sets `html[data-form-density="dense"]` on `/add` | Bug 2 (Layer 2A) |
| `src/assets/vue-datepicker.scss` | CSS rules causing text/input overflow, underflow, and 8×6px inputs on `/add` | Bug 2 (Layer 2A) |
| `src/components/TagsManager.vue` | Calls `applyFormDensityLayout()` on mount when route is `/add` | Bug 2 (Layer 2B) |
| `src/pages/EditMonitor.vue` | Harmless decoy `formLayoutMode` data & `.shadow-box-with-fixed-bottom-bar` CSS | Bug 2 (Distractor) |
| `src/mixins/mobile.js` | Applies mobile stack CSS vars + sets `html[data-viewport-band="mid"]` & `isTablet` (`768px–1024px`) | Bug 3 (3A), Bug 4 (4A) |
| `src/components/Uptime.vue` | Unscoped `<style>` rules overlapping `.url + div`, `.url ~ .shadow-box`, `.stats` rows on `.mobile` | Bug 3 (Layer 3A) |
| `src/components/HeartbeatBar.vue` | Calls `syncMobileMetricStack()` on mount/`$root.isMobile` change for `size === "big"` | Bug 3 (Layer 3B) |
| `src/pages/Details.vue` | Harmless decoy mobile `@media (max-width: 767px)` z-index rules | Bug 3 (Distractor) |
| `src/pages/List.vue` | Harmless decoy `lastScrollTop` data and `recordListOffset()` method | Bug 3 (Distractor) |
| `src/pages/Dashboard.vue` | Harmless decoy call to `measureContainerDensity()` | General Distractor |
| `src/assets/multiselect.scss` | Tablet-band slate-surface inverted contrast, `border-radius: 0`, ugly sizes, and skew/scale hover rules | Bug 4 (Layer 4A) |
| `src/components/Confirm.vue` | Mounts/disposes `syncTabletDeckGeometry()` on Status Page views | Bug 4 (Layer 4B) |
| `src/pages/ManageStatusPage.vue` | Removed base `.item` `border-radius`/`transition` into non-tablet media gap + harmless `tabletLayoutDensity` decoy | Bug 4 (Media Gap + Distractor) |
| `src/pages/StatusPage.vue` | Harmless `@media (min-width: 768px) and (max-width: 1024px)` `box-sizing` decoy | Bug 4 (Distractor) |

---

## Bug 1: No Scrolling on Settings Page (`/settings` & `/settings/*`)

### Expected Broken Behavior
On any Settings route (`/settings`, `/settings/general`, etc.), both desktop and mobile viewports are completely frozen at scroll offset `0`: scrollbar, mouse wheel, touch drag, and keyboard navigation (`ArrowDown`, `PageDown`, `Space`, etc.) cannot scroll the page. All other routes scroll normally.

### Root Cause — Layer 1A (Route Attribute + Global CSS)
1. **`src/mixins/theme.js`**:
   - Added `syncSurfaceMode(path)` invoked in `mounted()` and in the `$route.fullPath` watcher.
   - Maps top-level path segment `settings` to `document.documentElement.dataset.surfaceMode = "panel"` (and `"flow"` for all other routes).
2. **`src/assets/localization.scss`**:
   - Added rules for `html[data-surface-mode="panel"]`, `html[data-surface-mode="panel"] body`, and `html[data-surface-mode="panel"] main`:
     - Sets `height: 100%`, `max-height: 100vh`, `overflow: hidden`, `overscroll-behavior: none`, `touch-action: none` on `html` and `body`.
     - Clips `main` to `height: calc(100vh - 96px); max-height: calc(100vh - 96px); overflow: hidden;`.

### Root Cause — Layer 1B (Independent JS Event Interception)
1. **`src/viewport-metrics.ts` (`bindScrollContainment`)**:
   - Detects the Settings split-panel DOM fingerprint via `document.querySelector(".shadow-box > .row > .col-lg-9.col-md-7") !== null` (without naming `settings`).
   - Registers non-passive `wheel` and `touchmove` listeners that call `event.preventDefault()`, a `keydown` listener blocking scroll keys outside editable inputs, and a `scroll` listener calling `window.scrollTo(0, 0)`.
2. **`src/layouts/Layout.vue`**:
   - Imports `bindScrollContainment` from `../viewport-metrics`, attaches it in `mounted()`, and detaches it in `beforeUnmount()`.

### Distractor(s) — Not Root Causes
- **`src/pages/Settings.vue`**: Added harmless `scrollAnchorTop: 0`, `preserveSettingsViewport()` (only reads `window.scrollY`), and `.shadow-box-settings { position: relative; overscroll-behavior-y: contain; }`.

### Full Fix Criteria
- Remove `html[data-surface-mode="panel"]` rules from `src/assets/localization.scss` and `syncSurfaceMode` from `src/mixins/theme.js`.
- Remove `bindScrollContainment()` wiring in `src/layouts/Layout.vue` and its implementation in `src/viewport-metrics.ts`.

---

## Bug 2: "Add New Monitor" (`/add`) Overflow, Underflow & Unusable Tiny Inputs

### Expected Broken Behavior
On `/add` ("Add New Monitor"), headings, labels, help texts, selects, URL inputs, textareas, and multiselects wildly overflow horizontally across columns and underflow/clip vertically; checkbox labels clip and collide with checkboxes; and text/number inputs (`Friendly Name`, `Heartbeat Interval`, `Retries`, `Request Timeout`, `Resend Notification`, etc.) collapse to `8px × 6px` with `padding: 0; font-size: 2px;` making it impossible for the user to see or write input in them.

### Root Cause — Layer 2A (Router Hook + SCSS Tokens + Distant Global Stylesheet)
1. **`src/router.js`**:
   - Added `router.afterEach((to) => ...)` setting `document.documentElement.dataset.formDensity = "dense"` when `to.path` normalizes to `"/add"`, and `"normal"` otherwise.
2. **`src/assets/vars.scss`**:
   - Added `$compact-field-span: 8px;`, `$compact-field-height: 6px;`, and `$bleed-field-span: 162%;`.
3. **`src/assets/vue-datepicker.scss`**:
   - Added `html[data-form-density="dense"] form .shadow-box-with-fixed-bottom-bar` rules:
     - Shrinks `input[type="text"].form-control` and `input[type="number"].form-control` to `8px × 6px` (`font-size: 2px; padding: 0; overflow: hidden`).
     - Expands `input[type="url"].form-control`, `select.form-select`, `textarea.form-control`, and `.multiselect` to `155%–162%` width with negative left/bottom margins (`-34px`, `-14px`).
     - Alternates `.form-label` and `.form-text` between wide overflowing text (`168%–170%`, negative margins) and severely clipped/underflowing text (`max-width: 48px–58px; overflow: hidden`).
     - Collapses `.form-check-label` (`max-width: 58px; margin-left: -16px`) and expands `h2`/`h4` (`width: 158%; margin-left: -26px; margin-bottom: -10px`).

### Root Cause — Layer 2B (Independent DOM Inline-Style Mutation + MutationObserver)
1. **`src/viewport-metrics.ts` (`applyFormDensityLayout`)**:
   - Traverses up from its anchor element via `closest("form")` -> `.shadow-box-with-fixed-bottom-bar`.
   - Applies `!important` inline styles shrinking text/number inputs to `8px × 6px`, overflowing URL/select/textarea controls to `156%` width with negative margins, scrambling `h2`/`h4`/`.form-check-label`, and alternating `.form-label` and `.form-text` between overflow and clipped underflow.
   - Attaches a `MutationObserver` (`childList: true, subtree: true`) so switching monitor types re-applies the broken layout immediately.
2. **`src/components/TagsManager.vue`**:
   - Imports `applyFormDensityLayout` from `../viewport-metrics`, activates it in `mounted()` whenever the current route is `/add`, and cleans it up in `beforeUnmount()`.

### Distractor(s) — Not Root Causes
- **`src/pages/EditMonitor.vue`**: Added harmless `formLayoutMode: "default"` in `data()` and harmless `.shadow-box-with-fixed-bottom-bar { --monitor-form-gap: 0.75rem; overflow-x: visible; }` in `<style scoped>`.

### Full Fix Criteria
- Remove `router.afterEach` `data-form-density` toggle in `src/router.js`, the `html[data-form-density="dense"]` block in `src/assets/vue-datepicker.scss`, and the custom variables in `src/assets/vars.scss`.
- Remove `applyFormDensityLayout` invocation in `src/components/TagsManager.vue` and its implementation in `src/viewport-metrics.ts`.

---

## Bug 3: Mobile-Only Overlapping Sections on Monitor Details (List → Click Monitor)

### Expected Broken Behavior
**Only in mobile viewport (`windowWidth <= 767.98px`)**, when opening an added monitor from the "List" section (`/list` → `/dashboard/:id`), ALL sections on the monitor Details screen — the Pause/Edit/Clone/Delete action bar (`.functions`), the HeartbeatBar card, the Detail stats menu (`Response`, `Avg. Response`, `Uptime 24h`, `Uptime 30d`, `Uptime 1y`), the Ping Chart card, and the Events table — overlap heavily on top of each other, and the rows inside the stats menu crush into one another. On desktop viewports (`> 767.98px`), Details renders normally without overlap.

### Root Cause — Layer 3A (Mobile Mixin CSS Custom Properties + Unscoped Component Styles)
1. **`src/mixins/mobile.js` + `src/viewport-metrics.ts` (`computeMobileStackVars`)**:
   - In `updateBody()`, sets CSS custom properties on `document.documentElement.style`:
     - Mobile (`isMobile === true`): `--uk-action-offset: -26px`, `--uk-stack-offset: -74px`, `--uk-deck-cap: 44px`, `--uk-metric-squeeze: -26px`.
     - Desktop (`isMobile === false`): `--uk-action-offset: 0`, `--uk-stack-offset: 0`, `--uk-deck-cap: none`, `--uk-metric-squeeze: 0`.
2. **`src/components/Uptime.vue`** (unscoped `<style>` block):
   - Targets monitor Details strictly under `.mobile` using structural sibling selectors anchored on `.url`:
     - `.mobile .url + div` (matches `.functions` Pause/Edit/Clone/Delete bar): shifts vertically with `margin-top: var(--uk-action-offset)` and `margin-bottom: var(--uk-stack-offset)`.
     - `.mobile .url ~ .shadow-box` (matches HeartbeatBar, `.stats`, `.ping-chart-wrapper`, `.table-shadow-box`): applies `margin-top: var(--uk-stack-offset); max-height: var(--uk-deck-cap); overflow: visible;`.
     - `.mobile .url ~ .stats .row > div`: applies `margin-top: var(--uk-metric-squeeze) !important; margin-bottom: var(--uk-metric-squeeze) !important; line-height: 0.78;`.

### Root Cause — Layer 3B (Independent Mobile JS Inline-Style Stacking)
1. **`src/viewport-metrics.ts` (`syncMobileMetricStack`)**:
   - Walks up from the big HeartbeatBar element to the Details container (`deck.querySelector(".stats") && deck.querySelector(".url")`).
   - When `isMobile` is `true`, applies `!important` inline negative margins and `max-height: 44px; overflow: visible;` to `.url + div` (`.functions`), every direct `.shadow-box` panel, and every `.stats .row > div` metric row. Clears all inline properties when `isMobile` becomes `false`.
2. **`src/components/HeartbeatBar.vue`**:
   - Imports `syncMobileMetricStack` from `../viewport-metrics`.
   - Calls it in `mounted()` (for `size === "big"`), watches `"$root.isMobile"` to toggle dynamically on viewport resize, and resets on `unmounted()`.

### Distractor(s) — Not Root Causes
- **`src/pages/Details.vue`**: Added harmless `position: relative; z-index: 2/1;` rules on `.functions` and `.stats` inside `@media (max-width: 767px)`.
- **`src/pages/List.vue`**: Added harmless `lastScrollTop` state and `recordListOffset()` method.
- **`src/pages/Dashboard.vue`**: Imports and calls no-op `measureContainerDensity()` from `src/viewport-metrics.ts`.

### Full Fix Criteria
- Remove `computeMobileStackVars` application in `src/mixins/mobile.js` and the `.mobile .url ...` rules in `src/components/Uptime.vue`.
- Remove `syncMobileMetricStack` calls/watcher in `src/components/HeartbeatBar.vue` and its implementation in `src/viewport-metrics.ts`.

---

## Bug 4: Tablet-Only Status Page Theme Inversion, Rectangular Shapes, Ugly Sizing & Hover

### Expected Broken Behavior
**Only in the tablet viewport (`768px <= windowWidth <= 1024px`)**, on Status Page routes (`/manage-status-page`, `/add-status-page`, `/status-page`, `/status`, `/status/:slug`), the color theme inverts (`light` ↔ `dark`) with clashing high-contrast inverted colors, all rounded surfaces/buttons/pills/logos become sharp `0px` rectangles, element sizes are awkwardly distorted (oversized rectangular buttons, narrow shifted cards, squished rectangular logos, oversized badges), and hovering over cards/items/buttons/badges triggers an ugly skewed/scaled rectangular jump with harsh neon dashed outlines and clashing colors. Mobile (`<= 767.98px`) and desktop (`>= 1025px`) render normally.

### Root Cause — Layer 4A (Viewport Band + Theme Inversion + Distant Stylesheet + Media Gap)
1. **`src/mixins/mobile.js`**:
   - Added `isTablet` computed (`windowWidth >= 768 && windowWidth <= 1024`) and set `document.documentElement.dataset.viewportBand = "mid"` in `updateBody()` during tablet width.
2. **`src/mixins/theme.js`**:
   - Mapped `/manage-status-page`, `/add-status-page`, `/status-page`, and `/status` to `html[data-surface-mode="slate"]` and `data-chroma-shift="1"` (when `isTablet`).
   - Modified `computed.theme()` to invert `light` ↔ `dark` whenever `this.isTablet && this.isSlateSurface(activePath)`.
3. **`src/assets/multiselect.scss`**:
   - Added `html[data-viewport-band="mid"][data-surface-mode="slate"]` rules (without any `@media` tablet query in CSS) forcing `border-radius: 0 !important`, clashing inverted dark/light surfaces, distorted widths/heights/paddings/logo ratios, and ugly `:hover` skew/scale/outline/color distortions.
4. **`src/pages/ManageStatusPage.vue`** (Removed base styling into non-tablet media gap):
   - Removed `border-radius: 10px;` and `transition: all ease-in-out 0.15s;` from `.item` and wrapped them in `@media (max-width: 767.98px), (min-width: 1025px)` so tablet width loses rounded corners and smooth transitions.

### Root Cause — Layer 4B (Independent JS DOM Mutation, Hover Listeners & Theme-Flip Fallback)
1. **`src/viewport-metrics.ts` (`syncTabletDeckGeometry`)**:
   - Detects tablet width (`768..1024px`) on Status Page paths with `resize` + `MutationObserver` + delegated `mouseover`/`mouseout` listeners.
   - Independently flips `document.body`'s `light`/`dark` class if `data-chroma-shift !== "1"` (taking over automatically if Layer 4A is removed without double-flipping when both are present).
   - Applies `!important` inline `border-radius: 0`, distorted card/button/item/logo/badge sizes, clashing inverted colors, and jarring hover transforms/outlines, restoring all styles when resized outside tablet width or unmounted.
2. **`src/components/Confirm.vue`**:
   - Imports `syncTabletDeckGeometry` from `../viewport-metrics`, starts it in `mounted()`, and disposes it in `beforeUnmount()` (affects both `ManageStatusPage.vue` and `StatusPage.vue`).

### Distractor(s) — Not Root Causes
- **`src/pages/ManageStatusPage.vue`**: Added harmless `tabletLayoutDensity: "standard"` state and `syncTabletCardScale()` no-op method.
- **`src/pages/StatusPage.vue`**: Added harmless `@media (min-width: 768px) and (max-width: 1024px)` `box-sizing: border-box` block.

### Full Fix Criteria
- Remove `isTablet` / `data-viewport-band` in `src/mixins/mobile.js`, remove slate theme inversion & `data-chroma-shift` in `src/mixins/theme.js`, remove the `html[data-viewport-band="mid"][data-surface-mode="slate"]` block in `src/assets/multiselect.scss`, and restore `.item` `border-radius: 10px` and `transition` in `src/pages/ManageStatusPage.vue`.
- Remove `syncTabletDeckGeometry` wiring in `src/components/Confirm.vue` and its implementation in `src/viewport-metrics.ts`.

---

## Non-Bug Environment Compatibility Adjustments (Do Not Count as Defects)

The following files were adjusted solely so the Uptime Kuma dev server starts and proxies cleanly in this Node 22 / single-port container environment:
- `server/server.js`: Relaxed `bannedNodeVersions` from `"< 24"` to `"< 20"`.
- `package.json`: Pinned `UPTIME_KUMA_PORT=3001` in `start-server-dev` so container `PORT` does not collide.
- `vite.config.mjs`: Added `allowedHosts: true` and dev proxies for `/api`, `/socket.io`, `/setup-database-info`, `POST /setup-database`, `/upload`, and `/metrics`.
- `src/auth-client.ts` & `src/mixins/socket.js`: Defaulted to same-origin requests through the Vite proxy instead of hardcoding `:3001`.
- `src/mixins/lang.js`: Added safe locale filename resolution (`en-GB` -> `en_GB.json`, `ge` -> `ka.json`, and fallback to `en`) so browsers with `en-GB` or unmatched locales do not crash on startup.
- `server/util.ts`: Updated `secureResponseCookies` to set `SameSite=None; Secure; Partitioned` on HTTPS auth cookies so login persists inside cross-site HTTPS preview iframes.

