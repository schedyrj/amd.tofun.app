"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarOff, CalendarX2, Clock, Copy, Info, Plane, Plus, Save, Store, Trash2 } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { FieldShell, Input, Select, Switch } from "@/components/ui/controls";
import { ErrorState, Skeleton } from "@/components/ui/states";

interface Day {
  weekday: number;
  is_working: boolean;
  start_minutes: number;
  end_minutes: number;
  follows_venue_hours?: boolean;
}
interface VenueDay {
  weekday: number;
  is_open: boolean;
  open_minutes: number;
  close_minutes: number;
}
interface Exception {
  id: number;
  date: string;
  is_working: boolean;
  start_minutes: number | null;
  end_minutes: number | null;
  reason: string | null;
}
interface Leave {
  id: number;
  starts_on: string;
  ends_on: string;
  days: number | null;
  reason: string | null;
  leave_type: string;
  start_minutes: number | null;
  end_minutes: number | null;
}
interface Schedule {
  staff_id: number;
  follows_venue_hours: boolean;
  week: Day[];
  venue_hours: VenueDay[];
  exceptions: Exception[];
  leave: Leave[];
  summary: string | null;
}

/** Monday first on screen; the wire stays 0 = Sunday … 6 = Saturday. */
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_NAMES: Record<number, string> = { 0: "Bazar", 1: "Bazar ertəsi", 2: "Çərşənbə axşamı", 3: "Çərşənbə", 4: "Cümə axşamı", 5: "Cümə", 6: "Şənbə" };
const LEAVE_TYPES: Record<string, string> = { vacation: "Məzuniyyət", sick: "Xəstəlik", training: "Təlim", unpaid: "Ödənişsiz", other: "Digər" };

const MESSAGES: Record<string, string> = {
  SCHEDULE_EMPTY: "Ən azı bir iş günü olmalıdır.",
  SHIFT_OUTSIDE_VENUE_HOURS: "Saatlar məkanın iş saatlarından kənara çıxır.",
  SCHEDULE_HAS_BOOKINGS: "Bu dəyişiklik rezerv olunmuş saatları silərdi — əvvəlcə həmin rezervləri köçürün və ya ləğv edin.",
  SCHEDULE_SPAN_INVALID: "Bitmə saatı başlamadan sonra olmalıdır.",
  SCHEDULE_SPAN_INCOMPLETE: "Həm başlama, həm bitmə saatını yazın.",
  SCHEDULE_SPAN_REQUIRED: "İş günü üçün saatları yazın.",
  SCHEDULE_UNAVAILABLE: "Cədvəl bu mühitdə mövcud deyil.",
  LEAVE_OVERLAPS: "Bu tarixlər mövcud məzuniyyətlə üst-üstə düşür.",
  LEAVE_RANGE_INVALID: "Tarix aralığı düzgün deyil.",
  LEAVE_WINDOW_INVALID: "Saat aralığı düzgün deyil.",
  LEAVE_WINDOW_MULTI_DAY: "Saatlı məzuniyyət yalnız bir gün üçün olur.",
  LEAVE_UNAVAILABLE: "Məzuniyyət bu mühitdə mövcud deyil.",
};

