# Energy and route calculations

The [engine](../web/src/lib/physics/engine.ts) computes a signed energy demand. The [journey simulator](../web/src/lib/journey.ts) then applies battery limits. Separating these steps lets the same descent produce different stored energy in a full car and a partly charged car.

## Work along the road

For horizontal run d in metres and height change h, use grade q = h/d, angle θ = atan(q) and road length L = hypot(d,h). Treat the provider's road distance as horizontal chainage. That approximation and the sampling interval affect steep or irregular terrain.

| Quantity | Expression | Convention |
| --- | --- | --- |
| Speed v | km/h ÷ 3.6 | m/s along the road |
| [Drag](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/) | ½ ρ Cd A v² | Opposes motion, fixed air density 1.225 kg/m³ |
| Rolling resistance | Crr m g cos θ | Opposes motion, g = 9.81 m/s² |
| Grade demand | m g sin θ | Positive uphill. Weight itself points vertically down. |
| Wheel work W | (drag + rolling + grade demand) L / 3,600,000 | kWh, with 1 N m = 1 J |
| Drive | max(W, 0) / ηdrive | Positive battery demand |
| Recovery | max(−W, 0) × ηregen | Nonnegative return before battery limits |
| Net | drive + auxiliary − recovery | Negative only for a net return |

On the downhill panel of the [force illustration](assets/forces.svg), the backward motor force balances excess downhill pull. The road normal balances the perpendicular weight component and does no work. Arrow lengths are schematic. Heating and cooling are electrical loads.

### Temperature proxy

Use f = max(T − 25, 0) × heat coefficient + max(15 − T, 0) × cold coefficient. Coefficients are fractions per degree Celsius. Flat input power in kW is (drag + rolling at zero grade) × v / (1,000 ηdrive). Multiply that power by f and by L / (1,000 × speed in km/h) hours. Referencing a flat road keeps the load positive during braking. This heuristic has no cabin or battery thermal dynamics, baseline electronics load or stationary mode. Speed must be positive. No acceleration, wind, traffic, regen power limit or charge taper is modelled.

### Independent arithmetic

Use 1,400 kg, Cd 0.33, area 2.3 m², Crr 0.010, drive efficiency 0.90 and regen efficiency 0.70. For one horizontal kilometre at 80 km/h, compute work directly as **drag × hypot(1000,h) + 137.34 × 1000 + 13734 × h** joules. This checks the trigonometry against potential energy mgh.

| Rise | Wheel work, kWh | Battery draw at 25 °C | Auxiliary at 32 °C | Net at 32 °C |
| --- | ---: | ---: | ---: | ---: |
| 0 m | 0.101921 | 0.113245 | 0.011891 | 0.125136 |
| +50 m | 0.292750 | 0.325278 | 0.011906 | 0.337184 |
| −50 m | −0.088750 | −0.062125 | 0.011906 | −0.050219 |

The [reference tests](../web/src/lib/physics/__tests__/reference.test.ts) compare unrounded calculations with independently evaluated constants to nine decimal places for kWh. A half-unit in the last tested place covers decimal rounding and double-precision noise. Route comparisons allow larger rounding differences, for example five decimal places for final percentage. These are software tolerances. Estimating prediction error would require separate measured journeys, known payload, speed and temperature, and a held-out evaluation set.

## Geometry and state

1. Read the first Mapbox driving route in connected mode. Offline, use the [saved OSRM legs](regional.md). Concatenate ordered step coordinates within each leg. Compute cumulative Haversine length with Earth radius 6,371 km and clamp the inverse sine input. Normalize the cumulative scale to each leg's reported distance.
2. Interpolate longitude and latitude at each 5,000 m boundary, ending at the waypoint or destination. A 12 km leg produces 5, 5 and 2 km. Use the shared boundary once for height sampling. Repeated vertices add zero length. Reject degenerate legs, lengths below 1 m and absolute grade above 100%.
3. Start at usable kWh × initial percentage / 100. Clamp stored energy after each segment to [0, usable]. Count the actual change in storage as drive energy. Excess regeneration is lost. At depletion interpolate the distance and elevation using available charge divided by segment demand. No later downhill credit or stop is counted. Zero at the destination is conservatively treated as depleted.
4. At each reached station, record arrival charge and add only the difference to full. Plot both samples at the same distance. Ending energy equals starting energy plus plug energy minus net drive energy. A low reserve warning can coexist with a feasible trip.

## Station search

Offline, candidates come from the selected corridor’s saved listings. The planner assumes access solely for simulation. In connected mode the [corridor query](../web/src/actions/charging/findChargersOnRoute.ts) first restricts operational rows to a latitude/longitude envelope. For each candidate, project onto short route edges in a local plane and check the nearest gap using Haversine distance. The local approximation targets Indian roads. It does not handle antimeridian crossings or complex loops reliably.

A first crossing **below** 25% triggers a search, including on the final leg. A reached manual stop resets the search for the following leg. For an automatic candidate require at least 50 kW, at most 10 km gap and a projection more than 100 m ahead of the leg start, before depletion and more than 100 m short of the leg end. Skip tried IDs and sites within 100 m of selected stops.

Sort by **absolute distance from the crossing + twice the lateral gap**, all in metres. Break ties by ID. The factor two approximates leaving and rejoining the road. The actual detour shown uses route length relative to the original request, including any manual stops. Reroute and simulate from the start before accepting a useful, reachable recharge. Check arrival within 250 m of the site and leg continuity within 10 m. Reject a trial that breaks a previously feasible trip or loses available terrain or weather.

This is greedy insertion with up to five total stops and ten reroute attempts. It has no A* frontier, cost optimality proof, backtracking or alternative-route comparison. A nearby site can be on the wrong carriageway. Multiple road segments near the same coordinate can cause poor ordering. Users must verify the actual stop.

### Cost per route

For V vertices and S samples, chainage and simulation take O(V + S) time and space. After database filtering, checking C candidate stations against edges takes O(CV), sorting at most O(C log C). Working storage is O(V + S + C), excluding database and provider internals and the bounded memory cache. Each accepted insertion repeats the search. At most eleven directions calls include the initial route. Provider latency and retries can dominate. A spatial index or a route-aware graph could improve a large deployment after profiling.
