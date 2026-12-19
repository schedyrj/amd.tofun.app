export interface Kpi {
  total: number | string;
  current: number;
  previous: number | string;
  change: number | null;
  live?: number;
  today?: number;
  commission?: string;
  currency?: string;
}

export interface Dashboard {
  kpis: {
    customers: Kpi | null;
    venues: Kpi | null;
    appointments: Kpi | null;
    card_volume: (Omit<Kpi, "current"> & { total: string; commission: string; previous: string }) | null;
  };
  bookings_daily: { date: string; total: number; cancelled: number }[] | null;
  growth_monthly: { month: string; customers: number; venues: number; bookings: number }[] | null;
  status_breakdown: { status: number; key: string; total: number }[] | null;
  top_categories: { name: string; total: number }[] | null;
  top_venues: { id: number; name: string; total: number; completed: number }[] | null;
  upcoming:
    | {
        id: number;
        starts_at: string;
        status: number;
        venue_id: number | null;
        venue: string | null;
        customer: string | null;
        customer_photo: string | null;
        payment_method: string | null;
        total: string | null;
      }[]
    | null;
  queue: { key: string; label: string; resource: string; filter: Record<string, string>; count: number | null; tone: "warning" | "danger" }[];
  errors: Record<string, string>;
  generated_at: string;
}
