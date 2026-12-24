import { sampleCoords, sampleStations } from '@/lib/sample';
import type { Journey } from '@/lib/journey';
export function SampleRoad({ trip, road }: { trip?: Journey; road: string }) {
  const xy = (x: number, y: number) => [97 + (x - 77) * 695, 337 - (y - 12) * 545];
  const points = sampleCoords.map(([x, y]) => xy(x, y));
  return (
    <svg
      role="img"
      aria-label="Sample road schematic from Vale to Summit Park"
      viewBox="0 0 820 420"
      className="w-full"
    >
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M0 40V0H40" fill="none" stroke="#ffffff09" />
        </pattern>
      </defs>
      <rect width="820" height="420" fill="url(#grid)" />
      {Array.from({ length: 32 }, (_, i) => (
        <path
          key={i}
          d={
            'M-200 ' +
            (245 - i * 14) +
            ' Q 10 ' +
            (250 - i * 19) +
            ' 134 ' +
            (158 - i * 11) +
            ' T 380 ' +
            (108 - i * 13) +
            ' T 770 ' +
            (30 - i * 18)
          }
          stroke="#38504b"
          opacity=".5"
          fill="none"
        />
      ))}
      {Array.from({ length: 30 }, (_, i) => (
        <ellipse
          key={i}
          cx="740"
          cy="395"
          rx={92 + i * 13}
          ry={30 + i * 6}
          transform="rotate(-23 740 395)"
          fill="none"
          stroke="#394441"
          opacity=".6"
        />
      ))}
      {[16, 5].map((w) => (
        <polyline
          key={w}
          points={points.join(' ')}
          stroke={w === 5 ? '#d2ff00' : '#0d110c'}
          strokeWidth={w}
          strokeLinejoin="round"
          fill="none"
        />
      ))}
      {road !== 'Unserved pass' &&
        sampleStations.map((s) => {
          const [x, y] = xy(s.longitude, s.latitude),
            hit = trip?.visits.some((v) => v.station.id === s.id);
          return (
            <g key={s.id} transform={'translate(' + x + ' ' + y + ')'}>
              <circle r="18" stroke="#d2ff00" strokeWidth="2" fill={hit ? '#d2ff00' : '#101311'} />
              <path d="M2 -12L-8 2H-1L-2 12L8 -2H1Z" fill={hit ? '#111' : '#d2ff00'} />
              <text
                textAnchor="middle"
                x={x > 500 ? 14 : -42}
                y={x > 500 ? 57 : -48}
                fontSize="19"
                fill={hit ? '#d2ff00' : '#eee'}
                stroke="#171b19"
                strokeWidth="6"
                paintOrder="stroke"
              >
                {s.name}
              </text>
            </g>
          );
        })}
      {[points[0], points.at(-1)!].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="10" fill="#fff" stroke="#101010" strokeWidth="5" />
          <text x={x} y={y + (i ? -24 : 38)} fontSize="22" textAnchor="middle" fontWeight="600" fill="#fff">
            {i ? 'Summit Park' : 'Vale'}
          </text>
        </g>
      ))}
    </svg>
  );
}
