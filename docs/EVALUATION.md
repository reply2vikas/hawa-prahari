# Evidence by judging criterion

Each claim links to the file that proves it. Numbers are from `npm run check` on 25 Nov 2026.

## Problem statement alignment

| Brief                                           | Where                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Families and communities, tailored to lifestyle | Five personas (child, parent, senior, commuter, student) with different breathing rates ([`shared/exposure.ts`](../shared/exposure.ts)), precaution levels ([`shared/precaution.ts`](../shared/precaution.ts)) and notes ([`shared/recommendations.ts`](../shared/recommendations.ts)). Test: different households in the same air get different plans ([`shared/analyse.test.ts`](../shared/analyse.test.ts)). |
| Tailored to location, real-time data            | OpenAQ nearest station + Open-Meteo CAMS forecast ([`server/air.ts`](../server/air.ts)); source, station, distance and time on screen ([`client/src/components/AirNow.tsx`](../client/src/components/AirNow.tsx)); a city switch never keeps the old data ([`client/src/App.test.tsx`](../client/src/App.test.tsx)).                                                                                            |
| Low-emission daily routines                     | Morning/afternoon/evening plan with cleaner hours ([`shared/dayPlan.ts`](../shared/dayPlan.ts)).                                                                                                                                                                                                                                                                                                                |
| Indoor air quality hacks                        | Window timing, purifier, indoor smoke sources ([`shared/windowPlanner.ts`](../shared/windowPlanner.ts)).                                                                                                                                                                                                                                                                                                        |
| Sustainable alternatives                        | Commute swaps with monthly CO2 ([`shared/transport.ts`](../shared/transport.ts)).                                                                                                                                                                                                                                                                                                                               |
| Clearly explaining direct impact                | Every recommendation carries its computed numbers and a reason; Gemini rewording keeps them ([`docs/GENAI.md`](GENAI.md)).                                                                                                                                                                                                                                                                                      |
| GenAI is essential                              | Routine reading (Hinglish → structured household) and bilingual explanation ([`server/routine.ts`](../server/routine.ts), [`server/explain.ts`](../server/explain.ts)).                                                                                                                                                                                                                                         |

## Code quality

- Three layers with one direction of imports: `shared/` (pure engine, no I/O) ← `server/` (providers, Gemini, routes) and `client/` (React). See [CONTRIBUTING.md](../CONTRIBUTING.md).
- Strict TypeScript including `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`; zod at every boundary, in both directions.
- ESLint `strictTypeChecked` + `stylisticTypeChecked` with budgets: complexity ≤ 10, depth ≤ 3, ≤ 3 parameters, ≤ 80 lines per function, ≤ 250 lines per file. `npm run lint`: 0 problems.
- Every constant has a cited source ([`shared/sources.ts`](../shared/sources.ts), [`docs/METHODOLOGY.md`](METHODOLOGY.md)).
- Conventional commit history.

## Security

See [SECURITY.md](../SECURITY.md). Highlights: API keys only in server environment variables; strict CSP with no inline scripts or styles ([`vercel.json`](../vercel.json)); HSTS, nosniff, frame denial, permissions policy; zod `strictObject` on every request; body caps (4 KB / 32 KB) and JSON content-type checks; same-origin check on AI routes; per-client rate limits; generic error messages; coordinates rounded before leaving the server; React text rendering only (no `dangerouslySetInnerHTML`). Tests: [`server/handlers.test.ts`](../server/handlers.test.ts), [`server/prompt-injection.test.ts`](../server/prompt-injection.test.ts).

## Efficiency

- Provider calls run in parallel; air responses are cached per ~1 km cell for 10 minutes on the server and 5 minutes at the CDN (`s-maxage=300`); place search is CDN-cached for a day.
- Upstream timeouts: 5–8 s per provider; Gemini 12–15 s per model with a two-model chain.
- The engine is pure and memoised in React (`useMemo`); the window plan is 16 scenarios × 48 hourly steps (twice that when indoor smoke sources are compared).
- Two runtime dependencies besides React (zod, `@google/genai`); production bundle ~111 kB gzipped.

## Testing

- 153 tests in 21 files: unit, property-based (fast-check: index monotonic, inhaled mass additive, purifier never raises indoor PM2.5, concentrations never negative), provider adapters with recorded responses, route handlers (400/403/413/415/429/502), prompt injection, React UI with Testing Library.
- Coverage gate in CI: 90% lines/statements/functions, 80% branches. Actual: 99.2% lines, 97.9% statements, 99.0% functions, 86.2% branches.

## Accessibility

- Semantic landmarks, one `h1`, ordered headings, skip link, labelled controls, `aria-live` status messages, `aria-pressed` toggles.
- Every chart has a text alternative and an equivalent data table.
- Colour is never the only signal (badges have text; lines have legends and dash patterns).
- 44 px minimum targets, visible focus, dark mode, reduced motion, print styles, `lang="hi"` on Hindi text.
- axe-core runs on the full loaded app in the test suite with zero violations ([`client/src/App.test.tsx`](../client/src/App.test.tsx)); colour contrast is checked manually because jsdom cannot compute it.
