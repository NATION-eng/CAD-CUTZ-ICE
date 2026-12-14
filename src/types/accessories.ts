import type { FirestoreTimestampLike } from "./loyalty";
import {
  generateHourlySlots,
  getLocalDateString,
  normalizeSlotTime,
} from "../utils/schedule";

export { getLocalDateString };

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

export function getPickupSlotsForDate(dateStr: string): string[] {
  return generateHourlySlots(dateStr)
    .filter((slot) => !slot.isPast)
    .map((slot) => slot.label);
}

export function isHoldPastPickup(pickupDate: string, pickupTime: string): boolean {
  if (!pickupDate) return false;
  const normalized = normalizeSlotTime(pickupTime);
  const match = normalized.match(/^(\d{2}):(\d{2})$/);
  const hours = match ? parseInt(match[1], 10) : 22;
  const pickupDt = new Date(`${pickupDate}T${hours.toString().padStart(2, "0")}:00:00`);
  if (Number.isNaN(pickupDt.getTime())) return false;
  return Date.now() > pickupDt.getTime();
}
