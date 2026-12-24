# Running and checking Voltaic

## Sample mode

Follow the [quick start](../README.md#run-locally). Use Node 24 with npm 11 and the committed web lockfile. A checkout with neither a database URL nor a Mapbox token selects sample mode automatically. Set `VOLTAIC_DEMO=true` in `web/.env.local` to force this mode. Restart after changing configuration. The four roads and two vehicles are defined in [sample.ts](../web/src/lib/sample.ts).

The planner works at `/` and `/plan`. The station list is at `/chargers`. The separate `/dashboard` randomizes fleet examples on refresh. It does not supply planner inputs. Settings is a placeholder. There is no account system or saved-trip service in this revision.

## Connected mode

Use a dedicated development database and provider accounts you control. Keep configuration outside version control. The sample needs none of these.

| In web/.env.local | Purpose |
| --- | --- |
| VOLTAIC_DEMO=false | Enable configured inputs when the database and public token are present |
| DATABASE_URL | Server-only PostgreSQL connection string |
| NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN | Browser-visible, URL-restricted public token for maps, geocoding and directions. Rebuild after changing it. |
| OPENWEATHER_API_KEY | Server-only current weather key. Omitting it activates the temperature warning. |
| ELEVATION_CACHE_WRITE=false | Leave disabled for read-only access. Set true only to write verified height responses to a development cache. |

For a new, empty local database, review the [Drizzle schema](../web/src/db/schema.ts) and export DATABASE_URL to the **shell** running Drizzle. From web, inspect the proposed schema with `npx drizzle-kit push --strict --verbose` and apply only to the intended disposable instance. This is separate from startup. Do not run the historical seed and diagnostic scripts as a setup step. Some access external systems, generate synthetic attributes or write to tables.

Load active rows in vehicle_models with UUID, model, make, name, year, capacities, mass, frontal area, coefficients and efficiencies. Use authorized station records with coordinates, operator, power, connectors, source and operational state in charging_stations. The schema also contains elevation_cache and an unused route_calculations table. It uses ordinary real coordinates and indexes. No PostGIS extension is needed. Catalog failures produce an empty state. Missing stations cannot establish that a road is unserved.

## Request path

- The client resolves the first [Mapbox forward search](https://docs.mapbox.com/api/search/geocoding/) result per location in India. Verify ambiguous locations on the map. The server validates coordinates, charge and vehicle ID, resolves requested station coordinates against the catalog and asks for [driving legs](https://docs.mapbox.com/api/navigation/directions/) with GeoJSON step geometry. Failed directions stop the calculation.
- [Open-Meteo elevation](https://open-meteo.com/en/docs/elevation-api) receives batches of up to 50 uncached points. The process keeps up to 4,096 rounded coordinate entries at four decimal places. The cache can also read from PostgreSQL. There is no expiry or guaranteed deduplication in the persistent table. Check older cache provenance before reuse. Invalid or partial terrain falls back to a labelled flat profile for that calculation. A valid sea-level zero is preserved.
- [OpenWeather](https://openweathermap.org/current) supplies metric temperature at the middle sample by index. A failed request uses 25 °C. Requests time out after eight seconds for search, elevation batches and weather, ten for directions. These are individual request bounds. The [journey model](model.md) explains stop retries.
- A Node server is required for Server Actions. Use the web directory, build and start commands in the README. Review quotas, provider attribution, location handling, logging, access controls, rate limits and host timeouts before exposing connected mode. No automatic deployment is configured by the included workflow.

## Verification

From web run `npm ci`, `npm run typecheck`, `npm run lint`, `npm run test:unit`, `npm run test:integration`, and `npm run build`. Use `npm start` to inspect the production build. The combined `npm test` runs both suites. The [workflow](../.github/workflows/checks.yml) uses local fixtures without secrets.

Local Windows run on 24 December 2026, Node 24.22.3 and npm 11.6.2, engineering revision b3c2080. All 18 unit and 14 integration cases passed with no skips. This includes three mocked HTTP cases. TypeScript, lint and production build passed. npm warned about deprecated esbuild-kit transitive dependencies.

| Manual browser scenario | Expected sample result |
| --- | --- |
| Compact EV, 80%, Highland pass | Lake Crossing at 95 km, 86.8% arrival |
| Select Ridge Station manually | 55 km stop and 79.2% arrival |
| Switch to Level road with Compact EV at 80% | No stop, 27.3% arrival |
| Unserved pass at 40% | Depletion at 63.9 km |
| Missing inputs | Flat terrain and 25 °C warning |
| Station filter at 120 kW | Empty result |

The production server was exercised separately in Chromium at 320, 375, 390, 768 and 1280 px and WebKit at 390 px. Full selection changes ran on desktop. Mobile checks covered calculation, depletion, missing inputs, station filtering and fleet layout. No live provider, PostgreSQL, hosted CI or road trial is implied by these results.

## Artwork

Run `npm ci` in web first. From the repository root install the optional drawing tools with `npm install --prefix docs --no-save --package-lock=false fontkit@2.0.4 wawoff2@2.0.1`. Run `node docs/artwork.cjs` to regenerate outlined Outfit badges, diagrams, [automotive banner](assets/automotive.svg) and [journey alternative](assets/journey-banner.svg). The generator imports the TypeScript engine and synthetic road directly.

To repeat browser checks, install Playwright separately with `npm install --prefix docs --no-save --package-lock=false playwright` and `npx --prefix docs playwright install chromium webkit`. Start the sample production build from web with `npm start -- -H 127.0.0.1 -p 47907`. From the project root run [the browser checks](capture.cjs) with `node docs/capture.cjs`. They restrict browser requests to the loopback origin, write PNGs and a WebM under docs/captures and check for overflow and console issues. Use an isolated sample server. The browser request restriction does not control server-side requests.

To reframe captures use `node docs/frame.cjs path-to-captures`. Supply full-page 1920 px wide PNGs named pass, setup, manual, missing, depleted and stations. The reference browser viewport was 1280 × 960 at 1.5 device scale. The walkthrough is a muted browser recording slowed for readability. Its [static result](assets/pass.webp) and the [static force sequence](assets/forces.svg) work without animation.

## Project history

[Rohit A](https://github.com/Rohit7606) introduced the [web application](https://github.com/Rohit7606/Voltaic/commit/40a8fa9). The repository does not specify a project license. Map imagery and third-party dependencies retain their own terms.
