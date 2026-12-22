"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Download, Eye, Filter, MoreHorizontal, Pencil, Plus, RefreshCw, RotateCcw, Search, Trash2, X,
} from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import type { ActionMeta, Field, ResourceMeta, Row } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/controls";
import { Icon } from "@/components/ui/icon";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/states";
import { ActionDialog } from "./action-dialog";
import { BelongsToSelect } from "./belongs-to-select";
import { ConfirmDialog } from "./confirm-dialog";
import { CellValue } from "./value";

export interface ListState {
  q: string;
  sort: string | null;
  dir: "asc" | "desc" | null;
  page: number;
  perPage: number;
  filters: Record<string, string>;
  from: string;
  to: string;
  trashed: string;
}

const EMPTY: ListState = { q: "", sort: null, dir: null, page: 1, perPage: 25, filters: {}, from: "", to: "", trashed: "" };

/** URL-backed state for a full list page — a filtered view is a link you can share. */
function useUrlState(): [ListState, (patch: Partial<ListState>) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const state = useMemo<ListState>(() => {
    const filters: Record<string, string> = {};
    params.forEach((value, key) => {
      if (key.startsWith("f.")) filters[key.slice(2)] = value;
    });
    return {
      q: params.get("q") ?? "",
      sort: params.get("sort"),
      dir: (params.get("dir") as "asc" | "desc" | null) ?? null,
      page: Number(params.get("page") ?? 1) || 1,
      perPage: Number(params.get("per_page") ?? 25) || 25,
      filters,
      from: params.get("from") ?? "",
      to: params.get("to") ?? "",
      trashed: params.get("trashed") ?? "",
    };
  }, [params]);

  const set = (patch: Partial<ListState>) => {
    const next = { ...state, ...patch };
    if (!("page" in patch)) next.page = 1;
    const sp = new URLSearchParams();
    if (next.q) sp.set("q", next.q);
    if (next.sort) sp.set("sort", next.sort);
    if (next.dir) sp.set("dir", next.dir);
    if (next.page > 1) sp.set("page", String(next.page));
    if (next.perPage !== 25) sp.set("per_page", String(next.perPage));
    for (const [k, v] of Object.entries(next.filters)) if (v !== "") sp.set(`f.${k}`, v);
    if (next.from) sp.set("from", next.from);
    if (next.to) sp.set("to", next.to);
    if (next.trashed) sp.set("trashed", next.trashed);
    const s = sp.toString();
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false });
  };

  return [state, set];
}

function useLocalState(): [ListState, (patch: Partial<ListState>) => void] {
  const [state, setState] = useState<ListState>({ ...EMPTY, perPage: 10 });
  return [state, (patch) => setState((s) => ({ ...s, ...patch, page: "page" in patch ? (patch.page as number) : 1 }))];
}

