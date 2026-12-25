[![Voltaic EV journey planner. A white car follows a winding black highway around a lightning bolt on electric lime.](docs/assets/electric-lime.webp)](docs/assets/electric-lime.webp)

# Voltaic

Voltaic estimates where your EV will run low on charge. Compare routes, see how hills affect the battery and choose a charging stop. The planner checks whether the car can reach each station by road.

[![TypeScript](docs/assets/ts.svg)](web/src/lib/journey.ts) [![PostgreSQL](docs/assets/pg.svg)](web/src/db/schema.ts) [![Next.js](docs/assets/next.svg)](web/src/app) [![Mapbox](docs/assets/map.svg)](web/src/lib/external-apis/mapbox.ts) [![Vitest](docs/assets/vitest.svg)](web/src/integration)

[Run locally](#run-locally)

## Plan your journey

Choose a vehicle, set the starting charge and calculate a route. On this Chennai–Bengaluru trip, compare elevation with battery level and see how a stop changes the arrival estimate.

[![Journey planner with vehicle controls, a mapped charging stop and a battery trace rising at Vaniyambadi](docs/assets/bengaluru.webp)](docs/assets/bengaluru.webp)

## Why distance alone falls short

An advertised range is hard to translate into a decision at the wheel. Two roads of equal length can demand different amounts of energy. A heavier car needs more energy to climb, and a descent can return only part of it. If the battery runs out before the summit, the descent comes too late.

Voltaic follows the road in driving order. The lowest charge along the way tells you whether to look for an earlier stop, even when the arrival estimate looks comfortable.

## Key features

| Feature | Description |
| --- | --- |
| Trip setup | Set a route and starting charge. Compare vehicle mass, usable capacity and efficiency. |
| Energy use | Trace the effects of drag, tyres, slope, temperature and regenerative braking. |
| Station search | Filter stations by charging power and check the connectors on offer. |
| Stop options | Compare the charge a stop adds with the distance it adds to the drive. |
| Rerouting | Pick another station and recalculate the route and battery profile. |
| Route charts | Hover to compare elevation and remaining charge at the same point on the road. |
| Range check | Distinguish low reserves from an empty battery and locate where charge runs out. |
| Sample mode | Try five Tamil Nadu trips with saved routes, terrain and stations without provider credentials. |

## Walkthrough

Watch the planner suggest a stop, move it earlier, then switch roads and vehicles to see when a journey becomes infeasible.

[![Recorded session comparing automatic and manual stops, hill routes and a journey that ends at zero charge](docs/assets/walkthrough.gif)](docs/assets/bengaluru.webp)

## Feature gallery

<details>
<summary><strong>Find a charger and compare stops</strong></summary>

### Charging-station discovery

Filter by power and inspect connector types. The Tamil Nadu sample links to four Zeon listings so you can check each site with the operator.

[![Four Zeon locations with CCS2 connectors, operator links and power ratings from 24 to 120 kW](docs/assets/stations.webp)](docs/assets/stations.webp)

### Automatic charging recommendations

On the Chennai–Tiruchirappalli route, the planner passes the first listed station and recommends a later stop at Mundiyampakkam.

[![Two stations on the route with Mundiyampakkam selected and a vertical recharge on the chart](docs/assets/trichy.webp)](docs/assets/trichy.webp)

### Manual charging stops

Choose an earlier stop in Vellore. The car now has farther to travel after charging, which lowers the estimated arrival charge.

[![Recalculated route through the selected Vellore hotel charger with a lower arrival estimate](docs/assets/manual.webp)](docs/assets/manual.webp)

</details>

<details>
<summary><strong>Explore terrain, energy recovery and range</strong></summary>

### Energy use on a climb

Compare the rising elevation profile with the falling battery line to see where the climb from Coimbatore to Ooty demands the most energy.

[![Nilgiris route and elevation profile climbing from 432 to 2,237 metres as battery charge falls](docs/assets/uphill.webp)](docs/assets/uphill.webp)

### Regenerative braking

Trace the return to Coimbatore. On steep descents the battery gains charge, even though the car uses energy over the trip as a whole.

[![Separately routed descent from Ooty with sections of rising battery charge as elevation drops](docs/assets/downhill.webp)](docs/assets/downhill.webp)

### Route feasibility

Switch to a smaller battery on the Bengaluru route. The trace ends before the car reaches the charger in Vaniyambadi.

[![Nexon.ev out-of-range warning and battery trace ending at zero before Vaniyambadi](docs/assets/depleted.webp)](docs/assets/depleted.webp)

</details>

<details>
<summary><strong>Map and battery chart examples</strong></summary>

### Inspecting a station on the map

This Chennai–Kanyakumari example shows a charger near Madurai. The displayed price and online status are illustrative. Check both with the operator.

[![Chennai to Kanyakumari map with a selected charger near Madurai and original Mapbox attribution](docs/assets/station-map.png)](docs/assets/station-map.png)

Map © [Mapbox](https://www.mapbox.com/about/maps/) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

### Comparing terrain and battery charge

Two charging stops lift the battery trace on the Chennai–Ooty route. The “94% trust” label is illustrative. On-road prediction accuracy is unmeasured.

[![Lime-framed Hyundai Ioniq 5 trip chart with a rising terrain profile and two charging jumps](docs/assets/battery-chart.png)](docs/assets/battery-chart.png)

</details>

## Energy model

The physics engine estimates the work needed to overcome aerodynamic drag, rolling resistance and gravity on each stretch of road. Drivetrain losses increase the energy drawn from the battery. On a steep descent, regenerative braking recovers part of the surplus energy, up to the battery’s usable capacity. Heating or cooling can still draw power.

<p align="center"><a href="docs/assets/forces.svg"><img src="docs/assets/physics.svg" width="92%" alt="Consecutive level, uphill and downhill segments showing force directions, auxiliary demand and battery charge"></a></p>

**One level kilometre.** At 80 km/h and 25 °C, the reference car needs about 0.102 kWh at the wheels. With a 90% efficient drivetrain, the battery supplies **0.113 kWh**. The illustration uses 32 °C and carries the remaining charge from each stage into the next.

## Charging decisions

1. **Detect low charge.** The planner checks for charge below the 25% reserve. Reaching zero ends the battery trace.
2. **Rank nearby stations.** Automatic candidates must be ahead, rated at least 50 kW and within 10 km of the route. The score favours sites near the reserve crossing and penalises distance off the road.
3. **Check the detour.** The planner routes through a candidate and simulates the drive again. A station only adds energy if the vehicle reaches it with charge remaining.

The [bounded greedy search](web/src/lib/journey.ts) accepts a useful stop and repeats as needed. It stops when the route clears the reserve check or no candidate works, with a limit of ten trials and five total stops. This limits routing requests but can miss a better sequence.

### What a detour changes

An Ioniq 5 starting at 80% would reach Bengaluru with 5.2% remaining. The Vaniyambadi detour adds 11.3 km. A full recharge there raises the estimated arrival charge to 65.2%.

<p align="center"><a href="docs/assets/trace.svg"><img src="docs/assets/trace.svg" width="92%" alt="Road geometry and battery trace showing 37.8% charge before the stop and 65.2% at the destination"></a></p>

## System architecture

The browser sends the journey settings to a [server action](web/src/actions/route/calculateRoute.ts). It resolves the vehicle and route, samples terrain and takes a temperature reading, then runs the battery simulation. A charging decision can send the route back for recalculation. Both sample and connected modes use the same engine.

<p align="center"><a href="docs/assets/architecture.svg"><img src="docs/assets/architecture.svg" width="94%" alt="Seven stages from journey inputs to results, with a bounded rerouting loop and supporting providers on the right"></a></p>

## Technology stack

- **Interface** — Next.js App Router, React, TypeScript and Tailwind CSS
- **Requests and validation** — TanStack Query and Zod
- **Maps and routing** — Mapbox GL JS, Geocoding and Directions, with saved OSRM routes for samples
- **Energy calculations** — TypeScript physics engine and segment-by-segment battery simulation
- **Terrain and weather** — Open-Meteo elevation and OpenWeather temperature in connected mode
- **Storage** — PostgreSQL and Drizzle ORM
- **Interactive charts** — Recharts
- **Tests and CI** — Vitest and GitHub Actions

## Run locally

Use Node.js 24, npm 11 and Git. Clone the repository with `git clone https://github.com/Rohit7606/Voltaic.git`, then start the web app.

```sh
cd Voltaic/web
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) and select **Calculate route**. A clean checkout starts in sample mode. Change the starting charge or choose another journey to compare results.

**Connected mode** supports location search in India and provider-backed routes. Configure a PostgreSQL database, vehicle and station records, a Mapbox token and an optional OpenWeather key using the [setup guide](docs/guide.md#connected-mode).

**Deployment** requires a Node.js host with `web` as the application root. Install dependencies, set public map configuration before `npm run build`, then run `npm start`. Keep database and weather credentials on the server.

## Testing

The local suite passed 18 physics and geometry tests and 22 integration tests for journeys, regional data and provider responses. [GitHub Actions](https://github.com/Rohit7606/Voltaic/actions/runs/51550309221) also checked TypeScript, ESLint and the production build.

## Limitations

- The model uses a steady 80 km/h, one temperature and a full recharge at each stop. Driving time excludes charging and queues.
- Five-kilometre samples can miss short hills. Traffic, wind and battery ageing are outside the model.
- Sample journeys assume station access. Check current availability and connector compatibility with the operator before travelling.

## Documentation

- **[Development guide](docs/guide.md)** — Sample journeys, connected mode and local tests.
- **[Energy model](docs/model.md)** — Equations, routing decisions and worked examples.
- **[Regional data and map credits](docs/regional.md)** — Sample inputs, sources and attribution.
- **[CI workflow](.github/workflows/checks.yml)** — Automated checks for the planner.

## Sustainability & Social Impact

<p><a href="https://sdgs.un.org/goals/goal7"><img src="docs/assets/energy.svg" alt="Sun and lightning bolt" width="48" height="48" align="left"></a><strong><a href="https://sdgs.un.org/goals/goal7">SDG 7 — Affordable and Clean Energy</a></strong><br>
Drivers can see where their route requires access to a charger.</p>

<p><a href="https://sdgs.un.org/goals/goal13"><img src="docs/assets/climate.svg" alt="Globe inside an eye" width="48" height="48" align="left"></a><strong><a href="https://sdgs.un.org/goals/goal13">SDG 13 — Climate Action</a></strong><br>
Drivers can compare estimated energy use across routes. Emissions are unmeasured.</p>
