'use client';
import Map, { Source, Layer, Marker, NavigationControl, type MapRef } from 'react-map-gl/mapbox';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useRef, useState, useCallback, useEffect } from 'react';
import type { Journey } from '@/lib/journey';
import { Zap } from 'lucide-react';
export function RouteMap({ trip }: { trip?: Journey }) {
  const map = useRef<MapRef>(null),
    [error, setError] = useState(false);
  const fit = useCallback(() => {
    if (!trip || !map.current) return;
    const bounds: [number, number, number, number] = [180, 90, -180, -90];
    for (const [x, y] of trip.route.coordinates) {
      bounds[0] = Math.min(bounds[0], x);
      bounds[1] = Math.min(bounds[1], y);
      bounds[2] = Math.max(bounds[2], x);
      bounds[3] = Math.max(bounds[3], y);
    }
    map.current.fitBounds(bounds, { padding: 45, maxZoom: 15 });
  }, [trip]);
  useEffect(fit, [fit]);
  if (!process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || error)
    return <p className="p-6">Map unavailable. Check the map token, WebGL and connection.</p>;
  return (
    <Map
      ref={map}
      initialViewState={{ longitude: 78, latitude: 21, zoom: 3 }}
      onLoad={fit}
      onError={() => setError(true)}
      mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN}
      mapStyle="mapbox://styles/mapbox/dark-v11"
    >
      <NavigationControl />
      {trip && (
        <>
          <Source id="route" type="geojson" data={trip.route}>
            <Layer id="road" type="line" paint={{ 'line-color': '#d2ff00', 'line-width': 4 }} />
          </Source>
          {[trip.route.coordinates[0], trip.route.coordinates.at(-1)!].map(([x, y], i) => (
            <Marker key={i} longitude={x} latitude={y}>
              <span className="bg-white text-black p-1 rounded-md">{i ? 'End' : 'Start'}</span>
            </Marker>
          ))}
          {trip.chargers.map((s) => (
            <Marker key={s.id} longitude={s.longitude} latitude={s.latitude}>
              <span title={s.name} className="block rounded-full p-1 bg-black text-primary border">
                <Zap size={16} />
              </span>
            </Marker>
          ))}
        </>
      )}
    </Map>
  );
}
