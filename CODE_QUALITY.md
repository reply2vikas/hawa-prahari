# Code Quality

How the code is organised and which tool enforces each rule. Everything here is checked by `npm run check` and in CI.

## Layers

A module may import only from its own layer or a layer below it.

| Layer | Folder        | Holds                                                                                             | May import                        |
| ----- | ------------- | ------------------------------------------------------------------------------------------------- | --------------------------------- |
| 1     | `shared/`     | Pure engine: types, zod schemas, formulas, cited constants. No network, clock or DOM.             | `zod`, other `shared/` files      |
| 2     | `server/`     | Provider adapters (OpenAQ, Open-Meteo), Gemini client, route handlers on Web `Request`/`Response` | `shared/`, `zod`, `@google/genai` |
| 3     | `api/`        | One thin Vercel function per route; wires production dependencies                                 | `server/`                         |
| 2     | `client/src/` | React UI, hooks, typed API client                                                                 | `shared/`, React                  |

`client/` never imports `server/`. Dependencies (`fetch`, the clock, Gemini) are passed in, so every module is testable without the network ([`server/handlers.ts`](server/handlers.ts), [`server/deps.ts`](server/deps.ts)).

## Rules and where they are enforced

| Rule                                                                                        | Enforced by                                                                                                                                    |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`  | [`tsconfig.base.json`](tsconfig.base.json), `npm run typecheck`                                                                                |
| typescript-eslint `strictTypeChecked` + `stylisticTypeChecked`, React hooks rules           | [`eslint.config.js`](eslint.config.js)                                                                                                         |
| Complexity ≤ 10, nesting ≤ 3, ≤ 3 parameters, ≤ 80 lines per function, ≤ 250 lines per file | [`eslint.config.js`](eslint.config.js), `--max-warnings=0`                                                                                     |
| One format                                                                                  | Prettier, 100 columns ([`.prettierrc.json`](.prettierrc.json))                                                                                 |
| Validate at every boundary                                                                  | zod on requests, provider responses, Gemini output, and API responses in the browser ([`shared/apiSchemas.ts`](shared/apiSchemas.ts))          |
| No unexplained numbers                                                                      | Every displayed number is a `Fact` with unit, kind and source ([`shared/types.ts`](shared/types.ts), [`shared/sources.ts`](shared/sources.ts)) |
| Conventional commits                                                                        | Git history (`feat(scope): …`, `test: …`, `docs: …`)                                                                                           |

## Design choices that keep it small

- Two runtime dependencies besides React: `zod` and `@google/genai`. Security headers, caching and rate limits are a few lines each, with tests.
- The engine is a set of small pure functions composed by one `analyse()` call ([`shared/analyse.ts`](shared/analyse.ts)); the UI only renders its result.
- Each React component owns one section; state changes go through one reducer ([`client/src/state.ts`](client/src/state.ts)).
- Decisions and their trade-offs are recorded in [docs/DECISIONS.md](docs/DECISIONS.md).
