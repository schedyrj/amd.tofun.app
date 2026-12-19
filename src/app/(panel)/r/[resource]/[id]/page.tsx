"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { RecordView } from "@/components/resource/record-view";

export default function RecordPage() {
  const { resource, id } = useParams<{ resource: string; id: string }>();
  return (
    <Suspense>
      <RecordView resource={resource} id={decodeURIComponent(id)} />
    </Suspense>
  );
}
