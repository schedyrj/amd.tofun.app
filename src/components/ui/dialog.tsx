"use client";

import * as D from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  width = "max-w-lg",
  icon,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  width?: string;
  icon?: React.ReactNode;
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-ink-950/40 backdrop-blur-[2px] data-[state=open]:animate-[fade-up_.2s_ease-out]" />
        <D.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 flex max-h-[88vh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-3xl bg-white shadow-pop outline-none",
            width,
          )}
        >
          <div className="flex items-start gap-3 px-6 pt-6 pb-4">
            {icon ? <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-mint-50 text-mint-600">{icon}</div> : null}
            <div className="min-w-0 flex-1">
              <D.Title className="text-lg font-bold text-ink-950">{title}</D.Title>
              {description ? <D.Description className="mt-1 text-sm text-ink-500">{description}</D.Description> : <D.Description className="sr-only">{String(title)}</D.Description>}
            </div>
            <D.Close className="focus-ring -mt-1 -mr-2 rounded-lg p-2 text-ink-400 hover:bg-ink-100 hover:text-ink-700">
              <X className="size-4" />
            </D.Close>
          </div>
          {children ? <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-2">{children}</div> : null}
          {footer ? <div className="flex items-center justify-end gap-2 border-t border-ink-100 px-6 py-4">{footer}</div> : null}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
