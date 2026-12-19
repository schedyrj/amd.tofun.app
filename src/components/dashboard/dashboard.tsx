"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, CreditCard, Banknote, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDateTime, formatMoney, formatNumber, todayLong } from "@/lib/format";
import { useMe } from "@/lib/hooks";
import { PageHeading } from "@/components/shell/panel-shell";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Count, Pill } from "@/components/ui/pill";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { BookingsArea, CategoryBars, GrowthLines, STATUS_META, StatusDonut } from "./charts";
import { KpiCard } from "./kpi-card";
import type { Dashboard } from "./types";

const QUEUE_ICON: Record<string, string> = {
  verifications: "badge-check",
  review_reports: "message-square-exclamation-point",
  chat_reports: "messages-square",
  disputes: "gavel",
  withdrawals: "banknote",
  locked: "lock",
  failed_charges: "receipt",
};

function queueHref(q: Dashboard["queue"][number]) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(q.filter ?? {})) sp.set(`f.${k}`, v);
  if (q.key === "review_reports" || q.key === "chat_reports") sp.set("f.sent_at", "__null");
  const s = sp.toString();
  return `/r/${q.resource}${s ? `?${s}` : ""}`;
}

function Panel({ title, subtitle, action, children, className, delay = 0 }: { title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <section className={cn("card p-6 animate-fade-up", className)} style={{ animationDelay: `${delay}ms` }}>
      <div className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[19px] font-bold tracking-tight text-ink-950">{title}</h2>
          {subtitle ? <p className="mt-1 text-[13px] text-ink-400">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function Missing({ reason }: { reason?: string }) {
  return <p className="flex h-[230px] items-center justify-center rounded-2xl bg-ink-50 text-center text-sm text-ink-500">{reason ?? "Hesablanmadı"}</p>;
}

export function DashboardScreen() {
  const { data: me } = useMe();
  const dash = useQuery({ queryKey: ["dashboard"], queryFn: () => api.get<Dashboard>("dashboard"), refetchInterval: 60_000 });
  const d = dash.data;
  const err = d?.errors ?? {};
  const firstName = me?.name?.split(" ")[0] ?? "";
  // The page is prerendered; the date is the browser's moment, set after mount.
  const [today, setToday] = useState("");
  useEffect(() => setToday(todayLong()), []);

  return (
    <>
      <PageHeading
        title={`Xoş gəldiniz${firstName ? `, ${firstName}` : ""}!`}
        subtitle={today || "\u00a0"}
        actions={
          <Button variant="outline" onClick={() => dash.refetch()} className="rounded-full">
            <RefreshCw className={cn("size-4", dash.isFetching && "animate-spin")} /> Yenilə
          </Button>
        }
      />

      {dash.isError ? (
        <div className="card">
          <ErrorState error={dash.error} onRetry={() => dash.refetch()} />
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {/* KPI */}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {!d ? (
              Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[178px] rounded-2xl" />)
            ) : (
              <>
                <KpiCard
                  icon="users-round"
                  label="Müştərilər"
                  value={formatNumber(d.kpis.customers?.total ?? 0)}
                  change={d.kpis.customers?.change ?? null}
                  hint={<>Bu ay <b className="text-ink-800">+{formatNumber(d.kpis.customers?.current ?? 0)}</b> yeni qeydiyyat</>}
                  error={err.customers}
                  href="/r/app-users?f.is_guest=false"
                />
                <KpiCard
                  icon="store"
                  label="Məkanlar"
                  value={formatNumber(d.kpis.venues?.total ?? 0)}
                  change={d.kpis.venues?.change ?? null}
                  hint={<><b className="text-ink-800">{formatNumber(d.kpis.venues?.live ?? 0)}</b> məkan müştərilərə görünür</>}
                  error={err.venues}
                  href="/r/venues"
                  delay={40}
                />
                <KpiCard
                  icon="calendar-check"
                  label="Rezervasiyalar"
                  value={formatNumber(d.kpis.appointments?.current ?? 0)}
                  change={d.kpis.appointments?.change ?? null}
                  hint={<>Bu ay · bu gün <b className="text-ink-800">{formatNumber(d.kpis.appointments?.today ?? 0)}</b> görüş</>}
                  error={err.appointments}
                  href="/r/appointments"
                  delay={80}
                />
                <KpiCard
                  icon="wallet"
                  label="Kart dövriyyəsi"
                  value={<span className="flex items-baseline gap-1"><span className="text-2xl text-ink-500">₼</span>{formatNumber(Number(d.kpis.card_volume?.total ?? 0))}</span>}
                  change={d.kpis.card_volume?.change ?? null}
                  hint={<>Komissiya <b className="text-ink-800">{formatMoney(d.kpis.card_volume?.commission ?? 0)}</b> · bu ay</>}
                  error={err.card_volume}
                  href="/r/card-ledger"
                  delay={120}
                />
              </>
            )}
          </div>

          {/* Charts */}
          <div className="grid gap-5 xl:grid-cols-3">
            <Panel title="Top kateqoriyalar" subtitle="Son 3 ay · sifariş olunan xidmətlər" delay={60}>
              {!d ? <Skeleton className="h-[230px]" /> : d.top_categories?.length ? <CategoryBars data={d.top_categories} /> : <Missing reason={err.top_categories ?? "Hələ məlumat yoxdur"} />}
            </Panel>
            <Panel title="Rezervasiyalar" subtitle="Son 30 gün · edilən sifarişlər" delay={100}
              action={<span className="flex items-center gap-3 text-xs text-ink-500"><span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded bg-mint-500" />Hamısı</span><span className="flex items-center gap-1.5"><span className="h-0.5 w-3 rounded border-t border-dashed border-rose-400" />Ləğv</span></span>}>
              {!d ? <Skeleton className="h-[230px]" /> : d.bookings_daily ? <BookingsArea data={d.bookings_daily} /> : <Missing reason={err.bookings_daily} />}
            </Panel>
            <Panel title="Platformanın böyüməsi" subtitle="Yeni müştəri və məkan · 6 ay" delay={140}
              action={<span className="flex items-center gap-3 text-xs font-medium text-ink-600"><span className="flex items-center gap-1.5"><span className="size-3 rounded bg-mint-500" />Müştəri</span><span className="flex items-center gap-1.5"><span className="size-3 rounded bg-deep-800" />Məkan</span></span>}>
              {!d ? <Skeleton className="h-[230px]" /> : d.growth_monthly ? <GrowthLines data={d.growth_monthly} /> : <Missing reason={err.growth_monthly} />}
            </Panel>
          </div>

          {/* Upcoming + queue */}
          <div className="grid gap-5 xl:grid-cols-[1.75fr_1fr]">
            <Panel
              title="Yaxınlaşan rezervasiyalar"
              delay={80}
              action={
                <Link href="/r/appointments?f.appointment_status=0,1" className="rounded-full p-2 text-ink-400 hover:bg-ink-100 hover:text-ink-900" title="Hamısı">
                  <ArrowUpRight className="size-5" />
                </Link>
              }
            >
              {!d ? (
                <Skeleton className="h-64" />
              ) : !d.upcoming ? (
                <Missing reason={err.upcoming} />
              ) : d.upcoming.length === 0 ? (
                <EmptyState title="Yaxında rezervasiya yoxdur" />
              ) : (
                <div className="-mx-6 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead>
                      <tr className="text-left text-[11px] font-bold tracking-wider text-ink-400 uppercase">
                        <th className="px-6 pb-3">Müştəri</th>
                        <th className="px-3 pb-3">Məkan</th>
                        <th className="px-3 pb-3">Tarix və saat</th>
                        <th className="px-3 pb-3">Ödəniş</th>
                        <th className="px-6 pb-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.upcoming.map((a) => (
                        <tr key={a.id} className="group">
                          <td className="px-6 py-2.5">
                            <Link href={`/r/appointments/${a.id}`} className="flex items-center gap-3">
                              <Avatar name={a.customer ?? "?"} src={a.customer_photo} size={38} />
                              <span>
                                <span className="block font-semibold text-ink-900 group-hover:text-mint-700">{a.customer ?? "Adsız müştəri"}</span>
                                <span className="block text-xs text-ink-400">#{a.id}{a.total ? ` · ${formatMoney(a.total)}` : ""}</span>
                              </span>
                            </Link>
                          </td>
                          <td className="px-3 py-2.5 text-ink-700">{a.venue_id ? <Link href={`/r/venues/${a.venue_id}`} className="hover:text-mint-700">{a.venue}</Link> : "—"}</td>
                          <td className="px-3 py-2.5 whitespace-nowrap text-ink-700 tabular-nums">{formatDateTime(a.starts_at)}</td>
                          <td className="px-3 py-2.5">
                            {a.payment_method === "card" ? (
                              <span className="inline-flex items-center gap-1.5 text-ink-700"><CreditCard className="size-4 text-mint-600" />Kart</span>
                            ) : a.payment_method === "cash" ? (
                              <span className="inline-flex items-center gap-1.5 text-ink-700"><Banknote className="size-4 text-lime-600" />Nağd</span>
                            ) : (
                              <span className="text-ink-300">—</span>
                            )}
                          </td>
                          <td className="px-6 py-2.5 text-right">
                            <Pill tone={STATUS_META[a.status]?.tone ?? "neutral"}>{STATUS_META[a.status]?.label ?? a.status}</Pill>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>

            <Panel title="Gözləyən işlər" subtitle="ToFun-un qərarını gözləyir" delay={120}>
              {!d ? (
                <Skeleton className="h-64" />
              ) : (
                <ul className="-mx-2 flex flex-col">
                  {d.queue.map((q) => (
                    <li key={q.key}>
                      <Link href={queueHref(q)} className="group flex items-center gap-3 rounded-2xl px-2 py-2.5 hover:bg-ink-50">
                        <span
                          className={cn(
                            "flex size-10 items-center justify-center rounded-xl",
                            q.count ? (q.tone === "danger" ? "bg-rose-50 text-rose-500" : "bg-amber-50 text-amber-600") : "bg-mint-50 text-mint-600",
                          )}
                        >
                          {q.count ? <Icon name={QUEUE_ICON[q.key] ?? "circle-dot"} className="size-[18px]" /> : <CheckCircle2 className="size-[18px]" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink-900">{q.label}</span>
                          <span className="block text-xs text-ink-400">
                            {q.count === null ? <span className="text-rose-500">{err[`queue.${q.key}`] ?? "hesablanmadı"}</span> : q.count ? "baxılmalıdır" : "hamısı həll olunub"}
                          </span>
                        </span>
                        {q.count ? <Count value={q.count} tone={q.tone} /> : null}
                        <ArrowUpRight className="size-4 text-ink-300 opacity-0 transition group-hover:opacity-100" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          {/* Status + top venues */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title="Bu ayın rezervasiyaları" subtitle="Status üzrə bölgü" delay={60}>
              {!d ? <Skeleton className="h-40" /> : d.status_breakdown ? <StatusDonut data={d.status_breakdown} /> : <Missing reason={err.status_breakdown} />}
            </Panel>
            <Panel title="Ən aktiv məkanlar" subtitle="Son 30 gün" delay={100} action={<Link href="/r/venues" className="rounded-full p-2 text-ink-400 hover:bg-ink-100 hover:text-ink-900"><ArrowUpRight className="size-5" /></Link>}>
              {!d ? (
                <Skeleton className="h-40" />
              ) : !d.top_venues ? (
                <Missing reason={err.top_venues} />
              ) : (
                <ul className="flex flex-col gap-3">
                  {d.top_venues.map((v, i) => {
                    const max = d.top_venues![0]?.total || 1;
                    return (
                      <li key={v.id}>
                        <Link href={`/r/venues/${v.id}`} className="group flex items-center gap-3">
                          <span className="w-5 text-center text-sm font-bold text-ink-300 tabular-nums">{i + 1}</span>
                          <Avatar name={v.name} size={34} />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2 text-sm">
                              <span className="truncate font-semibold text-ink-900 group-hover:text-mint-700">{v.name}</span>
                              <span className="font-bold text-ink-950 tabular-nums">{v.total}</span>
                            </span>
                            <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-ink-100">
                              <span className="block h-full rounded-full bg-gradient-to-r from-mint-600 to-mint-400" style={{ width: `${(v.total / max) * 100}%` }} />
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>
          {d ? <p className="text-center text-xs text-ink-400">Yenilənib: {formatDateTime(d.generated_at)}</p> : null}
        </div>
      )}
    </>
  );
}
