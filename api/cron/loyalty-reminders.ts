/**
 * Vercel Serverless Cron Scaffold for Automated Loyalty WhatsApp Reminders.
 *
 * Phase 1 (Active): Admin Dashboard LOYALTY tab provides 1-click WhatsApp reminders.
 * Phase 2 (Automated): Set the following environment variables in Vercel and add a cron
 * schedule in vercel.json (e.g. "0 10 * * *") to run daily:
 *   - CRON_SECRET
 *   - WHATSAPP_CLOUD_TOKEN
 *   - WHATSAPP_PHONE_NUMBER_ID
 *   - WHATSAPP_TEMPLATE_NAME (optional, defaults to "cadcutz_loyalty_reminder")
 */

interface CronRequest {
  headers: Record<string, string | string[] | undefined>;
}

interface CronResponse {
  status: (code: number) => CronResponse;
  json: (body: unknown) => void;
}

export default async function handler(req: CronRequest, res: CronResponse) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers["authorization"];
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }

  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    return res.status(200).json({
      ok: true,
      mode: "scaffold",
      message:
        "WhatsApp Business Cloud API credentials are not configured yet. Use Admin Dashboard > LOYALTY for 1-click WhatsApp reminders.",
    });
  }

  // When credentials are configured, query Firestore REST API or firebase-admin for
  // loyalty_clients where lastVisitAt <= (now - thresholdDays) and dispatch template
  // messages via: https://graph.facebook.com/v20.0/${phoneNumberId}/messages
  return res.status(200).json({
    ok: true,
    mode: "ready",
    phoneNumberId,
    template: process.env.WHATSAPP_TEMPLATE_NAME || "cadcutz_loyalty_reminder",
  });
}
