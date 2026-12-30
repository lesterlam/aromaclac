# AromaCalc Improvement Plan

**Version:** 3.0 · **Date:** 2026-12-29 · **Scope:** functionality + UI/UX · **Status:** ready for implementation, subject to the four defaults in §3

## 1. Summary

Three problems are live today and come before everything else:

1. **Offline does not work in production.** `manifest.webmanifest` is never emitted by the build, the service worker precaches it, the 404 fails the install, and an offline reload shows the browser's error page (F30).
2. **The app loses edits while you use it.** Naming an oil and then clicking "+ Oil" deletes the new row (F31). Reopening the app shows a blank recipe instead of your last one (F32).
3. **Restore is unsafe.** A file that fails validation is imported anyway, with no confirmation, replacing all recipes (F33). Non-English names are erased (F34).

Phase 0 fixes the build and adds the test tools; Phase 1 fixes data loss and safety scoring; Phases 2–4 cover UX, features and cleanup.

### How findings were checked

Evidence labels: **[R]** reproduced by running the code, **[S]** read in source. Runtime checks used a production build in headless Chrome with real mouse events, the live site, and a scratch Vitest probe.

Baseline on 2026-12-29: `npm test` passes (6 files, 100 tests). `npm run build` succeeds but omits the manifest. `npm run lint` **fails: 20 errors, 1 warning**.

### Constraints (from `AGENTS.md`)

Single-page app, no router, no state library, relative imports, named exports, `void` for fire-and-forget. New dependencies are limited to dev/test tooling plus declaring `zod`.

### Already works, leave alone

- Library search and empty states (`LibraryColumn.tsx:69-77`, `82-85`, `120-123`).
- System dark mode; stacked layout on small screens (`App.tsx:171`).
- Total and per-category "% of base oil" are already shown (`RecipeWorkspace.tsx:369-376`, `500-502`).
- Dexie 4.4.1 reopens a database whose version is newer than the code declares [R], so an additive schema bump can be rolled back.

## 2. Findings register

Severity: 🔴 data loss, safety or broken core promise · 🟠 user-visible bug · 🟡 UX/quality · ⚪ hygiene. IDs F1–F29 are kept from v2.0; corrected entries are marked †.

