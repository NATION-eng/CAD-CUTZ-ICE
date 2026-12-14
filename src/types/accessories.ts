import type { FirestoreTimestampLike } from "./loyalty";

export const HOLD_BANK_DETAILS = {
  bankName: "Sterling Bank",
  accountName: "Cad-cut & Ice Enterprise",
  accountNumber: "0151148009",
};

export type HoldStatus = "held" | "completed" | "released";

export interface HoldCartItem {
  accessoryId: number;
  name: string;
  category: string;
  quantity: number;
  unitPrice?: number | null;
}

export interface AccessoryHold {
  id: string;
  holdCode: string;
  customerName: string;
  phone: string;
  normalizedPhone: string;
  items: HoldCartItem[];
  totalQuantity: number;
  estimatedTotal: number | null;
  pickupDate: string;
  pickupTime: string;
  note: string;
  status: HoldStatus;
  createdAt: FirestoreTimestampLike;
  updatedAt?: FirestoreTimestampLike;
}

export function generateHoldCode(): string {
  const rand = 1000 + Math.floor(Math.random() * 9000);
  return `CAD-HOLD-${rand}`;
}

export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getPickupSlotsForDate(dateStr: string): string[] {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return [];
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return [];
  const day = d.getDay(); // 0=Sun .. 6=Sat
  const startHour = day === 6 ? 17 : 9;
  const endHour = day === 5 ? 17 : 22;

  const now = new Date();
  const isToday = dateStr === getLocalDateString(now);
  const slots: string[] = [];

  for (let h = startHour; h <= endHour; h++) {
    if (isToday && h <= now.getHours()) continue;
    const period = h >= 12 ? "PM" : "AM";
    const displayH = h % 12 === 0 ? 12 : h % 12;
    slots.push(`${displayH}:00 ${period}`);
  }
  return slots;
}

export function isHoldPastPickup(pickupDate: string, pickupTime: string): boolean {
  if (!pickupDate) return false;
  let hours = 22;
  const match = pickupTime.trim().toUpperCase().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/);
  if (match) {
    hours = parseInt(match[1], 10);
    const period = match[3];
    if (period === "PM" && hours < 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
  }
  const pickupDt = new Date(`${pickupDate}T${hours.toString().padStart(2, "0")}:00:00`);
  if (Number.isNaN(pickupDt.getTime())) return false;
  return Date.now() > pickupDt.getTime();
}
