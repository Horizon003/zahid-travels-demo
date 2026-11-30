# Product Requirements Document (PRD)
## Zahid Travels & Tours — Umrah Package Workspace
Version 1.0 | Interactive client demonstration | English UI

### 1. Objective and source of truth
Build a polished, responsive web application that the travel agency owner can actually click, explore and use with sample data. Replace the familiar Excel workflow with a simpler workspace for selecting hotels, adding services, comparing four per-person prices and creating a customer quotation. This is a working prototype, not production booking software. The provided `references/Zahid_Travels_Software_Proposal.pdf` is the client-facing baseline (11 pages). Prior video inspection was visual only; exact spoken requirements and the underlying Excel formulas were not verified. Where this specification introduces rates, limits or features beyond that proposal, treat them as demo assumptions, not approved business policy.

### 2. Success criteria
- A nontechnical operator can generate a sample quotation in under two minutes without touching a spreadsheet.
- All primary navigation, search, forms, calculations, CRUD operations, filters, save, print and PDF download work; no dead buttons, placeholders or fake API successes.
- The experience adapts to a 360 px mobile viewport and a 1440 px desktop viewport, including the quotation workflow.
- Repeatable default demo inputs produce the four video example prices; new inputs recalculate correctly.
- A saved quotation retains the original numbers even after a hotel rate or exchange rate is edited.
- Demonstration requires no credentials, paid service, backend or network call to a travel provider.

### 3. Scope and boundaries
**In scope:** branded splash screen, dashboard, package wizard, hotel catalog and rate management, visa/BRNs and airline catalog, exchange-rate and profit settings, all four prices, client-ready sample quotation PDF, saved quotation history, local persistence, demo reset, guided tour and responsive desktop/mobile layouts.
**Out of scope:** actual hotel availability or reservations, real visa issuance or BRN creation, real-time supplier or exchange-rate feeds, payments, real customer accounts, passport uploads, production authentication, Firebase deployment, EXE/APK binaries. Future production architecture may replace the demo data repository with a secure Firebase-backed API. Do not add Firebase credentials now. An online web demo is the current deliverable; native apps are future deliverables.

### 4. Users and business problems
| Existing friction | Proposed user experience |
|---|---|
| Re-entering hotel information or switching Excel sheets | Search by hotel name or city; autofill saved location, distance and rates |
| Repeated manual pricing formulas | Calculate four categories automatically from one form |
| Extra-zero ticket error | Formatted currency and explicit confirmation for an unusual amount |
| New rate changes older calculations | Save immutable price and hotel snapshots |
| Manually formatting quotes | Preview and generate a branded PDF from saved values |
| Mobile Excel navigation | Touch-friendly four-step wizard and compact cards |
| Rate edits scattered across sheets | Single reusable rate catalog and settings |

### 5. Navigation and screen requirements
| Route | Purpose | Required interactions |
|---|---|---|
| `/` | Dashboard after splash | Quick create, sample tour, recent quotations, live local KPIs, open rate catalog |
| `/packages/new` | Four-step wizard | Hotels → Services → Prices → Quote; back/next, step state, live validation, save draft |
| `/hotels` | Hotel records | City tabs, search, filter active/archived, add/edit/archive, rate dates, reset filters |
| `/services` | Visa, BRNs, airlines | Tabbed searchable catalogs; add/edit/archive; currency and pricing unit labels |
| `/quotes` | Saved quotations | Search by ID/name, filter status/date, sort, open, duplicate, archive/delete with confirmation |
| `/quotes/:id` | Saved quotation | Read snapshot, PDF download, print, share text, duplicate into fresh editable draft |
| `/settings` | Demo controls | Company display settings, default exchange rate, default margin, rounding, reset demo |
| `*` | Not found | Friendly recovery link to Dashboard |

Use browser history and deep links; direct route refresh must work with the hosting configuration. Keep sidebar labels simple. The Prices and Quote stages are accessible through the wizard and not duplicated as confusing standalone data-entry forms. A demo badge is always visible. No real login gate. Optional simulated role switch is explicitly labeled “Demo role” and not represented as security.

