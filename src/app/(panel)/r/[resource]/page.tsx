"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { useMeta } from "@/lib/hooks";
import { PageHeading } from "@/components/shell/panel-shell";
import { ResourceCrumbs } from "@/components/resource/breadcrumb";
import { ResourceTable } from "@/components/resource/resource-table";
import { MissingTable, MetaLoading } from "@/components/resource/meta-states";
import { ErrorState } from "@/components/ui/states";

export default function ResourceListPage() {
  const { resource } = useParams<{ resource: string }>();
  const meta = useMeta(resource);

  if (meta.isLoading) return <MetaLoading />;
  if (meta.isError) return <div className="card"><ErrorState error={meta.error} onRetry={() => meta.refetch()} /></div>;
  const m = meta.data!;

  return (
    <>
      <PageHeading eyebrow={<ResourceCrumbs resource={resource} />} title={m.label} subtitle={m.missing.length ? `Bazada olmayan sütunlar gizlədildi: ${m.missing.join(", ")}` : undefined} />
      {m.available ? (
        <Suspense>
          <ResourceTable meta={m} />
        </Suspense>
      ) : (
        <MissingTable label={m.label} />
      )}
    </>
  );
}
