"use client";

import Link from "next/link";
import { Check, ExternalLink, FileText, Minus } from "lucide-react";
import { mediaHref } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime, formatMoney, formatNumber, minutesToTime } from "@/lib/format";
import type { Field, Row } from "@/lib/types";
import { Pill } from "@/components/ui/pill";

export function enumOption(field: Field, value: unknown) {
  return field.options?.find((o) => String(o.value) === String(value) || (typeof o.value === "boolean" && o.value === Boolean(value)));
}

function Empty() {
  return <span className="text-ink-300">—</span>;
}

function localizedText(value: unknown): string | null {
  if (!value || typeof value !== "object") return typeof value === "string" ? value : null;
  const map = value as Record<string, unknown>;
  const first = map.az ?? map.en ?? Object.values(map)[0];
  return Array.isArray(first) ? first.join(" · ") : first != null ? String(first) : null;
}

/** One value in a table cell — compact, one line. */
export function CellValue({ field, row }: { field: Field; row: Row }) {
  const value = row[field.column];

  if (field.type === "belongsTo") {
    const ref = row.__refs?.[field.column];
    if (value === null || value === undefined) return <Empty />;
    if (!ref) return <span className="font-mono text-xs text-ink-500">#{String(value)}</span>;
    return (
      <Link
        href={`/r/${ref.resource}/${ref.id}`}
        onClick={(e) => e.stopPropagation()}
        className="inline-flex max-w-[220px] items-center gap-1 truncate rounded-lg bg-ink-50 px-2 py-0.5 text-[13px] font-medium text-ink-900 ring-1 ring-ink-100 hover:bg-mint-50 hover:text-mint-700 hover:ring-mint-200"
        title={ref.title}
      >
        <span className="truncate">{ref.title}</span>
      </Link>
    );
  }

  if (value === null || value === undefined || value === "") return <Empty />;

  switch (field.type) {
    case "enum": {
      const option = enumOption(field, value);
      return <Pill tone={option?.tone ?? "info"}>{option?.label ?? String(value)}</Pill>;
    }
    case "boolean":
      return value ? (
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-mint-100 text-mint-700"><Check className="size-3.5" strokeWidth={3} /></span>
      ) : (
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-ink-100 text-ink-400"><Minus className="size-3.5" strokeWidth={3} /></span>
      );
    case "money":
      return <span className="font-semibold tabular-nums text-ink-950">{formatMoney(value)}</span>;
    case "number":
      return <span className="tabular-nums">{formatNumber(value, String(value).includes(".") ? 2 : 0)}</span>;
    case "datetime":
      return <span className="text-[13px] whitespace-nowrap tabular-nums text-ink-700">{formatDateTime(value)}</span>;
    case "date":
      return <span className="text-[13px] whitespace-nowrap tabular-nums text-ink-700">{formatDate(value)}</span>;
    case "time_minutes":
      return <span className="font-mono text-[13px]">{minutesToTime(value)}</span>;
    case "image": {
      const src = mediaHref(row.__media?.[field.column]);
      return src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-9 rounded-xl object-cover ring-1 ring-ink-100" loading="lazy" />
      ) : (
        <Empty />
      );
    }
    case "file": {
      const href = mediaHref(row.__media?.[field.column]);
      return href ? (
        <a href={href} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="inline-flex items-center gap-1 text-[13px] font-semibold text-mint-700 hover:underline">
          <FileText className="size-3.5" /> Aç
        </a>
      ) : (
        <Empty />
      );
    }
    case "locale_json":
      return <span className="block max-w-[260px] truncate">{localizedText(value) ?? <Empty />}</span>;
    case "json":
      return <span className="block max-w-[220px] truncate font-mono text-xs text-ink-500">{JSON.stringify(value)}</span>;
    case "password":
      return <span className="text-ink-400">••••••</span>;
    case "html":
      return <span className="block max-w-[260px] truncate text-ink-500">{String(value).replace(/<[^>]+>/g, " ")}</span>;
    default:
      return (
        <span className="block max-w-[320px] truncate" title={String(value)}>
          {String(value)}
        </span>
      );
  }
}

/** One value on a record page — complete, multi-line where it needs to be. */
export function DetailValue({ field, row }: { field: Field; row: Row }) {
  const value = row[field.column];

  if (field.type === "image") {
    const src = mediaHref(row.__media?.[field.column]);
    if (!src) return <Empty />;
    return (
      <a href={src} target="_blank" rel="noreferrer" className="group block w-fit">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="h-28 rounded-2xl object-cover ring-1 ring-ink-100 transition group-hover:ring-mint-300" />
      </a>
    );
  }

  if (field.type === "file") {
    const href = mediaHref(row.__media?.[field.column]);
    if (!href) return <Empty />;
    return (
      <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-mint-50 px-3 py-2 text-sm font-semibold text-mint-700 ring-1 ring-mint-100 hover:bg-mint-100">
        <FileText className="size-4" /> Faylı aç <ExternalLink className="size-3.5 opacity-60" />
      </a>
    );
  }

  if (value === null || value === undefined || value === "") return <Empty />;

  if (field.type === "locale_json" && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== null && v !== "");
    if (!entries.length) return <Empty />;
    return (
      <div className="flex flex-col gap-1.5">
        {entries.map(([locale, text]) => (
          <div key={locale} className="flex gap-2 text-sm">
            <span className="mt-0.5 rounded-md bg-ink-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-ink-500 uppercase">{locale}</span>
            <span className="text-ink-900">{Array.isArray(text) ? text.join(" · ") : String(text)}</span>
          </div>
        ))}
      </div>
    );
  }

  if (field.type === "json") {
    return (
      <pre className="max-h-72 overflow-auto rounded-xl bg-ink-950 p-3 font-mono text-[12px] leading-relaxed text-mint-100">
        {typeof value === "string" ? value : JSON.stringify(value, null, 2)}
      </pre>
    );
  }

  if (field.type === "html") {
    return <iframe title={field.label} sandbox="" srcDoc={String(value)} className="h-64 w-full rounded-xl bg-white ring-1 ring-ink-100" />;
  }

  if (field.type === "textarea" || (field.type === "text" && String(value).length > 80)) {
    return <p className="text-sm leading-relaxed whitespace-pre-wrap text-ink-900">{String(value)}</p>;
  }

  return <div className={cn("text-sm text-ink-900", field.type === "money" && "text-base")}><CellValue field={field} row={row} /></div>;
}