### 6. Detailed interaction requirements
**Splash:** Original generated logo + wordmark, restrained entrance animation (roughly 0.8–1.2 s), then dashboard automatically. Show once per session, skip when reduced motion is requested; never block direct access or display a fake progress bar.

**Dashboard:** A welcoming heading, live counts for active Makkah hotels, active Madinah hotels and saved quotations, current configured SAR rate, primary “Create package” CTA, recent quotes with dates/status and links. Add “Try the sample package” which opens the seeded 20-night example. No fabricated revenue charts or invented booking metrics.

**Wizard step 1 — Hotels:** Searchable combobox for each city. Selected record reveals location, distance, currency and rate basis. Select arrival date (demo fixed default date, adjustable) and enter integer nights per city, derive total nights and checkout. Allow 0 nights in one city but require at least one night overall; hide the unneeded hotel. Apply a rate valid for the full selected stay (inclusive start, exclusive end); if no matching rate exists or the stay crosses a rate boundary, block progression with a clear warning and permit a manual demo override with reason. Do not silently pick an expired rate. Step 2 — Services: choose visa category, BRNs, airline, pax count, price, exchange rate, optional transport/service fee and margin. Show units prominently. Allow ticket override with explicit confirmation if above PKR 500,000 or below PKR 30,000 when nonzero; these are illustrative warning limits only. Zero ticket requires “Ticket not included” toggle. Exchange rate must be positive. Provide clear field errors and preserve entries when navigating back.

**Step 3 — Prices:** Four equally visible category cards in Sharing, Quad, Triple, Double order; per-person price and optional group estimate. Expandable internal breakdown for hotel stays, fixed services, SAR conversion, PKR extras and profit. Change inputs and observe instant recalculation; show exact inputs and rates being used. No sales recommendation badge unless the operator chooses one. Optional round-to-rupee or next PKR 100/500; default exact to two decimals (hide trailing .00). Display customer-facing rounded prices consistently.

**Step 4 — Quote:** Optional customer name or generic “Sample customer”; no actual personal data needed. Quote ID, issue date, travel dates, total nights, hotel names, distances, airline, four package prices, chosen inclusions/exclusions and validity note. Hide internal supplier costs, margin, exchange rate and cost breakdown. Clearly show “DEMO QUOTATION — NOT VALID FOR BOOKING” in app and export. Save a snapshot, generate actual downloadable PDF (A4), print cleanly, copy text and share via native browser share where available; fallback to copying text or download. WhatsApp action can open a prefilled text link only, not claim attachment delivery. Do not send anything automatically.

**Catalog management:** Add/edit hotels using form with city, name, location, distance in metres, category, shuttle status, active flag, sharing nightly per-bed price, Quad/Triple/Double nightly per-room price, effective range. Reject overlapping rate windows for a given hotel/room type. Archive rather than destroy hotel records referenced in saved quotes. Service records require name, type, amount, currency and pricing basis. Settings require positive rate and nonnegative margin. Local updates immediately affect new drafts only; existing drafts must explicitly refresh catalog rates and saved quotes never change.

**Saved quotes:** Snapshot of input labels, rates, calculated amounts, currency, rounding, date, settings, inclusion/exclusion and quote status. Save generates a unique local ID. Duplicate creates a new draft with original values and an explicit “Refresh rates” action; do not mutate original. Confirm archive or delete; show undo where feasible. Drafts and saved quotes are separate. Persist local catalog and draft state across refresh. Reset demo requires confirmation and restores seeded data; warn that all local changes will be removed.

### 7. Pricing and seed fixture (illustrative only)
All prices in demo are sample values, not supplier offers. The exact Excel calculation and 5 Pax meaning remain unconfirmed. The fixture below is intentionally constructed to reproduce the displayed four results, not claimed to be recovered source rates. Currency rate is PKR per SAR. Decimal arithmetic is mandatory; round at final display only. Sharing is per bed, other categories per room divided by occupancy. For each city/category: nightly rate × nights ÷ occupancy (Sharing divisor 1). Sum both city accommodation costs and applicable SAR service charges per passenger; multiply by exchange rate. Add PKR service charges per passenger, ticket per passenger and flat PKR profit per passenger. Per-group charges divide by positive pax count before conversion; no group discount or room inventory model. Optional group estimate = displayed per-person price × pax, explicitly a price estimate not a room allocation. Group occupancy mismatch warning for Quad/Triple/Double; never imply odd pax are guaranteed accommodation. Margin in this demo is flat per-person PKR; optional percentage only if implemented with tests and clear label.

