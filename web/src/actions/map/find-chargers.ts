'use server';

import { db } from '@/db/client';
import { chargingStations } from '@/db/schema';
import { sql, eq, and, gte } from 'drizzle-orm';

interface FindChargersParams {
  lat: number;
  lng: number;
  radiusKm?: number;
  minPowerKw?: number;
  limit?: number;
}

export async function findChargersNear({
  lat,
  lng,
  radiusKm = 50,
  minPowerKw = 0,
  limit = 10,
}: FindChargersParams) {
  try {
    if (
      ![lat, lng, radiusKm, minPowerKw, limit].every(Number.isFinite) ||
      Math.abs(lat) > 90 ||
      Math.abs(lng) > 180 ||
      radiusKm <= 0 ||
      radiusKm > 100 ||
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    )
      throw Error();
    // Spherical cosine rule in SQL
    // 6371 = Earth's radius in km
    const distanceExpr = sql`
            (6371 * acos(least(1,greatest(-1,
                cos(radians(${lat})) * cos(radians(${chargingStations.latitude})) *
                cos(radians(${chargingStations.longitude}) - radians(${lng})) +
                sin(radians(${lat})) * sin(radians(${chargingStations.latitude}))
            ))))
        `;

    const chargers = await db
      .select({
        id: chargingStations.id,
        name: chargingStations.name,
        latitude: chargingStations.latitude,
        longitude: chargingStations.longitude,
        maxPowerKw: chargingStations.maxPowerKw,
        connectorTypes: chargingStations.connectorTypes,
        distance: distanceExpr,
      })
      .from(chargingStations)
      .where(
        and(
          eq(chargingStations.isOperational, true),
          sql`${distanceExpr} < ${radiusKm}`,
          gte(chargingStations.maxPowerKw, minPowerKw),
        ),
      )
      .orderBy(distanceExpr) // Closest first
      .limit(limit);

    return { success: true, data: chargers };
  } catch {
    return { success: false, error: 'Failed to query chargers' };
  }
}
