"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ArchiveRestore, ChevronDown, ChevronRight, Info, Pencil, Trash2 } from "lucide-react";
import { api, ApiError, mediaHref } from "@/lib/api";
import { cn } from "@/lib/cn";
import { useMeta } from "@/lib/hooks";
import type { ActionMeta, Field, ResourceMeta, Row } from "@/lib/types";
import { PageHeading } from "@/components/shell/panel-shell";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Pill } from "@/components/ui/pill";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { RecordPanel } from "@/components/panels";
import { ActionDialog } from "./action-dialog";
import { ResourceCrumbs } from "./breadcrumb";
import { ConfirmDialog } from "./confirm-dialog";
import { MetaLoading } from "./meta-states";
import { ResourceTable } from "./resource-table";
import { DetailValue, enumOption } from "./value";

const SYSTEM = ["id", "created_at", "updated_at", "deleted_at"];

export function RecordView({ resource, id }: { resource: string; id: string }) {
  const meta = useMeta(resource);
  const record = useQuery({
    queryKey: ["record", resource, id],
    queryFn: () => api.get<Row>(`resources/${resource}/${id}`),
  });

  if (meta.isLoading || record.isLoading) return <MetaLoading />;
  if (meta.isError || record.isError) {
    return (
      <>
        <PageHeading eyebrow={<ResourceCrumbs resource={resource} />} title="Qeyd açılmadı" />
        <div className="card">
          <ErrorState error={meta.error ?? record.error} onRetry={() => record.refetch()} />
        </div>
      </>
    );
  }

  return <RecordScreen meta={meta.data!} row={record.data!} />;
}

