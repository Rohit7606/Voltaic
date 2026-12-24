import type { Path, Services, Station } from './journey';
import { lengths, point, project, valid, type Coord } from './utils/geometry';
import snapshots from '../data/regional.json';
import catalog from '../data/vehicles.json';
import sites from '../data/stations.json';

// Vehicle assumptions are the project's original seed values, not manufacturer ratings.
export const models = catalog;
export const regionalStations: Station[] = sites;
export const journeys = [
  { key: 'trichy', from: 'Chennai', to: 'Tiruchirappalli', sites: [0, 1] },
  { key: 'via', from: 'Chennai', to: 'Bengaluru', sites: [3, 2] },
  { key: 'vellore', from: 'Chennai', to: 'Vellore', sites: [3] },
  { key: 'up', from: 'Coimbatore', to: 'Ooty', sites: [] },
  { key: 'down', from: 'Ooty', to: 'Coimbatore', sites: [] },
] as const;
export const roads = journeys.map((j) => j.from + ' → ' + j.to);
export function region(road: string) {
  const j = journeys[roads.indexOf(road)];
  if (!j) throw Error('Unknown regional journey');
  return j;
}
export function routeFor(road: string, stops: Station[] = []): Path {
  const j = region(road);
  const keys = stops.map((s) => sites.findIndex((t) => t.id === s.id));
  if (keys.some((k) => k < 0) || keys.length > 2) throw Error('Unknown stop');
  const data = snapshots[(j.key + keys.join('')) as keyof typeof snapshots];
  if (!data || data.legs.length !== stops.length + 1) throw Error('Stop order unavailable on this road');
  const legs = data.legs.map((l) => {
    const coords = l.coords as Coord[];
    if (coords.length < 2 || coords.some((c) => !valid(point(c)))) throw Error('Incomplete road');
    return { distance: l.distance, coords };
  });
  return { legs, seconds: data.seconds, profile: data.elevations };
}
export function regionalServices(road: string): Services {
  const j = region(road);
  return {
    assumeListedAccess: true,
    async directions(stops) {
      return routeFor(road, stops);
    },
    async temperature() {
      return 32;
    },
    async elevations(points, path) {
      if (!path.profile || path.profile.length !== points.length || !path.profile.every(Number.isFinite))
        throw Error('Missing terrain');
      return path.profile;
    },
    async stations(line) {
      const d = lengths(line.coordinates);
      return j.sites
        .map((i) => regionalStations[i])
        .filter((s) => project({ lng: s.longitude, lat: s.latitude }, line.coordinates, d).gap <= 10000);
    },
  };
}
