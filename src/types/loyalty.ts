import type { Timestamp } from "firebase/firestore";

export const LOYALTY_QR_TOKEN =
  import.meta.env.VITE_LOYALTY_QR_TOKEN || "CADCUTZ_COUNTER_2026";

export const LOYALTY_TARGET_VISITS = 10;
export const VISIT_COOLDOWN_MS = 20 * 60 * 60 * 1000; // 20 hours

export type FirestoreTimestampLike =
  | Timestamp
  | { seconds: number; nanoseconds?: number }
  | number
  | null
  | undefined;

export interface LoyaltyClient {
  id: string;
  name: string;
  phone: string;
  email: string;
  visits: number;
  totalLifetimeVisits: number;
  freeCutsAvailable: number;
  voucherCode: string | null;
  lastVisitAt: FirestoreTimestampLike;
  lastReminderSentAt: FirestoreTimestampLike;
  reminderCount: number;
  createdAt: FirestoreTimestampLike;
}

/**
 * Normalizes Nigerian & international phone numbers so 080..., 23480..., +23480...
 * map to the same Firestore document ID.
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("2340") && digits.length === 14) {
    return `234${digits.slice(4)}`;
  }
  if (digits.startsWith("0") && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  if (digits.length === 10 && /^[789]/.test(digits)) {
    return `234${digits}`;
  }
  return digits;
}

export function generateVoucherCode(): string {
  const rand = 1000 + Math.floor(Math.random() * 9000);
  return `CAD-FREE-${rand}`;
}

export function toMillis(ts: FirestoreTimestampLike): number | null {
  if (!ts) return null;
  if (typeof ts === "number") return ts;
  if (typeof (ts as Timestamp).toMillis === "function") {
    return (ts as Timestamp).toMillis();
  }
  if (typeof (ts as { seconds?: number }).seconds === "number") {
    return (ts as { seconds: number }).seconds * 1000;
  }
  return null;
}

export function getCooldownRemainingMs(lastVisitAt: FirestoreTimestampLike): number {
  const lastMs = toMillis(lastVisitAt);
  if (!lastMs) return 0;
  const elapsed = Date.now() - lastMs;
  return elapsed < VISIT_COOLDOWN_MS ? VISIT_COOLDOWN_MS - elapsed : 0;
}

export function formatCooldown(ms: number): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}

export function getDaysSinceVisit(lastVisitAt: FirestoreTimestampLike): number {
  const lastMs = toMillis(lastVisitAt);
  if (!lastMs) return 0;
  return Math.max(0, Math.floor((Date.now() - lastMs) / (24 * 60 * 60 * 1000)));
}

export function buildCounterQrUrl(origin?: string): string {
  const base =
    origin || (typeof window !== "undefined" ? window.location.origin : "https://cad-cutz-ice.vercel.app");
  return `${base}/loyalty?qr=${encodeURIComponent(LOYALTY_QR_TOKEN)}`;
}

export function extractQrToken(scannedText: string): string | null {
  const trimmed = scannedText.trim();
  if (!trimmed) return null;
  if (trimmed === LOYALTY_QR_TOKEN) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const token = parsed.searchParams.get("qr");
    return token ? token.trim() : null;
  } catch {
    return null;
  }
}
