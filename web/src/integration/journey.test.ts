import { it, expect, vi } from 'vitest';
import { plan, simulate, position, type Path, type Services } from '../lib/journey';
import { models, sampleServices, sampleStations } from '../lib/sample';
import { calculateRoute } from '../actions/route/calculateRoute';
import { models as localVehicles, regionalStations, roads } from '../lib/regional';
const ev = models[0],
  pass = sampleServices('Highland pass'),
  level = sampleServices('Level road');
const path: Path = {
  seconds: 45,
  legs: [
    {
      coords: [
        [0, 0],
        [0.009, 0],
      ],
      distance: 1000,
    },
  ],
};
const local: Services = {
  ...pass,
  directions: async () => path,
  elevations: async () => [0, 0],
  temperature: async () => 25,
  stations: async () => [],
};
it('includes the destination, retains zero elevation and clips recovery at full', async () => {
  const t = await simulate(path, [], ev, 99.9, { ...local, elevations: async () => [50, 0] });
  expect(t.energyConsumedKwh).toBeCloseTo(-0.0285, 9);
  expect(t.finalSoC).toBe(100);
  expect(t.segmentData.at(-1)?.elev).toBe(0);
});
it('treats exactly 25 percent as reserve, warns below it', async () => {
  const pct = 25 + (0.11324508459076 / 28.5) * 100;
  expect((await plan(ev, pct, local)).problem).toBeUndefined();
  expect((await plan(ev, pct - 0.001, local)).problem).toBeDefined();
});
it('predicts equal per-km flat energy across the route', async () => {
  const t = await plan(ev, 80, level);
  expect(t.energyConsumedKwh).toBeCloseTo(120 * 0.11324508459076 * 1.105, 8);
  expect(t.visits).toHaveLength(0);
});
it('recalculates the pass through a reachable station and balances the battery', async () => {
  const directions = vi.fn(pass.directions);
  const t = await plan(ev, 80, { ...pass, directions });
  expect(directions).toHaveBeenCalledTimes(2);
  expect(t.visits.map((v) => v.km)).toEqual([95]);
  expect(t.environmentalData.elevationGain).toBeCloseTo(1000, 7);
  expect(t.finalSoC).toBeCloseTo(86.792017, 5);
  expect(t.finalSoC * 0.285).toBeCloseTo(0.8 * 28.5 + t.charged - t.energyConsumedKwh, 9);
  expect(t.segmentData.every((d) => d.soc >= 0 && d.soc <= 100)).toBe(true);
});
it('intervenes earlier with less battery', async () => {
  const t = await plan(ev, 40, pass);
  expect(t.visits[0].km).toBe(30);
  expect(t.feasible).toBe(true);
});
it('ends at depletion with no retroactive recharge', async () => {
  const t = await plan(ev, 40, sampleServices('Unserved pass'));
  expect(t.feasible).toBe(false);
  expect(t.energyConsumedKwh).toBeCloseTo(11.4, 9);
  expect(t.travelledKm).toBeCloseTo(63.8773, 4);
  expect(t.finalSoC).toBe(0);
  expect((await plan(ev, 0, pass)).travelledKm).toBe(0);
  expect((await plan(ev, 10, pass, [sampleStations[1]])).visits).toHaveLength(0);
});
it('discards a station when the routed detour exceeds available energy', async () => {
  const t = await plan(ev, 40, {
    ...pass,
    stations: async () => [sampleStations[0]],
    directions: async (stops) => {
      const route = await pass.directions(stops);
      if (stops.length) route.legs[0].distance = 200000;
      return route;
    },
    elevations: async (p) => p.map(() => 0),
  });
  expect(t.retries).toBe(1);
  expect(t.visits).toHaveLength(0);
  expect(t.feasible).toBe(false);
});
it('excludes behind-start, offline and low-power sites', async () => {
  const a = sampleStations[0];
  const t = await plan(ev, 40, {
    ...pass,
    stations: async () => [
      { ...a, latitude: 12, longitude: 76.99 },
      { ...a, isOperational: false },
      { ...a, maxPowerKw: 49 },
    ],
  });
  expect(t.retries).toBe(0);
});
it('bounds failed reroutes and flags station failure', async () => {
  const t = await plan(ev, 40, {
    ...pass,
    stations: async () => Array.from({ length: 20 }, (_, i) => ({ ...sampleStations[0], id: String(i) })),
  });
  expect(t.retries).toBe(10);
  expect(t.stationFailure).toBe(true);
});
it('reports missing inputs separately and rejects bad legs', async () => {
  const t = await plan(ev, 80, sampleServices('Missing inputs'));
  expect(t.environmentalData).toMatchObject({ temperature: 25, flat: true, defaultTemp: true });
  expect((await plan(ev, 80, { ...local, elevations: async () => [4] })).environmentalData.flat).toBe(true);
  await expect(simulate({ ...path, legs: [] }, [], ev, 80, local)).rejects.toThrow();
  await expect(
    simulate({ ...path, legs: [{ ...path.legs[0], distance: 0 }] }, [], ev, 80, local),
  ).rejects.toThrow();
  await expect(
    plan(ev, 80, {
      ...pass,
      directions: async () => {
        throw Error('no route');
      },
    }),
  ).rejects.toThrow();
});
it('resolves the manual station in the server action and rejects duplicates or an invalid SoC', async () => {
  const input = {
    sample: roads[0],
    vehicleId: localVehicles[0].id,
    currentSoC: 80,
    waypoints: [position(regionalStations[1])],
  };
  const t = await calculateRoute(input);
  expect(t.data?.visits[0].km).toBeCloseTo(157.6039, 4);
  expect(t.data?.injectedStops).toHaveLength(0);
  expect(
    (await calculateRoute({ ...input, waypoints: [...input.waypoints, ...input.waypoints] })).success,
  ).toBe(false);
  expect((await calculateRoute({ ...input, currentSoC: 110 })).success).toBe(false);
});
