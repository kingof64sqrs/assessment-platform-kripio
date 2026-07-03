"use client";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from "recharts";

const TICK = { fontSize: 11.5, fill: "#4a5c6d" } as const;
const TOOLTIP_STYLE = {
  background: "#fdfcf8",
  border: "1px solid #b9b0a0",
  borderRadius: 8,
  fontSize: 12.5,
} as const;

export const CATEGORY_COLORS: Record<string, string> = {
  "Placement Ready": "#2f7d5c",
  "Almost Ready": "#1d6a6a",
  Developing: "#b7791f",
  "Needs Intensive Support": "#b3372b",
};

export function CategoryDonut({ data }: { data: { name: string; value: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={58}
          outerRadius={90}
          paddingAngle={2}
          strokeWidth={0}
        >
          {data.map((d) => (
            <Cell key={d.name} fill={CATEGORY_COLORS[d.name] ?? "#7d8b98"} />
          ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Legend
          iconType="circle"
          iconSize={8}
          formatter={(v) => <span style={{ fontSize: 12, color: "#1b2a38" }}>{v}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function DomainBars({
  data,
}: {
  data: { name: string; score: number; color: string }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#d9d2c2" vertical={false} />
        <XAxis dataKey="name" tick={TICK} axisLine={{ stroke: "#b9b0a0" }} tickLine={false} />
        <YAxis domain={[0, 100]} tick={TICK} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(27,42,56,0.05)" }} />
        <Bar dataKey="score" radius={[4, 4, 0, 0]} maxBarSize={54}>
          {data.map((d) => (
            <Cell key={d.name} fill={d.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function GroupedBars({
  data,
  seriesA,
  seriesB,
  colorA = "#7d8b98",
  colorB = "#c34f2a",
}: {
  data: Record<string, string | number>[];
  seriesA: string;
  seriesB: string;
  colorA?: string;
  colorB?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#d9d2c2" vertical={false} />
        <XAxis dataKey="name" tick={TICK} axisLine={{ stroke: "#b9b0a0" }} tickLine={false} />
        <YAxis domain={[0, 100]} tick={TICK} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(27,42,56,0.05)" }} />
        <Legend
          iconType="circle"
          iconSize={8}
          formatter={(v) => <span style={{ fontSize: 12, color: "#1b2a38" }}>{v}</span>}
        />
        <Bar dataKey={seriesA} fill={colorA} radius={[4, 4, 0, 0]} maxBarSize={30} />
        <Bar dataKey={seriesB} fill={colorB} radius={[4, 4, 0, 0]} maxBarSize={30} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ScoreDistribution({ data }: { data: { name: string; count: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#d9d2c2" vertical={false} />
        <XAxis dataKey="name" tick={TICK} axisLine={{ stroke: "#b9b0a0" }} tickLine={false} />
        <YAxis allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(27,42,56,0.05)" }} />
        <Bar dataKey="count" fill="#31567f" radius={[4, 4, 0, 0]} maxBarSize={44} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DomainRadar({
  data,
}: {
  data: { domain: string; score: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="#d9d2c2" />
        <PolarAngleAxis dataKey="domain" tick={{ fontSize: 11, fill: "#1b2a38" }} />
        <Radar dataKey="score" stroke="#c34f2a" fill="#c34f2a" fillOpacity={0.28} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
