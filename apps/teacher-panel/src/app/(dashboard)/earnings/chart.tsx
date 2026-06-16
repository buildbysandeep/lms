"use client";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function EarningsChart({
  series,
}: {
  series: { label: string; gross: number; net: number }[];
}) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer>
        <AreaChart data={series} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="gross" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="net" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#006c49" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#006c49" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#737686" }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fontSize: 11, fill: "#737686" }} tickLine={false} axisLine={false} width={40} />
          <Tooltip
            contentStyle={{ borderRadius: 12, border: "1px solid #c3c6d7", fontSize: 12 }}
            formatter={(v) => `₹${Number(v ?? 0).toLocaleString("en-IN")}`}
          />
          <Area type="monotone" dataKey="gross" stroke="#2563eb" strokeWidth={2} fill="url(#gross)" />
          <Area type="monotone" dataKey="net" stroke="#006c49" strokeWidth={2} fill="url(#net)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