export function ResourceTable({
  meta,
  fixed,
  embedded = false,
  createHref,
}: {
  meta: ResourceMeta;
  /** A tab on another record: `{ column: value }`, always applied. */
  fixed?: Record<string, string>;
  embedded?: boolean;
  createHref?: string;
}) {
  const url = useUrlState();
  const local = useLocalState();
  const [state, setState] = embedded ? local : url;
  const router = useRouter();
  const qc = useQueryClient();

  const [search, setSearch] = useState(state.q);
  useEffect(() => setSearch(state.q), [state.q]);
  useEffect(() => {
    const t = setTimeout(() => {
      if (search !== state.q) setState({ q: search });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const fields = useMemo(() => Object.fromEntries(meta.fields.map((f) => [f.column, f])), [meta.fields]);
  const columns = meta.list.map((c) => fields[c]).filter(Boolean) as Field[];
  const [defaultSort, defaultDir] = meta.default_sort;
  const sort = state.sort ?? defaultSort;
  const dir = state.dir ?? defaultDir;

  const queryString = useMemo(() => {
    const sp = new URLSearchParams();
    if (state.q) sp.set("q", state.q);
    sp.set("sort", sort);
    sp.set("dir", dir);
    sp.set("page", String(state.page));
    sp.set("per_page", String(state.perPage));
    for (const [k, v] of Object.entries({ ...state.filters, ...fixed })) if (v !== "" && v !== undefined) sp.set(`filter[${k}]`, v);
    if (meta.date_column && state.from) sp.set(`range[${meta.date_column}][from]`, state.from);
    if (meta.date_column && state.to) sp.set(`range[${meta.date_column}][to]`, state.to);
    if (state.trashed) sp.set("trashed", state.trashed);
    return sp.toString();
  }, [state, sort, dir, fixed, meta.date_column]);

  const list = useQuery({
    queryKey: ["list", meta.key, queryString],
    queryFn: () => api.page<Row>(`resources/${meta.key}?${queryString}`),
    placeholderData: keepPreviousData,
  });

  const [actionState, setActionState] = useState<{ action: ActionMeta; row: Row } | null>(null);
  const [deleting, setDeleting] = useState<Row | null>(null);

  const remove = useMutation({
    mutationFn: (row: Row) => api.send("DELETE", `resources/${meta.key}/${row.__key}`),
    onSuccess: (res) => {
      toast.success(res.meta?.message ?? "Silindi.");
      setDeleting(null);
      qc.invalidateQueries({ queryKey: ["list", meta.key] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Silinmədi."),
  });

  const filterFields = meta.filters.map((c) => fields[c]).filter((f): f is Field => Boolean(f) && !(fixed && f!.column in fixed));
  const activeFilters = Object.values(state.filters).filter((v) => v !== "").length + (state.from ? 1 : 0) + (state.to ? 1 : 0) + (state.trashed ? 1 : 0);
  const [showFilters, setShowFilters] = useState(activeFilters > 0);

  const rows = list.data?.data ?? [];
  const pageMeta = list.data?.meta;

  function toggleSort(field: Field) {
    if (field.sortable === false) return;
    if (sort === field.column) setState({ sort: field.column, dir: dir === "asc" ? "desc" : "asc" });
    else setState({ sort: field.column, dir: "desc" });
  }

  function exportCsv() {
    const header = columns.map((c) => c.label);
    const lines = rows.map((row) =>
      columns.map((c) => {
        const ref = row.__refs?.[c.column];
        const option = c.options?.find((o) => String(o.value) === String(row[c.column]));
        const v = ref?.title ?? option?.label ?? row[c.column];
        const s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
        return `"${s.replace(/"/g, '""')}"`;
      }),
    );
    const blob = new Blob(["\ufeff" + [header.map((h) => `"${h}"`), ...lines].map((l) => l.join(";")).join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${meta.key}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  const actionsByKey = useMemo(() => Object.fromEntries(meta.actions.map((a) => [a.key, a])), [meta.actions]);
  const hasRowMenu = meta.actions.length > 0 || meta.can.update || meta.can.delete;

  return (
    <div className={cn(!embedded && "card overflow-hidden")}>
      {/* Toolbar */}
      <div className={cn("flex flex-wrap items-center gap-2", embedded ? "pb-3" : "border-b border-ink-100 p-4")}>
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`${meta.label} arasında axtar…`} className="h-10 rounded-full bg-ink-50/70 pr-8 pl-9" />
          {search ? (
            <button onClick={() => setSearch("")} className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-ink-400 hover:bg-ink-100">
              <X className="size-3.5" />
            </button>
          ) : null}
        </div>
        {filterFields.length || meta.date_column || meta.soft_deletes ? (
          <Button variant={showFilters || activeFilters ? "secondary" : "ghost"} size="md" onClick={() => setShowFilters((v) => !v)} className="rounded-full">
            <Filter className="size-4" /> Filtr
            {activeFilters ? <span className="rounded-full bg-mint-500 px-1.5 text-[11px] text-white">{activeFilters}</span> : null}
          </Button>
        ) : null}
        <div className="ml-auto flex items-center gap-1.5">
          {pageMeta ? <span className="hidden px-2 text-[13px] font-medium text-ink-500 md:inline">{formatNumber(pageMeta.total)} qeyd</span> : null}
          <Button variant="ghost" size="icon" onClick={() => list.refetch()} title="Yenilə">
            <RefreshCw className={cn("size-4", list.isFetching && "animate-spin")} />
          </Button>
          {!embedded ? (
            <Button variant="ghost" size="icon" onClick={exportCsv} title="CSV (bu səhifə)" disabled={!rows.length}>
              <Download className="size-4" />
            </Button>
          ) : null}
          {meta.can.create ? (
            <Link href={createHref ?? `/r/${meta.key}/new`}>
              <Button size="md" className="rounded-full">
                <Plus className="size-4" /> Yeni
              </Button>
            </Link>
          ) : null}
        </div>
        {showFilters ? (
          <div className="flex w-full flex-wrap items-end gap-2 rounded-2xl bg-ink-50/70 p-3 animate-fade-up">
            {filterFields.map((field) => (
              <FilterControl key={field.column} field={field} value={state.filters[field.column] ?? ""} onChange={(v) => setState({ filters: { ...state.filters, [field.column]: v } })} />
            ))}
            {meta.date_column ? (
              <>
                <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-500">
                  Tarixdən
                  <Input type="date" value={state.from} onChange={(e) => setState({ from: e.target.value })} className="h-9 w-40" />
                </label>
                <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-500">
                  Tarixədək
                  <Input type="date" value={state.to} onChange={(e) => setState({ to: e.target.value })} className="h-9 w-40" />
                </label>
              </>
            ) : null}
            {meta.soft_deletes ? (
              <label className="flex flex-col gap-1 text-[11px] font-semibold text-ink-500">
                Silinmişlər
                <Select value={state.trashed} onChange={(e) => setState({ trashed: e.target.value })} className="h-9 w-40">
                  <option value="">Göstərmə</option>
                  <option value="with">Hamısı</option>
                  <option value="only">Yalnız silinmişlər</option>
                </Select>
              </label>
            ) : null}
            {activeFilters ? (
              <Button variant="ghost" size="sm" onClick={() => setState({ filters: {}, from: "", to: "", trashed: "" })} className="mb-0.5">
                <RotateCcw className="size-3.5" /> Sıfırla
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Table */}
      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : (
        <div className={cn("overflow-x-auto", embedded && "rounded-2xl ring-1 ring-ink-100")}>
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                {columns.map((field) => (
                  <th key={field.column} className="sticky top-0 border-b border-ink-100 bg-ink-50/80 px-4 py-3 text-left text-[11px] font-bold tracking-wider whitespace-nowrap text-ink-500 uppercase backdrop-blur first:pl-5">
                    <button
                      type="button"
                      onClick={() => toggleSort(field)}
                      className={cn("inline-flex items-center gap-1 uppercase", field.sortable !== false && "hover:text-ink-900")}
                    >
                      {field.label}
                      {field.sortable !== false ? (
                        sort === field.column ? (
                          dir === "asc" ? <ArrowUp className="size-3 text-mint-600" /> : <ArrowDown className="size-3 text-mint-600" />
                        ) : (
                          <ArrowUpDown className="size-3 opacity-30" />
                        )
                      ) : null}
                    </button>
                  </th>
                ))}
                {hasRowMenu ? <th className="sticky top-0 w-12 border-b border-ink-100 bg-ink-50/80" /> : null}
              </tr>
            </thead>
            <tbody className={cn(list.isPlaceholderData && "opacity-60 transition-opacity")}>
              {list.isLoading
                ? Array.from({ length: embedded ? 4 : 8 }).map((_, i) => (
                    <tr key={i}>
                      {columns.map((c) => (
                        <td key={c.column} className="border-b border-ink-100/70 px-4 py-4 first:pl-5">
                          <Skeleton className="h-4 w-24" />
                        </td>
                      ))}
                      {hasRowMenu ? <td className="border-b border-ink-100/70" /> : null}
                    </tr>
                  ))
                : rows.map((row) => (
                    <tr
                      key={String(row.__key)}
                      onClick={() => router.push(`/r/${meta.key}/${row.__key}`)}
                      className={cn("group cursor-pointer transition-colors hover:bg-mint-50/50", row.deleted_at ? "opacity-55" : "")}
                    >
                      {columns.map((field, i) => (
                        <td key={field.column} className="border-b border-ink-100/70 px-4 py-3.5 align-middle text-ink-800 first:pl-5">
                          {i === 0 && field.column === meta.primary_key && field.type === "belongsTo" ? (
                            // Sətrin açarı başqa qeydin özüdür (məkanın modulu, restoran):
                            // nömrə ilə yanaşı onun ADI görünsün.
                            <span className="flex items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-ink-400">#{String(row[field.column])}</span>
                              <CellValue field={field} row={row} />
                            </span>
                          ) : i === 0 && field.column === meta.primary_key ? (
                            <span className="font-mono text-xs font-semibold text-ink-400">#{String(row[field.column])}</span>
                          ) : (
                            <CellValue field={field} row={row} />
                          )}
                        </td>
                      ))}
                      {hasRowMenu ? (
                        <td className="border-b border-ink-100/70 pr-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <RowMenu
                            meta={meta}
                            row={row}
                            actions={row.__actions.map((k) => actionsByKey[k]).filter(Boolean) as ActionMeta[]}
                            onAction={(action) => setActionState({ action, row })}
                            onDelete={() => setDeleting(row)}
                          />
                        </td>
                      ) : null}
                    </tr>
                  ))}
            </tbody>
          </table>
          {!list.isLoading && rows.length === 0 ? (
            <EmptyState
              icon={<Icon name={meta.icon} className="size-6" />}
              title={state.q || activeFilters ? "Uyğun qeyd tapılmadı" : "Hələ qeyd yoxdur"}
              hint={state.q || activeFilters ? "Axtarışı və ya filtrləri dəyişin." : undefined}
            />
          ) : null}
        </div>
      )}

      {/* Pagination */}
      {pageMeta && pageMeta.total > 0 ? (
        <div className={cn("flex flex-wrap items-center justify-between gap-3 text-[13px] text-ink-500", embedded ? "pt-3" : "border-t border-ink-100 px-5 py-3")}>
          <div className="flex items-center gap-2">
            <span>
              {formatNumber((pageMeta.current_page - 1) * pageMeta.per_page + 1)}–{formatNumber(Math.min(pageMeta.current_page * pageMeta.per_page, pageMeta.total))} / {formatNumber(pageMeta.total)}
            </span>
            {!embedded ? (
              <Select value={String(state.perPage)} onChange={(e) => setState({ perPage: Number(e.target.value) })} className="h-8 w-20 rounded-lg text-xs">
                {[10, 25, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </Select>
            ) : null}
          </div>
          <Pager page={pageMeta.current_page} last={pageMeta.last_page} onPage={(p) => setState({ page: p })} />
        </div>
      ) : null}

      <ActionDialog resource={meta.key} action={actionState?.action ?? null} row={actionState?.row ?? null} open={!!actionState} onOpenChange={(v) => !v && setActionState(null)} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(v) => !v && setDeleting(null)}
        title={`${meta.singular} silinsin?`}
        description={
          <>
            <span className="font-semibold text-ink-700">{deleting?.__title}</span>
            <span className="mt-1 block">{meta.soft_deletes ? "Qeyd silinmiş kimi işarələnəcək, sonra bərpa etmək olar." : "Bu əməliyyat geri qaytarılmır."}</span>
          </>
        }
        icon={<Trash2 className="size-5" />}
        confirmLabel="Sil"
        loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting)}
      />
    </div>
  );
}

function FilterControl({ field, value, onChange }: { field: Field; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-w-40 flex-col gap-1 text-[11px] font-semibold text-ink-500">
      {field.label}
      {field.type === "enum" ? (
        <Select value={value} onChange={(e) => onChange(e.target.value)} className="h-9">
          <option value="">Hamısı</option>
          {field.options?.map((o) => (
            <option key={String(o.value)} value={String(o.value)}>
              {o.label}
            </option>
          ))}
        </Select>
      ) : field.type === "boolean" ? (
        <Select value={value} onChange={(e) => onChange(e.target.value)} className="h-9">
          <option value="">Hamısı</option>
          <option value="true">Bəli</option>
          <option value="false">Xeyr</option>
        </Select>
      ) : field.type === "belongsTo" && field.resource ? (
        <div className="w-56">
          <BelongsToSelect resource={field.resource} value={value || null} onChange={(v) => onChange(v === null ? "" : String(v))} placeholder="Hamısı" compact />
        </div>
      ) : (
        <Input value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-40" />
      )}
    </label>
  );
}

function Pager({ page, last, onPage }: { page: number; last: number; onPage: (p: number) => void }) {
  if (last <= 1) return null;
  const pages = new Set([1, last, page - 1, page, page + 1].filter((p) => p >= 1 && p <= last));
  const sorted = [...pages].sort((a, b) => a - b);
  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" disabled={page <= 1} onClick={() => onPage(page - 1)} className="size-8 rounded-lg">
        <ChevronLeft className="size-4" />
      </Button>
      {sorted.map((p, i) => (
        <span key={p} className="flex items-center">
          {i > 0 && p - sorted[i - 1] > 1 ? <span className="px-1 text-ink-300">…</span> : null}
          <button
            onClick={() => onPage(p)}
            className={cn("h-8 min-w-8 rounded-lg px-2 text-[13px] font-semibold tabular-nums", p === page ? "bg-deep-800 text-white" : "text-ink-600 hover:bg-ink-100")}
          >
            {p}
          </button>
        </span>
      ))}
      <Button variant="ghost" size="icon" disabled={page >= last} onClick={() => onPage(page + 1)} className="size-8 rounded-lg">
        <ChevronRight className="size-4" />
      </Button>
    </div>
  );
}

function RowMenu({ meta, row, actions, onAction, onDelete }: { meta: ResourceMeta; row: Row; actions: ActionMeta[]; onAction: (a: ActionMeta) => void; onDelete: () => void }) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className="focus-ring rounded-lg p-1.5 text-ink-400 opacity-60 outline-none group-hover:opacity-100 hover:bg-white hover:text-ink-900 hover:shadow-sm data-[state=open]:bg-white data-[state=open]:opacity-100">
        <MoreHorizontal className="size-4" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={4} className="z-50 min-w-52 rounded-2xl border border-ink-100 bg-white p-1.5 shadow-pop outline-none animate-fade-up">
          <MenuLink href={`/r/${meta.key}/${row.__key}`} icon={<Eye className="size-4" />}>
            Bax
          </MenuLink>
          {meta.can.update ? (
            <MenuLink href={`/r/${meta.key}/${row.__key}/edit`} icon={<Pencil className="size-4" />}>
              Redaktə et
            </MenuLink>
          ) : null}
          {actions.length ? <Menu.Separator className="my-1 h-px bg-ink-100" /> : null}
          {actions.map((a) => (
            <Menu.Item
              key={a.key}
              onSelect={() => onAction(a)}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm outline-none",
                a.tone === "danger" ? "text-rose-600 data-[highlighted]:bg-rose-50" : "text-ink-800 data-[highlighted]:bg-mint-50",
              )}
            >
              <Icon name={a.icon} className="size-4" /> {a.label}
            </Menu.Item>
          ))}
          {meta.can.delete && !row.deleted_at ? (
            <>
              <Menu.Separator className="my-1 h-px bg-ink-100" />
              <Menu.Item onSelect={onDelete} className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm text-rose-600 outline-none data-[highlighted]:bg-rose-50">
                <Trash2 className="size-4" /> Sil
              </Menu.Item>
            </>
          ) : null}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

function MenuLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Menu.Item asChild>
      <Link href={href} className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-ink-800 outline-none data-[highlighted]:bg-mint-50">
        {icon}
        {children}
      </Link>
    </Menu.Item>
  );
}