| ID | Sev | Finding | Evidence |
|----|-----|---------|----------|
| F1 | 🔴 | JSON backup omits the `baseOils` store | [S] `export.ts:13-34` |
| F2 | 🔴 | Restore merges oils, replaces recipes and ignores `baseOils`, while the dialog says "Replace All Data" | [S] `export.ts:89-142`, `ImportConfirmDialog.tsx:33-51` |
| F3 | 🟠 | `zod` is imported by app code but only installed through an eslint plugin | [R] `npm ls zod`; `validation.ts:1` |
| F4 | 🔴 | Auto-save has no flush when the page hides and no error handling; name drafts sit outside recipe state until 150 ms after blur, so flushing recipe state alone would still miss them | [S] `useAutoSave.ts:25-29`, `RecipeWorkspace.tsx:690-697` |
| F5† | 🔴 | Every auto-save overwrites the library limit with the recipe line's limit, including `null`. Half-typed values are saved too: pausing at "1" while typing "15" stores 1 | [S] `recipeRepository.ts:57-68` |
| F6 | 🟠 | "Remove" button rendered twice on empty categories | [S] `RecipeWorkspace.tsx:503-522` |
| F7 | 🟠 | Offline copy claims recipes "will sync" | [S] `SettingsPanel.tsx:275` |
| F8 | 🟠 | Drops are not clamped in the UI | [S] `RecipeWorkspace.tsx:711-713` |
| F9† | 🟠 | Volume accepts 0. Rows with a limit do show ⚠ at 0 ml, but the percentage reads "—" with no explanation; rows without a limit show nothing | [R] `aroma.ts:60-67` |
| F10 | 🟡 | Library oils cannot be created or edited, only deleted | [S] `LibraryColumn.tsx:103-110` |
| F11 | 🟡 | 930-line component with duplicated autocomplete | [S] `RecipeWorkspace.tsx:583-644`, `791-852` |
| F12 | 🟡 | Recipe delete is permanent, guarded only by `window.confirm` | [S] `App.tsx:114` |
| F13† | 🟡 | No recipe-level safety verdict. With all base parts at 0, rows are still scored against the target volume | [S] `RecipeWorkspace.tsx:67` |
| F14 | 🟡 | Categories cannot be reordered | [S] `RecipeWorkspace.tsx:483` |
| F15 | 🟡 | Messages are a single string with no variants or live region | [S] `App.tsx:158-169` |
| F16 | 🟡 | No first-run guidance in the workspace | [S] `recipeRepository.ts:173-188` |
| F17 | 🟡 | Settings and import dialogs have no focus management; Escape in the import dialog does nothing (it is a sibling of the settings panel, not a child) | [S] `SettingsPanel.tsx:127-224` |
| F18 | 🟡 | No recipe search or duplicate | [S] `App.tsx:94-109` |
| F19† | — | Superseded by F30: offline is not merely unverified, it is broken | — |
| F20 | ⚪ | Manifest pins portrait orientation; no 192 px maskable icon | [S] `vite.config.ts:54-73` |
| F21† | ⚪ | Dead code: `sanitizeForDisplay`, `sanitizeForAttribute`, `sanitizeForJson`, `validateBackupV2`, `isValidBackupStructure`, `checkDataLimits`, `sanitizeErrorMessage`, `parseImportPreview`, `InlineErrorFallback`. `dompurify` is used only by dead code | [S] grep: no non-test callers |
| F22 | ⚪ | Unused `src/assets/{hero.png,react.svg,vite.svg}` | [S] |
| F23 | ⚪ | Google Fonts runtime caching is unused | [S] `vite.config.ts:20-43` |
| F24 | ⚪ | `navigateFallbackDenylist` regex never matches | [S] `vite.config.ts:18` |
| F25† | 🟠 | In dev, the CSP meta tag blocks the inline React Refresh script. The cause is `script-src`, not `connect-src` as v2.0 said, so adding `ws:` would not fix it | [R] console error; `index.html:8` |
| F26 | ⚪ | `@types/dompurify` is a deprecated stub | [S] `package.json` |
| F27† | 🟠 | The public README claims "IFRA-compliant" safety calculations, certificates and age groups. None exist. This is a false safety claim | [S] `README.md` |
| F28 | ⚪ | No component or database tests; neither a DOM nor an IndexedDB is available to tests | [S] `vite.config.ts:81-84` |
| F29 | ⚪ | No CI | [S] |
| F30 | 🔴 | **Offline and install are broken in production.** `vite-plugin-pwa` 0.19.8 supports Vite ≤ 5; the repo uses Vite 8, and `legacy-peer-deps` in `.npmrc` hides the mismatch. The manifest is dropped from the build, so the service worker's precache hits a 404 | [R] live `/manifest.webmanifest` is 404; no registration survives; offline reload fails |
| F31 | 🔴 | **Stale writes drop edits.** Name inputs commit 150 ms after blur using the recipe captured at blur time. Name an oil, click "+ Oil": 2 rows, then 1. Click "New recipe" with a base-oil name focused: the app jumps back to the old recipe | [R] `RecipeWorkspace.tsx:690-697`, `869-876`, `129-140`, `218-236` |
| F32 | 🔴 | **The last recipe is never reopened.** `App.tsx:34` turns "loading" into `[]`, which marks hydration as done. Every visit starts on a blank recipe, and switching away saves that blank as another "New Recipe" | [R] `useRecipeNavigation.ts:23-42`, `App.tsx:42` |
| F33 | 🔴 | **Rejected files are imported anyway.** Any validation failure falls through to the legacy importer, which replaces all recipes without confirmation or limits. A v3 file opened in today's build takes this path and loses its library limits | [R] `SettingsPanel.tsx:67-78`, `export.ts:147-219` |
| F34 | 🔴 | **Restore corrupts names.** `sanitizeOilName` keeps ASCII only: "Néroli" → "Nroli", "薰衣草" → "", "Rose & Oud" → "Rose  Oud". CSV export is affected too | [R] `sanitize.ts:57-63` |
| F35 | 🔴 | **The app can create backups it cannot restore.** The UI allows titles over 100 characters, parts over 100 and volumes over 10 000; the import schema rejects all three | [R] `validation.ts:108-123` |
| F36 | 🔴 | **Split oils pass the safety check.** Two lines of the same oil at 0.8% each, limit 1%, both show as safe at 1.6% total | [R] `aroma.ts:42-78` |
| F37 | 🟠 | A max limit of 0 is treated as "no limit" but displayed as 0 | [R] `aroma.ts:53-56` |
| F38 | 🟠 | Settings shows "Caching app for offline use…" forever after the first visit, because `offlineReady` fires only at install time | [R] `SettingsPanel.tsx:228-279` |
| F39 | 🟡 | Library names are case-sensitive in Dexie but merged case-insensitively on import, so "Lavender" and "lavender" coexist until a restore | [S] `schema.ts:139`, `oilMerger.ts:122` |
| F40 | 🟡 | The "+" scale button is enabled but does nothing when any row has 0 drops; the "how to fix" advice for unsafe rows is a hover-only tooltip | [S] `RecipeWorkspace.tsx:258-259`, `390`, `738` |

