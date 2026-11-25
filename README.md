# AI Hawa Prahari (हवा प्रहरी): a winter-smog planner for Indian families

[![CI](https://github.com/reply2vikas/ai-hawa-prahari/actions/workflows/ci.yml/badge.svg)](https://github.com/reply2vikas/ai-hawa-prahari/actions/workflows/ci.yml)

**Live app:** _add the Vercel URL here_ · **Demo video:** _add link_ · PromptWars Virtual, Challenge 6: Urban Air Quality Assistant

AI Hawa Prahari ("air guardian") answers one household question on a smoggy day: **when should we go out, when should we open the window, and what does each choice change for each person?** Its signature feature, the **Khidki** ("window") planner, weighs smog coming in against stale air building up and picks the best hour to air your home. It uses live air data for any place in India, computes every number in code, and uses Gemini to read your routine and explain the plan in English or Hindi.

## Who it is for, and the problem it solves

| Question (from the brief)                           | How Hawa Prahari answers it                                                                                                                                                     | Code                                                                                                   |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| **Low-emission daily routines** for families        | Per-person day plan (morning, afternoon, evening) with PM2.5 breathed in for each activity and a cleaner hour for flexible ones                                                 | [`shared/dayPlan.ts`](shared/dayPlan.ts)                                                               |
| **Indoor air quality hacks**                        | Indoor model of PM2.5 and CO2 for your home; picks the best hour to air it, the worst hour to avoid, and the effect of a purifier and of skipping incense, coils or open frying | [`shared/indoor.ts`](shared/indoor.ts), [`shared/windowPlanner.ts`](shared/windowPlanner.ts)           |
| **Sustainable alternatives** with **direct impact** | Commute swaps with kg CO2 per month; every recommendation says why, with its numbers                                                                                            | [`shared/transport.ts`](shared/transport.ts), [`shared/recommendations.ts`](shared/recommendations.ts) |
| **Tailored to location**                            | Live data for the chosen place (search, sample, or rounded device location); switching city discards the old data                                                               | [`server/air.ts`](server/air.ts), [`client/src/hooks/useAir.ts`](client/src/hooks/useAir.ts)           |
| **Tailored to lifestyle**                           | Children, parents, seniors, commuters and students get different breathing rates, precaution levels and advice                                                                  | [`shared/exposure.ts`](shared/exposure.ts), [`shared/precaution.ts`](shared/precaution.ts)             |

## Try it in two minutes

1. Open the app. The **Delhi family** sample (parent, child of 6, grandparent) loads with live air for New Delhi.
2. Read **What to do today, and why**. Press **Explain with Gemini**, then **हिंदी में समझाएँ**.
3. In **Your household**, press **Use the example** and **Read with Gemini**. Check the draft, then **Apply**.
4. In **Khidki planner: when to open the window**, switch on _Mosquito coil at 21:00_ or set a purifier CADR of 300 and tick _Run the purifier while windows are shut_; the best hour and the charts update.
5. Pick **Mumbai commuter**, **Lucknow senior couple** or **Bengaluru student**: same app, different city, different advice.
6. Open **How this advice was made** for sources, assumptions and the AI activity log.

Sample households are inputs only; the air data is always fetched live.

## How it works

```
Browser (React)                     Vercel functions                   Providers
place, household ──GET /api/air──▶ round to ~1 km, cache 10 min ──▶ OpenAQ v3 (measured stations, 25 km)
                                                                  └▶ Open-Meteo (CAMS hourly forecast)
shared engine (pure TypeScript): index, inhaled mass, indoor PM2.5 + CO2, window plan, commute CO2
facts + templates ──POST /api/explain──▶ Gemini rewrites wording; numbers only as {{factId}} ──▶ number rule check
routine text ──POST /api/routine──▶ Gemini → zod-validated draft ──▶ user approves before anything changes
```

- **Gemini proposes, code decides.** Gemini never produces an AQI, a concentration or any other number. Its text may refer to numbers only as `{{factId}}` placeholders; any digit it writes itself makes the item fall back to the built-in wording ([`shared/format.ts`](shared/format.ts)).
- **Works without AI.** With no key or no quota, every recommendation still appears in deterministic wording, and the household can be edited by hand.
- **Measured vs modelled is always labelled.** Station readings show station, distance and time; CAMS values say "model estimate"; indoor values say "modelled".

Details: [docs/METHODOLOGY.md](docs/METHODOLOGY.md) (formulas and cited constants) · [docs/GENAI.md](docs/GENAI.md) (prompts, schemas, fallbacks) · [docs/EVALUATION.md](docs/EVALUATION.md) (evidence for each judging criterion).

## Gemini usage

| Where               | What Gemini does                                                               | Guard                                                                     |
| ------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| `POST /api/routine` | Reads a family's day in English, Hindi or Hinglish into members and activities | JSON schema output, zod `strictObject`, user approval before applying     |
| `POST /api/explain` | Rewrites each recommendation in plain English or Hindi, saying why             | Number rule: placeholders only, unknown facts rejected, per-item fallback |

Models: `gemini-3.5-flash-lite`, then `gemini-3.1-flash-lite`, then the deterministic template ([`server/gemini.ts`](server/gemini.ts)).

## Quality checks

| Check                                                                                  | Command                 | Result (25 Nov 2026)                        |
| -------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------- |
| Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) | `npm run typecheck`     | 0 errors                                    |
| ESLint `strictTypeChecked` + complexity 10, 80 lines/function, 250 lines/file          | `npm run lint`          | 0 warnings                                  |
| Prettier                                                                               | `npm run format:check`  | clean                                       |
| Unit, property, API, UI and axe tests                                                  | `npm run test:coverage` | 153 tests pass; 99.2% lines, 86.2% branches |
| Dependency audit                                                                       | `npm audit`             | 0 vulnerabilities                           |

CI runs all of these on every push ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

## Run locally

```bash
nvm use            # Node 22
npm ci
cp .env.example .env.local   # add GEMINI_API_KEY and OPENAQ_API_KEY (both optional)
npx vercel dev     # serves the app and /api routes together
npm run check      # types, lint, format, tests with coverage
```

Without `OPENAQ_API_KEY` the app uses the labelled CAMS model estimate for "now"; without `GEMINI_API_KEY` it uses the built-in wording.

## Limitations

- The index is **indicative**: CPCB's official AQI needs 24-hour (8-hour for CO and O3) averages and at least three pollutants.
- The CAMS forecast is about 45 km and 3-hourly at source, so Hawa Prahari recommends whole hours, never minutes.
- Indoor PM2.5 and CO2 are a single-room model with stated assumptions, not sensor readings.
- Commute factors come from a Delhi study (TERI 2023) and are used as estimates elsewhere.
- Not medical advice.

## Built with

React 19, Vite, TypeScript, zod, Vercel Functions, Google Gemini (`@google/genai`), OpenAQ, Open-Meteo. Code written with Claude Code; design decisions, formulas and sources chosen and checked by the author. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

MIT licence.
