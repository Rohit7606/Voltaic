import { db } from '@/db/client';
import { vehicleModels } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { models } from './regional';

export const demo =
  process.env.VOLTAIC_DEMO === 'true' ||
  (!process.env.DATABASE_URL && !process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN);
export async function vehicles() {
  if (demo) return models;
  if (!process.env.DATABASE_URL) return [];
  return db
    .select()
    .from(vehicleModels)
    .where(eq(vehicleModels.isActive, true))
    .catch(() => []);
}
