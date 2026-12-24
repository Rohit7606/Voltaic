'use client';
import type { Sample } from '@/lib/journey';
import {
  Area,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ComposedChart,
  Line,
  ReferenceLine,
} from 'recharts';
export function ElevationChart({ data }: { data: Sample[] }) {
  return (
    <div className="p-4 sm:px-6 bg-[#141414] rounded-3xl border border-white/10">
      <div className="text-sm mb-4 flex gap-x-5 flex-wrap">
        <span className="text-[#d2ff00]">&#9679; Battery (%)</span>
        <span className="text-teal-300">&#9679; Elevation (m)</span>
        <span className="text-zinc-400 ml-auto">Distance (km)</span>
      </div>
      <div className="h-44 text-xs">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          initialDimension={{ width: 400, height: 176 }}
        >
          <ComposedChart data={data} margin={{ top: 8, bottom: 0, left: 0, right: 0 }}>
            <defs>
              <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#39ceba" stopOpacity=".55" />
                <stop offset="1" stopColor="#39ceba" stopOpacity=".02" />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#383838" />
            <XAxis
              dataKey="dist"
              type="number"
              domain={[0, 'dataMax']}
              stroke="#aaa"
              tickFormatter={(n) => Number(n.toFixed(2)).toString()}
            />
            <YAxis yAxisId="soc" domain={[0, 100]} width={29} stroke="#c9ed40" />
            <YAxis
              yAxisId="height"
              orientation="right"
              width={40}
              stroke="#6cd6c6"
              domain={[(n: number) => Math.min(0, n), 'auto']}
            />
            <Tooltip
              contentStyle={{ color: '#fff', background: '#171717', borderColor: '#333' }}
              formatter={(n) => Number(n).toFixed(1)}
              labelFormatter={(n) => Number(n).toFixed(2) + ' km'}
            />
            <Area
              yAxisId="height"
              isAnimationActive={false}
              name="Elevation (m)"
              dataKey="elev"
              stroke="#62dece"
              fill="url(#fill)"
            />
            <ReferenceLine yAxisId="soc" y={25} stroke="#e9ad51" strokeDasharray="5 6" />
            <Line
              yAxisId="soc"
              name="Battery (%)"
              dataKey="soc"
              isAnimationActive={false}
              strokeWidth={3}
              dot={false}
              stroke="#d2ff00"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