function RecordScreen({ meta, row }: { meta: ResourceMeta; row: Row }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const qc = useQueryClient();
  const tab = params.get("tab") ?? "info";
  const [action, setAction] = useState<ActionMeta | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const fields = meta.fields;
  const declared = fields.filter((f) => !f.auto && !SYSTEM.includes(f.column) && f.type !== "password");
  const auto = fields.filter((f) => f.auto && !SYSTEM.includes(f.column));
  const system = SYSTEM.map((c) => fields.find((f) => f.column === c)).filter((f): f is Field => Boolean(f));
  const personLike = ["people", "app-users", "staff"].includes(meta.key);
  const image = declared.find((f) => f.type === "image" && row.__media?.[f.column]);
  const pills = declared.filter((f) => f.type === "enum" && row[f.column] !== null && row[f.column] !== undefined).slice(0, 3);
  const actions = meta.actions.filter((a) => row.__actions?.includes(a.key));
  const deleted = Boolean(row.deleted_at);

  const remove = useMutation({
    mutationFn: () => api.send("DELETE", `resources/${meta.key}/${row.__key}`),
    onSuccess: (res) => {
      toast.success(res.meta?.message ?? "Silindi.");
      qc.invalidateQueries({ queryKey: ["list", meta.key] });
      if (meta.soft_deletes) {
        qc.invalidateQueries({ queryKey: ["record", meta.key] });
        setConfirmDelete(false);
      } else router.push(`/r/${meta.key}`);
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Silinmədi."),
  });

  const restore = useMutation({
    mutationFn: () => api.send("POST", `resources/${meta.key}/${row.__key}/restore`),
    onSuccess: (res) => {
      toast.success(res.meta?.message ?? "Bərpa olundu.");
      qc.invalidateQueries({ queryKey: ["record", meta.key] });
    },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : "Bərpa olunmadı."),
  });

  const setTab = (key: string) => {
    const sp = new URLSearchParams(params.toString());
    if (key === "info") sp.delete("tab");
    else sp.set("tab", key);
    router.replace(`${pathname}${sp.toString() ? `?${sp}` : ""}`, { scroll: false });
  };

  const tabs = [{ key: "info", label: "Ümumi məlumat", count: null as number | null | undefined }]
    .concat((meta.panels ?? []).map((p) => ({ key: `panel:${p.key}`, label: p.label, count: null })))
    .concat(meta.relations.map((r) => ({ key: `${r.resource}:${r.foreign_key}`, label: r.label, count: row.__counts?.[`${r.resource}:${r.foreign_key}`] })));
  const activePanel = tab.startsWith("panel:") ? tab.slice(6) : null;

  const activeRelation = meta.relations.find((r) => `${r.resource}:${r.foreign_key}` === tab);

  return (
    <>
      <PageHeading
        eyebrow={
          <ResourceCrumbs
            resource={meta.key}
            tail={
              <Link href={`/r/${meta.key}`} className="hover:text-ink-900">
                {meta.label}
              </Link>
            }
          />
        }
        title={row.__title}
        subtitle={
          <span className="flex items-center gap-2">
            {meta.singular} <span className="font-mono">#{String(row.__key)}</span>
            {deleted ? <Pill tone="danger">Silinib</Pill> : null}
          </span>
        }
        actions={
          <>
            {actions.map((a) => (
              <Button
                key={a.key}
                variant={a.tone === "danger" ? "danger" : a.tone === "success" ? "success" : "primary"}
                onClick={() => setAction(a)}
                className="rounded-full"
              >
                <Icon name={a.icon} className="size-4" /> {a.label}
              </Button>
            ))}
            {meta.can.update ? (
              <Link href={`/r/${meta.key}/${row.__key}/edit`}>
                <Button variant="outline" className="rounded-full">
                  <Pencil className="size-4" /> Redaktə et
                </Button>
              </Link>
            ) : null}
            {meta.can.delete && deleted && meta.soft_deletes ? (
              <Button variant="outline" onClick={() => restore.mutate()} loading={restore.isPending} className="rounded-full">
                <ArchiveRestore className="size-4" /> Bərpa et
              </Button>
            ) : null}
            {meta.can.delete && !deleted ? (
              <Button variant="ghost" size="icon" onClick={() => setConfirmDelete(true)} className="rounded-full text-ink-500 hover:bg-rose-50 hover:text-rose-600" title="Sil">
                <Trash2 className="size-4" />
              </Button>
            ) : null}
          </>
        }
      />

      {/* Summary */}
      <div className="card mb-5 flex flex-wrap items-center gap-5 p-5 animate-fade-up">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mediaHref(row.__media[image.column]) ?? ""} alt="" className="size-16 rounded-2xl object-cover ring-1 ring-ink-100" />
        ) : personLike ? (
          <Avatar name={row.__title} size={64} className="rounded-2xl ring-0" />
        ) : (
          <span className="flex size-16 items-center justify-center rounded-2xl bg-mint-100 text-mint-700 ring-1 ring-mint-200/60">
            <Icon name={meta.icon} className="size-7" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold text-ink-950">{row.__title}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {pills.map((f) => {
              const o = enumOption(f, row[f.column]);
              return (
                <Pill key={f.column} tone={o?.tone ?? "info"} dot>
                  <span className="opacity-70">{f.label}:</span> {o?.label ?? String(row[f.column])}
                </Pill>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {meta.relations.slice(0, 4).map((r) => {
            const count = row.__counts?.[`${r.resource}:${r.foreign_key}`];
            return (
              <button key={r.resource + r.foreign_key} onClick={() => setTab(`${r.resource}:${r.foreign_key}`)} className="rounded-2xl bg-ink-50 px-4 py-2.5 text-left ring-1 ring-ink-100 transition hover:bg-mint-50 hover:ring-mint-200">
                <p className="text-lg leading-none font-bold text-ink-950 tabular-nums">{count ?? "—"}</p>
                <p className="mt-1 text-[11px] font-semibold text-ink-500">{r.label}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tabs */}
      {tabs.length > 1 ? (
        <div className="mb-5 flex gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-card ring-1 ring-ink-100 [scrollbar-width:none]">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors",
                tab === t.key ? "bg-deep-800 text-white" : "text-ink-600 hover:bg-ink-50 hover:text-ink-900",
              )}
            >
              {t.label}
              {t.count !== null && t.count !== undefined ? (
                <span className={cn("rounded-full px-1.5 text-[11px] tabular-nums", tab === t.key ? "bg-white/15" : "bg-ink-100 text-ink-500")}>{t.count}</span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}

      {activePanel ? (
        <RecordPanel resource={meta.key} panel={activePanel} row={row} />
      ) : activeRelation ? (
        <RelationTab relation={activeRelation} row={row} parent={meta.key} />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
          <div className="card p-6">
            <h2 className="mb-5 text-[15px] font-bold text-ink-950">Məlumat</h2>
            <FieldGrid fields={declared} row={row} />
            {meta.missing.length ? (
              <p className="mt-6 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-xs text-amber-800 ring-1 ring-amber-100">
                <Info className="mt-px size-4 shrink-0" />
                Bu sütunlar canlı bazada yoxdur və göstərilmir: {meta.missing.join(", ")}
              </p>
            ) : null}
          </div>
          <div className="flex flex-col gap-5">
            <div className="card p-6">
              <h2 className="mb-4 text-[15px] font-bold text-ink-950">Sistem</h2>
              <FieldGrid fields={system} row={row} single />
            </div>
            {auto.length ? <OtherColumns fields={auto} row={row} /> : null}
          </div>
        </div>
      )}

      <ActionDialog resource={meta.key} action={action} row={row} open={!!action} onOpenChange={(v) => !v && setAction(null)} />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`${meta.singular} silinsin?`}
        description={meta.soft_deletes ? "Qeyd silinmiş kimi işarələnəcək, sonra bərpa etmək olar." : "Bu əməliyyat geri qaytarılmır."}
        icon={<Trash2 className="size-5" />}
        confirmLabel="Sil"
        loading={remove.isPending}
        onConfirm={() => remove.mutate()}
      />
    </>
  );
}

function FieldGrid({ fields, row, single }: { fields: Field[]; row: Row; single?: boolean }) {
  return (
    <dl className={cn("grid gap-x-8 gap-y-5", !single && "sm:grid-cols-2")}>
      {fields.map((f) => {
        const wide = !single && ["textarea", "json", "html", "locale_json"].includes(f.type);
        return (
          <div key={f.column} className={cn("min-w-0", wide && "sm:col-span-2")}>
            <dt className="mb-1.5 text-[11px] font-bold tracking-wider text-ink-400 uppercase">{f.label}</dt>
            <dd className="min-w-0 break-words">
              <DetailValue field={f} row={row} />
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function OtherColumns({ fields, row }: { fields: Field[]; row: Row }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card p-6">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between text-left">
        <span>
          <span className="block text-[15px] font-bold text-ink-950">Digər sütunlar</span>
          <span className="text-xs text-ink-400">{fields.length} sütun — olduğu kimi</span>
        </span>
        {open ? <ChevronDown className="size-4 text-ink-400" /> : <ChevronRight className="size-4 text-ink-400" />}
      </button>
      {open ? (
        <div className="mt-5">
          <FieldGrid fields={fields} row={row} single />
        </div>
      ) : null}
    </div>
  );
}

function RelationTab({ relation, row, parent }: { relation: ResourceMeta["relations"][number]; row: Row; parent: string }) {
  const meta = useMeta(relation.resource);
  const value = String(row[relation.local_key] ?? row.__key);
  const fixed = useMemo(() => ({ [relation.foreign_key]: value }), [relation.foreign_key, value]);

  if (meta.isLoading) return <div className="card p-6"><Skeleton className="h-40 w-full" /></div>;
  if (meta.isError) return <div className="card"><ErrorState error={meta.error} /></div>;

  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink-950">
          <Icon name={meta.data!.icon} className="size-4 text-mint-600" />
          {relation.label}
        </h2>
        <Link href={`/r/${relation.resource}?f.${relation.foreign_key}=${encodeURIComponent(value)}`} className="text-[13px] font-semibold text-mint-700 hover:underline">
          Tam siyahı →
        </Link>
      </div>
      <ResourceTable
        meta={meta.data!}
        fixed={fixed}
        embedded
        createHref={`/r/${relation.resource}/new?${relation.foreign_key}=${encodeURIComponent(value)}&return=${encodeURIComponent(`/r/${parent}/${row.__key}?tab=${relation.resource}:${relation.foreign_key}`)}`}
      />
    </div>
  );
}
