import Link from "next/link";
import { useId } from "react";
import { cn } from "@/lib/cn";

/** The ToFun mark — concentric arcs in the panel's violet. */
export function LogoMark({ className }: { className?: string }) {
  // Unique per instance: a hidden copy (desktop rail on a phone) would otherwise
  // own the gradient and every other copy would draw without it.
  const id = `tf-g-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 40 40" className={cn("size-10", className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a28bfa" />
          <stop offset="1" stopColor="#5a3dd6" />
        </linearGradient>
      </defs>
      <path d="M8 22a12 12 0 0 1 24 0" fill="none" stroke={`url(#${id})`} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M13 23a7 7 0 0 1 14 0v5" fill="none" stroke={`url(#${id})`} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M20 23v10" fill="none" stroke={`url(#${id})`} strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="31" cy="31" r="3" fill="#ef4f6b" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="focus-ring flex items-center gap-2 rounded-xl" title="ToFun admin">
      <LogoMark />
    </Link>
  );
}
