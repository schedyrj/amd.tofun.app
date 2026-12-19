"use client";

import * as Pop from "@radix-ui/react-popover";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Check, ChevronsUpDown, Search, X } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { Option } from "@/lib/types";
import { Spinner } from "@/components/ui/states";

/**
 * A searchable select over another table's rows. The current value's title
 * is resolved by id, so a form opened on a record shows names, not numbers.
 */
export function BelongsToSelect({
  resource,
  value,
  onChange,
  disabled,
  invalid,
  placeholder = "Seçin…",
  allowClear = true,
  compact = false,
}: {
  resource: string;
  value: string | number | null | undefined;
  onChange: (value: string | number | null) => void;
  disabled?: boolean;
  invalid?: boolean;
  placeholder?: string;
  allowClear?: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");

  useEffect(() => {
    const t = setTimeout(() => setTerm(q.trim()), 200);
    return () => clearTimeout(t);
  }, [q]);

  const current = useQuery({
    queryKey: ["options", resource, "ids", String(value)],
    queryFn: () => api.get<Option[]>(`resources/${resource}/options?ids=${encodeURIComponent(String(value))}`),
    enabled: value !== null && value !== undefined && value !== "",
    staleTime: 5 * 60_000,
  });

  const options = useQuery({
    queryKey: ["options", resource, "q", term],
    queryFn: () => api.get<Option[]>(`resources/${resource}/options?q=${encodeURIComponent(term)}`),
    enabled: open,
    staleTime: 30_000,
  });

  const selected = current.data?.[0];

  return (
    <Pop.Root open={open} onOpenChange={setOpen}>
      <Pop.Trigger
        disabled={disabled}
        className={cn(
          "flex w-full items-center gap-2 rounded-xl border border-ink-200 bg-white px-3.5 text-left text-sm transition-colors outline-none focus:border-mint-400 focus:ring-4 focus:ring-mint-100 disabled:bg-ink-50 disabled:text-ink-500",
          compact ? "h-9" : "h-10",
          invalid && "border-rose-400",
        )}
      >
        <span className={cn("min-w-0 flex-1 truncate", !selected && "text-ink-400")}>
          {value !== null && value !== undefined && value !== "" ? (selected ? selected.title : `#${value}`) : placeholder}
        </span>
        {allowClear && value !== null && value !== undefined && value !== "" && !disabled ? (
          <span
            role="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              onChange(null);
            }}
            className="rounded-md p-0.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700"
          >
            <X className="size-3.5" />
          </span>
        ) : null}
        <ChevronsUpDown className="size-4 text-ink-400" />
      </Pop.Trigger>
      <Pop.Portal>
        <Pop.Content align="start" sideOffset={6} className="z-[60] w-[var(--radix-popover-trigger-width)] min-w-72 rounded-2xl border border-ink-100 bg-white p-1.5 shadow-pop outline-none">
          <div className="flex items-center gap-2 border-b border-ink-100 px-2.5 pb-2">
            <Search className="size-4 text-ink-400" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Axtar…" className="h-8 flex-1 bg-transparent text-sm outline-none" />
            {options.isFetching ? <Spinner className="size-3.5" /> : null}
          </div>
          <div className="max-h-64 overflow-y-auto pt-1">
            {(options.data ?? []).map((o) => (
              <button
                type="button"
                key={String(o.id)}
                onClick={() => {
                  onChange(o.id);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm hover:bg-mint-50"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-ink-900">{o.title}</span>
                  {o.subtitle ? <span className="block truncate text-xs text-ink-400">{o.subtitle}</span> : null}
                </span>
                <span className="font-mono text-[11px] text-ink-300">#{o.id}</span>
                {String(o.id) === String(value) ? <Check className="size-4 text-mint-600" /> : null}
              </button>
            ))}
            {options.data && options.data.length === 0 ? <p className="px-3 py-6 text-center text-sm text-ink-400">Tapılmadı</p> : null}
            {options.isError ? <p className="px-3 py-6 text-center text-sm text-rose-500">Yüklənmədi</p> : null}
          </div>
        </Pop.Content>
      </Pop.Portal>
    </Pop.Root>
  );
}
