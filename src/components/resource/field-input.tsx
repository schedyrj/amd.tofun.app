"use client";

import { useState } from "react";
import { mediaHref } from "@/lib/api";
import { cn } from "@/lib/cn";
import { minutesToTime, timeToMinutes, toDate } from "@/lib/format";
import type { Field } from "@/lib/types";
import { FieldShell, Input, Select, Switch, Textarea } from "@/components/ui/controls";
import { BelongsToSelect } from "./belongs-to-select";

const LOCALE_LABEL: Record<string, string> = { az: "AZ", en: "EN", ru: "RU", tr: "TR" };

/** `2026-12-18 09:00:00+00` → the value a datetime-local input understands. */
function toLocalInput(value: unknown, withTime: boolean): string {
  if (typeof value !== "string" || !value) return "";
  if (/\d{2}:\d{2}(:\d{2}(\.\d+)?)?([+-]\d{2}(:?\d{2})?|Z)$/.test(value.trim())) {
    const d = toDate(value);
    if (!Number.isNaN(d.getTime())) {
      const f = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Baku", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
      return withTime ? f.replace(" ", "T") : f.slice(0, 10);
    }
  }
  return withTime ? value.slice(0, 16).replace(" ", "T") : value.slice(0, 10);
}

export function FieldInput({
  field,
  value,
  onChange,
  error,
  locked,
}: {
  field: Field;
  value: unknown;
  onChange: (value: unknown) => void;
  error?: string;
  locked?: boolean;
}) {
  const id = `f-${field.column}`;
  const disabled = locked || field.readonly;
  const shell = (control: React.ReactNode) => (
    <FieldShell label={field.label} required={field.required} help={field.help} error={error} htmlFor={id}>
      {control}
    </FieldShell>
  );

  switch (field.type) {
    case "boolean":
      return (
        <div className="flex items-start justify-between gap-4 rounded-2xl border border-ink-100 bg-ink-50/50 px-4 py-3">
          <div>
            <p className="text-[13px] font-semibold text-ink-800">{field.label}</p>
            {field.help ? <p className="mt-0.5 text-xs leading-relaxed text-ink-500">{field.help}</p> : null}
            {error ? <p className="mt-0.5 text-xs font-medium text-rose-600">{error}</p> : null}
          </div>
          <Switch checked={Boolean(value)} onChange={onChange} disabled={disabled} label={field.label} />
        </div>
      );

    case "enum": {
      const options = field.options ?? [];
      if (options.length <= 4 && options.every((o) => o.label.length < 34)) {
        return shell(
          <div className="flex flex-wrap gap-1.5 rounded-xl bg-ink-50 p-1">
            {options.map((o) => {
              const active = value !== null && value !== undefined && String(value) === String(o.value);
              return (
                <button
                  type="button"
                  key={String(o.value)}
                  disabled={disabled}
                  onClick={() => onChange(o.value)}
                  className={cn(
                    "flex-1 rounded-lg px-3 py-2 text-[13px] font-semibold transition-all disabled:opacity-60",
                    active ? "bg-white text-ink-950 shadow-sm ring-1 ring-ink-100" : "text-ink-500 hover:text-ink-900",
                  )}
                >
                  {o.label}
                </button>
              );
            })}
          </div>,
        );
      }
      return shell(
        <Select id={id} value={value === null || value === undefined ? "" : String(value)} disabled={disabled} invalid={!!error} onChange={(e) => {
          const raw = e.target.value;
          const option = options.find((o) => String(o.value) === raw);
          onChange(raw === "" ? null : option ? option.value : raw);
        }}>
          <option value="">—</option>
          {options.map((o) => (
            <option key={String(o.value)} value={String(o.value)}>
              {o.label}
            </option>
          ))}
        </Select>,
      );
    }

    case "belongsTo":
      return shell(
        <BelongsToSelect resource={field.resource ?? ""} value={value as string | number | null} onChange={onChange} disabled={disabled} invalid={!!error} allowClear={!field.required} />,
      );

    case "textarea":
      return shell(<Textarea id={id} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} disabled={disabled} invalid={!!error} rows={4} />);

    case "html":
      return shell(<Textarea id={id} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} disabled={disabled} invalid={!!error} rows={12} className="font-mono text-xs" />);

    case "number":
      return shell(<Input id={id} type="number" step="any" value={value === null || value === undefined ? "" : String(value)} onChange={(e) => onChange(e.target.value === "" ? null : e.target.value)} disabled={disabled} invalid={!!error} />);

    case "money":
      return shell(
        <div className="relative">
          <Input id={id} type="number" step="0.01" min="0" inputMode="decimal" value={value === null || value === undefined ? "" : String(value)} onChange={(e) => onChange(e.target.value === "" ? null : e.target.value)} disabled={disabled} invalid={!!error} className="pr-12 tabular-nums" />
          <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm font-semibold text-ink-400">AZN</span>
        </div>,
      );

    case "date":
      return shell(<Input id={id} type="date" value={toLocalInput(value, false)} onChange={(e) => onChange(e.target.value || null)} disabled={disabled} invalid={!!error} />);

    case "datetime":
      return shell(<Input id={id} type="datetime-local" value={toLocalInput(value, true)} onChange={(e) => onChange(e.target.value ? e.target.value.replace("T", " ") + ":00" : null)} disabled={disabled} invalid={!!error} />);

    case "time_minutes":
      return shell(<Input id={id} type="time" value={minutesToTime(value)} onChange={(e) => onChange(timeToMinutes(e.target.value))} disabled={disabled} invalid={!!error} />);

    case "password":
      return shell(<Input id={id} type="password" autoComplete="new-password" placeholder="••••••••" value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} disabled={disabled} invalid={!!error} />);

    case "locale_json":
      return <LocaleInput field={field} value={value} onChange={onChange} error={error} disabled={disabled} />;

    case "json":
      return <JsonInput field={field} value={value} onChange={onChange} error={error} disabled={disabled} />;

    case "image":
    case "file":
      return shell(
        <div className="flex items-center gap-3">
          {field.type === "image" && typeof value === "string" && value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mediaHref(value.startsWith("http") ? value : null) ?? undefined} alt="" className="size-10 rounded-xl bg-ink-100 object-cover ring-1 ring-ink-100" />
          ) : null}
          <Input id={id} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value || null)} disabled={disabled} invalid={!!error} placeholder="S3 açarı (məs. venues/logos/…)" className="font-mono text-xs" />
        </div>,
      );

    default:
      return shell(<Input id={id} value={(value as string) ?? ""} onChange={(e) => onChange(e.target.value)} disabled={disabled} invalid={!!error} />);
  }
}

