# Running and checking Voltaic

## Sample mode

Follow the [quick start](../README.md#run-locally). Use Node 24 with npm 11 and the committed web lockfile. A checkout with neither a database URL nor a Mapbox token selects sample mode automatically. Set `VOLTAIC_DEMO=true` in `web/.env.local` to force this mode. Restart after changing configuration. The [regional adapter](../web/src/lib/regional.ts) supplies five journeys, five vehicles and four station listings. See [road and terrain sources](regional.md). Fictional roads remain in the test fixtures.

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

On 24 December 2026 the Windows run at e4af866 used Node 24.22.3 and npm 11.6.2 with the existing install from b3c2080. TypeScript, lint and the production build passed. All 18 unit and 22 integration cases passed, including three HTTP simulations and eight [regional checks](../web/src/integration/regional.test.ts).

| Manual browser scenario | Expected sample result |
| --- | --- |
| Ioniq 5, 80%, Chennai to Bengaluru | Vaniyambadi at 204.7 km, 65.2% arrival |
| Select Vellore manually on the same road | 135.9 km stop, 53.4% arrival |
| Chennai to Vellore | No stop, 51.7% arrival |
| Chennai to Tiruchirappalli | Mundiyampakkam, 65.9% arrival |
| Coimbatore to Ooty, then restart at 80% for the return | 45.6% uphill, 72.7% downhill |
| Nexon.ev Long Range, 80%, Chennai to Bengaluru | Depletion at 193.4 km |
| Station filter at 150 kW | Empty result |

The production server was exercised separately in Chromium at 320, 375, 390, 768 and 1280 px and WebKit at 390 px. Full selection changes ran on desktop. Mobile checks covered calculation, both hill directions, depletion, station filtering and fleet layout. These runs used offline fixtures. The [main workflow](https://github.com/Rohit7606/Voltaic/actions/runs/51550309221) also passed on Node 24 at a7b0774. Connected providers, PostgreSQL and road accuracy remain untested.

## Artwork

The README uses [Electric Lime](assets/electric-lime.webp), the supplied 2048 × 768 artwork encoded losslessly. The drawing script regenerates the two earlier alternatives and leaves this banner unchanged.

Run `npm ci` in web first. From the repository root install the optional drawing tools with `npm install --prefix docs --no-save --package-lock=false fontkit@2.0.4 wawoff2@2.0.1`. Run `node docs/artwork.cjs` to regenerate outlined Outfit badges, diagrams, [automotive banner](assets/performance.webp) and [journey alternative](assets/intelligence.webp). The generator runs the TypeScript planner on saved roads. Electric Performance combines an [unbranded concept image](source/performance.png) with outlined Outfit text. Journey Intelligence plots the saved route on the same relief layer as the dashboard.

To repeat browser checks, install Playwright separately with `npm install --prefix docs --no-save --package-lock=false playwright` and `npx --prefix docs playwright install chromium webkit`. Start the sample production build from web with `npm start -- -H 127.0.0.1 -p 47907`. From the project root run [the browser checks](capture.cjs) with `node docs/capture.cjs`. They restrict browser requests to the loopback origin, write PNGs and a WebM under docs/captures and check for overflow and console issues. Use an isolated sample server. The browser request restriction does not control server-side requests.

To reframe captures use `node docs/frame.cjs path-to-captures`. Supply full-page 1920 px wide PNGs named bengaluru, trichy, manual, uphill, downhill, depleted and stations. The reference browser viewport was 1280 × 960 at 1.5 device scale. The walkthrough is a muted browser recording slowed for readability. Its [static result](assets/bengaluru.webp) and the [static force sequence](assets/forces.svg) work without animation.

## Project history

[Rohit A](https://github.com/Rohit7606) introduced the [web application](https://github.com/Rohit7606/Voltaic/commit/40a8fa9). The repository does not specify a project license. Map imagery and third-party dependencies retain their own terms.
