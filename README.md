# Zahid Travels & Tours

An interactive Umrah package workspace built with React, TypeScript and Vite. The demo uses sample records and versioned browser storage. It includes a four-step package builder, editable catalogs, quotation history and branded A4 export.

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The office demo uses browser-local accounts, quotes and orders. No booking supplier is connected.

## Try the sample workflow

1. Sign in as **Admin** or **Employee 1–4** with demo password `123`. From **Dashboard**, click **Try the sample package**. For a different starting point, choose a 10-, 14- or 20-night template, or select **Create quote** to enter your own itinerary.
2. Review 10 nights in Makkah and 10 in Madinah, from 15 January to 4 February 2027.
3. Continue to services. The sample uses a visa charge of SAR 575, BRNs of SAR 132, an airline ticket of PKR 175,000, 5 travellers and an exchange rate of 76 PKR per SAR.
4. Calculate prices and confirm Sharing **PKR 273,572**, Quad **PKR 284,782**, Triple **PKR 303,465.33** and Double **PKR 340,832** per person.
5. Review the quotation, optionally enter a sample customer name, then save and download the PDF. You can also print, copy customer text or use the system share sheet where supported.
6. Open a saved quote to download the PDF or open a prefilled customer message in WhatsApp. Change a hotel or the default exchange rate and reopen your saved quotation. It retains its original prices. **Duplicate into draft** makes an editable copy, and **Refresh rates** explicitly loads the latest catalog and defaults.
7. In **Settings**, use **Reset demo** to restore the original sample data.

## Office roles and billing

- **Admin** manages hotel rates, services, exchange rates, employee names and passwords. Archive a catalog record to hide it from new quotes. Archived hotels without references can be deleted.
- **Employee** builds quotes from the approved catalog. Both roles can select a saved quote's room option, enter an advance, and choose **Save order** or **Save & print**. The receipt records the staff member and has a searchable `ZT-0001`-style ID.
- Open **Recent Orders** to find a receipt, record a later payment, print, share via WhatsApp, download the receipt PDF, or export the filtered orders to PDF or Excel. The charts and filters use Pakistan dates.
- Under **Settings**, Admin can fetch the National Bank of Pakistan's published SAR TT selling rate, view its date and PDF, and apply it manually. Optional automatic refresh runs every 30 minutes while Admin is signed in. New and explicitly refreshed drafts receive the updated rate. Existing quotes and receipts retain their price snapshots.
- New quotes offer Single as well as the four original room choices. Single uses the explicit hotel rate where supplied and the full Double room rate otherwise.

## Production build and hosting

```sh
npm run build
npm run preview
```

Serve the contents of `dist/` at the root of an authorized HTTPS static host. Configure unknown application routes to return `index.html` with HTTP 200 so links such as `/quotes/UMR-0003` can be opened directly. The included `_redirects` implements this on hosts that support that file. Vercel uses the Vite preset and the SPA rewrite in `vercel.json`. The `/api/sar-rate` function fetches the public bank sheet and needs no credentials. On a static-only host, serve the same endpoint separately to enable live rates. Import the repository and select `main` as the production branch.

## Verification

```sh
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

If Chromium is already installed, use `CHROMIUM_PATH=/path/to/chromium npm run test:e2e` in place of the installation step.

- Sixteen unit tests cover fixture prices at rates 76 and 77, the PKR 10,000 ticket increase, room and group units, rounding, zero nights, invalid inputs, expired or overlapping rates, manual overrides, immutable snapshots and storage recovery.
- Seven Playwright scenarios cover the desktop and mobile workflows, search and keyboard selection, expired rates, unusual-ticket confirmation, persistence, archive and restore, duplicate and refresh, reset and direct route entry. Chromium was checked at **320, 360, 390, 768, 1024 and 1440 px**, with overflow and browser error checks.
- Browser tests capture screenshots, a downloaded PDF and a print PDF under `test-results/`. Both sample PDFs were checked for A4 size, logo, dates, the four customer prices and the demo notice. Internal pricing inputs are absent from the exported customer documents.

## Files of interest

- `src/domain.ts` has the typed pricing engine, validation and snapshot generation.
- `src/repository.ts` contains sample records and the versioned local repository.
- `src/wizard.tsx`, `src/catalog.tsx` and `src/quotes.tsx` implement the operator workflows.
- `src/pdf.ts` handles branded PDF export. `public/brand/` contains the provisional vector identity.
- `PRD.md` and `DM.md` contain the product and design specifications.

## Demo boundaries

Data stays in the current browser and origin. Clearing browser storage removes local changes. Each demo login has its own local draft. Orders, settings and quotations are shared among demo roles on the same browser. The role restrictions demonstrate the workflow. Real agency use requires server-side authentication, authorization, and shared storage. Native share availability depends on browser and device support, with a copy fallback.

Pricing is illustrative. Production work requires the original Excel workbook, approved hotel and service rates, confirmed 5 Pax and BRN rules, official branding, contact details and quotation terms. Live availability, reservations, visa issuance, Firebase synchronization, staff access, Windows and Android packaging are outside this demo. Three Dribbble references returned an access challenge, so the supplied design manual and PDF were the primary visual references.