function LocaleInput({ field, value, onChange, error, disabled }: { field: Field; value: unknown; onChange: (v: unknown) => void; error?: string; disabled?: boolean }) {
  const map = (value && typeof value === "object" ? value : {}) as Record<string, string>;
  const locales = field.locales ?? ["az", "en", "ru"];
  return (
    <FieldShell label={field.label} required={field.required} help={field.help} error={error}>
      <div className="flex flex-col gap-2 rounded-2xl border border-ink-100 bg-ink-50/50 p-2">
        {locales.map((locale) => (
          <div key={locale} className="flex items-center gap-2">
            <span className="w-9 shrink-0 rounded-lg bg-white py-2 text-center font-mono text-[11px] font-bold text-ink-500 ring-1 ring-ink-100">{LOCALE_LABEL[locale] ?? locale}</span>
            <Input value={typeof map[locale] === "string" ? map[locale] : ""} disabled={disabled} onChange={(e) => onChange({ ...map, [locale]: e.target.value })} />
          </div>
        ))}
      </div>
    </FieldShell>
  );
}

function JsonInput({ field, value, onChange, error, disabled }: { field: Field; value: unknown; onChange: (v: unknown) => void; error?: string; disabled?: boolean }) {
  const [text, setText] = useState(() => (value === null || value === undefined ? "" : JSON.stringify(value, null, 2)));
  const [invalid, setInvalid] = useState(false);
  return (
    <FieldShell label={field.label} required={field.required} help={invalid ? undefined : field.help} error={invalid ? "JSON düzgün deyil" : error}>
      <Textarea
        value={text}
        disabled={disabled}
        rows={8}
        invalid={invalid || !!error}
        className="font-mono text-xs"
        onChange={(e) => {
          setText(e.target.value);
          if (e.target.value.trim() === "") {
            setInvalid(false);
            onChange(null);
            return;
          }
          try {
            onChange(JSON.parse(e.target.value));
            setInvalid(false);
          } catch {
            setInvalid(true);
          }
        }}
      />
    </FieldShell>
  );
}
