[![Voltaic EV journey planner. A silver electric car beneath a route to a charging station.](docs/assets/automotive.svg)](docs/assets/automotive.svg)

# Voltaic

**Estimate how much charge an electric car will have when it arrives.** Voltaic turns a route, a vehicle and a starting battery level into an elevation profile, an energy estimate and a charging plan.

[![Next.js](docs/assets/next.svg)](web/src/app) [![Mapbox](docs/assets/map.svg)](web/src/lib/external-apis/mapbox.ts) [![Vitest](docs/assets/vitest.svg)](web/src/integration) [![TypeScript](docs/assets/ts.svg)](web/src/lib/journey.ts) [![PostgreSQL](docs/assets/pg.svg)](web/src/db/schema.ts)

[Try it locally](#run-locally) · [Walkthrough](#walkthrough) · [Energy model](#energy-model) · [Charging](#charging-decisions) · [Architecture](#architecture) · [Tests](#verification)

## Plan a journey

### Cross a mountain pass

Follow a 120 km road from Vale to Summit Park. The uphill section uses extra energy, and the charging stop appears as a vertical jump in the battery trace.

[![Compact EV starting at 80%, stopping at Lake Crossing and arriving with 86.8% estimated charge](docs/assets/pass.webp)](docs/assets/pass.webp)

The local sample uses synthetic terrain, weather, vehicles and charging stations. The planner runs the same battery calculations in both sample and connected modes.

## Walkthrough

### Compare stops and terrain

Watch the planner calculate the pass, switch to a manually selected stop, compare a level road and flag a trip that runs out of charge.

[![Recorded planner session changing the stop, vehicle, road and starting charge](docs/assets/walkthrough.gif)](docs/assets/walkthrough.gif)

[Open the still result](docs/assets/pass.webp) · [Inspect the sample inputs](web/src/lib/sample.ts)

<details>
<summary><strong>Configure a vehicle and choose a route</strong></summary>

### Set the starting battery

Choose a vehicle to see its usable battery capacity and mass. Set the initial charge, then select a sample road.

[![Vehicle selector, 28.5 kWh usable battery, charge slider and synthetic Highland pass](docs/assets/setup.webp)](docs/assets/setup.webp)

### Explore the map

This earlier interface shows a Mapbox route across southern India. The station popup, displayed price and online indicator belong to that version.

[![Earlier Chennai to Kanyakumari map with a selected charger near Madurai and original Mapbox attribution](https://github.com/user-attachments/assets/37915a12-9345-4c6d-84c0-543150eed889)](https://github.com/user-attachments/assets/37915a12-9345-4c6d-84c0-543150eed889)

Map © [Mapbox](https://www.mapbox.com/about/maps/) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

</details>

<details>
<summary><strong>Find a station and change the charging plan</strong></summary>

### Compare station power

Filter the station list by power and check the listed connectors. Sample distances mark positions along the road.

[![Three synthetic CCS2 stations at the 30, 55 and 95 kilometre markers](docs/assets/stations.webp)](docs/assets/stations.webp)

### Charge earlier

Select Ridge Station at kilometre 55. The longer drive after this stop leaves an estimated 79.2% at the destination.

[![Manual stop at Ridge Station with a battery jump at 55 km and a recalculated arrival estimate](docs/assets/manual.webp)](docs/assets/manual.webp)

</details>

<details>
<summary><strong>Read a warning or an incomplete journey</strong></summary>

### Identify missing inputs

When weather and elevation are unavailable, the result names the substitute assumptions. Here the chart shows level terrain at 25 °C.

[![Missing inputs warning above a flat terrain trace and a charging intervention](docs/assets/missing.webp)](docs/assets/missing.webp)

### Locate battery depletion

Start the unserved pass at 40%. The chart stops near kilometre 64, where the model runs out of usable energy.

[![Out of range result showing 63.9 km travelled and zero remaining charge](docs/assets/depleted.webp)](docs/assets/depleted.webp)

</details>

## Why terrain matters

Two roads of equal length can demand different amounts of energy. A climb costs energy immediately. A later descent can return part of that energy, provided the car gets there first and the battery has room.

Voltaic follows the route in order. It shows the lowest charge as well as the arrival estimate, so a high battery level after a stop cannot hide a difficult first leg.

- **Configure the car.** Each model supplies mass, usable capacity, drag, frontal area, tyre resistance and efficiency values.
- **Read the road.** Compare elevation in metres and battery percentage against the same distance axis. Hover over the chart for individual samples.
- **Test a stop.** Choose a listed station or let the planner suggest one. Review the estimated charge on arrival and the energy added.

## Energy model

At a steady speed, the motor needs to overcome air drag, rolling resistance and the effect of gravity along the road. On a steep descent, gravity can supply more energy than the car needs to maintain speed. The motor can then recover some of the surplus. Heating and cooling still draw energy.

[![Three consecutive segments showing traction, opposing drag and rolling resistance, vertical weight, motor braking and battery energy](docs/assets/physics.svg)](docs/assets/physics.svg)

[Static force diagram](docs/assets/forces.svg) · [Equations and independent checks](docs/model.md) · [Engine source](web/src/lib/physics/engine.ts)

### One kilometre on level ground

At 80 km/h and 25 °C, the 1,400 kg Compact EV faces about 229.57 N of drag and 137.34 N of rolling resistance. Multiply the combined force by 1,000 m to get 366,914 joules of wheel work. Divide by 3,600,000 to convert to kWh, then by 0.90 for drivetrain efficiency. The battery supplies **0.11325 kWh**, about 0.40 percentage points of its 28.5 kWh usable capacity.

## Charging decisions

The planner samples each driving leg every five kilometres and includes the final fraction. If charge drops below a 25% planning reserve, it looks for operational stations rated at least 50 kW within ten kilometres of the route.

It ranks candidates by distance from the reserve crossing and their offset from the road. It then requests a route through a candidate and simulates the drive again. A station across a river might look close on the map and still require an impractical detour.

This **bounded greedy search** tries at most ten detours and allows up to five stops including manual choices. It can miss a better sequence. A low reserve triggers a search, while reaching zero ends the simulation.

### Highland pass from start to finish

The Compact EV starts with 22.8 kWh. It reaches Lake Crossing at 37.2%, adds 17.89 kWh and finishes with an estimated 86.8%. Without that stop it would finish at 24.0%, just below reserve.

[![Synthetic 120 km route with elevation, 80% starting battery, recharge at 95 km and 86.8% arrival](docs/assets/trace.svg)](docs/assets/trace.svg)

The full journey uses 15.95 kWh net of regeneration. The charging energy is counted separately. [See the simulation and candidate selection](web/src/lib/journey.ts).

## Architecture

[![Journey form to server action, driving legs, terrain and weather, physics, station lookup, rerouting and the displayed battery trace](docs/assets/architecture.svg)](docs/assets/architecture.svg)

Next.js and React handle the planner. TanStack Query manages requests, Zod checks inputs and Recharts plots the results. In connected mode, Mapbox provides location search in India, driving directions and map tiles. Open-Meteo supplies heights and OpenWeather supplies a temperature sample. Drizzle reads vehicles, stations and cached elevations from PostgreSQL.

## Run locally

Use Node.js 24 and npm. A fresh checkout starts with the sample roads and needs no credentials.

```sh
git clone https://github.com/Rohit7606/Voltaic.git
cd Voltaic/web
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000), select **Compact EV**, leave the starting charge at **80%** and calculate **Highland pass**. Try **Level road** next. The arrival estimate changes to 27.3% without a charging stop.

### Connected mode and deployment

For provider-backed routes, configure the [environment](docs/guide.md#connected-mode) and supply an active vehicle catalog. For a Node deployment, use `web` as the application root, run `npm ci` and `npm run build`, then serve with `npm start`. Set public map configuration before building. Keep database credentials and weather keys on the server.

## Verification

Run these commands from `web`. The [CI workflow](.github/workflows/checks.yml) uses sample mode.

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

The [unit tests](web/src/lib/physics/__tests__) check forces, work and geometry. [Integration tests](web/src/integration) exercise battery limits, route recalculation, unreachable stations and provider responses with local fixtures.

## Reading the estimates

- The model assumes 80 km/h, one temperature and a full recharge at each reached stop. Driving time excludes charging and queues.
- Short hills can disappear between samples. Traffic, acceleration, wind, battery ageing and charging curves are outside this model.
- Check the map, connector compatibility, site access and current availability before travel. The estimates have no measured on-road accuracy rating. The separate fleet dashboard uses simulated data.

## Sustainability & Social Impact

<table>
<tr><td width="64"><img src="docs/assets/energy.svg" width="54" alt="Sun and electric bolt"></td><td><strong><a href="https://sdgs.un.org/goals/goal7">SDG 7 — Affordable and Clean Energy</a></strong><br>Comparing battery demand with charging locations helps drivers explore where electricity is needed along a journey.</td></tr>
<tr><td width="64"><img src="docs/assets/climate.svg" width="54" alt="Earth inside a climate action eye"></td><td><strong><a href="https://sdgs.un.org/goals/goal13">SDG 13 — Climate Action</a></strong><br>Changing terrain and vehicle assumptions makes the energy demands of electric travel easier to explain. Energy savings and emissions reductions have not been measured.</td></tr>
</table>

## Further reading

[Architecture, configuration and verification](docs/guide.md) · [Model and algorithms](docs/model.md) · [Project history and licensing](docs/guide.md#project-history)
