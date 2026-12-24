import type { Station, Services } from './journey';
import { type Coord, point, getDistance, project, lengths } from './utils/geometry';

// Synthetic road. Each edge is a 5 km great-circle step, independent of any map API.
const coords: Coord[] = [[77, 12]];
const radians = Math.PI / 180;
for (const bearing of [
  65, 46, 55, 93, 88, 52, 24, 39, 80, 92, 63, 34, 20, 48, 73, 86, 99, 75, 45, 39, 51, 92, 72, 41,
]) {
  const [x, y] = coords.at(-1)!,
    lat = y * radians,
    b = bearing * radians,
    d = 5000 / 6371000;
  const end = Math.asin(Math.sin(lat) * Math.cos(d) + Math.cos(lat) * Math.sin(d) * Math.cos(b));
  coords.push([
    x +
      Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(lat), Math.cos(d) - Math.sin(lat) * Math.sin(end)) /
        radians,
    end / radians,
  ]);
}
const profile = [
  180, 180, 190, 215, 265, 270, 290, 395, 510, 615, 760, 920, 1030, 970, 850, 670, 510, 340, 230, 210, 225,
  270, 320, 345, 360,
];
export const models = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    name: 'Compact EV',
    make: 'Sample',
    model: 'Compact EV',
    massKg: 1400,
    dragCoefficient: 0.33,
    frontalAreaM2: 2.3,
    rollingResistance: 0.01,
    motorEfficiency: 0.9,
    regenEfficiency: 0.7,
    thermalCoefficientHeat: 0.015,
    thermalCoefficientCold: 0.01,
    usableCapacityKwh: 28.5,
    batteryCapacityKwh: 30.2,
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    name: 'Touring EV',
    make: 'Sample',
    model: 'Touring EV',
    massKg: 1910,
    dragCoefficient: 0.29,
    frontalAreaM2: 2.5,
    rollingResistance: 0.012,
    motorEfficiency: 0.92,
    regenEfficiency: 0.64,
    thermalCoefficientHeat: 0.013,
    thermalCoefficientCold: 0.012,
    usableCapacityKwh: 52,
    batteryCapacityKwh: 55,
  },
];
export const roads = ['Highland pass', 'Level road', 'Unserved pass', 'Missing inputs'] as const;
export const sampleStations: Station[] = [6, 11, 19].map((n, i) => ({
  id: '20000000-0000-4000-8000-00000000000' + (i + 1),
  name: ['Cedar Junction', 'Ridge Station', 'Lake Crossing'][i],
  longitude: coords[n][0],
  latitude: coords[n][1],
  maxPowerKw: [60, 90, 50][i],
  operator: 'Sample',
  connectorTypes: ['CCS2'],
  pricePerKwh: null,
  isOperational: true,
}));
export function sampleServices(road: string): Services {
  if (!roads.some((r) => r === road)) throw Error('Unknown sample road');
  const d = lengths(coords);
  return {
    async directions(stops) {
      const indices = [
        0,
        ...stops.map((s) => [6, 11, 19][sampleStations.findIndex((t) => t.id === s.id)]),
        24,
      ];
      const legs = indices.slice(1).map((end, i) => {
        const start = indices[i];
        if (!(end > start)) throw Error('Stops must follow the sample road');
        return { coords: coords.slice(start, end + 1), distance: (end - start) * 5000 };
      });
      return { legs, seconds: 5400 };
    },
    async stations() {
      return road === 'Unserved pass' ? [] : sampleStations;
    },
    async temperature() {
      if (road === 'Missing inputs') throw Error('Missing weather');
      return 32;
    },
    async elevations(points) {
      if (road === 'Missing inputs') throw Error('Missing elevation');
      return points.map((p) => {
        const i = Math.round(project(p, coords, d).along / 5000);
        if (getDistance(p, point(coords[i])) > 1) throw Error('Unexpected sample point');
        return road === 'Level road' ? 180 : profile[i];
      });
    },
  };
}
export const sampleCoords = coords;
