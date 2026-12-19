"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, ChevronsLeft, LayoutGrid, LogOut, Search, ShieldCheck, Sparkles } from "lucide-react";
import { cn } from "@/lib/cn";
import { useMenu, useMenuIndex } from "@/lib/hooks";
import type { MenuArea } from "@/lib/types";
import { Icon } from "@/components/ui/icon";
import { usePalette } from "./command-palette";
import { LogoMark } from "./logo";

export const AREA_ICONS: Record<string, string> = {
  business: "store",
  bookings: "calendar-days",
  customers: "users-round",
  finance: "wallet",
  moderation: "flag",
  system: "settings",
};

/** Which area the current URL belongs to — `null` on the dashboard. */
export function useActiveArea(): string | null {
  const pathname = usePathname();
  const index = useMenuIndex();
  const area = pathname.match(/^\/area\/([^/]+)/)?.[1];
  if (area) return area;
  const resource = pathname.match(/^\/r\/([^/]+)/)?.[1];
  return resource ? (index.find((i) => i.key === resource)?.area ?? null) : null;
}

async function logout() {
  await fetch("/api/auth/logout", { method: "POST" });
  window.location.href = "/login";
}

/**
 * The white icon rail: one button per area. Choosing one shows its tree in
 * the night panel beside it without leaving the page — the dashboard icon is
 * the only one that navigates.
 */
export function Rail({ selected, onSelect }: { selected: string | null; onSelect: (area: string | null) => void }) {
  const { data } = useMenu();
  const pathname = usePathname();

  return (
    <aside className="flex w-[78px] shrink-0 flex-col items-center bg-white py-5">
      <Link href="/" className="focus-ring mb-4 rounded-xl" title="ToFun admin">
        <LogoMark />
      </Link>
      <div className="mb-4 h-0.5 w-8 rounded-full bg-gradient-to-r from-transparent via-mint-400 to-transparent" />
      <nav className="flex flex-1 flex-col items-center gap-3">
        <RailButton
          label="İdarə paneli"
          icon="layout-grid"
          active={selected === null}
          href="/"
          onClick={() => onSelect(null)}
          current={pathname === "/"}
        />
        {(data?.areas ?? []).map((area) => (
          <RailButton key={area.key} label={area.label} icon={AREA_ICONS[area.key] ?? "folder"} active={selected === area.key} badge={!!area.badge} onClick={() => onSelect(area.key)} />
        ))}
      </nav>
      <div className="mb-3 h-0.5 w-8 rounded-full bg-gradient-to-r from-transparent via-mint-400 to-transparent" />
      <button onClick={logout} title="Çıxış" className="focus-ring flex size-11 items-center justify-center rounded-2xl text-ink-400 transition hover:bg-rose-50 hover:text-rose-500">
        <LogOut className="size-5" strokeWidth={1.75} />
      </button>
    </aside>
  );
}

function RailButton({ label, icon, active, badge, onClick, href, current }: { label: string; icon: string; active: boolean; badge?: boolean; onClick: () => void; href?: string; current?: boolean }) {
  const cls = cn(
    "focus-ring relative flex size-12 items-center justify-center rounded-2xl transition-all",
    active ? "bg-deep-800 text-white shadow-[0_10px_22px_-8px_rgb(23_17_42/0.7)]" : "bg-white text-ink-500 shadow-[0_2px_10px_-2px_rgb(17_14_28/0.12)] ring-1 ring-ink-100 hover:text-ink-900",
  );
  const inner = (
    <>
      <Icon name={icon} className="size-[21px]" />
      {badge ? <span className="absolute top-2 right-2 size-2 rounded-full bg-rose-500 ring-2 ring-white" /> : null}
    </>
  );
  return (
    <div className="relative">
      {active ? <span className="absolute top-1/2 -left-[15px] h-7 w-1 -translate-y-1/2 rounded-r-full bg-mint-500" /> : null}
      {href ? (
        <Link href={href} onClick={onClick} title={label} aria-current={current ? "page" : undefined} className={cls}>
          {inner}
        </Link>
      ) : (
        <button onClick={onClick} title={label} className={cls}>
          {inner}
        </button>
      )}
    </div>
  );
}

