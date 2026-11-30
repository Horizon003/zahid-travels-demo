# Design Manual (DM)
## Zahid Travels & Tours — client-ready web demo

### 1. Direction
An elegant, calm, premium travel-operations workspace, not a tourism landing page. The operator should feel familiar with the Excel information but no longer need to think in cells. Use clear hierarchy and restrained color; functional density without clutter. English UI throughout, short natural labels and helpful microcopy. No generic AI dashboard with meaningless charts, neon gradients, excessive glassmorphism, huge empty hero, emoji icons, or repeated decorative images. All critical interactions should be real.

### 2. Brand system and original logo generation
Create an original local SVG asset, never download an existing travel agency logo or imply it is the official client logo. If an image generation capability is available, use the following prompt to generate an original mark and convert/prepare a clean vector or transparent asset. If unavailable, draw a polished SVG yourself using simple original geometric paths. Do not rely on an external logo API or broken remote image. Wordmark uses normal HTML text for accessibility and accurate spelling. Save `public/brand/logo.svg`, `public/brand/logo-mark.svg` and favicon; provide an inverted mark if needed. Reuse consistently on splash, sidebar, mobile header and quotation PDF.

**Logo generation prompt:** “Original premium vector identity for Zahid Travels & Tours, an Umrah travel agency. Design a distinctive minimalist monogram Z integrated with a flowing travel route or subtle pointed arch inspired by Islamic architecture, without sacred text, flags, official seals, religious claims or imitation of existing airline/travel logos. Deep emerald green, warm muted gold accent and clean ivory background. Balanced geometry, crisp edges, simple memorable silhouette recognizable at 24 pixels; sophisticated sans serif wordmark reading exactly ZAHID TRAVELS & TOURS. Flat vector, scalable, no gradients, no shadows, no mockup, no 3D. Create symbol-only and horizontal lockup versions; transparent background where possible.”

Brand is provisional until client supplies their official logo. App name: Zahid Travels & Tours; supporting line: Umrah Package Workspace. Splash: central logo, understated ivory canvas with faint abstract arch detail, short fade + scale motion; transition to dashboard, no intro sound. Reduced motion → immediately render app. Never block content on remote assets.

### 3. Design tokens
| Token | Value / use |
|---|---|
| Brand deep | #103E35 — sidebar and major brand accents |
| Primary | #086A55 — CTA, selected navigation, links |
| Primary hover | #075443 |
| Gold accent | #C59B54 — decorative highlights only; dark text on gold |
| Background | #F5F7F5 — workspace canvas |
| Surface | #FFFFFF — forms, cards, dialogs |
| Text | #182B27 — primary |
| Muted text | #52655F — supporting copy |
| Border | #DCE5DF — separators; interactive boundaries must meet contrast |
| Success | #166534; pale background #DCFCE7 |
| Warning | #92400E; pale background #FEF3C7 |
| Error | #B91C1C; pale background #FEE2E2 |
| Focus | #147D65 — 2 px visible outline with offset |

Typography: Inter or Manrope for UI, bundled if legally available or system sans fallback; use tabular figures for prices. Page title 28–32 px desktop, 22–26 mobile; section 18–20; body 14–16; labels at least 13; price cards 24–32. Spacing 4/8/12/16/24/32 px. Card radius 12–16, input 8–10. Thin borders, very soft shadows only on elevated layers. Lucide-style consistent 18–20 px line icons. Always text labels for important actions.

### 4. Layout by viewport
- Desktop ≥1200: 248 px persistent sidebar, 64–72 px header, content max 1440, generous 24–32 px padding. Wizard uses main form + 300–340 px sticky live summary; four price cards in one row when space permits.
- Tablet 768–1199: collapsible sidebar or drawer, 16–24 px padding; 2-column cards, optional summary beneath form.
- Mobile 320–767: compact branded top bar, accessible menu drawer and optional bottom navigation for Home, New Package, Hotels, Quotes (Settings/Services via menu). Single-column forms, 2-column price cards only if figures fit; otherwise stack. Sticky bottom wizard actions with safe-area padding, summary collapsible and never hides content. Replace dense tables with responsive record cards. No hover-only actions. Min recommended touch control 44×44 CSS px. Test 320, 360, 390, 768, 1024 and 1440 widths.

### 5. Screen blueprints
**Dashboard:** greeting + one primary CTA; four meaningful KPI tiles; quick actions and recent quotes. A subtle travel motif in small banner only if it does not reduce usable area. Sample tour button clearly visible. Use real local counts and no fictional trend percentages.

