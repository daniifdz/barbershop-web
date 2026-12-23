# barbershop-web

> **Demo project.** It runs on test data and is not a real booking service. Do not enter real personal data.

Web front end for a barbershop: a landing page and online booking. Customers create an account, choose a
service, a barber, a day and a time, and can see and cancel their appointments. The interface is in
Spanish and the product targets Spain only.

It consumes an existing API:
[barbershop-booking-api](https://barbershop-booking-api-3ogu.onrender.com/docs).

## Stack

React, TypeScript, Vite, React Router, TanStack Query, React Hook Form + Zod, openapi-typescript +
openapi-fetch, Vitest + Testing Library + MSW. No UI component library: the styles are CSS variables
(`src/styles/tokens.css`, `src/styles/app.css`) on top of the design kit copied into `public/assets/`.

## Running it

Requires Node 22 or later.

```sh
npm install
npm run dev        # http://localhost:5173
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm test` | Tests |
| `npm run lint` | ESLint |
| `npm run build` | Type check and production build into `dist/` |
| `npm run preview` | Serves the build on http://localhost:4173 |
| `npm run api:types` | Regenerates `src/api/schema.d.ts` from the API's OpenAPI schema |

GitHub Actions runs lint, tests and build on every pull request and on every push to `main`.

In `dev` and `preview` the app calls `/api`, which Vite proxies to the deployed API. The API sends CORS
headers, but it rejects local origins such as `http://localhost:5173`, so the browser cannot call it
directly from a local run.

> The proxy points at **production**: accounts and bookings made while developing are real. To use another
> API, start Vite with `API_PROXY_TARGET=http://localhost:8000`.

## Environment variables

Copy `.env.example` to `.env`. Everything prefixed with `VITE_` is embedded in the bundle and is public.

| Variable | Default | Meaning |
| --- | --- | --- |
| `VITE_API_URL` | empty (use the `/api` proxy) | Base URL of the API. **Required in production.** |
| `VITE_SHOP_NAME` | `Barbería` | Business name shown across the site |
| `VITE_SHOP_EMAIL` | empty | Contact email on the landing page and the privacy notice. Without a value, the site shows no contact email; on the real instance it is set in Vercel. |

## Deploying

`vercel.json` rewrites every path to `index.html`. Before the deployed site can work:

1. Set `VITE_API_URL` in the hosting provider.
2. Configure CORS on the API for the site's origin, allowing the `Authorization` and `Content-Type`
   headers, and add `Access-Control-Expose-Headers: X-Request-ID` so error reports can show that id.

## Content to replace

- **Photos.** Every image is listed in `src/content/images.ts`. Put a file in `public/fotos/`, set its
  `src` (for example `/fotos/hero.webp`) and update its `description`, which is the alt text. Entries
  without `src` draw a placeholder.
- **Location, contact and opening hours.** `src/content/shop.ts` holds example values. The headline and
  lead in `src/pages/Landing.tsx` also name the city and the hours.

## Technical decisions

**Taken slot (409).** Someone else can book a time between loading the list and confirming. The app explains
it, reloads the available times, keeps the chosen service, barber and day, clears only the time and moves
focus to the list. The same happens if the chosen time disappears on its own, for example when the list
refreshes on returning to the tab.

**Time zone.** The API returns UTC. Instants are always parsed with their offset and shown in
`Europe/Madrid`, whatever the browser's time zone; "today" is also Madrid's. `starts_at` is sent back
exactly as the API returned it, and only times the API offers can be selected. The calendar goes three
months ahead.

**Cold start.** The API sleeps on Render's free plan and takes about 50 s to wake. The notice
follows the app's own first requests (services and barbers), not a `/health` ping, which an ad blocker can
block while the API is fine. It shows a discreet "Arrancando el servidor…" if they are slow, and "El
servidor no responde" only when they fail after their retries (10 s per attempt, about 85 s in all).
Every screen has loading, empty and error states.

**Errors.** `src/api/errors.ts` turns every failure into one shape: a message plus per field messages. It
handles `422` with `detail` as an array or a string, never shows server internals, and prints the
`X-Request-ID` of a 5xx when readable. A 4xx never blames the server, and booking and cancelling have
their own messages.

**Session.** The JWT (30 minutes, no refresh) is kept in `localStorage`. A `401` ends the session and sends
the user to the login page, which returns them to where they were. The booking choice lives in the URL, so
it survives that trip and a reload. Login and register requests never carry the token. When a session ends
the query cache is emptied, and if `localStorage` is blocked or full the token is kept in memory.

**Privacy and account deletion.** `/privacidad` is the privacy notice. It takes the business name from
`VITE_SHOP_NAME` and the contact email from `VITE_SHOP_EMAIL`, and hides the email when that is empty.
Its "Tu sesión" section describes what `src/auth/session.ts` does, so keep them in step. Sign-up requires
ticking "He leído el aviso de privacidad"; the box is never sent to the API. Signed-in users can delete
their account from `/cuenta` after confirming with their password (`POST /auth/me/delete`): a wrong password
is shown on the field without ending the session.

**Password change.** Signed-in users can change their password from `/cuenta` (`POST /auth/me/password`), for
example a temporary one given by the administrator. The session stays open.

**Money and joins.** Prices arrive as strings and are formatted with `Intl` without float arithmetic.
`/appointments/me` carries only ids, so names and prices are joined on the client; the price shown is the
service's current one.

## Screenshots

<!-- Add them here, for example: ![Booking on desktop](docs/booking-1440.jpg) -->

| Screen | Desktop (1440) | Phone (390) |
| --- | --- | --- |
| Landing | | |
| Booking | | |
| My appointments | | |
