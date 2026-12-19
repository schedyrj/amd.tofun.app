"use client";

import * as D from "@radix-ui/react-dialog";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronsRight, Menu as MenuIcon, X } from "lucide-react";
import { CommandPaletteProvider } from "./command-palette";
import { QueueBell, SearchButton, UserMenu } from "./header-tools";
import { LogoMark } from "./logo";
import { QueueChip, Rail, Sidebar, useActiveArea } from "./sidebar";

const COLLAPSE_KEY = "tofun-admin:sidebar-collapsed";

/**
 * The frame: a white icon rail, the night panel with the chosen area's tree,
 * and the light work surface that overlaps it. The panel can be folded away
 * (remembered per browser); below `lg` both live in a drawer.
 */
export function PanelShell({ children }: { children: React.ReactNode }) {
  const routeArea = useActiveArea();
  const pathname = usePathname();
  const [selected, setSelected] = useState<string | null>(routeArea);
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);

  // Navigating moves the tree to the page's own area.
  useEffect(() => setSelected(routeArea), [routeArea]);
  useEffect(() => setDrawer(false), [pathname]);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      // storage can be unavailable; the panel simply starts open
    }
  }, []);

  const setCollapsedSaved = (value: boolean) => {
    setCollapsed(value);
    try {
      window.localStorage.setItem(COLLAPSE_KEY, value ? "1" : "0");
    } catch {
      // ignore
    }
  };

  const choose = (area: string | null) => {
    setSelected(area);
    if (collapsed) setCollapsedSaved(false);
  };

  return (
    <CommandPaletteProvider>
      <div className="h-screen p-0 lg:p-4">
        <div className="flex h-full overflow-hidden bg-white lg:rounded-[32px] lg:shadow-[0_40px_90px_-40px_rgb(23_17_42/0.45)] lg:ring-1 lg:ring-ink-200/70">
          {/* Desktop navigation */}
          <div className="hidden shrink-0 lg:flex">
            <Rail selected={selected} onSelect={choose} />
            {!collapsed ? <Sidebar selected={selected} onCollapse={() => setCollapsedSaved(true)} /> : null}
          </div>

          {/* Work surface */}
          <div className="relative z-10 flex min-w-0 flex-1 flex-col bg-[#f5f4f9] lg:-ml-7 lg:rounded-l-[30px] lg:shadow-[-14px_0_40px_-24px_rgb(17_14_28/0.5)]">
            <header className="flex items-center gap-3 px-5 pt-5 md:px-8 lg:pl-12">
              <button onClick={() => setDrawer(true)} className="focus-ring flex size-11 items-center justify-center rounded-full bg-white text-ink-700 shadow-sm ring-1 ring-ink-100 lg:hidden" aria-label="Menyu">
                <MenuIcon className="size-5" />
              </button>
              <span className="lg:hidden">
                <LogoMark className="size-9" />
              </span>
              {collapsed ? (
                <button onClick={() => setCollapsedSaved(false)} className="focus-ring hidden size-11 items-center justify-center rounded-full bg-white text-ink-600 shadow-sm ring-1 ring-ink-100 hover:text-ink-950 lg:flex" title="Menyunu aç">
                  <ChevronsRight className="size-4" />
                </button>
              ) : null}
              <div className="hidden min-w-0 sm:block">
                <QueueChip />
              </div>
              <div className="ml-auto flex items-center gap-2">
                <SearchButton />
                <QueueBell />
                <UserMenu />
              </div>
            </header>
            <main className="min-h-0 flex-1 overflow-y-auto px-5 pt-6 pb-12 md:px-8 lg:pl-12">{children}</main>
          </div>
        </div>
      </div>

      {/* Mobile drawer */}
      <D.Root open={drawer} onOpenChange={setDrawer}>
        <D.Portal>
          <D.Overlay className="fixed inset-0 z-50 bg-deep-950/50 backdrop-blur-sm lg:hidden" />
          <D.Content className="fixed inset-y-0 left-0 z-50 flex max-w-[92vw] bg-white p-2 outline-none animate-fade-up lg:hidden">
            <D.Title className="sr-only">Menyu</D.Title>
            <D.Description className="sr-only">Bölmələr</D.Description>
            <Rail selected={selected} onSelect={setSelected} />
            <Sidebar selected={selected} />
            <D.Close className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white">
              <X className="size-4" />
            </D.Close>
          </D.Content>
        </D.Portal>
      </D.Root>
    </CommandPaletteProvider>
  );
}

export function PageHeading({ title, subtitle, actions, eyebrow }: { title: React.ReactNode; subtitle?: React.ReactNode; actions?: React.ReactNode; eyebrow?: React.ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4 animate-fade-up">
      <div className="min-w-0">
        {eyebrow ? <div className="mb-3 flex flex-wrap items-center gap-2 text-[15px] text-ink-500">{eyebrow}</div> : null}
        <h1 className="truncate text-[28px] leading-tight font-bold tracking-tight text-ink-950">{title}</h1>
        {subtitle ? <div className="mt-1.5 text-sm text-ink-500">{subtitle}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
