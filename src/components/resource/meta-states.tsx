import { DatabaseZap } from "lucide-react";
import { Skeleton, EmptyState } from "@/components/ui/states";

export function MetaLoading() {
  return (
    <>
      <div className="mb-8">
        <Skeleton className="mb-3 h-4 w-48" />
        <Skeleton className="h-8 w-72" />
      </div>
      <div className="card p-5">
        <Skeleton className="mb-5 h-10 w-80" />
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="mb-3 h-10 w-full" />
        ))}
      </div>
    </>
  );
}

export function MissingTable({ label }: { label: string }) {
  return (
    <div className="card">
      <EmptyState
        icon={<DatabaseZap className="size-6" />}
        title={`${label} cədvəli bu bazada yoxdur`}
        hint="Miqrasiya tətbiq olunmayıb. tofun_business_backend-də `php artisan migrate:status` ilə yoxlayın."
      />
    </div>
  );
}
