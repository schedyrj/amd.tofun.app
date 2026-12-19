import { AlertTriangle, Inbox, Loader2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { ApiError } from "@/lib/api";

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("relative overflow-hidden rounded-lg bg-ink-100", className)}><div className="absolute inset-0 -translate-x-full animate-[shimmer_1.4s_infinite] bg-gradient-to-r from-transparent via-white/60 to-transparent" /></div>;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-5 animate-spin text-mint-500", className)} />;
}

export function EmptyState({ title, hint, icon, action }: { title: string; hint?: string; icon?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-mint-50 text-mint-600">{icon ?? <Inbox className="size-6" />}</div>
      <div>
        <p className="font-semibold text-ink-900">{title}</p>
        {hint ? <p className="mt-1 max-w-sm text-sm text-ink-500">{hint}</p> : null}
      </div>
      {action}
    </div>
  );
}

/**
 * A failure is never drawn as an empty list: "nothing found" and "could not
 * load" must look different, or a broken screen passes for a quiet one.
 */
export function ErrorState({ error, onRetry, compact }: { error: unknown; onRetry?: () => void; compact?: boolean }) {
  const message = error instanceof ApiError ? error.message : "Gözlənilməz xəta baş verdi.";
  const code = error instanceof ApiError ? error.code : null;
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 text-center", compact ? "px-4 py-8" : "px-6 py-16")}>
      <div className="flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
        <AlertTriangle className="size-6" />
      </div>
      <div>
        <p className="font-semibold text-ink-900">Yüklənmədi</p>
        <p className="mt-1 max-w-md text-sm text-ink-500">{message}</p>
        {code ? <p className="mt-1 font-mono text-[11px] text-ink-400">{code}</p> : null}
      </div>
      {onRetry ? (
        <button onClick={onRetry} className="focus-ring rounded-lg px-3 py-1.5 text-sm font-semibold text-mint-700 hover:bg-mint-50">
          Yenidən yoxla
        </button>
      ) : null}
    </div>
  );
}
