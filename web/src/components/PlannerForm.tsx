'use client';
import { useState } from 'react';
import { ArrowUpRight, BatteryCharging, CarFront, Route, Zap } from 'lucide-react';
import { useRouteCalculation } from '@/hooks/useRouteCalculation';
import { position, type Station, type Journey } from '@/lib/journey';
import { roads } from '@/lib/regional';
import { SampleRoad } from './planner/SampleRoad';
import { ElevationChart } from './planner/ElevationChart';
import dynamic from 'next/dynamic';
const RouteMap = dynamic(() => import('./RouteMap').then((m) => m.RouteMap), { ssr: false });
type Vehicle = { id: string; name: string; make: string; usableCapacityKwh: number; massKg: number };
const field = 'w-full mt-2 p-3 bg-[#222222] rounded-xl border border-white/10 text-white';
const fmt = (n: number) => n.toFixed(1);
function Report({ trip: t }: { trip: Journey }) {
  const env = t.environmentalData;
  const recovered = t.segmentData.reduce((a, v) => a + Math.max(0, -v.energy), 0);
  return (
    <div aria-live="polite" className="grid gap-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 bg-[#141414] rounded-3xl border border-white/10 py-4 gap-y-4">
        {[
          ['Route', fmt(t.distanceKm) + ' km'],
          ['Net draw', fmt(t.energyConsumedKwh) + ' kWh'],
          ['Lowest charge', fmt(t.minimum) + '%'],
          ['Arrival', t.feasible ? fmt(t.finalSoC) + '%' : 'Out of range'],
        ].map(([k, v], i) => (
          <div className="pl-4 sm:pl-6" key={k}>
            <p className="text-zinc-400 text-sm">{k}</p>
            <strong
              className={
                'text-xl sm:text-2xl font-medium ' +
                (i === 3 ? (t.feasible ? 'text-[#d2ff00]' : 'text-amber-300') : '')
              }
            >
              {v}
            </strong>
          </div>
        ))}
      </div>
      {!t.feasible && (
        <p className="text-amber-300" role="alert">
          Battery depleted at {fmt(t.travelledKm)} km. The chart ends there. Try a higher starting charge or
          another route.
        </p>
      )}
      {(env.flat || env.defaultTemp) && (
        <p className="text-amber-300">
          Missing inputs. Assuming{' '}
          {[env.flat ? 'flat terrain' : '', env.defaultTemp ? '25 °C' : ''].filter(Boolean).join(' and ')}.
        </p>
      )}
      {t.stationFailure && <p className="text-amber-300">Some stations or detours could not be checked.</p>}
      <ElevationChart data={t.segmentData} />
      <p className="text-sm text-zinc-400">
        {fmt(env.elevationGain)} m ascent · {recovered.toFixed(2)} kWh net recovery ·{' '}
        {env.temperature.toFixed(1)} °C · 80 km/h model · {Math.round(t.durationMin)} min drive estimate ·{' '}
        {fmt(t.detourKm)} km route change
      </p>
    </div>
  );
}
export function PlannerForm({ vehicles, demo }: { vehicles: Vehicle[]; demo: boolean }) {
  const [id, setId] = useState(
      demo ? (vehicles.find((v) => v.name === 'Hyundai Ioniq 5')?.id ?? vehicles[0]?.id) : vehicles[0]?.id,
    ),
    [soc, setSoc] = useState(80),
    [road, setRoad] = useState<string>(roads[1]);
  const [from, setFrom] = useState(''),
    [to, setTo] = useState(''),
    [stops, setStops] = useState<Station[]>([]);
  const query = useRouteCalculation(),
    trip = query.data,
    vehicle = vehicles.find((v) => v.id === id);
  if (!vehicle)
    return (
      <p role="alert" className="p-8">
        No active vehicles. Check the vehicle catalog or enable sample mode.
      </p>
    );
  function run(next: Station[]) {
    setStops(next);
    query.mutate({
      request: {
        vehicleId: id,
        currentSoC: soc,
        sample: demo ? road : undefined,
        waypoints: next.map(position),
      },
      from,
      to,
    });
  }
  return (
    <div className="grid lg:grid-cols-[342px_minmax(0,1fr)] gap-5 max-w-[1480px] mx-auto p-3 sm:p-6">
      <aside className="min-w-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(stops);
          }}
          onChange={() => query.reset()}
          className="bg-[#141414] rounded-3xl border border-white/10 p-5 sm:p-6"
        >
          <h1 className="text-2xl font-semibold tracking-tight">Plan a journey</h1>
          <fieldset disabled={query.isPending} className="grid gap-5 mt-5 text-sm text-zinc-300 min-w-0">
            <div>
              <label>
                <CarFront size={17} className="inline mr-2" />
                Vehicle
                <select className={field} value={id} onChange={(e) => setId(e.target.value)}>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {demo ? '' : v.make + ' '}
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-zinc-400 mt-2">
                {vehicle.usableCapacityKwh} kWh usable · {vehicle.massKg} kg{demo ? ' · modelled' : ''}
              </p>
            </div>
            <label>
              <BatteryCharging className="inline mr-2" size={17} />
              Starting charge <strong className="float-right text-[#d2ff00]">{soc}%</strong>
              <input
                aria-label="Starting charge"
                className="accent-[#d2ff00] block w-full mt-3"
                type="range"
                min="0"
                max="100"
                value={soc}
                onChange={(e) => setSoc(+e.target.value)}
              />
            </label>
            {demo ? (
              <label>
                <Route className="inline mr-2" size={17} />
                Regional journey
                <select
                  className={field}
                  value={road}
                  onChange={(e) => {
                    setRoad(e.target.value);
                    setStops([]);
                  }}
                >
                  {roads.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
            ) : (
              <>
                <label>
                  From
                  <input
                    className={field}
                    value={from}
                    required
                    onChange={(e) => {
                      setFrom(e.target.value);
                      setStops([]);
                    }}
                  />
                </label>
                <label>
                  To
                  <input
                    className={field}
                    value={to}
                    required
                    onChange={(e) => {
                      setTo(e.target.value);
                      setStops([]);
                    }}
                  />
                </label>
              </>
            )}
            {stops.map((s) => (
              <button
                type="button"
                className="text-left"
                key={s.id}
                onClick={() => {
                  setStops(stops.filter((v) => v !== s));
                  query.reset();
                }}
              >
                Remove {s.name} ×
              </button>
            ))}
            <button className="cursor-pointer bg-[#d2ff00] rounded-xl p-3.5 font-semibold text-base text-black hover:bg-lime-300 disabled:opacity-60">
              {query.isPending ? 'Calculating…' : 'Calculate route'}{' '}
              <ArrowUpRight className="inline ml-1" size={18} />
            </button>
          </fieldset>
          {query.error && (
            <p className="text-amber-300 mt-4" role="alert">
              {query.error.message}
            </p>
          )}
        </form>
        <section className="mt-4 rounded-3xl border border-white/10 p-5 sm:p-6 bg-[#141414]">
          <h2 className="font-medium text-lg">
            <Zap className="text-[#d2ff00] inline mr-2" size={18} />
            Charging plan
          </h2>
          {trip?.visits.map(({ station: s, km, soc, added }) => (
            <div className="mt-4 border-l-2 border-[#d2ff00] pl-3" key={s.id}>
              <p>{s.name}</p>
              <p className="text-sm text-[#d2ff00]">
                {fmt(km)} km · {s.maxPowerKw} kW listed
              </p>
              <p className="text-sm text-zinc-400">
                {fmt(soc)}% → 100% · +{fmt(added)} kWh
              </p>
            </div>
          ))}
          {trip && !trip.visits.length && (
            <p className="mt-2">
              {trip.feasible && trip.minimum >= 25 ? 'No stop needed' : 'No suitable stop reached'}
            </p>
          )}
          <p className="mt-3 text-sm text-zinc-400">
            {trip && trip.minimum < 25 ? <span className="text-amber-300">Below 25% reserve. </span> : null}
            If charge falls below 25%, the planner looks for a stop and assumes a full recharge.
            {demo
              ? ' Zeon sites are saved examples. Check availability.'
              : ' Check access and compatibility before driving.'}
          </p>
          {trip && (
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer">Station options ({trip.chargers.length})</summary>
              {!trip.chargers.length && (
                <p className="mt-2 text-zinc-400">
                  {demo ? 'No stations in this sample.' : 'No stations returned.'}
                </p>
              )}
              {trip.chargers.map((s) => (
                <button
                  key={s.id}
                  disabled={
                    stops.length >= 5 ||
                    stops.some((a) => a.id === s.id) ||
                    (demo &&
                      stops.length > 0 &&
                      trip.chargers.findIndex((c) => c.id === stops.at(-1)?.id) >= trip.chargers.indexOf(s))
                  }
                  onClick={() => run([...stops, s])}
                  className="block py-2 text-left text-primary disabled:text-zinc-500"
                >
                  + {s.name} · {s.maxPowerKw} kW
                </button>
              ))}
            </details>
          )}
        </section>
      </aside>
      <section className="grid gap-4 content-start min-w-0">
        <div className="overflow-hidden bg-[#101010] border border-white/10 rounded-3xl">
          {demo ? (
            <>
              <div className="flex flex-wrap gap-2 items-center justify-between px-5 py-3">
                <h2 className="text-lg font-medium">{road}</h2>
                <span className="text-xs text-[#d2ff00] tracking-wide">Saved route · 32 °C scenario</span>
              </div>
              <SampleRoad road={road} trip={trip} />
            </>
          ) : (
            <div className="h-[430px]">
              <RouteMap trip={trip} />
            </div>
          )}
        </div>
        {trip ? (
          <Report trip={trip} />
        ) : (
          <p className="px-2 text-zinc-400">
            {demo
              ? 'Choose a regional drive. Vehicle values are estimates and the sample assumes 32 °C.'
              : 'Enter locations in India. Check the first search match on the map.'}{' '}
            Calculate to see estimated battery and elevation.
          </p>
        )}
      </section>
    </div>
  );
}
