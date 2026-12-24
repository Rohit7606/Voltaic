import { elevationCache } from './elevation-cache';
import type { Point } from '../utils/geometry';

export const openElevationClient = {
  async getElevations(points: Point[]) {
    const found = await elevationCache.getMany(points);
    const missing = points.map((_, i) => i).filter((i) => !Number.isFinite(found.get(i)));
    const fresh = [];
    for (let start = 0; start < missing.length; start += 50) {
      const ids = missing.slice(start, start + 50);
      const args = new URLSearchParams({
        latitude: ids.map((i) => points[i].lat).join(','),
        longitude: ids.map((i) => points[i].lng).join(','),
      });
      const res = await fetch('https://api.open-meteo.com/v1/elevation?' + args, {
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw Error('Elevation unavailable');
      const { elevation } = await res.json();
      if (
        !Array.isArray(elevation) ||
        elevation.length !== ids.length ||
        ids.some((_, i) => !Number.isFinite(elevation[i]))
      )
        throw Error('Incomplete elevation');
      for (const [j, i] of ids.entries()) {
        found.set(i, elevation[j]);
        fresh.push({ ...points[i], elevation: elevation[j] });
      }
    }
    if (fresh.length) await elevationCache.setMany(fresh);
    return points.map((_, i) => found.get(i)!);
  },
};