/** The night panel: the selected area's sections as a tree. */
export function Sidebar({ selected, onCollapse }: { selected: string | null; onCollapse?: () => void }) {
  const { data } = useMenu();
  const palette = usePalette();
  const index = useMenuIndex();
  const area = data?.areas.find((a) => a.key === selected) ?? null;
  const waiting = index.filter((i) => i.badge);

  return (
    <aside className="relative flex w-[296px] shrink-0 flex-col overflow-hidden rounded-[28px] bg-deep-800 text-white lg:w-[318px] lg:rounded-r-none lg:pr-6">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-[radial-gradient(320px_220px_at_40%_100%,rgb(129_98_246/0.35),transparent)]" />

      <div className="relative flex items-center gap-3 px-5 pt-6 pb-5">
        {onCollapse ? (
          <button onClick={onCollapse} title="Menyunu gizlət" className="focus-ring flex size-9 items-center justify-center rounded-full bg-white/[0.06] text-white/70 ring-1 ring-white/10 hover:text-white">
            <ChevronsLeft className="size-4" />
          </button>
        ) : null}
        <h2 className="min-w-0 flex-1 truncate text-xl font-bold tracking-tight">{area?.label ?? "İdarə paneli"}</h2>
        {area ? (
          <Link href={`/area/${area.key}`} title="Bütün bölmələr" className="focus-ring flex size-9 items-center justify-center rounded-full bg-white/[0.06] text-white/70 ring-1 ring-white/10 hover:text-white">
            <LayoutGrid className="size-4" />
          </Link>
        ) : null}
      </div>

      <button onClick={palette.open} className="relative mx-5 mb-4 flex items-center gap-3 rounded-2xl px-1 py-1.5 text-left text-sm text-white/60 transition hover:text-white">
        <Search className="size-[18px]" />
        <span className="flex-1">Axtar</span>
        <kbd className="rounded-lg bg-white/[0.08] px-2 py-1 text-[11px] font-semibold text-white/70 ring-1 ring-white/10">⌘ K</kbd>
      </button>
      <div className="relative mx-5 h-px bg-white/10" />

      <nav className="relative min-h-0 flex-1 overflow-y-auto px-4 py-4 [scrollbar-color:rgb(255_255_255/0.15)_transparent]">
        {area ? <AreaTree area={area} /> : <HomeTree waiting={waiting} />}
      </nav>
    </aside>
  );
}

function HomeTree({ waiting }: { waiting: ReturnType<typeof useMenuIndex> }) {
  const pathname = usePathname();
  return (
    <div className="flex flex-col gap-1">
      <TreeLink href="/" label="Ümumi baxış" icon="house" active={pathname === "/"} />
      <p className="mt-5 mb-2 px-3 text-xs font-semibold text-white/45">Gözləyən işlər</p>
      {waiting.length === 0 ? (
        <p className="px-3 text-[13px] text-white/40">Hər şey qaydasındadır.</p>
      ) : (
        <Branch>
          {waiting.map((item) => (
            <TreeLeaf key={item.key} href={`/r/${item.key}`} label={item.label} count={item.badge} tone={item.badge_tone} />
          ))}
        </Branch>
      )}
    </div>
  );
}

