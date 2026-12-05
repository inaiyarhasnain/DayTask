export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayIso(): string {
  return toIsoDate(new Date());
}

export function getTomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toIsoDate(d);
}

export function formatFriendlyDate(isoDate: string): string {
  const today = getTodayIso();
  const tomorrow = getTomorrowIso();
  if (isoDate === today) return 'Today';
  if (isoDate === tomorrow) return 'Tomorrow';

  const [y, m, d] = isoDate.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  return parsed.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function isOverdue(isoDate: string, completed: boolean, waitingList = false): boolean {
  if (completed || waitingList) return false;
  return isoDate < getTodayIso();
}

export interface WeekDay {
  iso: string;
  weekday: string;
  dayNum: number;
  monthShort: string;
  isToday: boolean;
}

export function getWeekDays(anchorIso: string): WeekDay[] {
  const [y, m, d] = anchorIso.split('-').map(Number);
  const anchor = new Date(y, m - 1, d);
  const dayOfWeek = anchor.getDay(); // 0=Sun, 1=Mon
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() + diffToMonday);

  const todayIso = getTodayIso();
  const days: WeekDay[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    const iso = toIsoDate(cur);
    days.push({
      iso,
      weekday: cur.toLocaleDateString(undefined, { weekday: 'short' }),
      dayNum: cur.getDate(),
      monthShort: cur.toLocaleDateString(undefined, { month: 'short' }),
      isToday: iso === todayIso,
    });
  }
  return days;
}

export function shiftDays(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + delta);
  return toIsoDate(date);
}

export function formatDuration(minutes?: number): string {
  if (!minutes || minutes <= 0) return '30m';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  return `${mins}m`;
}
