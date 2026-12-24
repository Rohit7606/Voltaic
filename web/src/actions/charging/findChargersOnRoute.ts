'use server';
import { db } from '@/db/client';
import { chargingStations as stations } from '@/db/schema';
import { and, between, eq } from 'drizzle-orm';
import { type Line, point, valid, lengths, project } from '@/lib/utils/geometry';

export async function findChargersOnRoute({
  routeGeometry,
  corridorWidthKm: width,
}: {
  routeGeometry: Line;
  corridorWidthKm: number;
}) {
  try {
    const coords = routeGeometry.coordinates;
    if (
      !(Number.isFinite(width) && width > 0 && width <= 30) ||
      coords.length < 2 ||
      coords.length > 100000 ||
      coords.some((c) => !valid(point(c)) || Math.abs(c[1]) > 85)
    )
      throw Error();
    const a = coords.map((c) => c[1]),
      b = coords.map((c) => c[0]);
    const dy = width / 110,
      dx = dy / Math.cos((Math.max(Math.abs(Math.min(...a)), Math.abs(Math.max(...a))) * Math.PI) / 180);
    const rows = await db
      .select()
      .from(stations)
      .where(
        and(
          eq(stations.isOperational, true),
          between(stations.latitude, Math.min(...a) - dy, Math.max(...a) + dy),
          between(stations.longitude, Math.min(...b) - dx, Math.max(...b) + dx),
        ),
      );
    const d = lengths(coords);
    return {
      success: true,
      data: rows.filter(
        (s) => project({ lat: s.latitude, lng: s.longitude }, coords, d).gap <= width * 1000,
      ),
    };
  } catch {
    return { success: false, error: 'Station lookup unavailable' };
  }
}
