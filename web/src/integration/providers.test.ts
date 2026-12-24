import { it, expect, vi, afterEach } from 'vitest';
import { drivingRoute } from '../lib/external-apis/mapbox';
import { mapboxGeocodingClient } from '../lib/external-apis/geocoding';
import { openElevationClient } from '../lib/external-apis/elevation';
import { openWeatherClient } from '../lib/external-apis/weather';
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it('parses step geometry and rejects missing directions', async () => {
  vi.stubEnv('NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN', 'fixture');
  const coords: [[number, number], [number, number]] = [
    [77, 11],
    [78, 11],
  ];
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          routes: [
            {
              duration: 5000,
              legs: [{ distance: 110000, steps: [{ geometry: { coordinates: coords } }] }],
            },
          ],
        }),
      )
      .mockResolvedValueOnce(Response.json({ routes: [] })),
  );
  expect((await drivingRoute(coords)).legs[0].coords).toEqual(coords);
  await expect(drivingRoute(coords)).rejects.toThrow();
});
it('reads forward geocoding and fails closed on rejected weather', async () => {
  vi.stubEnv('NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN', 'fixture');
  vi.stubEnv('OPENWEATHER_API_KEY', 'fixture');
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(Response.json({ features: [{ geometry: { coordinates: [77, 11] } }] }))
      .mockResolvedValueOnce(new Response(null, { status: 403 })),
  );
  expect(await mapboxGeocodingClient.forwardGeocode('Test')).toMatchObject({ lat: 11, lng: 77 });
  await expect(openWeatherClient.getCurrentWeather({ lat: 11, lon: 77 })).rejects.toThrow();
});
it('does not cache failed elevation batches but caches a valid zero', async () => {
  vi.stubEnv('DATABASE_URL', '');
  const pts = [{ lat: 10, lng: 77 }],
    fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ elevation: [] }))
      .mockResolvedValueOnce(Response.json({ elevation: [0] }));
  vi.stubGlobal('fetch', fetch);
  await expect(openElevationClient.getElevations(pts)).rejects.toThrow();
  expect(await openElevationClient.getElevations(pts)).toEqual([0]);
  expect(await openElevationClient.getElevations(pts)).toEqual([0]);
  expect(fetch).toHaveBeenCalledTimes(2);
});
