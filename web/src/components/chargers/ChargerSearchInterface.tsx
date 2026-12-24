'use client';
import sites from '@/data/stations.json';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { findChargersNear } from '@/actions/map/find-chargers';
import { geocodeLocation } from '@/actions/map/geocode';
import { Zap } from 'lucide-react';
export default function ChargerSearchInterface({ demo }: { demo: boolean }) {
  const [city, setCity] = useState(''),
    [power, setPower] = useState(0);
  const search = useMutation({
    mutationFn: async (near: boolean) => {
      const point = near
        ? await new Promise<{ lat: number; lng: number }>((resolve, reject) => {
            if (!navigator.geolocation) return reject(Error('Enter a city.'));
            navigator.geolocation.getCurrentPosition(
              (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
              () => reject(Error('Location unavailable. Enter a city.')),
              { timeout: 8000 },
            );
          })
        : (await geocodeLocation(city)).data;
      if (!point) throw Error('Check the city or search configuration.');
      const found = await findChargersNear({ ...point, minPowerKw: power });
      if (!found.data) throw Error('Station lookup unavailable.');
      return found.data;
    },
  });
  const rows = demo ? sites.filter((s) => s.maxPowerKw >= power) : search.data;
  return (
    <>
      <form
        className="flex flex-wrap items-center gap-3 my-6"
        onSubmit={(e) => {
          e.preventDefault();
          search.mutate(false);
        }}
      >
        {!demo && (
          <input
            disabled={search.isPending}
            className="p-3 bg-zinc-900 rounded-xl"
            placeholder="City in India"
            required
            value={city}
            onChange={(e) => {
              search.reset();
              setCity(e.target.value);
            }}
          />
        )}
        <select
          aria-label="Minimum charging power"
          disabled={search.isPending}
          className="bg-zinc-900 rounded-xl p-3"
          value={power}
          onChange={(e) => {
            setPower(+e.target.value);
            search.reset();
          }}
        >
          {[0, 50, 60, 90, 120, 150].map((n) => (
            <option key={n} value={n}>
              {n ? n + ' kW and above' : 'All power levels'}
            </option>
          ))}
        </select>
        {!demo && (
          <>
            <button disabled={search.isPending} className="bg-primary text-black rounded-xl py-3 px-6">
              Search
            </button>
            <button type="button" disabled={search.isPending} onClick={() => search.mutate(true)}>
              Near me
            </button>
          </>
        )}
      </form>
      {search.isPending && <p>Searching...</p>}
      {search.error && <p role="alert">{search.error.message}</p>}
      {rows?.length === 0 && <p>No stations match this search.</p>}
      {rows?.map((s) => (
        <article
          key={s.id}
          className="flex items-center gap-4 bg-zinc-900/70 border border-white/10 rounded-2xl p-5 mb-3"
        >
          <Zap className="text-primary" />
          <div className="grow min-w-0 [overflow-wrap:anywhere]">
            <h2 className="text-lg">{s.name}</h2>
            <p className="text-zinc-400 text-sm">
              {'listing' in s ? (
                <a className="text-[#d2ff00] underline" href={s.listing}>
                  Zeon listing
                </a>
              ) : (
                'Distance ' + Number(s.distance).toFixed(1) + ' km'
              )}{' '}
              &middot; {s.connectorTypes.join(', ')}
            </p>
          </div>
          <strong>{s.maxPowerKw} kW</strong>
        </article>
      ))}
    </>
  );
}