const toTime = (m: number | null | undefined) =>
  m == null ? "" : `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const span = (a: number | null, b: number | null) => (a == null || b == null ? "" : `${toTime(a)} – ${toTime(b)}`);
// Spelled out by hand: browsers' ICU often has no Azerbaijani month names.
const MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr"];
const WEEKDAYS_SHORT = ["B.", "B.e.", "Ç.a.", "Ç.", "C.a.", "C.", "Ş."];
const dateAz = (d: string) => {
  const [y, m, day] = d.split("-").map(Number);
  const wd = new Date(y, m - 1, day).getDay();
  return `${day} ${MONTHS[m - 1]} ${y}, ${WEEKDAYS_SHORT[wd]}`;
};

/** 24-hour, every 15 minutes — a native time input shows AM/PM on an English browser. */
const SLOTS = Array.from({ length: 96 }, (_, i) => i * 15).concat(1439);

function TimeSelect({ value, onChange, className }: { value: number | null; onChange: (m: number) => void; className?: string }) {
  const options = value != null && !SLOTS.includes(value) ? [...SLOTS, value].sort((a, b) => a - b) : SLOTS;
  return (
    <Select value={value ?? ""} onChange={(e) => onChange(Number(e.target.value))} className={cn("w-28 tabular-nums", className)}>
      {value == null ? <option value="">--:--</option> : null}
      {options.map((m) => (
        <option key={m} value={m}>{toTime(m)}</option>
      ))}
    </Select>
  );
}

function messageOf(e: unknown) {
  if (e instanceof ApiError) {
    const first = Object.values(e.fieldErrors)[0];
    return MESSAGES[e.code] ?? first ?? e.message;
  }
  return "Alınmadı.";
}

export function StaffSchedulePanel({ staffId }: { staffId: string }) {
  const key = ["staff-schedule", staffId];
  const qc = useQueryClient();
  const query = useQuery({ queryKey: key, queryFn: () => api.get<Schedule>(`staff/${staffId}/schedule`) });
  const refresh = (data?: Schedule) => (data ? qc.setQueryData(key, data) : qc.invalidateQueries({ queryKey: key }));

  if (query.isLoading) return <Skeleton className="h-96 w-full rounded-[22px]" />;
  if (query.error || !query.data) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

  const s = query.data;
  return (
    <div className="grid gap-5 xl:grid-cols-[1fr_400px]">
      <WeekEditor schedule={s} staffId={staffId} onSaved={refresh} />
      <div className="flex flex-col gap-5">
        <Exceptions schedule={s} staffId={staffId} onChange={() => refresh()} />
        <LeaveCard schedule={s} staffId={staffId} onChange={() => refresh()} />
      </div>
    </div>
  );
}

function WeekEditor({ schedule, staffId, onSaved }: { schedule: Schedule; staffId: string; onSaved: (s: Schedule) => void }) {
  const venue = useMemo(() => Object.fromEntries(schedule.venue_hours.map((d) => [d.weekday, d])), [schedule.venue_hours]);
  const initial = useMemo(() => Object.fromEntries(schedule.week.map((d) => [d.weekday, d])) as Record<number, Day>, [schedule.week]);
  const [week, setWeek] = useState<Record<number, Day>>(initial);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => setWeek(initial), [initial]);

  const dirty = ORDER.some((w) => {
    const a = week[w], b = initial[w];
    return a.is_working !== b.is_working || (a.is_working && (a.start_minutes !== b.start_minutes || a.end_minutes !== b.end_minutes));
  });

  const set = (w: number, patch: Partial<Day>) => setWeek((s) => ({ ...s, [w]: { ...s[w], ...patch } }));

  const save = useMutation({
    mutationFn: () =>
      api.send<Schedule>("PUT", `staff/${staffId}/schedule`, {
        days: ORDER.map((w) => ({
          weekday: w,
          is_working: week[w].is_working,
          // The business API's rule is `integer` even on a day off, so a closed day sends 0s, not nulls.
          start_minutes: week[w].is_working ? week[w].start_minutes : 0,
          end_minutes: week[w].is_working ? week[w].end_minutes : 0,
        })),
      }),
    onSuccess: (res) => {
      setProblem(null);
      toast.success("İş həftəsi yadda saxlandı.");
      onSaved(res.data);
    },
    onError: (e) => setProblem(messageOf(e)),
  });

  const copyVenue = () =>
    setWeek(Object.fromEntries(ORDER.map((w) => [w, { weekday: w, is_working: !!venue[w]?.is_open, start_minutes: venue[w]?.open_minutes ?? 540, end_minutes: venue[w]?.close_minutes ?? 1080 }])));

  const copyFirst = () => {
    const first = ORDER.map((w) => week[w]).find((d) => d.is_working);
    if (!first) return;
    setWeek((s) => Object.fromEntries(ORDER.map((w) => [w, s[w].is_working ? { ...s[w], start_minutes: first.start_minutes, end_minutes: first.end_minutes } : s[w]])));
  };

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-100 px-6 py-5">
        <div>
          <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink-950">
            <Clock className="size-[18px] text-mint-600" /> Həftəlik iş saatları
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-500">{schedule.summary ?? "Hələ qurulmayıb"}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={copyVenue}>
            <Store className="size-4" /> Məkanın saatları
          </Button>
          <Button variant="outline" size="sm" onClick={copyFirst}>
            <Copy className="size-4" /> Birincini hamısına
          </Button>
        </div>
      </div>

      {schedule.follows_venue_hours ? (
        <div className="mx-6 mt-5 flex gap-3 rounded-2xl bg-mint-50 px-4 py-3 text-[13px] leading-relaxed text-ink-700 ring-1 ring-mint-100">
          <Info className="mt-0.5 size-4 shrink-0 text-mint-600" />
          Bu işçinin öz həftəsi hələ yoxdur — məkanın iş saatları ilə satılır. Yadda saxlayanda öz cədvəli yaranır.
        </div>
      ) : null}

      <div className="divide-y divide-ink-100 px-6 py-2">
        {ORDER.map((w) => {
          const d = week[w];
          const v = venue[w];
          const closed = !v?.is_open;
          return (
            <div key={w} className="flex flex-wrap items-center gap-4 py-3.5">
              <div className="flex w-48 items-center gap-3">
                <Switch checked={d.is_working} onChange={(on) => set(w, { is_working: on, ...(on && !d.start_minutes && !d.end_minutes ? { start_minutes: v?.open_minutes ?? 540, end_minutes: v?.close_minutes ?? 1080 } : {}) })} disabled={closed && !d.is_working} label={DAY_NAMES[w]} />
                <span className={cn("text-sm font-semibold", d.is_working ? "text-ink-950" : "text-ink-400")}>{DAY_NAMES[w]}</span>
              </div>
              {d.is_working ? (
                <div className="flex items-center gap-2">
                  <TimeSelect value={d.start_minutes} onChange={(m) => set(w, { start_minutes: m })} />
                  <span className="text-ink-400">–</span>
                  <TimeSelect value={d.end_minutes} onChange={(m) => set(w, { end_minutes: m })} />
                </div>
              ) : (
                <span className="text-sm text-ink-400">İşləmir</span>
              )}
              <span className="ml-auto text-xs text-ink-400">{closed ? "Məkan bağlıdır" : `Məkan: ${span(v.open_minutes, v.close_minutes)}`}</span>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 bg-ink-50/50 px-6 py-4">
        <p className={cn("text-[13px]", problem ? "font-medium text-rose-600" : "text-ink-500")}>
          {problem ?? "Yadda saxlayanda növbəti 90 günün rezerv saatları yenidən yaranır. Rezerv olunmuş saatlara toxunulmur."}
        </p>
        <div className="flex gap-2">
          {dirty ? (
            <Button variant="ghost" onClick={() => { setWeek(initial); setProblem(null); }}>
              Geri qaytar
            </Button>
          ) : null}
          <Button onClick={() => save.mutate()} loading={save.isPending} disabled={!dirty}>
            <Save className="size-4" /> Yadda saxla
          </Button>
        </div>
      </div>
    </div>
  );
}

function Exceptions({ schedule, staffId, onChange }: { schedule: Schedule; staffId: string; onChange: () => void }) {
  const [date, setDate] = useState("");
  const [working, setWorking] = useState(false);
  const [from, setFrom] = useState(600);
  const [to, setTo] = useState(1080);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  const add = useMutation({
    mutationFn: () =>
      api.send("POST", `staff/${staffId}/schedule/exceptions`, {
        date,
        is_working: working,
        start_minutes: working ? from : null,
        end_minutes: working ? to : null,
        reason: reason || null,
      }),
    onSuccess: () => {
      toast.success("Gün dəyişikliyi yadda saxlandı.");
      setDate("");
      setReason("");
      setProblem(null);
      onChange();
    },
    onError: (e) => setProblem(messageOf(e)),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.send("DELETE", `staff/${staffId}/schedule/exceptions/${id}`),
    onSuccess: () => { toast.success("Silindi."); onChange(); },
    onError: (e) => toast.error(messageOf(e)),
  });

  return (
    <div className="card p-6">
      <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink-950">
        <CalendarX2 className="size-[18px] text-mint-600" /> Bir günlük dəyişiklik
      </h2>
      <p className="mt-0.5 mb-4 text-[13px] text-ink-500">Konkret bir tarixdə başqa saatlar və ya istirahət günü.</p>

      <div className="flex flex-col gap-2">
        {schedule.exceptions.length === 0 ? <p className="text-[13px] text-ink-400">Yoxdur.</p> : null}
        {schedule.exceptions.map((x) => (
          <div key={x.id} className="flex items-center gap-3 rounded-2xl bg-ink-50 px-3.5 py-2.5 ring-1 ring-ink-100">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-900">{dateAz(x.date)}</p>
              <p className="truncate text-xs text-ink-500">
                {x.is_working ? span(x.start_minutes, x.end_minutes) || "Adi saatlar" : "İşləmir"}
                {x.reason ? ` · ${x.reason}` : ""}
              </p>
            </div>
            <button onClick={() => remove.mutate(x.id)} className="rounded-lg p-2 text-ink-400 hover:bg-rose-50 hover:text-rose-600" title="Sil">
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl border border-dashed border-ink-200 p-4">
        <FieldShell label="Tarix" htmlFor="ex-date">
          <Input id="ex-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </FieldShell>
        <label className="flex items-center gap-3 text-sm text-ink-700">
          <Switch checked={working} onChange={setWorking} label="İşləyir" /> {working ? "İşləyir, başqa saatlarla" : "İstirahət günü"}
        </label>
        {working ? (
          <div className="flex items-center gap-2">
            <TimeSelect value={from} onChange={setFrom} className="flex-1" />
            <span className="text-ink-400">–</span>
            <TimeSelect value={to} onChange={setTo} className="flex-1" />
          </div>
        ) : null}
        <Input placeholder="Səbəb (istəyə görə)" value={reason} onChange={(e) => setReason(e.target.value)} />
        {problem ? <p className="text-[13px] font-medium text-rose-600">{problem}</p> : null}
        <Button variant="dark" onClick={() => add.mutate()} loading={add.isPending} disabled={!date}>
          <Plus className="size-4" /> Əlavə et
        </Button>
      </div>
    </div>
  );
}

function LeaveCard({ schedule, staffId, onChange }: { schedule: Schedule; staffId: string; onChange: () => void }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [type, setType] = useState("vacation");
  const [reason, setReason] = useState("");
  const [partial, setPartial] = useState(false);
  const [hFrom, setHFrom] = useState(600);
  const [hTo, setHTo] = useState(780);
  const [problem, setProblem] = useState<string | null>(null);

  const add = useMutation({
    mutationFn: () =>
      api.send("POST", `staff/${staffId}/leave`, {
        starts_on: from,
        ends_on: partial ? from : to || from,
        leave_type: type,
        reason: reason || null,
        start_minutes: partial ? hFrom : null,
        end_minutes: partial ? hTo : null,
      }),
    onSuccess: () => {
      toast.success("Məzuniyyət yazıldı.");
      setFrom("");
      setTo("");
      setReason("");
      setProblem(null);
      onChange();
    },
    onError: (e) => setProblem(messageOf(e)),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.send("DELETE", `staff/${staffId}/leave/${id}`),
    onSuccess: () => { toast.success("Silindi."); onChange(); },
    onError: (e) => toast.error(messageOf(e)),
  });

  return (
    <div className="card p-6">
      <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink-950">
        <Plane className="size-[18px] text-mint-600" /> Məzuniyyət və icazə
      </h2>
      <p className="mt-0.5 mb-4 text-[13px] text-ink-500">Bu günlərin saatları müştəriyə satılmır.</p>

      <div className="flex flex-col gap-2">
        {schedule.leave.length === 0 ? <p className="text-[13px] text-ink-400">Qarşıda məzuniyyət yoxdur.</p> : null}
        {schedule.leave.map((l) => (
          <div key={l.id} className="flex items-center gap-3 rounded-2xl bg-ink-50 px-3.5 py-2.5 ring-1 ring-ink-100">
            <CalendarOff className="size-4 shrink-0 text-ink-400" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink-900">
                {l.starts_on === l.ends_on ? dateAz(l.starts_on) : `${dateAz(l.starts_on)} — ${dateAz(l.ends_on)}`}
              </p>
              <p className="truncate text-xs text-ink-500">
                {LEAVE_TYPES[l.leave_type] ?? l.leave_type}
                {l.start_minutes != null ? ` · ${span(l.start_minutes, l.end_minutes)}` : l.days ? ` · ${l.days} gün` : ""}
                {l.reason ? ` · ${l.reason}` : ""}
              </p>
            </div>
            <button onClick={() => remove.mutate(l.id)} className="rounded-lg p-2 text-ink-400 hover:bg-rose-50 hover:text-rose-600" title="Sil">
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="mt-4 grid gap-3 rounded-2xl border border-dashed border-ink-200 p-4">
        <div className="grid grid-cols-2 gap-2">
          <FieldShell label="Başlanğıc" htmlFor="lv-from">
            <Input id="lv-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </FieldShell>
          <FieldShell label="Son" htmlFor="lv-to">
            <Input id="lv-to" type="date" value={partial ? from : to} min={from || undefined} disabled={partial} onChange={(e) => setTo(e.target.value)} />
          </FieldShell>
        </div>
        <Select value={type} onChange={(e) => setType(e.target.value)}>
          {Object.entries(LEAVE_TYPES).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </Select>
        <label className="flex items-center gap-3 text-sm text-ink-700">
          <Switch checked={partial} onChange={setPartial} label="Bir neçə saat" /> Yalnız bir neçə saat
        </label>
        {partial ? (
          <div className="flex items-center gap-2">
            <TimeSelect value={hFrom} onChange={setHFrom} className="flex-1" />
            <span className="text-ink-400">–</span>
            <TimeSelect value={hTo} onChange={setHTo} className="flex-1" />
          </div>
        ) : null}
        <Input placeholder="Qeyd (istəyə görə)" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={244} />
        {problem ? <p className="text-[13px] font-medium text-rose-600">{problem}</p> : null}
        <Button variant="dark" onClick={() => add.mutate()} loading={add.isPending} disabled={!from}>
          <Plus className="size-4" /> Əlavə et
        </Button>
      </div>
    </div>
  );
}
