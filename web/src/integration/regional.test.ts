import { afterEach, expect, it, vi } from 'vitest';
import { calculateRoute } from '../actions/route/calculateRoute';
import { plan, position, simulate } from '../lib/journey';
import { models, regionalStations, roads, regionalServices, routeFor, journeys } from '../lib/regional';
import { getDistance, lengths, point, segmentPolyline, valid } from '../lib/utils/geometry';
import snapshots from '../data/regional.json';

const ioniq = models[4];
afterEach(() => {
  vi.unstubAllGlobals();
});
it('checks every saved road, sampled elevation and charging boundary', async () => {
  let count = 0;
  for (const [i, j] of journeys.entries()) {
    const variants = Object.keys(snapshots).filter((k) => k.startsWith(j.key));
    for (const variant of variants) {
      const stops = variant
        .slice(j.key.length)
        .split('')
        .map((n) => regionalStations[Number(n)]);
      const path = routeFor(roads[i], stops);
      expect(path.legs.length).toBe(stops.length + 1);
      let sampleCount = 1;
      for (const [n, leg] of path.legs.entries()) {
        const c = leg.coords;
        expect(c.every((v) => valid(point(v)) && v[0] > 76 && v[0] < 81 && v[1] > 10 && v[1] < 14)).toBe(
          true,
        );
        const d = lengths(c);
        expect(Math.max(...d.slice(1).map((m, k) => m - d[k]))).toBeLessThan(18000);
        expect(Math.abs(d.at(-1)! / leg.distance - 1)).toBeLessThan(0.025);
        sampleCount += segmentPolyline(c, 5000, leg.distance).length;
        if (stops[n]) {
          expect(getDistance(point(c.at(-1)!), position(stops[n]))).toBeLessThan(50);
          expect(getDistance(point(c.at(-1)!), point(path.legs[n + 1].coords[0]))).toBeLessThan(1);
        }
      }
      expect(path.profile).toHaveLength(sampleCount);
      expect(path.profile?.every((z) => Number.isFinite(z) && z >= -10 && z < 3000)).toBe(true);
      const result = await simulate(path, stops, ioniq, 80, regionalServices(roads[i]));
      expect(result.environmentalData.flat).toBe(false);
      expect(result.feasible).toBe(true);
      expect(result.finalSoC * 0.7).toBeCloseTo(56 + result.charged - result.energyConsumedKwh, 8);
      count++;
    }
  }
  expect(count).toBe(12);
});
it('reroutes through the Vaniyambadi listing and balances energy with the plug', async () => {
  const t = await plan(ioniq, 80, regionalServices(roads[1]));
  expect(t.visits.map((v) => v.station.id)).toEqual([regionalStations[2].id]);
  expect(t.visits[0].km).toBeCloseTo(204.6991, 4);
  expect(t.distanceKm).toBeCloseTo(361.2557, 4);
  expect(t.detourKm).toBeCloseTo(11.2886, 4);
  expect(t.energyConsumedKwh).toBeCloseTo(53.86852, 5);
  expect(t.finalSoC).toBeCloseTo(65.20366, 5);
  expect(t.stationFailure).toBe(false);
});
it('does not use an unconfirmed site outside the explicit simulation', async () => {
  const t = await plan(ioniq, 80, { ...regionalServices(roads[1]), assumeListedAccess: false });
  expect(t.visits).toHaveLength(0);
  expect(t.finalSoC).toBeCloseTo(5.22203, 5);
  expect(
    regionalStations.every(
      (s) => s.isOperational === null && s.listing?.startsWith('https://zeoncharging.com/'),
    ),
  ).toBe(true);
});
it('has independent routes and signed energy for both hill directions', async () => {
  const [up, down] = await Promise.all(roads.slice(3).map((r) => plan(ioniq, 80, regionalServices(r))));
  expect(up.distanceKm).toBeCloseTo(101.4429, 4);
  expect(down.distanceKm).toBeCloseTo(95.3082, 4);
  expect(up.segmentData[0].elev).toBe(down.segmentData.at(-1)?.elev);
  expect(down.segmentData[0].elev - up.segmentData[0].elev).toBe(1805);
  expect(up.energyConsumedKwh).toBeGreaterThan(down.energyConsumedKwh);
  expect(down.segmentData.reduce((a, v) => a + Math.max(0, -v.energy), 0)).toBeCloseTo(3.3612, 4);
});
it('rejects unknown roads, reversed sites and a stop on another corridor', async () => {
  expect(() => routeFor('Missing road')).toThrow();
  expect(() => routeFor(roads[0], [regionalStations[1], regionalStations[0]])).toThrow();
  expect(() => routeFor(roads[2], [regionalStations[0]])).toThrow();
  const path = routeFor(roads[3]);
  const t = await simulate({ ...path, profile: undefined }, [], ioniq, 80, regionalServices(roads[3]));
  expect(t.environmentalData.flat).toBe(true);
});
it('runs the default request offline and rejects a mismatched manual station', async () => {
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  const req = { vehicleId: ioniq.id, currentSoC: 80 };
  const t = await calculateRoute(req);
  expect(t.data?.finalSoC).toBeCloseTo(65.20366, 5);
  expect((await calculateRoute({ ...req, waypoints: [position(regionalStations[0])] })).success).toBe(
    false,
  );
  expect(fetch).not.toHaveBeenCalled();
});
it('stops at depletion before any reachable full-power site for a smaller battery', async () => {
  const t = await plan(models[0], 80, regionalServices(roads[1]));
  expect(t.feasible).toBe(false);
  expect(t.travelledKm).toBeCloseTo(193.4464, 4);
  expect(t.charged).toBe(0);
});
it('supports multiple reachable insertions without counting the same stop twice', async () => {
  const t = await plan(models[0], 80, regionalServices(roads[0]));
  expect(t.visits.map((s) => s.station.id)).toEqual(regionalStations.slice(0, 2).map((s) => s.id));
  expect(t.finalSoC).toBeCloseTo(30.45752, 5);
});