## 3. Decisions

Work can start with these defaults. Changing one affects only the items listed.

| ID | Question | Default | Why | Affects |
|----|----------|---------|-----|---------|
| D1 | Should editing a limit in a recipe change the library? | Only when the library has no limit for that oil. Existing limits change only through an explicit library edit | Overwriting loosens limits silently. "Always keep the minimum" makes one typo permanent | 1.5 |
| D2 | Does restore replace or merge? | Replace everything, with one-click undo | Matches the dialog and what "restore" means | 1.9, 1.10 |
| D3 | What does a limit of 0 mean? | Not allowed; entering 0 clears the field to "None" | Matches current scoring without showing a misleading 0 | 1.3 |
| D4 | Does batch scaling edit the recipe? | No. It shows a calculated batch and offers "Save as new recipe" | Avoids rounding drift and needs no undo | 3.3 |

## 4. Goals and non-goals

**Goals:** no silent data loss; working offline use; safety results that hold for the whole recipe; keyboard and touch operability; automated checks for all of these.

**Non-goals:** cloud sync or accounts; the IFRA/age-group model (needs an authoritative data source); changing framework, router or state approach.

## 5. Phased plan

Effort: S ≤ 0.5 day, M = 0.5–2 days, L = 2–4 days, for one developer. Every logic change ships with its test. **For every 🔴 fix, the test is written first and must fail on the old code.**

### Phase 0 — Working build and test tools (3–5 days)

**Status 2026-12-29: implemented locally, not yet committed or deployed.** Checked in headless Chrome against a server with real 404s and the Netlify CSP: offline reload, install check, update prompt and dev hot reload all work. Still open: the first CI run on GitHub, and the live-site checks in §7 (steps 2–4).

