"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { RecordForm } from "@/components/resource/record-form";

export default function EditRecordPage() {
  const { resource, id } = useParams<{ resource: string; id: string }>();
  return (
    <Suspense>
      <RecordForm resource={resource} id={decodeURIComponent(id)} />
    </Suspense>
  );
}
