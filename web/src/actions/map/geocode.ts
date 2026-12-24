'use server';

import { mapboxGeocodingClient } from '@/lib/external-apis/geocoding';

export async function geocodeLocation(query: string) {
  try {
    if (process.env.VOLTAIC_DEMO === 'true') throw Error();
    const result = await mapboxGeocodingClient.forwardGeocode(query);
    return { success: true, data: result };
  } catch {
    return { success: false, error: 'Failed to geocode location' };
  }
}
