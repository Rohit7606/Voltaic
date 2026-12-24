import { PhysicsEngine, type VehicleSpec } from './physics/engine';
import {
  type Coord,
  type Point,
  type Line,
  getDistance,
  lengths,
  point,
  project,
  segmentPolyline,
} from './utils/geometry';

export type Station = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  maxPowerKw: number;
  isOperational: boolean | null;
  listing?: string;
  operator: string;
  connectorTypes: string[];
  pricePerKwh: number | null;
};
export const position = (s: Station) => ({ lat: s.latitude, lng: s.longitude });
export type Leg = { coords: Coord[]; distance: number };
export type Path = { legs: Leg[]; seconds: number; profile?: number[] };
export interface Services {
  assumeListedAccess?: boolean;
  directions: (stops: Station[]) => Promise<Path>;
  elevations: (points: Point[], path: Path) => Promise<number[]>;
  temperature: (p: Point) => Promise<number>;
  stations: (route: Line) => Promise<Station[]>;
}
export type Sample = {
  dist: number;
  elev: number;
  soc: number;
  energy: number;
  leg: number;
  charge?: number;
};
const reserve = 25,
  speed = 80;
const line = (legs: Leg[]): Line => ({ type: 'LineString', coordinates: legs.flatMap((l) => l.coords) });
function sample(leg: Leg) {
  if (!Number.isFinite(leg.distance) || leg.distance < 1 || leg.distance > 6000000)
    throw Error('Invalid leg distance');
  const parts = segmentPolyline(leg.coords, 5000, leg.distance);
  if (!parts.length) throw Error('No road geometry');
  return parts;
}
export async function simulate(
  path: Path,
  stops: Station[],
  vehicle: VehicleSpec,
  start: number,
  io: Services,
) {
  const engine = new PhysicsEngine(vehicle);
  if (!Number.isFinite(start) || start < 0 || start > 100) throw Error('Invalid battery level');
  if (path.legs.length !== stops.length + 1 || !Number.isFinite(path.seconds) || path.seconds < 0)
    throw Error('Incomplete route');
  const parts = path.legs.map(sample);
  for (const [i, s] of stops.entries()) {
    const last = path.legs[i].coords.at(-1)!;
    if (
      getDistance(point(last), position(s)) > 250 ||
      getDistance(point(last), point(path.legs[i + 1].coords[0])) > 10
    )
      throw Error('Disconnected station');
  }
  const points = [point(parts[0][0].coords[0]), ...parts.flat().map((p) => point(p.coords.at(-1)!))];
  const [terrain, weather] = await Promise.allSettled([
    io.elevations(points, path),
    io.temperature(points[Math.floor(points.length / 2)]),
  ]);
  const observed = terrain.status === 'fulfilled' ? terrain.value : [];
  const flat =
    !Array.isArray(observed) ||
    observed.length !== points.length ||
    points.some((_, i) => !Number.isFinite(observed[i]));
  const heights = flat ? points.map(() => 0) : observed;
  const defaultTemp =
    weather.status !== 'fulfilled' ||
    !Number.isFinite(weather.value) ||
    weather.value < -90 ||
    weather.value > 70;
  const temperature = defaultTemp ? 25 : weather.value;
  const cap = vehicle.usableCapacityKwh;
  let battery = (cap * start) / 100,
    dist = 0,
    gain = 0,
    drawn = 0,
    charged = 0,
    index = 0,
    reached = start > 0;
  let problem: { leg: number; offset: number } | undefined;
  const segmentData: Sample[] = [{ dist: 0, elev: heights[0], soc: start, energy: 0, leg: 0 }];
  const visits: { station: Station; km: number; soc: number; added: number }[] = [];
  for (const [leg, steps] of parts.entries()) {
    const legStart = dist;
    if (!reached) break;
    if (start < reserve && leg === 0) problem = { leg, offset: 0 };
    for (const step of steps) {
      const h = heights[index++],
        rise = heights[index] - h;
      const net = engine.calculateSegmentEnergy({
        distance: step.distance,
        grade: rise / step.distance,
        speed,
        temperature,
      });
      // Do not infer travel or regeneration beyond depletion.
      const fraction = net > 0 && net >= battery ? battery / net : 1;
      const after = Math.min(cap, Math.max(0, battery - net));
      const energy = battery - after;
      if (!problem && (100 * after) / cap < reserve - 1e-9) {
        const until = Math.max(0, (battery - (cap * reserve) / 100) / net);
        problem = { leg, offset: dist - legStart + step.distance * until };
      }
      reached = after > 1e-9;
      dist += step.distance * fraction;
      gain += Math.max(0, rise) * fraction;
      battery = after;
      drawn += energy;
      segmentData.push({
        dist: dist / 1000,
        elev: h + rise * fraction,
        soc: (battery / cap) * 100,
        energy,
        leg,
      });
      if (!reached) break;
    }
    if (!reached) break;
    const station = stops[leg];
    if (station) {
      const added = cap - battery;
      visits.push({ station, km: dist / 1000, soc: (100 * battery) / cap, added });
      charged += added;
      battery = cap;
      segmentData.push({ ...segmentData.at(-1)!, soc: 100, energy: 0, charge: added });
      // A low reserve on the way to a reached charger is reported, not another stop.
      problem = undefined;
    }
  }
  const distanceKm = path.legs.reduce((s, l) => s + l.distance, 0) / 1000;
  const minimum = Math.min(...segmentData.map((s) => s.soc));
  return {
    route: line(path.legs),
    distanceKm,
    durationMin: path.seconds / 60,
    energyConsumedKwh: drawn,
    finalSoC: reached ? (battery / cap) * 100 : 0,
    feasible: reached,
    travelledKm: dist / 1000,
    minimum,
    segmentData,
    charged,
    visits,
    problem,
    environmentalData: { temperature, elevationGain: gain, flat, defaultTemp },
  };
}

