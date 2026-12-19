"use client";

import { Command } from "cmdk";
import * as D from "@radix-ui/react-dialog";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ArrowRight, CornerDownLeft, LayoutDashboard, LogOut, Search } from "lucide-react";
import { api } from "@/lib/api";
import { useMenuIndex } from "@/lib/hooks";
import { Icon } from "@/components/ui/icon";
import { Count } from "@/components/ui/pill";
import { Spinner } from "@/components/ui/states";
import type { Option } from "@/lib/types";

interface SearchGroup {
  resource: string;
  label: string;
  icon: string;
  items: Option[];
}

const PaletteContext = createContext<{ open: () => void }>({ open: () => {} });
export const usePalette = () => useContext(PaletteContext);

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * ⌘K — sections and records in one box. Sections are matched locally from
 * the menu; records come from /admin/search once two characters are typed.
 */
export function CommandPaletteProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const index = useMenuIndex();
  const term = useDebounced(query.trim(), 220);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "/" && !open && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const records = useQuery({
    queryKey: ["search", term],
    queryFn: () => api.get<SearchGroup[]>(`search?q=${encodeURIComponent(term)}`),
    enabled: open && (term.length >= 2 || /^\d+$/.test(term)),
    staleTime: 15_000,
  });

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      setQuery("");
      router.push(href);
    },
    [router],
  );

  const sections = useMemo(() => index.filter((i) => i.available), [index]);
  const ctx = useMemo(() => ({ open: () => setOpen(true) }), []);

  return (
    <PaletteContext.Provider value={ctx}>
      {children}
      <D.Root open={open} onOpenChange={setOpen}>
        <D.Portal>
          <D.Overlay className="fixed inset-0 z-50 bg-deep-950/50 backdrop-blur-sm" />
          <D.Content className="fixed top-[12vh] left-1/2 z-50 w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 overflow-hidden rounded-3xl bg-white shadow-pop outline-none animate-fade-up">
            <D.Title className="sr-only">Axtarış</D.Title>
            <D.Description className="sr-only">Bölmə və ya qeyd axtarın</D.Description>
            <Command shouldFilter={false} loop className="flex max-h-[70vh] flex-col">
              <div className="flex items-center gap-3 border-b border-ink-100 px-5">
                <Search className="size-5 text-ink-400" />
                <Command.Input
                  autoFocus
                  value={query}
                  onValueChange={setQuery}
                  placeholder="Bölmə, məkan, müştəri, rezervasiya №, telefon…"
                  className="h-16 flex-1 bg-transparent text-[15px] text-ink-950 outline-none placeholder:text-ink-400"
                />
                {records.isFetching ? <Spinner className="size-4" /> : <kbd className="rounded-md border border-ink-200 px-1.5 py-0.5 text-[11px] font-semibold text-ink-400">ESC</kbd>}
              </div>
              <Command.List className="flex-1 overflow-y-auto p-2">
                <Command.Empty className="px-4 py-10 text-center text-sm text-ink-500">
                  {term.length >= 2 && !records.isFetching ? "Heç nə tapılmadı." : "Yazmağa başlayın…"}
                </Command.Empty>

                {term === "" ? (
                  <Command.Group heading="Keçidlər" className="palette-group">
                    <PaletteItem value="dashboard" onSelect={() => go("/")} icon={<LayoutDashboard className="size-4" />} label="İdarə paneli" />
                    {sections.filter((s) => s.badge).map((s) => (
                      <PaletteItem key={s.key} value={`q-${s.key}`} onSelect={() => go(`/r/${s.key}`)} icon={<Icon name={s.icon} className="size-4" />} label={s.label} hint={s.groupLabel} badge={s.badge} tone={s.badge_tone} />
                    ))}
                  </Command.Group>
                ) : null}

                <SectionMatches term={query.trim()} sections={sections} go={go} />

                {(records.data ?? []).map((group) => (
                  <Command.Group key={group.resource} heading={group.label} className="palette-group">
                    {group.items.map((item) => (
                      <PaletteItem
                        key={`${group.resource}-${item.id}`}
                        value={`${group.resource}-${item.id}`}
                        onSelect={() => go(`/r/${group.resource}/${item.id}`)}
                        icon={<Icon name={group.icon} className="size-4" />}
                        label={item.title}
                        hint={item.subtitle ?? `#${item.id}`}
                      />
                    ))}
                  </Command.Group>
                ))}

                {term === "" ? (
                  <Command.Group heading="Hesab" className="palette-group">
                    <PaletteItem
                      value="logout"
                      onSelect={async () => {
                        await fetch("/api/auth/logout", { method: "POST" });
                        window.location.href = "/login";
                      }}
                      icon={<LogOut className="size-4" />}
                      label="Çıxış"
                    />
                  </Command.Group>
                ) : null}
              </Command.List>
              <div className="flex items-center gap-4 border-t border-ink-100 bg-ink-50/60 px-5 py-2.5 text-[11px] font-medium text-ink-400">
                <span className="flex items-center gap-1"><CornerDownLeft className="size-3" /> aç</span>
                <span>↑ ↓ seç</span>
                <span className="ml-auto">⌘K və ya / — istənilən yerdən</span>
              </div>
            </Command>
          </D.Content>
        </D.Portal>
      </D.Root>
    </PaletteContext.Provider>
  );
}

function SectionMatches({ term, sections, go }: { term: string; sections: ReturnType<typeof useMenuIndex>; go: (h: string) => void }) {
  if (!term) return null;
  const t = term.toLocaleLowerCase("az");
  const hits = sections
    .filter((s) => `${s.label} ${s.singular} ${s.groupLabel} ${s.areaLabel} ${s.key}`.toLocaleLowerCase("az").includes(t))
    .slice(0, 8);
  if (!hits.length) return null;
  return (
    <Command.Group heading="Bölmələr" className="palette-group">
      {hits.map((s) => (
        <PaletteItem key={s.key} value={`s-${s.key}`} onSelect={() => go(`/r/${s.key}`)} icon={<Icon name={s.icon} className="size-4" />} label={s.label} hint={`${s.areaLabel} · ${s.groupLabel}`} badge={s.badge} tone={s.badge_tone} />
      ))}
    </Command.Group>
  );
}

function PaletteItem({
  value,
  onSelect,
  icon,
  label,
  hint,
  badge,
  tone,
}: {
  value: string;
  onSelect: () => void;
  icon: React.ReactNode;
  label: string;
  hint?: string | null;
  badge?: number | null;
  tone?: "warning" | "danger";
}) {
  return (
    <Command.Item
      value={value}
      onSelect={onSelect}
      className="group flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-ink-700 data-[selected=true]:bg-mint-50 data-[selected=true]:text-ink-950"
    >
      <span className="flex size-8 items-center justify-center rounded-lg bg-ink-100 text-ink-500 group-data-[selected=true]:bg-mint-500 group-data-[selected=true]:text-white">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{label}</span>
        {hint ? <span className="block truncate text-xs text-ink-400">{hint}</span> : null}
      </span>
      <Count value={badge} tone={tone} />
      <ArrowRight className="size-4 text-ink-300 opacity-0 group-data-[selected=true]:opacity-100" />
    </Command.Item>
  );
}
