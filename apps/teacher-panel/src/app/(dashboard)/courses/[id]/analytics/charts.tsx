"use client";

import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function AnalyticsCharts({
  growth,
  funnel,
}: {
  growth: { label: string; enrollments: number }[];
  funnel: { step: string; count: number; pct: number }[];
}) {
  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="surface-card p-6">
        <h3 className="font-headline text-lg font-bold">Enrollment growth</h3>
        <p className="text-sm text-on-surface-variant">Period-over-period enrollments</p>
        <div className="mt-4 h-56 w-full">
          <ResponsiveContainer>
            <BarChart data={growth} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#737686" }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#737686" }} tickLine={false} axisLine={false} width={30} />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: "1px solid #c3c6d7", fontSize: 12 }}
              />
              <Bar dataKey="enrollments" fill="#004ac6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="surface-card p-6">
        <h3 className="font-headline text-lg font-bold">Completion funnel</h3>
        <p className="text-sm text-on-surface-variant">From landing to completion</p>
        <ul className="mt-4 space-y-3">
          {funnel.map((f) => (
            <li key={f.step}>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-on-surface">{f.step}</span>
                <span className="text-on-surface-variant">
                  {f.count.toLocaleString()} · {f.pct}%
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-container-high">
                <div
                  className="soul-gradient h-full"
                  style={{ width: `${Math.min(100, f.pct)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