| # | Item | Action | Files | Done when | Effort | Dep |
|---|------|--------|-------|-----------|--------|-----|
| 0.1 | Lint baseline | Fix 18 of the 20 errors: 13 `any` in `oilMerger.test.ts`, unused `err`, control-character regex, `parseImportPreview` export, two effects in `ReloadPrompt`. Add a targeted disable with a comment on the two `RecipeWorkspace` effects (`:592`, `:800`); 1.2 removes them | listed files | `npm run lint` exits 0 | S | — |
| 0.2 | Repair the PWA build (F30) | Upgrade `vite-plugin-pwa` to `^2.0.0` (verified in a scratch copy: manifest emitted with Vite 8.0.8). Upgrade `workbox-window` if the peer range needs it. Then remove `legacy-peer-deps` from `.npmrc`; dependencies resolved without it in the scratch copy | `package.json`, `.npmrc` | `dist/manifest.webmanifest` exists; after deploy, a second visit loads offline | S | — |
| 0.3 | Build check | Script that fails if any URL precached in `dist/sw.js` or linked in `dist/index.html` is missing from `dist/`. `vite preview` cannot catch this: it answers 200 with `index.html` | new `scripts/verify-dist.mjs` | Fails on today's build, passes after 0.2 | S | 0.2 |
| 0.4 | Test tools (F28) | Two Vitest projects: `node` (existing tests plus `fake-indexeddb`) and `jsdom` (`*.test.tsx`, Testing Library, user-event) | `vite.config.ts`, `package.json` | Existing 100 tests pass; one Dexie round trip and one component render pass | M | — |
| 0.5 | CI (F29) | On push and PR: `npm ci`, then lint, test and build + 0.3 as parallel jobs. Node 22 | `.github/workflows/ci.yml` | Green on `main`; a PR with a lint error fails | S | 0.1, 0.3, 0.4 |
| 0.6 | Dependencies | Declare `zod`. Delete the three unused sanitizers with their tests, then remove `dompurify` and `@types/dompurify` (F3, F26, part of F21) | `package.json`, `sanitize.ts`, `sanitize.test.ts` | `npm ls zod` shows a direct dependency; no `dompurify` references | S | — |
| 0.7 | Dev CSP (F25) | Drop the CSP meta tag; `netlify.toml` already sends the same policy as a header | `index.html` | Dev console has no CSP errors; editing a component keeps its state; live response still has the header | S | — |
| 0.8 | Honest copy and quick fix | Rewrite README features to match the app and remove IFRA claims (F27). Offline text becomes "Stored on this device only. Export a backup to move it." (F7). Delete the duplicate Remove button (F6) | `README.md`, `SettingsPanel.tsx:275`, `RecipeWorkspace.tsx:513-522` | No IFRA or sync claims remain; one Remove button | S | — |

Release after Phase 0: it restores offline use.

### Phase 1 — Data loss and safety (9–13 days)

