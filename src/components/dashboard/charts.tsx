"use client";

import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { compactNumber, formatDayMonth, monthLabel } from "@/lib/format";

const AXIS = { fontSize: 12, fill: "#918ca2", fontFamily: "inherit" };
const BAR_COLORS = ["#1d1638", "#8162f6", "#a28bfa", "#d6ccfd", "#4fc98a", "#5a3dd6"];

function TooltipBox({ title, rows }: { title: string; rows: { label: string; value: React.ReactNode; color: string }[] }) {
  return (
    <div className="rounded-xl bg-ink-950 px-3.5 py-2.5 text-xs text-white shadow-pop">
      <p className="mb-1.5 font-semibold text-white/70">{title}</p>
      {rows.map((r) => (
        <p key={r.label} className="flex items-center gap-2">
          <span className="size-2 rounded-full" style={{ background: r.color }} />
          <span className="text-white/70">{r.label}</span>
          <span className="ml-auto pl-3 font-bold tabular-nums">{r.value}</span>
        </p>
      ))}
    </div>
  );
}

export function CategoryBars({ data }: { data: { name: string; total: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={230}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barCategoryGap="30%">
        <CartesianGrid vertical={false} stroke="#efedf4" />
        <XAxis dataKey="name" tick={{ ...AXIS, fontSize: 11 }} axisLine={false} tickLine={false} interval={0} tickFormatter={(v: string) => (v.length > 9 ? v.slice(0, 8) + "…" : v)} />
        <YAxis tick={AXIS} axisLine={false} tickLine={false} tickFormatter={(v: number) => compactNumber(v)} />
        <Tooltip cursor={{ fill: "rgba(129,98,246,0.07)" }} content={({ active, payload }) => (active && payload?.length ? <TooltipBox title={String(payload[0].payload.name)} rows={[{ label: "Xidmət", value: payload[0].value as number, color: "#8162f6" }]} /> : null)} />
        <Bar dataKey="total" radius={[20, 20, 20, 20]} maxBarSize={34}>
          {data.map((_, i) => (
            <Cell key={i} fill={BAR_COLORS[i % BAR_COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function BookingsArea({ data }: { data: { date: string; total: number; cancelled: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={230}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="gBook" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8162f6" stopOpacity={0.28} />
            <stop offset="100%" stopColor="#8162f6" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#efedf4" />
        <XAxis dataKey="date" tick={AXIS} axisLine={false} tickLine={false} tickFormatter={formatDayMonth} minTickGap={28} />
        <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
        <Tooltip
          content={({ active, payload }) =>
            active && payload?.length ? (
              <TooltipBox
                title={formatDayMonth(String(payload[0].payload.date))}
                rows={[
                  { label: "Rezervasiya", value: payload[0].payload.total, color: "#8162f6" },
                  { label: "Ləğv", value: payload[0].payload.cancelled, color: "#f43f5e" },
                ]}
              />
            ) : null
          }
        />
        <Area type="monotone" dataKey="total" stroke="#8162f6" strokeWidth={2.5} fill="url(#gBook)" activeDot={{ r: 5, strokeWidth: 3, stroke: "#fff" }} />
        <Area type="monotone" dataKey="cancelled" stroke="#fb7185" strokeWidth={1.5} strokeDasharray="4 4" fill="transparent" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function GrowthLines({ data }: { data: { month: string; customers: number; venues: number; bookings: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={230}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#efedf4" />
        <XAxis dataKey="month" tick={AXIS} axisLine={false} tickLine={false} tickFormatter={(v: string) => monthLabel(v)} />
        <YAxis yAxisId="l" tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} />
        <YAxis yAxisId="r" orientation="right" hide />
        <Tooltip
          content={({ active, payload }) =>
            active && payload?.length ? (
              <TooltipBox
                title={monthLabel(String(payload[0].payload.month), true)}
                rows={[
                  { label: "Yeni müştəri", value: payload[0].payload.customers, color: "#8162f6" },
                  { label: "Yeni məkan", value: payload[0].payload.venues, color: "#1d1638" },
                ]}
              />
            ) : null
          }
        />
        <Line yAxisId="l" type="linear" dataKey="customers" stroke="#8162f6" strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 3, stroke: "#fff" }} />
        <Line yAxisId="r" type="linear" dataKey="venues" stroke="#1d1638" strokeWidth={2.5} dot={false} activeDot={{ r: 5, strokeWidth: 3, stroke: "#fff" }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export const STATUS_META: Record<number, { label: string; color: string; tone: "warning" | "info" | "success" | "danger" | "neutral" }> = {
  0: { label: "Gözləyir", color: "#fbbf24", tone: "warning" },
  1: { label: "Təsdiqlənib", color: "#8162f6", tone: "info" },
  2: { label: "Tamamlanıb", color: "#8162f6", tone: "success" },
  3: { label: "Gəlmədi", color: "#fb7185", tone: "danger" },
  4: { label: "Ləğv edilib", color: "#cfcadb", tone: "neutral" },
};

export function StatusDonut({ data }: { data: { status: number; total: number }[] }) {
  const total = data.reduce((s, d) => s + d.total, 0);
  return (
    <div className="flex items-center gap-6">
      <div className="relative size-40 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="total" innerRadius={52} outerRadius={76} paddingAngle={2} stroke="none" startAngle={90} endAngle={-270}>
              {data.map((d) => (
                <Cell key={d.status} fill={STATUS_META[d.status]?.color ?? "#ccc"} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold text-ink-950 tabular-nums">{total}</span>
          <span className="text-[11px] font-semibold text-ink-400">bu ay</span>
        </div>
      </div>
      <ul className="flex flex-1 flex-col gap-2.5">
        {data.map((d) => (
          <li key={d.status} className="flex items-center gap-2.5 text-sm">
            <span className="size-2.5 rounded-full" style={{ background: STATUS_META[d.status]?.color }} />
            <span className="flex-1 text-ink-700">{STATUS_META[d.status]?.label}</span>
            <span className="font-bold text-ink-950 tabular-nums">{d.total}</span>
            <span className="w-10 text-right text-xs text-ink-400 tabular-nums">{total ? Math.round((d.total / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