**Wizard desktop:** compact header, four-step progress indicator (Hotels / Services / Prices / Quote); content left, summary right. Hotel panels clearly labeled by city, side-by-side only at sufficient width. Show distance and nightly basis as secondary metadata below selector. Right summary updates as valid data changes, shows total nights, pax, exchange and selected package estimates. Mobile uses single-column stepper with “Step 1 of 4” and sticky actions. Back preserves data. Invalid next button explains why; focus first invalid input. Use clear decimal and currency input formatting without corrupting cursor position.

**Price cards:** same size, name, large PKR per person, group estimate secondary; clear inclusion note, expandable breakdown and no fake savings. Selection is optional visual comparison, not a booking. Price should never truncate. Use full digits with commas; keep two decimals when nonzero.

**Hotels and Services:** search, city/type tabs, active status filter, real count and add button; desktop table with name, location, distance, rates, active state and action menu. Mobile cards with same details and actions. Edit via drawer/dialog with labels, validation, currency/unit prefix and confirmation if archived. Distinguish no matches from empty catalog; action to clear search. Use no fake hotel photography. Small generic city icon is sufficient.

**Quote review:** white A4-style sheet on muted canvas, real brand mark, quote reference, clear hotel blocks, total nights, price table, terms and demo warning. Action toolbar outside printable document. On mobile, preview scales or becomes a reading layout without overflow; exported A4 remains consistent. Include/exclude list, contact fields only if supplied; never invent a phone number. Print/PDF must omit admin navigation and costs.

**History and settings:** status filters, clear timestamps, list/table, open/duplicate/archive. Settings sections: company, exchange/markup, rounding, reset. Use honest empty and error states, success toast after actual writes only. Confirmation dialog for destructive actions; no accidental reset.

### 6. Interaction and accessibility
- Use accessible native controls or headless primitives, keyboard-navigable combobox, proper label/description and aria-live for recalculation/error announcements without excessive noise. Dialog focus trap and restore. Avoid color-only distinctions; maintain WCAG AA contrast (4.5:1 for typical text). Never use tiny gray text for vital pricing. No fixed content hiding focus or mobile keyboard fields.
- Standard motion 150–220 ms, no heavy parallax; respect prefers-reduced-motion. Loading state only for real work; local actions normally immediate. Skeleton only if actually loading. Toasts for real operations; meaningful inline validation. No external photo/image loading needed. All pages should feel complete offline after assets are loaded.
- Use friendly microcopy: “Choose a hotel”, “Rates are shown per room per night”, “Please check the ticket amount”, “Your quote is saved on this browser”, “Demo rates are for illustration only.”

### 7. Visual and UX references (web research)
Use these verified search-result URLs as inspiration, not as permission to copy proprietary layouts or artwork. If browsing is available, inspect them first; if not, follow the detailed tokens and blueprints above. No screenshots or remote images are required at runtime. Keep the proposed client workflow and branding dominant.

| Reference | URL | What to take |
|---|---|---|
| Travel Admin Dashboard UI, Jos Pham | https://dribbble.com/shots/26161263-Travel-Admin-Dashboard-UI-Design | Travel-specific administration layout and clean visual hierarchy; avoid copying artwork |
| Travel Agency Admin Dashboard UI, Farzana Akhi | https://dribbble.com/shots/26381047-Travel-Agency-Admin-Dashboard-UI | Polished agency workspace concept, navigation and compact organization |
| Travel dashboard inspiration gallery | https://dribbble.com/search/travel-agency-dashboard | Compare layout options; choose a restrained admin interface, not a consumer booking homepage |
| shadcn/ui Dashboard blocks | https://ui.shadcn.com/blocks?category=dashboard | Responsive shell, sidebar, cards, data tables |
| shadcn/ui Sidebar | https://ui.shadcn.com/docs/components/base/sidebar | Collapsible desktop navigation and mobile drawer pattern |
| shadcn/ui Combobox | https://ui.shadcn.com/docs/components/base/combobox | Searchable hotel selector with keyboard support |
| GOV.UK Check answers | https://design-system.service.gov.uk/patterns/check-answers/ | Review before finalizing; easy back/edit without losing entries |
| WCAG 2.2 | https://www.w3.org/TR/WCAG22/ | Accessibility criteria for text, focus, inputs and targets |

Local reference: `references/Zahid_Travels_Software_Proposal.pdf`, especially pages 2–9 for the client-facing screen concepts. These are visual direction, not pixel-perfect mandates. Final UI should be more refined and practical than these conceptual wireframes.
