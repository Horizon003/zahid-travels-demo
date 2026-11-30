# Codex implementation instructions — Zahid Travels demo

## Mission
Build and deliver the runnable application, not another plan, static mockup, image, or marketing website. Read `PRD.md` and `DM.md` in full before writing code. The PDF in `references/` is the previous client proposal. The web references in DM.md are design inspiration; do not replicate protected artwork. PRD governs functionality, DM governs design. Resolve any conflict in favor of safe demo behavior and documented sample data; record deviations. Do not stop after scaffolding.

## Working mode
1. Inspect the repository first, including existing package manager and project conventions. If empty, scaffold a React + TypeScript + Vite application with React Router, Tailwind CSS (or well-structured CSS tokens), accessible UI primitives and Lucide icons. Choose compatible stable package versions and commit the lockfile. Use existing framework if suitable; do not needlessly rewrite working code. No backend or secret keys needed. Use npm if no other package manager exists.
2. Build reusable design tokens, responsive shell, navigation, local generated SVG brand mark, favicon and splash. Implement the exact logo prompt in DM.md: use available image creation capability if appropriate, otherwise author the SVG directly. The project must contain actual assets; do not leave “generate logo later” notes. Avoid remote runtime image/font dependencies.
3. Implement strongly typed domain models, demo seed fixture, a single pure pricing engine using decimal.js or equivalent decimal arithmetic, validation, and a versioned local repository. Keep data-layer boundaries independent of React; future Firebase integration can replace the repository adapter. No live Firebase, airline or hotel API. Do not include any real personal data.
4. Implement all pages and user actions described in PRD.md. Store draft separately, never modify saved quotation snapshots when catalog settings change. Build real forms, search, filters, local CRUD, confirmations and accessible error states. Use real quote IDs and actual local persistence; no static fake stats. Maintain meaningful state when navigating or refreshing. Handle corrupt storage and write failures gracefully.
5. Implement functional customer quotation preview, print CSS and a true downloadable PDF (for example jsPDF with autotable, or another suitable library). Use same snapshot and calculation engine as UI. Include brand and demo watermark; hide costs/profit. Download from a real Blob or library output; no renamed HTML, external conversion server or print dialog masquerading as download. Add copy text and browser share with fallback; don't send anything automatically.
6. Implement optional guided sample tour that actually opens the sample workflow. Keep it dismissible, allow skip, never hide main actions. Add persistent Demo badge and a short local-data explanation. No login requirement; no fake claims of live sync.
7. Test and fix the application. Do not declare done if routes are broken, features are inert or builds fail. Run lint, typecheck, unit tests and production build. Where browser automation is available, run Playwright through complete desktop and mobile flows; capture screenshots for visual QA (no user data). If unavailable, explicitly disclose which checks could not run rather than inventing results.
8. Deliver a working local site and deployment-ready static build. Provide commands, build output directory, tested viewport sizes, sample workflow steps, and any known issues in README. If requested later, deploy only to authorized hosting; for static routing configure fallback to index.html. Do not create a paid resource or deploy without request. Keep EXE and APK outside this phase.

## Suggested project structure
```text
src/
  app/                 # router, shell, providers, splash
  components/          # accessible reusable controls and layout
  features/
    dashboard/
    package-wizard/
    hotels/
    services/
    quotations/
    settings/
  domain/              # types, pricing engine, validation, quote snapshot
  data/                # seeds, versioned repository, local storage adapter
  lib/                 # PDF export, formatters, share, utility functions
  styles/              # design tokens, responsive rules, print styles
public/
  brand/               # generated original brand assets
  favicon.svg
tests/                 # unit and optional browser integration tests
```
Use feature modules as a guideline, not an excuse to overengineer. Keep reusable components accessible. Prefer pure functions and simple state management (Context + reducer or Zustand if justified). Persist with a namespaced key, e.g. `zahid-travels-demo:v1`; use deterministic seed values and explicitly handle migration/reset. Do not leak internal pricing in PDF or copied customer text. Never use JS floating-point operations as the sole source of money precision. Use validated numbers and round at final display.

## Mandatory acceptance gates
- All routes load, navigation works and no visible primary button is a stub.
- At default fixture values prices are 273572, 284782, 303465.33, 340832 PKR per person. Rate 77 yields 274869, 286226.50, 305155.67, 343014.00. +10,000 ticket increases each price by exactly 10,000. Test per-group charge and room/per-bed units, zero nights, invalid pax, expired rates, rounding and immutable saved snapshots.
- Run desktop create → edit hotel → calculate → preview → save → download → reopen quote. Modify rates and verify the saved quote does not change. Refresh and verify saved data/draft persists. Confirm reset restores seeds. Verify unusual ticket warning and explicit confirmation.
- Inspect at 320/360/390/768/1024/1440 CSS px; at minimum browser-test 390 and 1440 if available. No page horizontal overflow, clipped prices, inaccessible mobile menus or covered sticky actions. Verify reduced motion and keyboard tab order. Check console errors.
- Inspect actual PDF: demo notice, accurate four prices, hotels/dates, no profit/wholesale prices, printable page layout and logo.
- `npm run build` succeeds; lint/typecheck/tests execute and results are accurately reported. If any tool is unavailable, include limitation. Never claim Firebase is connected or production-secure.

## Final response requested from Codex
Briefly describe completed functionality, local run and build commands, deployment steps, actual test outcomes, files of interest, demo limitations and remaining client inputs. Provide screenshots or preview URL only if actually generated/available. Keep source files and design assets in repo. Deliver working software, not just Markdown.
