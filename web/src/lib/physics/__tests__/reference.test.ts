import { expect, it } from 'vitest';
import { models } from '../../sample';
import { PhysicsEngine } from '../engine';
import { segmentPolyline, getDistance, project } from '../../utils/geometry';
const ev = models[0],
  engine = new PhysicsEngine(ev);
const step = { grade: 0, distance: 1000, temperature: 25, speed: 80 };
it.each([
  [0, 0.11324508459],
  [0.05, 0.32527804399],
  [-0.05, -0.06212483228],
])('matches independent work balance at grade %s', (grade, net) => {
  const s = engine.segment({ ...step, grade });
  expect(s.net).toBeCloseTo(net, 9);
  expect(s.gravity * s.roadM).toBeCloseTo(1400 * 9.81 * 1000 * grade, 6);
});
it('keeps auxiliary demand on while recovering', () => {
  const s = engine.segment({ ...step, grade: -0.05, temperature: 32 });
  expect(s.auxiliary).toBeCloseTo(0.011905588, 8);
  expect(s.net).toBeCloseTo(-0.050219244, 8);
  expect(s.recovered).toBeLessThan(-s.work);
  expect(engine.segment({ ...step, temperature: 5 }).net).toBeCloseTo(0.11324508459 * 1.1, 9);
});
it('allows zero work and bounds steep slopes', () => {
  expect(engine.segment({ ...step, distance: 0 }).net).toBe(0);
  expect(engine.segment({ ...step, grade: 1 }).gravity).toBeCloseTo(13734 / Math.sqrt(2), 8);
  for (const input of [{ distance: -1 }, { speed: 0 }, { grade: 1.01 }, { temperature: NaN }])
    expect(() => engine.segment({ ...step, ...input })).toThrow();
});
it.each([
  { massKg: 0 },
  { motorEfficiency: 0 },
  { regenEfficiency: 1.1 },
  { dragCoefficient: Infinity },
  { usableCapacityKwh: 31 },
  { thermalCoefficientHeat: -1 },
])('rejects nonphysical vehicle %o', (bad) => expect(() => new PhysicsEngine({ ...ev, ...bad })).toThrow());
it('interpolates sparse and repeated vertices including the remainder', () => {
  const parts = segmentPolyline(
    [
      [0, 0],
      [0, 0],
      [1, 0],
    ],
    5000,
    12000,
  );
  expect(parts.map((p) => p.distance)).toEqual([5000, 5000, 2000]);
  expect(parts[1].coords[0][0]).toBeCloseTo(5 / 12, 10);
  expect(parts.at(-1)?.coords.at(-1)).toEqual([1, 0]);
  expect(
    segmentPolyline(
      [
        [0, 0],
        [0, 0],
      ],
      5000,
    ),
  ).toEqual([]);
  expect(() => segmentPolyline([], 0)).toThrow();
});
it('projects between road vertices and clamps beyond the ends', () => {
  expect(getDistance({ lat: 0, lng: 0 }, { lat: 0, lng: 1 })).toBeCloseTo(111194.92664, 4);
  expect(
    project({ lat: 0, lng: 0.5 }, [
      [0, 0],
      [1, 0],
    ]).gap,
  ).toBe(0);
  expect(
    project({ lat: 0, lng: -0.5 }, [
      [0, 0],
      [1, 0],
    ]).along,
  ).toBe(0);
});
