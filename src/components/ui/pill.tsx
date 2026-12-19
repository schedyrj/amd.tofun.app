import { cn } from "@/lib/cn";
import type { Tone } from "@/lib/types";

const tones: Record<Tone, string> = {
  success: "bg-lime-200 text-lime-600 ring-lime-300/60",
  warning: "bg-amber-100 text-amber-700 ring-amber-200/70",
  danger: "bg-rose-100 text-rose-700 ring-rose-200/70",
  info: "bg-mint-100 text-mint-700 ring-mint-200/70",
  neutral: "bg-ink-100 text-ink-700 ring-ink-200/70",
};

export function Pill({ tone = "neutral", children, className, dot }: { tone?: Tone; children: React.ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset", tones[tone], className)}>
      {dot ? <span className="size-1.5 rounded-full bg-current opacity-70" /> : null}
      {children}
    </span>
  );
}

export function Count({ value, tone = "warning" }: { value: number | null | undefined; tone?: "warning" | "danger" | "light" }) {
  if (!value) return null;
  return (
    <span
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums",
        tone === "danger" && "bg-rose-500 text-white",
        tone === "warning" && "bg-amber-400 text-amber-950",
        tone === "light" && "bg-lime-300 text-ink-950",
      )}
    >
      {value > 99 ? "99+" : value}
    </span>
  );
}
