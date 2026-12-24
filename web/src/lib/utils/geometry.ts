export interface Point {
  lat: number;
  lng: number;
}
export type Coord = [number, number];
export type Line = { type: 'LineString'; coordinates: Coord[] };
export interface Segment {
  coords: Coord[];
  distance: number;
}
export const point = ([lng, lat]: Coord): Point => ({ lng, lat });
const rad = (value: number) => (value * Math.PI) / 180;
export function valid(p: Point) {
  return (
    Number.isFinite(p.lat) && Math.abs(p.lat) <= 90 && Number.isFinite(p.lng) && Math.abs(p.lng) <= 180
  );
}
export function getDistance(a: Point, b: Point) {
  if (!valid(a) || !valid(b)) throw new RangeError('Invalid coordinates');
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h))));
}
export function lengths(coords: Coord[]) {
  const d = [0];
  for (let i = 1; i < coords.length; i++)
    d.push(d[i - 1] + getDistance(point(coords[i - 1]), point(coords[i])));
  return d;
}
// Rescale chainage within a single leg so the last sample is the actual waypoint.
export function segmentPolyline(coords: Coord[], step: number, metres?: number): Segment[] {
  if (!Number.isFinite(step) || step <= 0) throw new RangeError('Invalid sampling interval');
  if (coords.length < 2) return [];
  const d = lengths(coords),
    raw = d[d.length - 1],
    total = metres ?? raw;
  if (!Number.isFinite(total) || total < 0 || total / step > 10000)
    throw new RangeError('Invalid leg length');
  if (!raw || !total) return [];
  const segments: Segment[] = [];
  let i = 1,
    from = 0,
    start = coords[0];
  while (from < total) {
    const to = total - from <= step + 1e-7 ? total : from + step;
    const target = to === total ? raw : raw * (to / total);
    const part = [start];
    while (i < coords.length - 1 && d[i] < target) {
      part.push(coords[i]);
      i++;
    }
    const a = coords[i - 1],
      b = coords[i],
      f = (target - d[i - 1]) / (d[i] - d[i - 1] || 1);
    const end: Coord =
      to === total ? coords[coords.length - 1] : [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])];
    part.push(end);
    segments.push({ coords: part, distance: to - from });
    from = to;
    start = end;
  }
  return segments;
}

// Local equirectangular projection for short road edges, in the India service area.
export function project(p: Point, coords: Coord[], d = lengths(coords)) {
  let gap = Infinity,
    along = 0;
  const k = Math.cos(rad(p.lat));
  for (let i = 1; i < coords.length; i++) {
    const a = point(coords[i - 1]),
      b = point(coords[i]);
    const x = (b.lng - a.lng) * k,
      y = b.lat - a.lat;
    const t = Math.max(
      0,
      Math.min(1, ((p.lng - a.lng) * k * x + (p.lat - a.lat) * y) / (x * x + y * y || 1)),
    );
    const dist = getDistance(p, { lng: a.lng + (b.lng - a.lng) * t, lat: a.lat + y * t });
    if (dist < gap) {
      gap = dist;
      along = d[i - 1] + t * (d[i] - d[i - 1]);
    }
  }
  return { gap, along };
}
export function calculateRouteComplexity(geometry: { coordinates: Coord[] }) {
  const c = geometry.coordinates;
  if (c.length < 2) return 0;
  const direct = getDistance(point(c[0]), point(c[c.length - 1]));
  return direct ? Math.max(0, Math.min(1, (lengths(c)[c.length - 1] / direct - 1) * 2)) : 0;
}