| Seed field | Value |
|---|---|
| Makkah hotel | Emaar Al Khair Al Masi; Shahra Hijra; 850 m |
| Madinah hotel | Standard 1 Hotel / Elaf Quba; 450 m; location not provided |
| Nights | 10 + 10 |
| Makkah nightly sharing / room rates | 32 SAR per bed; 160 SAR per room for Quad, Triple and Double |
| Madinah nightly sharing / room rates | 27 SAR per bed; 135 SAR per room for Quad, Triple and Double |
| Visa category | “5 Pax (demo)” — illustrative per-person 575 SAR, pax count default 5 |
| BRNs | Illustrative per-person 132 SAR (not a verified BRN charge) |
| Airline / ticket | Saudi Airline; PKR 175,000 per person |
| Exchange / extras / profit | 76 PKR/SAR; extras 0; margin 0 |
| Rounding | exact two decimal places |

Expected seed results: Sharing 273,572.00; Quad 284,782.00; Triple 303,465.33; Double 340,832.00 PKR per person. For exchange 77: Sharing 274,869; Quad 286,226.50; Triple 305,155.67; Double 343,014.00. For ticket +10,000, all categories increase 10,000. Seed at least 3 additional fictional hotels per city with sensible sample rates and distinct names, and at least 2 fictional airline/service alternatives; label them “Sample”. Do not invent verified real hotel data or supplier availability. Seed validity must include default demo dates; use stable fixture dates or dynamically regenerate both dates and validity together on reset. Include a few distinct saved sample quotations, marked demo, generated via the actual calculation function rather than hardcoded.

### 8. Data and state
Hotel {id, city, name, location, distanceM, category, shuttle, active}; HotelRate {id, hotelId, roomType, nightlySAR, basis, validFrom, validToExclusive}; ServiceRate {id, kind, label, currency, basis, amount, active}; Settings {companyName, exchangeRate, marginPKR, rounding, quoteValidityDays, contactFields}; Draft {id, hotels, nights, arrivalDate, pax, rates, overrides, services, airline, ticket, exchangeRate, margin, step}; Quote {id, createdAt, status, immutableSnapshot, totals, version}. Use stable IDs, versioned local storage and migration/fallback; no real customer records. Storage failure should warn and leave app usable in-memory. Derive dashboard values from actual saved records. Validate date ranges, currency, finite numbers, integer nights/pax, and required fields.

### 9. Acceptance test matrix
| Test | Expected |
|---|---|
| Fresh load | Original logo, brief splash, usable dashboard, no secrets or credentials |
| Sample workflow | 20 nights, four exact expected default amounts, PDF and quote save work |
| Rate change to 77 | All four amounts match fixture in section 7 |
| Change ticket +10k | Each price increases exactly 10k |
| Edit or archive hotel | Search/list updates; new drafts use new valid records; old quote unchanged |
| Invalid amount, 0 pax, expired hotel rate | Clear inline errors; no NaN, invalid PDF or saved quote |
| Large ticket amount | Confirmation required, can cancel and correct |
| Back/next, refresh | Draft retained, selected hotels and inputs unchanged |
| PDF export | Actual .pdf with logo, demo notice, four prices, no margin/cost, A4 readable |
| Copy/share | Real copy or share/fallback with accurate feedback; no claim of delivery |
| Desktop and mobile | No horizontal page scroll, no clipped controls or price cards |
| Keyboard and reduced motion | Accessible labels, focus, dialogs and no forced motion |
| Reset | Confirm, restore deterministic seeds, clear previous demo data |

### 10. Future production requirements (not part of this build)
Original Excel workbook with all formulas/macros; approved hotel catalog and effective rates; meaning of 5 Pax, BRNs and exact group/pricing rules; company branding/contact/quotation terms; role and device requirements; audit/history and backup policies; approved supplier integrations. Then implement secured Firebase access, production data migration, server-side pricing verification, synchronization, backups and Windows/Android packaging separately.
