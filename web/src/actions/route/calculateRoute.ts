'use server';
import { and, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/db/client';
import { chargingStations as stations } from '@/db/schema';
import { vehicles, demo } from '@/lib/catalog';
import { plan, type Station, position } from '@/lib/journey';
import { sampleServices, sampleStations } from '@/lib/sample';
import { drivingRoute } from '@/lib/external-apis/mapbox';
import { openElevationClient } from '@/lib/external-apis/elevation';
import { openWeatherClient } from '@/lib/external-apis/weather';
import { findChargersOnRoute } from '../charging/findChargersOnRoute';
import { type Coord, type Point, getDistance } from '@/lib/utils/geometry';

const location = z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) });
const schema = z.object({
  vehicleId: z.string().uuid(),
  currentSoC: z.number().min(0).max(100).default(100),
  start: location.optional(),
  end: location.optional(),
  waypoints: z.array(location).max(5).default([]),
  sample: z.string().optional(),
});
export type RequestPlan = z.input<typeof schema>;
async function resolveStops(points: Point[]): Promise<Station[]> {
  if (!points.length) return [];
  const rows = demo
    ? sampleStations
    : await db
        .select()
        .from(stations)
        .where(
          and(
            eq(stations.isOperational, true),
            inArray(
              stations.latitude,
              points.map((p) => p.lat),
            ),
          ),
        );
  return points.map((p) => {
    const station = rows.find((s) => getDistance(position(s), p) < 5);
    if (!station) throw Error('Unknown charging station');
    return station;
  });
}
export async function calculateRoute(input: RequestPlan) {
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return { success: false as const, error: 'Check the route, vehicle and battery level.' };
  const { start, end, sample, waypoints, currentSoC, vehicleId } = parsed.data;
  try {
    const model = (await vehicles()).find((v) => v.id === vehicleId);
    if (!model) throw Error('Vehicle missing');
    const stops = await resolveStops(waypoints);
    if (demo) {
      if (sample === 'Unserved pass' && stops.length) throw Error('No stations');
      const data = await plan(model, currentSoC, sampleServices(sample ?? 'Highland pass'), stops);
      return { success: true as const, data };
    }
    if (!start || !end || getDistance(start, end) < 1 || sample) throw Error('Invalid endpoints');
    const data = await plan(
      model,
      currentSoC,
      {
        directions: (selected) =>
          drivingRoute([start, ...selected.map(position), end].map((p) => [p.lng, p.lat] as Coord)),
        elevations: openElevationClient.getElevations,
        async temperature(p) {
          return (await openWeatherClient.getCurrentWeather({ lat: p.lat, lon: p.lng })).main.temp;
        },
        async stations(routeGeometry) {
          const res = await findChargersOnRoute({ routeGeometry, corridorWidthKm: 10 });
          if (!res.data) throw Error('Station lookup failed');
          return res.data;
        },
      },
      stops,
    );
    return { success: true as const, data };
  } catch {
    return {
      success: false as const,
      error: 'No usable route. Check the locations, stop order and service configuration.',
    };
  }
}