| # | Item | Action | Files | Done when | Effort | Dep |
|---|------|--------|-------|-----------|--------|-----|
| 1.1 | Reopen the last recipe (F32) | Pass the raw live-query result (`undefined` while loading) to `useRecipeNavigation` and hold the workspace until it resolves. Add `isPristine(recipe)` and skip saving untouched blanks on switch | `App.tsx`, `useRecipeNavigation.ts`, `recipeRepository.ts` | Component test: save, remount → same recipe is open. Opening and switching adds no "New Recipe" rows | M | 0.4 |
| 1.2 | Remove stale writes (F31) | `onRecipeChange` takes an updater, `(r) => Recipe`. Move edits into pure functions that do nothing if the target id is gone. Commit names immediately on blur; keep suggestion clicks working with `onMouseDown` + `preventDefault`. Include `recipe.id` in base-row keys. Switch, create and delete read the current recipe from a ref, so a name committed by the same click is included | `RecipeWorkspace.tsx`, `App.tsx`, new `src/logic/recipeOps.ts` | Tests: name + "+ Oil" keeps both rows; "New recipe" with a name focused stays on the new recipe and saves the name to the old one | L | 0.4 |
| 1.3 | Number fields (F8, F9, F37) | Shared `NumberField` that holds a text draft and clamps on blur or Enter, never per keystroke (otherwise clearing "50" to type "25" would snap to the minimum). Drops 0–10 000 whole; volume 0.1–10 000; parts 0–100; limit empty or >0–100, with 0 → empty | new `src/components/NumberField.tsx`, `RecipeWorkspace.tsx`, `validation.ts` (limits) | Tests: clear and type "25" gives 25; 999999 drops → 10 000; volume 0 → 0.1; `abc` keeps the old value; typing "15" slowly never saves 1 | M | 1.2 |
| 1.4 | Reliable auto-save (F4) | Plain `createAutosaver({ save, delay, onError })` with `schedule`, `flush`, `cancel` and one save at a time; the hook wraps it. On `visibilitychange: hidden` and `pagehide`: commit the focused field, then flush. `beforeunload` warns while a save is pending. Delete and restore call `cancel` and wait for any running save first. Show failures in the message bar | new `src/lib/autosaver.ts`, `useAutoSave.ts`, `App.tsx` | Fake-timer tests: flush saves once; cancel prevents a save; failure calls `onError`; a deleted recipe is not re-created by a late save. Manual: type a name, switch tab, close → name kept. Writes during page close are best effort in browsers, hence the `beforeunload` guard | M | 1.2, 1.3 |
| 1.5 | Library limits (F5, F39) | Apply D1: saving a recipe adds missing oils and fills empty limits only. Match names case-insensitively. Add inline limit editing for library oils so existing limits can be corrected | `recipeRepository.ts:57-68`, `LibraryColumn.tsx` | Tests: library 5 / line 8 → 5; library 5 / line 3 → 5; library empty / line 3 → 3; line empty → unchanged; "lavender" does not duplicate "Lavender"; a library edit persists | M | 0.4, 1.3 |
| 1.6 | Keep names intact (F34) | Names: strip control characters, trim, cap at 100. React already escapes output. For CSV, use Papa Parse's `escapeFormulae`, because the old filter also happened to block spreadsheet formulas. Update the tests that expect `<` and `>` to be stripped (`sanitize.test.ts:115`, `122`) | `sanitize.ts`, `csvExport.ts`, tests | "Néroli", "薰衣草", "Rose & Oud" survive backup and CSV; a name starting with `=` is escaped in CSV | S | — |
| 1.7 | One import path (F33, F35) | `parseBackup(text)` picks a parser by version: 3, 2, or 1/missing (existing normalizers). All go through the same preview and confirmation. Newer versions are refused with a clear message. Remove the fallback in `onFile`. Clamp or shorten out-of-range values and report how many, instead of rejecting the file. Add matching `maxLength` in the UI. Keep the 5 MB cap; raise count caps above realistic use (10 000 oils, 5 000 recipes) and enforce them | `export.ts`, `validation.ts`, `SettingsPanel.tsx`, `RecipeWorkspace.tsx` | Tests: invalid file leaves the database unchanged; v1 file reaches the confirmation; a recipe with a 150-character title, 150 parts and 20 000 ml exports and restores with a report; 5 001 recipes are refused | M | 0.4, 0.6, 1.6 |
| 1.8 | Backup v3 (F1) | `{ version: 3, oils, recipes, baseOils }`. For v1/v2 files, rebuild base oils from recipe rows so a restore does not empty that library | `export.ts`, `validation.ts` | Export → clear → restore gives identical stores, including non-English names; a v2 fixture restores base oils | M | 1.7 |
| 1.9 | Undoable replace (F2) | Dexie v4 adds `snapshots: 'id'`. One transaction writes a snapshot of all stores, clears them and writes the file's data, so if the snapshot fails nothing is replaced. Settings offers "Undo last restore"; one snapshot is kept. A file download is not used as the safety net because the app cannot tell whether it was saved | `db/schema.ts`, `export.ts`, `SettingsPanel.tsx` | Tests: stores equal the file; undo returns the previous state; a forced failure changes nothing; a v3 database upgrades with rows intact | M | 1.4, 1.8 |
| 1.10 | Restore dialog and landing | Text: "This replaces all recipes and both oil libraries. You can undo it in Settings." Show counts for all three. Open the first restored recipe, or a blank one if there are none | `ImportConfirmDialog.tsx`, `App.tsx:147-152` | Component test: confirm and cancel paths; restoring an empty backup does not bring back the old recipe | S | 1.9 |
| 1.11 | Whole-recipe safety (F36, F13) | `recipeSafetySummary(recipe)`: group lines by name (trimmed, case-insensitive), add drops, apply the strictest limit among them, and mark the recipe "can't be scored" if volume or total parts is 0. Rows show the combined result and the fix as visible text (F40). Use the same function for CSV | `aroma.ts`, `RecipeWorkspace.tsx`, `csvExport.ts` | Tests: 0.8% + 0.8% at limit 1% → over; exactly at limit → OK; limit on only one of two lines still applies; no oils; zero volume; all parts 0 | M | 0.4 |

### Phase 2 — Interface (6–10 days)

