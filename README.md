# Fairview City Library · Obituary Collection

A responsive, accessible Next.js visitor experience for the Library's obituary archive and funeral-home notices.

## Start

Use Node.js **20+**. Start the provided Express backend on port 3001, then run:

```bash
cp .env.example .env.local
npm ci
npm run dev
```

Open <http://localhost:3000>. Set `NEXT_PUBLIC_OBITUARY_API_URL` to the Express origin (local example above). The browser calls Express directly for search and record pages. Configure `FRONTEND_ORIGIN=http://localhost:3000` in the backend for local development.

## Features

- Search on initial load and on form submission (names, dates, obituary text, and location)
- Filter by record source and browse all records without a search
- Mobile-friendly record cards, accessible record dialog, shareable individual record pages, citation copying and original-source links
- Shareable search URLs, bounded pagination, loading / error / empty states
- Direct browser requests to the Express API, with origin-restricted CORS
- Print-friendly record details and reduced-motion accommodations

## Check

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

No historical records are seeded or invented by the frontend. The real MySQL `obits` table and configured funeral-home feeds drive the results.

## Shared library branding (updated)

The obituary collection now uses Fairview orange `#ff671f`, charcoal and warm paper, while keeping the existing search and record layout. A **Back to main site** link is present on the search page, record headers, unavailable records and the not-found page. Set `MAIN_SITE_URL` to the public main library website URL in Coolify; the default is `https://www.fairviewoklibrary.org/`. The API origin must be reachable from visitors’ browsers, not the Next.js container. Dependency versions and lockfile are unchanged; run `npm ci`, `npm run build` and verify existing search behavior before replacing the live deployment.


## Coolify: direct Express API requests (no Next.js proxy)

1. On the Express backend set runtime `FRONTEND_ORIGIN=https://obits.fairviewoklibrary.org` and redeploy. Preserve all existing database and verified TLS settings.
2. On the frontend remove the obsolete `OBITUARY_API_URL` variable. Set:

   ```env
   NEXT_PUBLIC_OBITUARY_API_URL=https://api-obits.fairviewoklibrary.org
   ```

   Enable Build Variable (and Runtime Variable if desired); Next.js embeds public values at build time. Rebuild/redeploy the frontend after changes. The production API origin above is also the built-in default. Do not set it to an internal Docker hostname or include `/obituary/search`.
3. Replace the old source tree or explicitly delete `src/app/api/obituaries/route.ts` from Git. This route is intentionally removed.
4. Visit the frontend, test searching, filters, pagination, opening a record, and refreshing the individual record URL. In browser developer tools, Network should show requests to the public API origin, not `/api/obituaries`.

Express still returns the same JSON contract; no database or record changes are made. Both search and record details fetch in client effects. Record pages now serve generic metadata and set the browser title after loading; record-specific server-rendered SEO previews are no longer generated. Invalid ID formats still return a Next.js 404; a missing valid ID displays a not-found state after the browser fetch (HTTP status of the HTML page is 200). This design intentionally removes frontend-server dependency on backend DNS. The underlying Docker DNS problem may still affect other services, including remote funeral home feeds.

## Saved database-backed notices

The Obits API now saves funeral-home notices in MySQL and searches persistent records instead of only the latest live feed. The existing `NEXT_PUBLIC_OBITUARY_API_URL` value and public routes remain unchanged. To import historical Excel records and trigger updates, use **Admin → Obituaries** on the main library website. Do not configure the private `OBITUARY_ADMIN_KEY` in the Next.js obituary frontend.
