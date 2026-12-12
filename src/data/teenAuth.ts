import { normalizePhone } from "../types/loyalty";

export type TeenAuthStatus = "pending" | "verified" | "completed";
export type TeenPaymentMethod = "salon" | "transfer";

export const STANDARD_HAIRCUTS = [
  "Low Fade",
  "Mid Fade",
  "High Skin Fade",
  "Taper Fade",
  "Drop Fade",
  "Buzz Cut",
  "Crew Cut",
  "Afro Fade",
  "Side Part",
  "Slick Back",
] as const;

export const CUSTOM_STYLE_OPTION = "Custom Style (Specify Below)";

const HAIRCUT_EXTRA_IDS = new Set(["barbing-texturising", "kids-cut"]);

/**
 * Returns true when the Step 2 selection includes a haircut package or barbing add-on,
 * so Teen Auth asks for a specific haircut style only when a cut is actually booked.
 */
export function bookingIncludesHaircut(
  selectedPackage: string,
  selectedExtraIds: string[]
): boolean {
  if (Boolean(selectedPackage)) return true;
  return selectedExtraIds.some((id) => HAIRCUT_EXTRA_IDS.has(id));
}

const AUTH_CHARSET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/**
 * Generates a single-use parent authorization code (CAD-AUTH-XXXX)
 * using unambiguous uppercase characters so parents and teens can share it easily.
 */
export function generateTeenAuthCode(): string {
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += AUTH_CHARSET.charAt(Math.floor(Math.random() * AUTH_CHARSET.length));
  }
  return `CAD-AUTH-${code}`;
}

export function buildTeenReceiptWhatsAppUrl(params: {
  adminWhatsapp: string;
  authCode: string;
  teenName: string;
  parentName: string;
  parentPhone: string;
  approvedStyle?: string;
  serviceLabel: string;
  price: number;
  date: string;
  time: string;
}): string {
  const styleLine = params.approvedStyle
    ? `💈 *Locked Haircut Style:* ${params.approvedStyle}\n`
    : "";
  const text =
    `🔐 *CAD CUTZ — Teen Auth Transfer Evidence*\n\n` +
    `🎫 *Auth Code:* ${params.authCode}\n` +
    `👦 *Teen Client:* ${params.teenName}\n` +
    `👤 *Parent:* ${params.parentName} (${params.parentPhone})\n` +
    styleLine +
    `✂️ *Authorized Service:* ${params.serviceLabel}\n` +
    `📅 *Slot:* ${params.date} @ ${params.time}\n` +
    `💰 *Amount Paid:* ₦${params.price.toLocaleString()}\n\n` +
    `_(Attaching bank transfer receipt screenshot below for verification)_`;
  return `https://wa.me/${params.adminWhatsapp}?text=${encodeURIComponent(text)}`;
}

export function buildParentContactWhatsAppUrl(
  rawPhone: string,
  message: string
): string | null {
  const intl = normalizePhone(rawPhone);
  if (!intl) return null;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}
