import { z } from 'zod';
import type { Coord } from '../utils/geometry';
import type { Path } from '../journey';
const coordinate = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const directions = z.object({
  routes: z
    .array(
      z.object({
        duration: z.number().nonnegative(),
        legs: z.array(
          z.object({
            distance: z.number().positive(),
            steps: z
              .array(
                z.object({
                  geometry: z.object({ coordinates: z.array(coordinate).min(1) }),
                }),
              )
              .min(1),
          }),
        ),
      }),
    )
    .min(1),
});
export async function drivingRoute(coordinates: Coord[]): Promise<Path> {
  const key = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
  if (!key) throw Error('Mapbox is not configured');
  const path = coordinates.map((c) => c.join(',')).join(';');
  const query = new URLSearchParams({
    steps: 'true',
    geometries: 'geojson',
    overview: 'full',
    access_token: key,
  });
  const res = await fetch('https://api.mapbox.com/directions/v5/mapbox/driving/' + path + '?' + query, {
    signal: AbortSignal.timeout(10000),
    cache: 'no-store',
  });
  if (!res.ok) throw Error('Directions unavailable');
  const data = directions.parse(await res.json()).routes[0];
  if (data.legs.length !== coordinates.length - 1) throw Error('Incomplete directions');
  return {
    seconds: data.duration,
    legs: data.legs.map((leg) => ({
      coords: leg.steps.flatMap((s) => s.geometry.coordinates),
      distance: leg.distance,
    })),
  };
}
