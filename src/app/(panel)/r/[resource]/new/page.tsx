"use client";

import { useParams } from "next/navigation";
import { Suspense } from "react";
import { RecordForm } from "@/components/resource/record-form";

export default function NewRecordPage() {
  const { resource } = useParams<{ resource: string }>();
  return (
    <Suspense>
      <RecordForm resource={resource} />
    </Suspense>
  );
}
