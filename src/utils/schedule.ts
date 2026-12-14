export interface DaySchedule {
  day: number; // 0=Sun … 6=Sat
  startHour: number;
  lastSlotHour: number;
  closingHour: number;
}

export interface HourlySlot {
  label: string;
  value: string;
  isPast: boolean;
}

export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function normalizeSlotTime(raw: unknown): string {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed) return "";

  const amPmMatch = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (amPmMatch) {
    let h = parseInt(amPmMatch[1], 10);
    const m = amPmMatch[2];
    const period = amPmMatch[3];
    if (period === "PM" && h < 12) h += 12;
    if (period === "AM" && h === 12) h = 0;
    return `${h.toString().padStart(2, "0")}:${m}`;
  }

  const hhmmMatch = trimmed.match(/^(\d{1,2}):(\d{2})/);
  if (hhmmMatch) {
    return `${hhmmMatch[1].padStart(2, "0")}:${hhmmMatch[2]}`;
  }

  return trimmed;
}

/**
 * Official salon operating hours shared across Queue Bookings and Accessory Pickups:
 * - Sun–Thu: 9:00 AM – 10:00 PM (hourly slots 09:00–21:00)
 * - Fri (5): 9:00 AM – 5:00 PM  (hourly slots 09:00–16:00 — nothing at or after 5:00 PM)
 * - Sat (6): 5:00 PM – 10:00 PM (hourly slots 17:00–21:00 — starts from 5:00 PM till 10:00 PM closing)
 */
export function getDaySchedule(dateStr: string): DaySchedule | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const dateObj = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(dateObj.getTime())) return null;

  const day = dateObj.getDay();
  const startHour = day === 6 ? 17 : 9;
  const lastSlotHour = day === 5 ? 16 : 21;
  const closingHour = day === 5 ? 17 : 22;

  return { day, startHour, lastSlotHour, closingHour };
}

export function isTimeAllowedForDate(dateStr: string, timeStr: string): boolean {
  const schedule = getDaySchedule(dateStr);
  if (!schedule) return false;

  const normalized = normalizeSlotTime(timeStr);
  const match = normalized.match(/^(\d{2}):(\d{2})$/);
  if (!match) return false;

  const hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  if (minute !== 0) return false;
  if (hour < schedule.startHour || hour > schedule.lastSlotHour) return false;

  const now = new Date();
  if (dateStr === getLocalDateString(now) && hour <= now.getHours()) {
    return false;
  }
  return true;
}

export function generateHourlySlots(dateStr: string): HourlySlot[] {
  const schedule = getDaySchedule(dateStr);
  if (!schedule) return [];

  const now = new Date();
  const isToday = dateStr === getLocalDateString(now);
  const slots: HourlySlot[] = [];

  for (let h = schedule.startHour; h <= schedule.lastSlotHour; h++) {
    const hStr = h.toString().padStart(2, "0");
    const value = `${hStr}:00`;
    const period = h >= 12 ? "PM" : "AM";
    const displayH = h % 12 === 0 ? 12 : h % 12;
    const label = `${displayH}:00 ${period}`;
    const isPast = isToday && h <= now.getHours();
    slots.push({ label, value, isPast });
  }

  return slots;
}
