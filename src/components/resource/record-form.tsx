"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Info, Lock, Save } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { useMeta } from "@/lib/hooks";
import type { Field, ResourceMeta, Row } from "@/lib/types";
import { PageHeading } from "@/components/shell/panel-shell";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/states";
import { ResourceCrumbs } from "./breadcrumb";
import { FieldInput } from "./field-input";
import { MetaLoading } from "./meta-states";
import { StaffPhoneField } from "./staff-phone-field";

export function RecordForm({ resource, id }: { resource: string; id?: string }) {
  const meta = useMeta(resource);
  const record = useQuery({
    queryKey: ["record", resource, id],
    queryFn: () => api.get<Row>(`resources/${resource}/${id}`),
    enabled: !!id,
  });

  if (meta.isLoading || (id && record.isLoading)) return <MetaLoading />;
  if (meta.isError || record.isError) return <div className="card"><ErrorState error={meta.error ?? record.error} /></div>;

  return <FormScreen meta={meta.data!} row={record.data ?? null} />;
}

function FormScreen({ meta, row }: { meta: ResourceMeta; row: Row | null }) {
  const router = useRouter();
  const params = useSearchParams();
  const qc = useQueryClient();
  const editing = row !== null;
  // A domain "new" form has its own fields; editing still uses the table's.
  const creator = !editing ? (meta.create ?? null) : null;
  const source: Field[] = creator ? creator.fields : meta.fields;

  /** Prefill from the URL — a row created from another record's tab gets its key filled and locked. */
  const locked = useMemo(() => {
    const out: Record<string, string> = {};
    if (!editing) params.forEach((v, k) => k !== "return" && source.some((f) => f.column === k) && (out[k] = v));
    return out;
  }, [params, source, editing]);

  const fields: Field[] = source.filter((f) => !f.hidden_on_form && (!f.readonly || f.column in locked));
  const initial = useMemo(() => {
    const out: Record<string, unknown> = {};
    for (const f of fields) {
      if (f.column in locked) {
        const raw = locked[f.column];
        out[f.column] = f.type === "belongsTo" || f.type === "number" ? (/^\d+$/.test(raw) ? Number(raw) : raw) : raw;
      } else if (row) out[f.column] = f.type === "password" ? "" : row[f.column];
      else out[f.column] = f.default ?? (f.type === "boolean" ? false : null);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row, locked]);

  const [values, setValues] = useState<Record<string, unknown>>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  useEffect(() => setValues(initial), [initial]);

  const changed = useMemo(() => {
    const out: Record<string, unknown> = {};
    for (const f of fields) {
      if (f.type === "password" && !values[f.column]) continue;
      if (!editing || JSON.stringify(values[f.column]) !== JSON.stringify(initial[f.column])) out[f.column] = values[f.column];
    }
    return out;
  }, [values, initial, fields, editing]);

  const save = useMutation({
    mutationFn: () =>
      editing
        ? api.send<Row>("PUT", `resources/${meta.key}/${row!.__key}`, changed)
        : api.send<Row>("POST", `resources/${meta.key}`, changed),
    onSuccess: (res) => {
      toast.success(res.meta?.message ?? "Saxlanıldı.");
      qc.invalidateQueries({ queryKey: ["list", meta.key] });
      qc.invalidateQueries({ queryKey: ["record", meta.key] });
      qc.invalidateQueries({ queryKey: ["options", meta.key] });
      const back = params.get("return");
      // A new record with a screen of its own (a staff member's hours) opens on it.
      const firstPanel = !editing ? meta.panels?.[0]?.key : undefined;
      router.push(back && back.startsWith("/") ? back : `/r/${meta.key}/${res.data.__key}${firstPanel ? `?tab=panel:${firstPanel}` : ""}`);
    },
    onError: (e) => {
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length) {
        setErrors(e.fieldErrors);
        toast.error("Formda səhvlər var.");
        return;
      }
      // A domain refusal that names its field (ADMIN_PHONE_TAKEN, …) goes under that field too.
      if (e instanceof ApiError && typeof e.details?.field === "string" && fields.some((f) => f.column === e.details.field)) {
        setErrors({ [e.details.field as string]: e.message });
      }
      const detail = e instanceof ApiError && typeof e.details?.db === "string" ? ` (${String(e.details.db).split("\n")[0]})` : "";
      toast.error((e instanceof ApiError ? e.message : "Saxlanmadı.") + detail);
    },
  });

  const wide = (f: Field) => ["textarea", "json", "html", "locale_json", "boolean"].includes(f.type);
  const dirty = Object.keys(changed).length > 0;

  return (
    <>
      <PageHeading
        eyebrow={<ResourceCrumbs resource={meta.key} tail={<Link href={`/r/${meta.key}`} className="hover:text-ink-900">{meta.label}</Link>} />}
        title={editing ? row!.__title : `Yeni ${meta.singular.toLocaleLowerCase("az")}`}
        subtitle={editing ? `${meta.singular} #${row!.__key} — redaktə` : "Məcburi sahələr * ilə işarələnib"}
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setErrors({});
          save.mutate();
        }}
        className="card mx-auto max-w-4xl animate-fade-up"
      >
        {creator?.intro ? (
          <div className="mx-6 mt-6 flex gap-3 rounded-2xl bg-mint-50 px-4 py-3 text-[13px] leading-relaxed text-ink-700 ring-1 ring-mint-100 md:mx-8">
            <Info className="mt-0.5 size-4 shrink-0 text-mint-600" />
            {creator.intro}
          </div>
        ) : null}
        <div className="grid gap-5 p-6 sm:grid-cols-2 md:p-8">
          {fields.filter((f) => f.type !== "hidden").map((f) => f.type === "staff_phone" ? (
            <div key={f.column}>
              <StaffPhoneField
                field={f}
                venueId={values.venue_id}
                phone={values[f.column]}
                verificationId={values.phone_verification_id}
                error={errors[f.column] ?? errors.phone_verification_id}
                onPhone={(v) => setValues((s) => ({ ...s, [f.column]: v }))}
                onVerified={(id) => setValues((s) => ({ ...s, phone_verification_id: id }))}
              />
            </div>
          ) : (
            <div key={f.column} className={wide(f) ? "sm:col-span-2" : undefined}>
              <FieldInput field={f} value={values[f.column]} error={errors[f.column]} locked={f.column in locked} onChange={(v) => setValues((s) => ({ ...s, [f.column]: v }))} />
              {f.column in locked ? (
                <p className="mt-1 flex items-center gap-1 text-[11px] text-ink-400"><Lock className="size-3" /> əlaqəli qeyddən gəlir</p>
              ) : null}
            </div>
          ))}
          {fields.length === 0 ? <p className="text-sm text-ink-500">Bu bölmədə redaktə olunan sahə yoxdur.</p> : null}
        </div>
        <div className="sticky bottom-0 flex items-center justify-end gap-2 rounded-b-2xl border-t border-ink-100 bg-white/90 px-6 py-4 backdrop-blur md:px-8">
          <Button type="button" variant="ghost" onClick={() => router.back()}>
            İmtina
          </Button>
          <Button type="submit" loading={save.isPending} disabled={editing && !dirty}>
            <Save className="size-4" /> {editing ? "Saxla" : "Yarat"}
          </Button>
        </div>
      </form>
    </>
  );
}
