"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import * as Pop from "@radix-ui/react-popover";
import Link from "next/link";
import { Bell, ChevronDown, LogOut, Search } from "lucide-react";
import { useMe, useMenuIndex } from "@/lib/hooks";
import { Avatar } from "@/components/ui/avatar";
import { Icon } from "@/components/ui/icon";
import { Count } from "@/components/ui/pill";
import { usePalette } from "./command-palette";

export function SearchButton() {
  const palette = usePalette();
  return (
    <button
      onClick={palette.open}
      title="Axtar (⌘K)"
      className="focus-ring flex h-11 items-center gap-2.5 rounded-full bg-white px-4 text-sm text-ink-500 shadow-sm ring-1 ring-ink-100 transition-colors hover:text-ink-900"
    >
      <Search className="size-[18px]" strokeWidth={1.75} />
      <span className="hidden md:inline">Axtar…</span>
      <kbd className="hidden rounded-md bg-ink-100 px-1.5 py-0.5 text-[11px] font-semibold text-ink-500 md:inline">⌘K</kbd>
    </button>
  );
}

/** Work waiting for ToFun — the menu's badges, gathered in one place. */
export function QueueBell() {
  const index = useMenuIndex();
  const waiting = index.filter((i) => i.badge);
  const total = waiting.reduce((s, i) => s + (i.badge ?? 0), 0);

  return (
    <Pop.Root>
      <Pop.Trigger className="focus-ring relative flex size-11 items-center justify-center rounded-full bg-white text-ink-600 shadow-sm ring-1 ring-ink-100 transition-colors hover:text-ink-950">
        <Bell className="size-5" strokeWidth={1.75} />
        {total ? <span className="absolute top-2 right-2.5 size-2.5 rounded-full bg-rose-400 ring-2 ring-white" /> : null}
      </Pop.Trigger>
      <Pop.Portal>
        <Pop.Content align="end" sideOffset={10} className="z-50 w-80 rounded-3xl border border-ink-100 bg-white p-2 shadow-pop outline-none animate-fade-up">
          <div className="flex items-center justify-between px-3 pt-2 pb-3">
            <p className="font-bold text-ink-950">Gözləyən işlər</p>
            <Count value={total} tone="warning" />
          </div>
          {waiting.length === 0 ? (
            <p className="px-3 pb-4 text-sm text-ink-500">Hər şey qaydasındadır — gözləyən iş yoxdur.</p>
          ) : (
            waiting.map((item) => (
              <Pop.Close asChild key={item.key}>
                <Link href={`/r/${item.key}`} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-ink-50">
                  <span className={item.badge_tone === "danger" ? "flex size-9 items-center justify-center rounded-xl bg-rose-50 text-rose-500" : "flex size-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600"}>
                    <Icon name={item.icon} className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink-900">{item.label}</span>
                    <span className="block truncate text-xs text-ink-400">{item.groupLabel}</span>
                  </span>
                  <Count value={item.badge} tone={item.badge_tone} />
                </Link>
              </Pop.Close>
            ))
          )}
        </Pop.Content>
      </Pop.Portal>
    </Pop.Root>
  );
}

export function UserMenu() {
  const { data: me } = useMe();
  const name = me?.name ?? "Admin";

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="focus-ring flex items-center gap-3 rounded-full bg-white py-1 pr-3 pl-1 text-left shadow-sm ring-1 ring-ink-100 outline-none hover:bg-ink-50">
        <Avatar name={name} src={me?.photo_url} size={36} className="ring-0" />
        <span className="hidden max-w-36 lg:block">
          <span className="block truncate text-sm font-semibold text-ink-950">{name}</span>
          <span className="block text-xs text-ink-400">Admin</span>
        </span>
        <ChevronDown className="hidden size-4 text-ink-400 lg:block" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={10} className="z-50 w-60 rounded-2xl border border-ink-100 bg-white p-1.5 shadow-pop outline-none animate-fade-up">
          <div className="px-3 py-2.5">
            <p className="text-sm font-semibold text-ink-950">{name}</p>
            <p className="text-xs text-ink-400">@{me?.username}</p>
          </div>
          <Menu.Separator className="my-1 h-px bg-ink-100" />
          <Menu.Item
            onSelect={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              window.location.href = "/login";
            }}
            className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm text-rose-600 outline-none data-[highlighted]:bg-rose-50"
          >
            <LogOut className="size-4" /> Çıxış
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
