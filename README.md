[![Voltaic EV journey planner. A graphite electric car outlined in lime above a glowing route.](docs/assets/performance.webp)](docs/assets/performance.webp)

# Voltaic

**Estimate how much charge an electric car will have when it arrives.** Voltaic turns a route, a vehicle and a starting battery level into an elevation profile, an energy estimate and a charging plan.

[![Next.js](docs/assets/next.svg)](web/src/app) [![Mapbox](docs/assets/map.svg)](web/src/lib/external-apis/mapbox.ts) [![Vitest](docs/assets/vitest.svg)](web/src/integration) [![TypeScript](docs/assets/ts.svg)](web/src/lib/journey.ts) [![PostgreSQL](docs/assets/pg.svg)](web/src/db/schema.ts)

[Try it locally](#run-locally) · [Walkthrough](#walkthrough) · [Energy model](#energy-model) · [Charging](#charging-decisions) · [Architecture](#architecture) · [Tests](#verification)

## Plan a journey

### Chennai to Bengaluru

Start the Hyundai Ioniq 5 at 80%. The planner follows the road through Vellore and Krishnagiri and suggests a full recharge at Vaniyambadi.

[![Chennai to Bengaluru dashboard showing the route, a stop at 204.7 km and 65.2% estimated arrival charge](docs/assets/bengaluru.webp)](docs/assets/bengaluru.webp)

The five sample journeys use saved road geometry, terrain and four Zeon listings. Station access is assumed and availability is unknown. [Explore the data and assumptions](docs/regional.md).

## Walkthrough

### Change the stop, then change the road

Watch a manual stop change the battery trace, compare the two directions through the Nilgiris and see where a smaller battery runs out.

[![Recorded local session moving from the Chennai routes to Ooty and back, then testing a Nexon.ev](docs/assets/walkthrough.gif)](docs/assets/walkthrough.gif)

[Open the still result](docs/assets/bengaluru.webp) · [Inspect the route selection code](web/src/lib/regional.ts)

<details>
<summary><strong>Compare charging options and range</strong></summary>

### Chennai to Tiruchirappalli

The planner passes the first listed site and selects Mundiyampakkam at 157.6 km. The battery trace rises from 49.4% to full.

[![Tiruchirappalli route showing Tindivanam and the selected 80 kW charger at Mundiyampakkam](docs/assets/trichy.webp)](docs/assets/trichy.webp)

### Check the station listings

Compare the connector and listed power at four Zeon sites. Open the operator listing to check the location before planning a stop.

[![Station directory showing four CCS2 listings from 24 to 120 kW and unknown availability](docs/assets/stations.webp)](docs/assets/stations.webp)

### Choose an earlier stop in Vellore

On the Bengaluru journey, choose the 24 kW Vellore site manually. The car travels farther after charging and arrives with an estimated 53.4%.

[![Recalculated route with a manual stop at Grand Continent Premiere Hotel at 135.9 km](docs/assets/manual.webp)](docs/assets/manual.webp)

### Find the limit of a smaller battery

Switch to the Tata Nexon.ev Long Range at 80%. The model reaches zero before Vaniyambadi, the only listed site on this route above 50 kW.

[![Nexon.ev battery trace ending at 193.4 km on the Bengaluru route](docs/assets/depleted.webp)](docs/assets/depleted.webp)

</details>

<details>
<summary><strong>Compare the climb to Ooty with the return trip</strong></summary>

### Coimbatore to Ooty

The road climbs from 432 to 2,237 metres. The Ioniq 5 draws 24.1 kWh over 101.4 km and reaches Ooty at 45.6%.

[![Nilgiris relief map and rising elevation profile alongside a falling battery trace](docs/assets/uphill.webp)](docs/assets/uphill.webp)

### Ooty to Coimbatore

The separately routed return covers 95.3 km. Regenerative braking returns 3.36 kWh across downhill intervals, leaving 5.13 kWh of net battery demand.

[![Descent from Ooty with falling elevation and battery recovery on steep sections](docs/assets/downhill.webp)](docs/assets/downhill.webp)

</details>

<details>
<summary><strong>See the original trip planner</strong></summary>

### Chennai to Kanyakumari

This earlier interface shows a Mapbox route across southern India. The station popup, displayed price and online indicator belong to that version.

[![Earlier Chennai to Kanyakumari map with a selected charger near Madurai and original Mapbox attribution](https://github.com/user-attachments/assets/37915a12-9345-4c6d-84c0-543150eed889)](https://github.com/user-attachments/assets/37915a12-9345-4c6d-84c0-543150eed889)

Map © [Mapbox](https://www.mapbox.com/about/maps/) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

### Chennai to Ooty in the original planner

The original Ioniq 5 chart paired elevation with charge through Krishnagiri and Ooty. Its percentage indicators belong to that interface and do not measure prediction accuracy.

[![Original lime-framed Hyundai Ioniq 5 trip chart with a rising terrain profile and two charging jumps](https://github.com/user-attachments/assets/fc936e48-cc11-42b3-a2e1-fbf7bda0bafa)](https://github.com/user-attachments/assets/fc936e48-cc11-42b3-a2e1-fbf7bda0bafa)

[Browse the original project screenshots](https://github.com/Rohit7606/Voltaic/blob/2610b00/README.md)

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

The diagram carries charge forward through three consecutive segments at 32 °C. For a separate check at 80 km/h and 25 °C, the same 1,400 kg reference car faces about 229.57 N of drag and 137.34 N of rolling resistance. Multiply the combined force by 1,000 m to get 366,914 joules of wheel work. Divide by 3,600,000 to convert to kWh, then by 0.90 for drivetrain efficiency. The battery supplies **0.11325 kWh**, about 0.40 percentage points of its 28.5 kWh usable capacity.

## Charging decisions

The planner samples each driving leg every five kilometres and includes the final fraction. If charge drops below a 25% planning reserve, it looks for stations rated at least 50 kW within ten kilometres of the route. Connected searches require operational records. The offline simulation assumes the listed sites are accessible.

It ranks candidates by distance from the reserve crossing and their offset from the road. It then requests a route through a candidate and simulates the drive again. A station across a river might look close on the map and still require an impractical detour.

This **bounded greedy search** tries at most ten detours and allows up to five stops including manual choices. It can miss a better sequence. A low reserve triggers a search, while reaching zero ends the simulation.

### The Vaniyambadi detour

Without charging, the Ioniq 5 would arrive at 5.2%. Rerouting adds 11.3 km, but a full recharge lifts the estimated arrival charge to 65.2%.

[![Bengaluru road geometry and elevation below a battery trace falling to 37.8% before a 43.5 kWh recharge](docs/assets/trace.svg)](docs/assets/trace.svg)

The car starts with 56 kWh, takes on 43.51 kWh and uses 53.87 kWh net of regeneration. That leaves 45.64 kWh of its 70 kWh usable capacity. [Follow the calculation](web/src/lib/journey.ts).

## Architecture

[![Journey form to server action, driving legs, terrain and weather, physics, station lookup, rerouting and the displayed battery trace](docs/assets/architecture.svg)](docs/assets/architecture.svg)

Next.js and React handle the planner. TanStack Query manages requests, Zod checks inputs and Recharts plots the results. In connected mode, Mapbox provides location search in India, driving directions and map tiles. Open-Meteo supplies heights and OpenWeather supplies a temperature sample. Drizzle reads vehicles, stations and cached elevations from PostgreSQL.

## Run locally

Use Node.js 24 and npm. This revision starts with the Tamil Nadu journeys and needs no credentials.

```sh
cd web
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) and calculate **Chennai → Bengaluru** with the **Hyundai Ioniq 5** at **80%**. Switch to **Chennai → Vellore** for a shorter drive. The model estimates 51.7% on arrival without a stop.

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

Map and road credits include © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), OSRM, Natural Earth and Mapzen terrain. [Sources and licences](docs/regional.md).

[Architecture, configuration and verification](docs/guide.md) · [Model and algorithms](docs/model.md) · [Project history and licensing](docs/guide.md#project-history)
