import { region, routeFor, regionalStations } from '@/lib/regional';
import type { Journey } from '@/lib/journey';

// Same equirectangular grid as docs/regional.py. Preserve the aspect ratio on every screen.
export function SampleRoad({ trip, road }: { trip?: Journey; road: string }) {
  const j = region(road);
  const c = trip?.route.coordinates ?? routeFor(road).legs.flatMap((l) => l.coords);
  const xs = c.map((p) => p[0]),
    ys = c.map((p) => p[1]);
  const west = Math.min(...xs),
    east = Math.max(...xs),
    south = Math.min(...ys),
    north = Math.max(...ys);
  const scale = Math.min(674 / ((east - west) * 320), 287 / ((north - south) * 326));
  const left = 450 - ((west + east) / 2 - 74) * 320 * scale,
    top = 210 - (15 - (south + north) / 2) * 326 * scale;
  const xy = (x: number, y: number) => [left + (x - 74) * 320 * scale, top + (15 - y) * 326 * scale];
  const pts = c.map(([x, y]) => xy(x, y).map((v) => +v.toFixed(2)));
  const hill = j.key === 'up' || j.key === 'down';
  const sites = j.sites.map((i) => regionalStations[i]);
  return (
    <>
      <svg
        role="img"
        aria-label={road + ' road geometry and nearby listed stations'}
        viewBox="0 0 900 420"
        className="w-full bg-black"
      >
        <image href="/south-india.webp" x={left} y={top} width={2560 * scale} height={2608 * scale} />
        <defs>
          <pattern id="survey" width="60" height="60" patternUnits="userSpaceOnUse">
            <path d="M0 60V0H60" stroke="#ffffff12" fill="none" />
          </pattern>
        </defs>
        <rect width="900" height="420" fill="url(#survey)" />
        <g transform="translate(854 44)" fill="white">
          <text textAnchor="middle" y="-6" fontSize="15">
            N
          </text>
          <path d="M0 1L-8 24L0 19L8 24Z" />
        </g>
        <text
          x={hill ? 503 : j.key === 'via' ? 495 : 75}
          y={hill ? 56 : 342}
          fill="#dedede"
          opacity=".57"
          fontSize="18"
          letterSpacing="5"
        >
          {hill ? 'NILGIRIS' : 'TAMIL NADU'}
        </text>
        {[14, 5].map((w) => (
          <polyline
            key={w}
            points={pts.join(' ')}
            stroke={w === 5 ? '#D2FF00' : '#090909'}
            strokeWidth={w}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        ))}
        {j.key === 'via' && (
          <text
            x={xy(78.2138, 12.5158)[0]}
            y={xy(78.2138, 12.5158)[1] + 42}
            textAnchor="middle"
            fontSize="20"
            fill="#ddd"
          >
            Krishnagiri
          </text>
        )}
        {sites.map((s) => {
          const [x, y] = xy(s.longitude, s.latitude);
          const hit = trip?.visits.some((v) => v.station.id === s.id);
          const name = s.name.split(' | ')[0];
          const offset =
            name === 'Vellore'
              ? [30, -43]
              : name === 'Tindivanam'
                ? [110, -40]
                : name === 'Mundiyampakkam'
                  ? [-150, 40]
                  : [36, 68];
          if (j.key === 'vellore' && !hit) return null;
          return (
            <g key={s.id} transform={'translate(' + x + ' ' + y + ')'}>
              <title>{s.name}</title>
              {hit && <circle r="30" fill="#d2ff0030" />}
              <circle r="17" stroke="#d2ff00" strokeWidth="2" fill={hit ? '#d2ff00' : '#080808'} />
              <path d="M2 -12L-8 2H-1L-2 12L8 -2H1Z" fill={hit ? '#111' : '#d2ff00'} />
              {j.key !== 'vellore' && (
                <text
                  x={offset[0]}
                  y={offset[1]}
                  textAnchor="middle"
                  fontSize="21"
                  fontWeight="500"
                  stroke="#111"
                  strokeWidth="5"
                  paintOrder="stroke"
                  fill={hit ? '#D2FF00' : '#eee'}
                >
                  {name}
                </text>
              )}
            </g>
          );
        })}
        {[pts[0], pts.at(-1)!].map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="10" fill={i ? '#fff' : '#d2ff00'} stroke="#101010" strokeWidth="5" />
            <text
              x={x}
              y={y + (y > 250 ? 42 : -34)}
              fontSize="26"
              textAnchor="middle"
              fontWeight="600"
              fill="#fff"
              stroke="#111"
              strokeWidth="5"
              paintOrder="stroke"
            >
              {i ? j.to : j.from}
            </text>
          </g>
        ))}
      </svg>
      <p className="flex flex-wrap justify-between gap-x-2 px-4 py-2 text-xs text-zinc-400">
        <a className="hover:underline" href="https://www.openstreetmap.org/copyright">
          © OpenStreetMap contributors · OSRM
        </a>
        <span>Natural Earth · Mapzen / USGS</span>
      </p>
    </>
  );
}
