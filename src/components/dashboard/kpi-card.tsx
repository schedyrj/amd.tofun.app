import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/icon";

export function KpiCard({
  icon,
  label,
  value,
  change,
  hint,
  href,
  error,
  delay = 0,
}: {
  icon: string;
  label: string;
  value: React.ReactNode;
  change?: number | null;
  hint?: React.ReactNode;
  href?: string;
  error?: string;
  delay?: number;
}) {
  const body = (
    <div className="card group h-full p-6 transition-shadow animate-fade-up hover:shadow-[0_8px_30px_-8px_rgb(11_31_36/0.16)]" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-center gap-3.5">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-mint-100 text-mint-700 ring-1 ring-mint-200/60">
          <Icon name={icon} className="size-[22px]" />
        </span>
        <span className="text-[17px] font-bold text-ink-950">{label}</span>
      </div>
      <div className="mt-6 flex flex-wrap items-end gap-x-3 gap-y-2">
        <span className="text-[40px] leading-none font-extrabold tracking-tight text-ink-950 tabular-nums">{error ? "—" : value}</span>
        {!error && change !== undefined ? (
          <span className="mb-1 flex items-center gap-1.5 text-[13px] text-ink-500">
            {change !== null ? (
              <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", change >= 0 ? "bg-lime-300 text-ink-950" : "bg-rose-100 text-rose-700")}>
                {change >= 0 ? "+" : ""}
                {change}%
              </span>
            ) : null}
            ötən aydan
          </span>
        ) : null}
      </div>
      <p className="mt-3 text-[13px] text-ink-500">{error ? <span className="text-rose-600">{error}</span> : hint}</p>
    </div>
  );
  return href ? <Link href={href} className="focus-ring block rounded-2xl">{body}</Link> : body;
}
