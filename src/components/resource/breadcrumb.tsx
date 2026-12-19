"use client";

import Link from "next/link";
import { useMenuIndex } from "@/lib/hooks";

const Sep = () => <span className="text-ink-300">/</span>;

export function ResourceCrumbs({ resource, tail }: { resource: string; tail?: React.ReactNode }) {
  const item = useMenuIndex().find((i) => i.key === resource);
  return (
    <>
      <Link href="/" className="hover:text-ink-900">İdarə paneli</Link>
      {item ? (
        <>
          <Sep />
          <Link href={`/area/${item.area}`} className="hover:text-ink-900">{item.areaLabel}</Link>
          {item.groupLabel !== item.areaLabel ? (
            <>
              <Sep />
              <span>{item.groupLabel}</span>
            </>
          ) : null}
        </>
      ) : null}
      {tail ? (
        <>
          <Sep />
          <span className="font-semibold text-ink-900">{tail}</span>
        </>
      ) : null}
    </>
  );
}