function AreaTree({ area }: { area: MenuArea }) {
  const pathname = usePathname();
  const activeKey = pathname.match(/^\/r\/([^/]+)/)?.[1];
  const [open, setOpen] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Open the section holding the page you are on; keep the others as they were.
    const holder = area.groups.find((g) => g.items.some((i) => i.key === activeKey));
    setOpen((s) => {
      const next = { ...s };
      for (const g of area.groups) if (next[g.key] === undefined) next[g.key] = area.groups.length <= 3 || g === holder || g === area.groups[0];
      if (holder) next[holder.key] = true;
      return next;
    });
  }, [area, activeKey]);

  return (
    <div className="flex flex-col gap-1.5">
      <TreeLink href={`/area/${area.key}`} label="Ümumi baxış" icon="house" active={pathname === `/area/${area.key}`} />
      <p className="mt-4 mb-1 px-3 text-xs font-semibold text-white/45">Bölmələr</p>
      {area.groups.map((group) => {
        const isOpen = open[group.key] ?? true;
        const items = group.items.filter((i) => i.available);
        const groupBadge = items.reduce((s, i) => s + (i.badge ?? 0), 0);
        return (
          <div key={group.key}>
            <button
              onClick={() => setOpen((s) => ({ ...s, [group.key]: !isOpen }))}
              className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] text-white/85 transition hover:bg-white/[0.04] hover:text-white"
            >
              <Icon name={group.icon} className="size-[19px] text-white/70" />
              <span className="flex-1 truncate">{group.label}</span>
              {!isOpen && groupBadge ? <Badge value={groupBadge} /> : null}
              {isOpen ? <ChevronDown className="size-4 text-white/50" /> : <ChevronRight className="size-4 text-white/50" />}
            </button>
            {isOpen ? (
              <Branch>
                {items.map((item) => (
                  <TreeLeaf key={item.key} href={`/r/${item.key}`} label={item.label} count={item.badge} tone={item.badge_tone} active={item.key === activeKey} />
                ))}
              </Branch>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function TreeLink({ href, label, icon, active }: { href: string; label: string; icon: string; active: boolean }) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-medium transition",
        active
          ? "bg-gradient-to-r from-[#8f72f8] to-[#7656ef] text-white shadow-[0_10px_28px_-10px_rgb(129_98_246/0.9)] ring-1 ring-white/15"
          : "text-white/80 hover:bg-white/[0.05] hover:text-white",
      )}
    >
      <Icon name={icon} className="size-[18px]" />
      <span className="flex-1">{label}</span>
      <ChevronRight className="size-4 opacity-60" />
    </Link>
  );
}

/** A vertical guide with each child hooked onto it — the tree in the reference. */
function Branch({ children }: { children: React.ReactNode }) {
  return <div className="relative ml-[21px] flex flex-col gap-1 border-l border-white/15 py-1 pl-0">{children}</div>;
}

function TreeLeaf({ href, label, count, tone, active }: { href: string; label: string; count?: number | null; tone?: "warning" | "danger"; active?: boolean }) {
  return (
    <div className="relative pl-5">
      <span className="absolute top-0 -left-px h-1/2 w-4 rounded-bl-xl border-b border-l border-white/15" />
      <Link
        href={href}
        className={cn(
          "flex items-center gap-2 rounded-xl px-3 py-2 text-[14px] transition",
          active ? "bg-white/[0.09] font-semibold text-white ring-1 ring-white/10 shadow-[inset_0_-1px_0_rgb(129_98_246/0.7)]" : "text-white/65 hover:bg-white/[0.04] hover:text-white",
        )}
      >
        <span className="min-w-0 flex-1 truncate">{label}</span>
        {count ? <Badge value={count} tone={tone} /> : null}
      </Link>
    </div>
  );
}

function Badge({ value, tone }: { value: number; tone?: "warning" | "danger" }) {
  return (
    <span className={cn("rounded-lg px-2 py-0.5 text-[11px] font-bold tabular-nums", tone === "danger" ? "bg-rose-500/90 text-white" : "bg-white/10 text-white/85")}>
      {value > 999 ? "999+" : value}
    </span>
  );
}

/** Work waiting for ToFun — the header's first thing, left of everything else. */
export function QueueChip() {
  const waiting = useMenuIndex().filter((i) => i.badge);
  const total = waiting.reduce((s, i) => s + (i.badge ?? 0), 0);
  const href = useMemo(() => (waiting[0] ? `/r/${waiting[0].key}` : "/"), [waiting]);
  return (
    <div className="flex h-12 items-center gap-3 rounded-full bg-deep-800 py-1.5 pr-1.5 pl-1.5 text-white shadow-[0_12px_28px_-14px_rgb(23_17_42/0.8)]">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#a28bfa] to-[#6c4cee] shadow-[0_6px_16px_-6px_rgb(129_98_246/0.9)]">
        {total ? <Sparkles className="size-[18px]" /> : <ShieldCheck className="size-[18px]" />}
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-sm font-bold">{total ? `${total} iş gözləyir` : "Hər şey qaydasındadır"}</span>
        <span className="hidden truncate text-[11px] text-white/55 xl:block">Yoxlamalar, şikayətlər və ödənişlər</span>
      </span>
      {total ? (
        <Link href={href} className="ml-1 flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white/[0.1] px-3.5 text-[13px] font-semibold ring-1 ring-white/10 transition hover:bg-white/[0.18]">
          <span className="hidden sm:inline">İşlərə bax</span>
          <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span className="pr-3" />
      )}
    </div>
  );
}