| # | Item | Action | Files | Done when | Effort | Dep |
|---|------|--------|-------|-----------|--------|-----|
| 2.1 | Messages (F15) | `useToasts` with info/success/error and an optional action button. Info and success close after 5 s, or 10 s with an action; errors stay. At most 3. Live region always mounted | new `src/hooks/useToasts.ts`, `src/components/Toasts.tsx`, `App.tsx` | Component tests: expiry, sticky errors, action click | M | 0.4 |
| 2.2 | Shared `OilNameInput` (F11) | Merge both autocompletes into one combobox with `role`, `aria-expanded`, `aria-controls` and `aria-activedescendant` | new `src/components/OilNameInput.tsx` | Same tests pass for both row types: arrows, Enter, Escape, click | M | 1.2 |
| 2.3 | Split the workspace (F11) | `RecipeHeader`, `BaseOilSection`, `CategoryList`, `EssentialOilRow`; no behavior change | `RecipeWorkspace.tsx` and new files | Each file ≤ 300 lines; all tests unchanged and green | M | 2.2, 1.3, 1.11 |
| 2.4 | Safety card (F13) | Verdict (OK / over limit / can't be scored), worst oils and volume needed, from 1.11. Move the existing total here instead of showing it twice | new `src/components/SafetySummary.tsx` | Verdict matches the rows; status is not shown by color alone; screen readers hear changes in verdict, not every keystroke | M | 1.11, 2.3 |
| 2.5 | Touch and keyboard delete (F10) | Always show delete unless the device has hover (`@media (hover: hover)`), and reveal it on focus. A width breakpoint would leave it hidden on tablets | `LibraryColumn.tsx:106`, `139` | Visible at 1024 px on a touch profile; reachable by Tab on desktop | S | — |
| 2.6 | Dialogs (F17) | Use native `<dialog>` with `showModal()` for both, which provides focus containment and Escape. Focus Cancel first in the restore dialog | `SettingsPanel.tsx`, `ImportConfirmDialog.tsx` | In a browser: Escape closes only the top dialog and focus returns to the opener (jsdom does not cover this) | M | 1.10 |
| 2.7 | Offline status (F38) | Read status from `navigator.serviceWorker` (ready / not supported / not installed). Register once, in `ReloadPrompt`; remove its `console.log` calls | `SettingsPanel.tsx:228-279`, `ReloadPrompt.tsx` | A second visit shows "Ready for offline use"; a failed registration is not shown as "caching" | S | 0.2 |
| 2.8 | First-run hint (F16) | When the recipe is pristine, show a short hint pointing to "+ Oil" and the library. It goes away on the first edit, so nothing needs storing | workspace files | Shown on a fresh profile, gone after an edit | S | 1.1, 2.3 |
| 2.9 | Reorder categories (F14) | Sortable categories with their own drag handle. Tag drag items as `category` or `oil`: `handleDragEnd` currently treats a category id as an oil container | `CategoryList` | Mouse and keyboard reorder persist after reload; oils still move between categories and into empty ones | M | 2.3 |
| 2.10 | Scale buttons (F40) | Scale using the smallest non-zero drop count, leave zeros alone, respect the 10 000 cap, add accessible names | `recipeOps.ts` | Tests with a 0-drop row and at the cap | S | 1.2 |

### Phase 3 — Features (5–8 days)

| # | Item | Action | Files | Done when | Effort | Dep |
|---|------|--------|-------|-----------|--------|-----|
| 3.1 | Duplicate recipe (F18) | Copy with new ids for recipe, categories and lines; title "X (copy)", "X (copy 2)", kept within 100 characters. Save the current recipe first | `recipeRepository.ts`, `App.tsx` | Tests: content equal, no shared ids, unique titles | S | 1.4 |
| 3.2 | Recipe search (F18) | Replace the `<select>` with a searchable list over title and description | new `src/components/RecipePicker.tsx` | Keyboard-only: open, filter, choose, Escape; empty state shown | M | 2.2 |
| 3.3 | Batch calculator | Per D4: bottles × size gives target volume and drops. Parts stay as they are because they are ratios. Drops round to whole numbers and safety is re-checked after rounding | `aroma.ts` (`scaleRecipe`), new `src/components/BatchPanel.tsx` | Tests: ×2 doubles volume and drops; parts unchanged; rounding that goes over a limit is flagged; caps respected; source recipe unchanged | M | 1.11, 2.3 |
| 3.4 | Trash (F12) | Optional `deletedAt` on recipes. It is not indexed, so no schema change is needed; filter in code. Delete shows a message with Undo; Settings lists trash with restore and delete forever; items older than 30 days are removed at startup. Exclude trash from the picker, reopening and backups. A restore clears trash, and undoing it brings trash back | `schema.ts`, `recipeRepository.ts`, `App.tsx`, `SettingsPanel.tsx` | Tests: delete → restore; a late auto-save does not undelete; day 29 kept and day 31 removed; trash absent from backups | M | 1.4, 1.9, 2.1 |
| 3.5 | Share one recipe | Export as `{ version: 3, kind: 'recipe', recipe }`. Importing this kind **adds** the recipe with new ids and fills missing library oils. It must never use the replace path, which would wipe the user's data to load one recipe | `export.ts`, `validation.ts`, `SettingsPanel.tsx` | Test: importing into a database with 3 recipes gives 4, the others unchanged; dialog says "Add recipe" | M | 1.7 |
| 3.6 | Add library oils (F10) | Create essential and base oils with an optional limit; duplicates (any letter case) show an error. Deleting offers Undo; recipes using the oil keep their rows | `LibraryColumn.tsx`, `recipeRepository.ts` | Tests: create, duplicate refused, delete and undo | M | 1.5, 2.1 |
| 3.7 | Manifest polish (F20) | `orientation: "any"`; padded maskable icons at 192 and 512 px (the current 512 px one is the ordinary icon reused) | `vite.config.ts`, `generate-icons.mjs` | Chrome's installability check reports no errors on the deployed site | S | 0.2 |

### Phase 4 — Cleanup and release check (1–2 days)

| # | Item | Action | Files | Done when | Effort | Dep |
|---|------|--------|-------|-----------|--------|-----|
| 4.1 | Dead code (F21–F24) | Remove what is left of F21, unused assets, Google Fonts caching and the no-op denylist | listed files | Lint, tests, build and 0.3 pass; grep finds no references | S | 1.7 |
| 4.2 | Error screen | Add "Copy error details" and wrap the header and settings, which have no boundary today. No extra sanitizing: React escapes the message | `ErrorBoundary.tsx`, `App.tsx` | Component test: a failing settings panel leaves the workspace usable | S | — |
| 4.3 | Release checklist | Run §7 on the deployed site and record the results in Appendix B | — | All steps pass | S | all |
| 4.4 | Docs | Update `AGENTS.md` (test projects, CI, schema v4) and the README | docs | Commands and architecture match the repo | S | 4.1 |

**Total: 24–38 working days.** Critical path: 0.4 → 1.2 → 1.3 → 1.4 → 1.9 → 3.4. Can run alongside it: 0.6–0.8, 1.6, 1.11, 2.5, 2.7.

## 6. Data compatibility

| Change | Existing data | If rolled back |
|--------|---------------|----------------|
| Dexie v3 → v4, adds `snapshots` (1.9) | Rows untouched | The old build opens a v4 database [R] and ignores the new store |
| Backup v2 → v3 (1.8) | v1 and v2 files still restore | **Do not open v3 files in old builds.** F33 means they are imported without confirmation, library limits are lost and names are stripped. Take a fresh v2 export before rolling back |
| `deletedAt` (3.4) | Missing means active | Trashed recipes reappear in an old build; nothing is lost |
| Library limit rule (1.5) | Stored limits kept | Old overwrite behavior returns |
| Name rule (1.6) | Names already damaged by an earlier restore cannot be recovered | Old stripping returns |

Release each phase separately so a problem can be traced and reverted. Once 0.2 ships, users have a working service worker for the first time, so later releases reach open tabs only through the update prompt. Test that prompt before releasing Phase 1.

## 7. Release checklist

1. `npm run lint`, `npm test`, `npm run build`, `node scripts/verify-dist.mjs` pass.
2. Live `/manifest.webmanifest` returns JSON, not a 404 page.
3. Visit, close, go offline, reopen: the app loads with the last recipe.
4. Deploy a change with a tab open: the update prompt appears, and accepting it keeps the current edits.
5. Name an oil, immediately click "+ Oil": both rows stay.
6. Back up, restore into a fresh profile, compare all three stores; undo the restore.
7. Keyboard only: create a recipe, reorder, restore a backup, delete and undo.
8. Phone and touch tablet: delete controls visible, touch targets at least 40 px.
9. axe scan of workspace, library, settings and restore dialog: no critical or serious issues.

## 8. Risks

| Risk | Likelihood | Response |
|------|------------|----------|
| PWA upgrade changes the update prompt | Medium | Checklist step 4 before Phase 1 ships |
| 1.2 touches every edit path | Medium | Write the failing tests first; keep the component split separate (2.3) |
| Native `<dialog>` behaves differently in tests | Medium | Verify in a browser; jsdom tests cover only confirm and cancel logic |
| Snapshot doubles storage during a restore | Low | One snapshot kept; if storage is full the transaction aborts and data is unchanged |
| D1 surprises users who set limits from recipes | Medium | Empty limits still fill in; 1.5 ships library editing in the same change |
| Removing `legacy-peer-deps` exposes other conflicts | Low | None appeared in the scratch copy. If one does, restore the setting with a comment; 0.3 still catches the failure it hid |

## 9. Success measures

| Measure | Today | Target |
|---------|-------|--------|
| Offline reload on the live site | Fails | Works (step 3) |
| Lint errors | 20 | 0, enforced by CI |
| Open 🔴 findings | 11 | 0 after Phase 1 |
| Open 🟠 findings | 9 | 0 after Phase 2 |
| 🔴 findings with a test that failed first | 0 | All (F30 through 0.3) |
| Backup round trip | Loses base oils and non-English names | Identical stores |
| Largest component file | 930 lines | ≤ 300 |

## 10. Later ideas

IFRA-style limits by product type and age (needs a trusted data source) · renaming library oils across recipes (names are the key) · list virtualization above roughly 100 recipes · theme toggle · category templates.

---

## Appendix A — Scoring rubric

Eight dimensions, 0–10 each, averaged. Target: above 9.0.

1. **Problem definition and scope** — evidence-backed findings, clear boundaries
2. **Functionality coverage** — the core promise is covered end to end
3. **UI/UX quality** — usability, accessibility and honest feedback
4. **Prioritization and phasing** — order follows severity and dependencies
5. **Technical feasibility** — changes work in this codebase
6. **Risk and testing** — failure modes, migrations, rollback, verification
7. **Measurability** — observable targets with baselines
8. **Specificity** — an implementer can start without re-deriving context

## Appendix B — Review history

| Pass | Version | Score | Outcome |
|------|---------|-------|---------|
| 1 | 1.0 | 7.1 (self-scored) | Superseded |
| 2 | 2.0 | 9.3 (self-scored) | Source reading only; tests, build and lint were not run |
| 3 | 2.0 | **6.3** (independent, code executed) | See below |
| 4 | 3.0 | **9.2** (scored by the reviser after a full re-read) | Dimensions 1–8: 9.5, 9.5, 9, 9.5, 9.5, 9, 9, 8.5. Checked: every open finding maps to an item, dependencies only point backwards, estimates match the items, the PWA upgrade and Dexie rollback were tried. Held back by: the interface items have not been prototyped, D1–D4 are unconfirmed, and nobody else has scored it |

**Why v2.0 scored 6.3** (dimensions 1–8: 6, 5.5, 7.5, 5.5, 6.5, 5.5, 6.5, 7.5)

- Missed the most serious problems: F30–F36.
- 0.5 + 2.5 together would have wiped a user's library when importing a single shared recipe.
- 0.5 would have emptied the base-oil library when restoring a v2 file.
- 0.6 had no effect: rejected files fell through to the legacy importer (F33). Its 100-recipe cap would also have refused valid backups.
- 0.4 went ahead with the replace even if the safety backup failed.
- 0.7's test contradicted its own rule: the minimum of 5 and 3 is 3, not 5.
- 0.10 clamped on every keystroke, so clearing the field to type "25" would give "125".
- 0.8, 1.1 and the database items needed test tools that arrived in Phase 3 or were never listed (`fake-indexeddb`).
- 2.3 scaled base-oil parts, which are ratios. 3.5 fixed the wrong CSP directive.
- F13 said totals were not shown; they are.
