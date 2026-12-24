import { valid } from '../utils/geometry';
export const mapboxGeocodingClient = {
  async forwardGeocode(query: string) {
    const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
    if (!query?.trim() || query.length > 200 || !token) throw Error('Invalid search or configuration');
    const params = new URLSearchParams({ q: query.trim(), access_token: token, country: 'in', limit: '1' });
    const res = await fetch('https://api.mapbox.com/search/geocode/v6/forward?' + params, {
      signal: AbortSignal.timeout(8000),
      cache: 'no-store',
    });
    if (!res.ok) throw Error('Search unavailable');
    const feature = (await res.json()).features?.[0];
    if (!feature) return null;
    const [lng, lat] = feature.geometry.coordinates;
    if (!valid({ lat, lng })) throw Error('Invalid search results');
    return { lat, lng, placeName: String(feature.properties?.full_address || query) };
  },
};
