"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type { AdminUser, MenuArea, MenuItem, ResourceMeta } from "./types";

export function useMenu() {
  return useQuery({
    queryKey: ["menu"],
    queryFn: () => api.get<{ areas: MenuArea[] }>("menu"),
    staleTime: 60_000,
    refetchInterval: 120_000,
  });
}

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: () => api.get<{ user: AdminUser }>("auth/me").then((r) => r.user),
    staleTime: 5 * 60_000,
  });
}

export function useMeta(resource: string) {
  return useQuery({
    queryKey: ["meta", resource],
    queryFn: () => api.get<ResourceMeta>(`resources/${resource}/meta`),
    staleTime: 5 * 60_000,
  });
}

/** Every resource the menu knows, flat — for the palette and breadcrumbs. */
export function useMenuIndex() {
  const { data } = useMenu();
  const items: (MenuItem & { area: string; areaLabel: string; groupLabel: string })[] = [];
  for (const area of data?.areas ?? []) {
    for (const group of area.groups) {
      for (const item of group.items) {
        items.push({ ...item, area: area.key, areaLabel: area.label, groupLabel: group.label });
      }
    }
  }
  return items;
}
