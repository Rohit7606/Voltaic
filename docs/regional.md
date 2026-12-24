# Tamil Nadu journeys

The offline planner uses a snapshot assembled on 24 December 2026. It runs without provider credentials. Change the car or charge level to replay the same road conditions. Check current roads, weather and chargers independently before travelling.

## Source records

- **Roads.** Public [OSRM driving routes](https://project-osrm.org/docs/v5.24.0/api/) over © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The [derived route database](../web/src/data/regional.json) is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Coordinates follow the order longitude, latitude. Distances and durations come from the first returned route. Driving time excludes charging.
- **Heights and shaded relief.** [Mapzen Terrarium tiles](https://registry.opendata.aws/terrain-tiles/), with [source credits](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) including SRTM and GMTED2010 courtesy of the US Geological Survey and ETOPO1 from NOAA. Surface height can differ from road height at tunnels and bridges.
- **Boundaries.** [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/), public domain, 1:10m admin-1 polygons. The local map covers 74–82° E and 7–15° N on an equirectangular grid. Its borders are illustrative.
- **Cars.** Five [vehicle profiles](../web/src/data/vehicles.json) use the assumptions in the project's [original vehicle seed](../web/src/scripts/seed-vehicles.ts). Treat capacity, mass and efficiency as model inputs. The scenario holds air temperature at 32 °C and speed at 80 km/h, including on hills. This speed is a calculation input, never a driving recommendation.

## Zeon listings

The [station snapshot](../web/src/data/stations.json) records each operator page's directions pin, CCS2 listing and published power. Local IDs and the suffixes below identify the records within Voltaic. No price, uptime, available stalls or delivered power was verified. The simulation assumes access and a full recharge. Connected searches require operational records.

| Suffix | Operator listing | Listed power | Latitude, longitude |
| --- | --- | ---: | --- |
| 0 | [Tindivanam — Hotel Saravana Bhavan](https://zeoncharging.com/ev-charging-tindivanam-hotel-saravana-bhavan-6mw9-47-tindivanam-tamil-nadu-india-604001) | 50 kW | 12.2453125, 79.6681875 |
| 1 | [Mundiyampakkam — Adyar Anandha Bhavan](https://zeoncharging.com/ev-charging-mundiyampakkam-adyar-anandha-bhavan-2g5g-7qw-mundiyampakkam-tamil-nadu-india-605601) | 80 kW | 12.0084125, 79.5269531 |
| 2 | [Vaniyambadi — KFC](https://zeoncharging.com/ev-charging-chengilikuppam-vaniyambadi-kfc-pm97-v4v-chengilikuppam-tamil-nadu-india-635751) | 120 kW | 12.7197375, 78.6627969 |
| 3 | [Vellore — Grand Continent Premiere Hotel](https://zeoncharging.com/ev-charging-vellore-grand-continent-premiere-hotel-green-circle-632004) | 24 kW | 12.931958, 79.138386 |

Historical station lists helped identify corridors. The [old importer](../web/src/scripts/seed-zeon.ts) supplied common defaults, including 60 kW and operational status. The planner uses individual listing values instead. Vellore is a manual option at 24 kW, below the automatic 50 kW threshold.

## Replaying the snapshot

The [regional adapter](../web/src/lib/regional.ts) selects a road by its key and the ordered site suffixes. Only saved variants are available.

| Journey | Saved variants | Routing detail |
| --- | --- | --- |
| Chennai to Bengaluru | via, via2, via3, via32 | Via Vellore and Krishnagiri. Stop 3 replaces the Vellore centre waypoint. |
| Chennai to Tiruchirappalli | trichy, trichy0, trichy1, trichy01 | Tindivanam precedes Mundiyampakkam when both are selected. |
| Chennai to Vellore | vellore, vellore3 | Optional hotel stop before the city endpoint. |
| Coimbatore to Ooty | up | 101.44 km, from 432 to 2,237 m. |
| Ooty to Coimbatore | down | Independently routed 95.31 km return. |

To reproduce the simulations with the checked-in data, run the [integration tests](../web/src/integration/regional.test.ts). To rebuild the files, place the corresponding cached inputs under the exact filenames in the [request manifest](source/inputs.json). Use a compatible routing service or local extract for new data and respect provider usage limits. Fresh requests may yield different roads or require new tiles. From the repository root, with Python 3, NumPy and Pillow installed, run:

```sh
python docs/regional.py CACHE_DIRECTORY map routes
```

The [builder](regional.py) groups through-waypoints into driving legs between stops and simplifies step geometry with a local 10 m tolerance. It scales cumulative Haversine length to each reported leg distance. It samples the start, each 5 km interval and each leg end. Heights use the containing Terrarium pixel at zoom 12 in the hills and 11 elsewhere, rounded to 0.1 m. Decode RGB as 256 × R + G + B / 256 − 32768 metres. The relief layer uses zoom 8.

On the Bengaluru route the Ioniq 5 starts with 56 kWh. Adding 43.51 kWh at Vaniyambadi and subtracting 53.87 kWh of net driving demand leaves 45.64 kWh. Divide by 70 kWh usable to get 65.2%. On the return from Ooty the sum of negative segment draws gives 3.36 kWh recovered after losses and cooling. Net draw already includes this recovery.
