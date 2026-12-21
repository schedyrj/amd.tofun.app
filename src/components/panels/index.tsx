"use client";

import type { Row } from "@/lib/types";
import { StaffSchedulePanel } from "./staff-schedule";

/** Record tabs that are screens of their own — `Definition::panels()` on the API names them. */
export function RecordPanel({ resource, panel, row }: { resource: string; panel: string; row: Row }) {
  if (resource === "staff" && panel === "schedule") return <StaffSchedulePanel staffId={String(row.__key)} />;
  return <p className="card p-6 text-sm text-ink-500">Bu bölmə hələ paneldə yoxdur.</p>;
}