export async function plan(vehicle: VehicleSpec, start: number, io: Services, manual: Station[] = []) {
  // A saved listing has no live status. Only regional simulations can assume access.
  const eligible = (s: Station) =>
    s.isOperational === true || (io.assumeListedAccess && s.isOperational === null && !!s.listing);
  if (
    manual.length > 5 ||
    manual.some(
      (s, i) =>
        !eligible(s) ||
        s.maxPowerKw <= 0 ||
        manual.slice(0, i).some((t) => s.id === t.id || getDistance(position(s), position(t)) < 100),
    )
  )
    throw Error('Invalid charging stops');
  if (!Number.isFinite(start) || start < 0 || start > 100) throw Error('Invalid battery level');
  const stops = [...manual],
    injectedStops: Station[] = [];
  let path = await io.directions(stops);
  let result = await simulate(path, stops, vehicle, start, io);
  const direct = result.distanceKm;
  let stationFailure = false;
  async function list(route: Line) {
    try {
      return await io.stations(route);
    } catch {
      stationFailure = true;
      return [];
    }
  }
  let chargers = await list(result.route);
  const tried = new Set(stops.map((s) => s.id));
  let retries = 0;
  while (result.problem && stops.length < 5 && start > 0 && retries < 10) {
    const { leg, offset } = result.problem;
    const { coords, distance } = path.legs[leg],
      d = lengths(coords);
    const limit = result.travelledKm * 1000 - path.legs.slice(0, leg).reduce((a, b) => a + b.distance, 0);
    const candidates = chargers
      .filter(
        (s) =>
          eligible(s) &&
          s.maxPowerKw >= 50 &&
          !tried.has(s.id) &&
          stops.every((t) => getDistance(position(t), position(s)) >= 100),
      )
      .map((s) => {
        const { along, gap } = project(position(s), coords, d);
        const at = (along * distance) / d.at(-1)!;
        return { s, at, gap, score: Math.abs(offset - at) + 2 * gap };
      })
      .filter((c) => c.gap <= 10000 && c.at > 100 && c.at < Math.min(limit, distance - 100))
      .sort((a, b) => a.score - b.score || a.s.id.localeCompare(b.s.id));
    let accepted = false;
    for (const { s } of candidates) {
      if (retries >= 10) break;
      if (tried.has(s.id)) continue;
      tried.add(s.id);
      retries++;
      const trial = [...stops];
      trial.splice(leg, 0, s);
      try {
        const next = await io.directions(trial);
        const updated = await simulate(next, trial, vehicle, start, io);
        if (
          (result.feasible && !updated.feasible) ||
          (!result.environmentalData.flat && updated.environmentalData.flat) ||
          (!result.environmentalData.defaultTemp && updated.environmentalData.defaultTemp)
        )
          continue;
        if (!updated.visits[leg] || updated.visits[leg].soc <= 0 || updated.visits[leg].added < 1e-6)
          continue;
        path = next;
        result = updated;
        stops.splice(leg, 0, s);
        injectedStops.push(s);
        chargers = await list(result.route);
        accepted = true;
        break;
      } catch {
        stationFailure = true;
      }
    }
    if (!accepted) break;
  }
  return {
    ...result,
    chargers,
    injectedStops,
    stationFailure,
    retries,
    detourKm: result.distanceKm - direct,
  };
}
export type Journey = Awaited<ReturnType<typeof plan>>;
