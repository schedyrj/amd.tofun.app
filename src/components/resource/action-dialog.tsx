"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import type { ActionMeta, Row } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import { FieldInput } from "./field-input";

/**
 * A domain action on one row. The API decides whether it is still allowed
 * and answers in Azerbaijani; the dialog shows that answer as it is.
 */
export function ActionDialog({
  resource,
  action,
  row,
  open,
  onOpenChange,
}: {
  resource: string;
  action: ActionMeta | null;
  row: Row | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const qc = useQueryClient();
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!action) return;
    const initial: Record<string, unknown> = {};
    for (const f of action.fields) initial[f.column] = f.default ?? (f.type === "boolean" ? false : null);
    setValues(initial);
    setErrors({});
  }, [action, row]);

  const run = useMutation({
    mutationFn: () => api.send<Row>("POST", `resources/${resource}/${row?.__key}/actions/${action?.key}`, values),
    onSuccess: (res) => {
      toast.success(res.meta?.message ?? "Hazırdır.");
      qc.invalidateQueries({ queryKey: ["list"] });
      qc.invalidateQueries({ queryKey: ["record"] });
      qc.invalidateQueries({ queryKey: ["menu"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      onOpenChange(false);
    },
    onError: (e) => {
      if (e instanceof ApiError && Object.keys(e.fieldErrors).length) {
        setErrors(e.fieldErrors);
        return;
      }
      toast.error(e instanceof ApiError ? e.message : "Əməliyyat alınmadı.");
    },
  });

  if (!action || !row) return null;

  const tone = action.tone === "danger" ? "danger" : action.tone === "success" ? "success" : "primary";

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      icon={<Icon name={action.icon} className="size-5" />}
      title={action.label}
      description={
        <>
          <span className="font-semibold text-ink-700">{row.__title}</span>
          {action.confirm ? <span className="mt-2 block">{action.confirm}</span> : null}
        </>
      }
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            İmtina
          </Button>
          <Button variant={tone} loading={run.isPending} onClick={() => run.mutate()}>
            {action.label}
          </Button>
        </>
      }
    >
      {action.fields.length ? (
        <form
          className="flex flex-col gap-4 pb-4"
          onSubmit={(e) => {
            e.preventDefault();
            run.mutate();
          }}
        >
          {action.fields.map((field) => (
            <FieldInput key={field.column} field={field} value={values[field.column]} error={errors[field.column]} onChange={(v) => setValues((s) => ({ ...s, [field.column]: v }))} />
          ))}
        </form>
      ) : null}
    </Dialog>
  );
}
