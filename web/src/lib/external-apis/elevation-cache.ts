import { db } from '@/db/client';
import { elevationCacheTable as table } from '@/db/schema';
import { and, eq, or } from 'drizzle-orm';
import type { Point } from '../utils/geometry';

const rounded = (p: Point) => ({ latitude: +p.lat.toFixed(4), longitude: +p.lng.toFixed(4) });
const key = (p: ReturnType<typeof rounded>) => p.latitude.toFixed(4) + ',' + p.longitude.toFixed(4);
const memory = new Map<string, number>();
function remember(k: string, value: number) {
  if (memory.size >= 4096) memory.delete(memory.keys().next().value!);
  memory.set(k, value);
}

export const elevationCache = {
  async getMany(points: Point[]) {
    const result = new Map<number, number>();
    const coords = points.map(rounded);
    const missing = coords.filter((p) => !memory.has(key(p)));
    if (process.env.DATABASE_URL && process.env.VOLTAIC_DEMO !== 'true') {
      try {
        for (let i = 0; i < missing.length; i += 100) {
          const rows = await db
            .select()
            .from(table)
            .where(
              or(
                ...missing
                  .slice(i, i + 100)
                  .map((p) => and(eq(table.latitude, p.latitude), eq(table.longitude, p.longitude))),
              ),
            );
          for (const row of rows) if (Number.isFinite(row.elevation)) remember(key(row), row.elevation);
        }
      } catch {
        /* The provider can still supply the points. */
      }
    }
    coords.forEach((p, i) => {
      const v = memory.get(key(p));
      if (v !== undefined) result.set(i, v);
    });
    return result;
  },
  async setMany(items: (Point & { elevation: number })[]) {
    const rows = items.map((p) => ({ ...rounded(p), elevation: p.elevation }));
    for (const row of rows) remember(key(row), row.elevation);
    if (
      process.env.DATABASE_URL &&
      process.env.VOLTAIC_DEMO !== 'true' &&
      process.env.ELEVATION_CACHE_WRITE === 'true'
    ) {
      try {
        await db.insert(table).values(rows).onConflictDoNothing();
      } catch {
        /* Optional write-through cache. */
      }
    }
  },
};
