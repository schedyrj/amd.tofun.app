"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useMenu } from "@/lib/hooks";
import { cn } from "@/lib/cn";
import { PageHeading } from "@/components/shell/panel-shell";
import { Icon } from "@/components/ui/icon";
import { Count } from "@/components/ui/pill";
import { ErrorState, Skeleton } from "@/components/ui/states";

export default function AreaPage() {
  const { area } = useParams<{ area: string }>();
  const menu = useMenu();
  const current = menu.data?.areas.find((a) => a.key === area);

  if (menu.isError) return <div className="card"><ErrorState error={menu.error} /></div>;

  return (
    <>
      <PageHeading
        eyebrow={<Link href="/" className="hover:text-ink-900">İdarə paneli</Link>}
        title={current?.label ?? <Skeleton className="h-8 w-48" />}
        subtitle={current ? `${current.groups.reduce((s, g) => s + g.items.length, 0)} bölmə` : undefined}
      />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {(current?.groups ?? []).map((group, gi) => (
          <section key={group.key} className="card p-5 animate-fade-up" style={{ animationDelay: `${gi * 40}ms` }}>
            <div className="mb-4 flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-mint-100 text-mint-700">
                <Icon name={group.icon} className="size-5" />
              </span>
              <h2 className="text-[17px] font-bold text-ink-950">{group.label}</h2>
            </div>
            <div className="flex flex-col gap-1">
              {group.items.map((item) =>
                item.available ? (
                  <Link key={item.key} href={`/r/${item.key}`} className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-mint-50">
                    <Icon name={item.icon} className="size-4 text-ink-400 group-hover:text-mint-600" />
                    <span className="flex-1 text-sm font-medium text-ink-800">{item.label}</span>
                    <Count value={item.badge} tone={item.badge_tone} />
                    <ArrowUpRight className="size-4 text-ink-300 opacity-0 transition group-hover:opacity-100" />
                  </Link>
                ) : (
                  <div key={item.key} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 opacity-50")} title="Cədvəl bu bazada yoxdur">
                    <Icon name={item.icon} className="size-4 text-ink-300" />
                    <span className="flex-1 text-sm text-ink-500">{item.label}</span>
                    <span className="text-[10px] font-semibold text-ink-400 uppercase">yoxdur</span>
                  </div>
                ),
              )}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
