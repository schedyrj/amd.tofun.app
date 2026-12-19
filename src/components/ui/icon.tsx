"use client";

import { icons, type LucideProps } from "lucide-react";

const toPascal = (name: string) =>
  name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");

/** Draws a lucide icon by its kebab name — the API names icons, not components. */
export function Icon({ name, ...props }: { name: string } & LucideProps) {
  const Component = icons[toPascal(name) as keyof typeof icons] ?? icons.Table;
  return <Component strokeWidth={1.75} {...props} />;
}
