import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  doc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import {
  generateVoucherCode,
  getCooldownRemainingMs,
  LOYALTY_QR_TOKEN,
  LOYALTY_TARGET_VISITS,
  type LoyaltyClient,
  normalizePhone,
  toMillis,
} from "../types/loyalty";
import { useToast } from "../context/ToastContext";
import { soundEffects } from "../utils/soundEffects";
import { LuxuryIcon } from "../components/LuxuryIcon";

const SAVED_PHONE_KEY = "cadcutz_loyalty_phone";

const inputStyle: React.CSSProperties = {
  background: "#080808",
  border: "1px solid rgba(197, 160, 89, 0.28)",
  color: "#fff",
  padding: "12px 14px",
  fontSize: "16px",
  fontFamily: "inherit",
  width: "100%",
  borderRadius: "10px",
  outline: "none",
};

function formatOrdinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

interface CheckInPopup {
  title: string;
  subtitle: string;
  badge: string;
  voucherCode?: string | null;
  isCooldown?: boolean;
}

const Loyalty: React.FC = () => {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const qrParam = searchParams.get("qr")?.trim() || "";
  const hasValidCheckInToken = qrParam === LOYALTY_QR_TOKEN;
  const hasInvalidToken = qrParam.length > 0 && !hasValidCheckInToken;

  const [activePhoneId, setActivePhoneId] = useState<string>(() => {
    try {
      return localStorage.getItem(SAVED_PHONE_KEY) || "";
    } catch {
      return "";
    }
  });

  const [client, setClient] = useState<LoyaltyClient | null>(null);
  const [loadingProfile, setLoadingProfile] = useState<boolean>(!!activePhoneId);
  const [submitting, setSubmitting] = useState(false);
  const [popup, setPopup] = useState<CheckInPopup | null>(null);

  // First-time / fallback form inputs
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");

  const autoScannedRef = useRef(false);

  const savePhoneLocally = (normPhone: string) => {
    try {
      localStorage.setItem(SAVED_PHONE_KEY, normPhone);
    } catch {
      // ignore storage errors
    }
    setActivePhoneId(normPhone);
  };

  // Live subscription to active profile
  useEffect(() => {
    if (!activePhoneId) {
      setClient(null);
      setLoadingProfile(false);
      return;
    }

    setLoadingProfile(true);
    const ref = doc(db, "loyalty_clients", activePhoneId);
    const unsub = onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          setClient({ id: snap.id, ...(snap.data() as Omit<LoyaltyClient, "id">) });
        } else {
          setClient(null);
          try {
            localStorage.removeItem(SAVED_PHONE_KEY);
          } catch {
            // ignore
          }
          setActivePhoneId("");
        }
        setLoadingProfile(false);
      },
      (err) => {
        console.error("Loyalty profile error:", err);
        setLoadingProfile(false);
      }
    );

    return () => unsub();
  }, [activePhoneId]);

  // Auto-detect returning client on valid QR scan & show milestone pop-up
  useEffect(() => {
    if (!hasValidCheckInToken || !activePhoneId || autoScannedRef.current) return;
    autoScannedRef.current = true;

    const processReturningScan = async () => {
      try {
        const clientRef = doc(db, "loyalty_clients", activePhoneId);
        const result = await runTransaction(db, async (tx) => {
          const snap = await tx.get(clientRef);
          if (!snap.exists()) return { status: "not_found" as const };

          const data = snap.data() as Omit<LoyaltyClient, "id">;
          const remaining = getCooldownRemainingMs(data.lastVisitAt);
          if (remaining > 0) {
            return {
              status: "cooldown" as const,
              name: data.name,
              visits: data.visits,
              remaining,
            };
          }

          const nextVisits = data.visits >= LOYALTY_TARGET_VISITS ? 1 : data.visits + 1;
          const unlocked = nextVisits === LOYALTY_TARGET_VISITS;
          const nextVoucher = unlocked ? generateVoucherCode() : data.voucherCode || null;

          tx.update(clientRef, {
            visits: nextVisits,
            totalLifetimeVisits: (data.totalLifetimeVisits || 0) + 1,
            freeCutsAvailable: (data.freeCutsAvailable || 0) + (unlocked ? 1 : 0),
            voucherCode: nextVoucher,
            lastVisitAt: serverTimestamp(),
          });

          return {
            status: "claimed" as const,
            name: data.name,
            nextVisits,
            unlocked,
            nextVoucher,
          };
        });

        if (result.status === "not_found") {
          try {
            localStorage.removeItem(SAVED_PHONE_KEY);
          } catch {
            // ignore
          }
          setActivePhoneId("");
          return;
        }

        if (result.status === "cooldown") {
          setPopup({
            badge: "ALREADY CHECKED IN",
            title: `This is your ${formatOrdinal(result.visits)} haircut`,
            subtitle: `Welcome back, ${result.name}! Your visit is already logged.`,
            isCooldown: true,
          });
          return;
        }

        soundEffects.playSuccessChime();
        setPopup({
          badge: result.unlocked ? "10TH CUT — FREE HAIRCUT UNLOCKED!" : "VISIT RECORDED",
          title: `This is your ${formatOrdinal(result.nextVisits)} haircut!`,
          subtitle: result.unlocked
            ? `Congratulations ${result.name}! Show your voucher code at the counter to redeem your free haircut.`
            : `Welcome back, ${result.name}! ${LOYALTY_TARGET_VISITS - result.nextVisits} more ${
                LOYALTY_TARGET_VISITS - result.nextVisits === 1 ? "visit" : "visits"
              } until your free haircut.`,
          voucherCode: result.unlocked ? result.nextVoucher : null,
        });
      } catch (err) {
        console.error("Auto check-in failed:", err);
        toast.error("Could not verify your check-in right now. Please try again.");
      }
    };

    processReturningScan();
  }, [hasValidCheckInToken, activePhoneId]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasValidCheckInToken) {
      toast.error("Please scan the CAD CUTZ counter QR code first.");
      return;
    }

    const trimmedName = regName.trim();
    const normPhone = normalizePhone(regPhone);
    const trimmedEmail = regEmail.trim();

    if (normPhone.length < 11 || normPhone.startsWith("0")) {
      toast.error("Please enter a valid 11-digit WhatsApp / phone number.");
      return;
    }

    setSubmitting(true);
    try {
      const clientRef = doc(db, "loyalty_clients", normPhone);
      const outcome = await runTransaction(db, async (tx) => {
        const snap = await tx.get(clientRef);
        if (!snap.exists()) {
          if (!trimmedName) {
            return { mode: "need_name" as const };
          }
          tx.set(clientRef, {
            name: trimmedName,
            phone: regPhone.trim(),
            email: trimmedEmail,
            visits: 1,
            totalLifetimeVisits: 1,
            freeCutsAvailable: 0,
            voucherCode: null,
            lastVisitAt: serverTimestamp(),
            lastReminderSentAt: null,
            reminderCount: 0,
            createdAt: serverTimestamp(),
          });
          return { mode: "created" as const, name: trimmedName };
        }

        const existing = snap.data() as Omit<LoyaltyClient, "id">;
        const remaining = getCooldownRemainingMs(existing.lastVisitAt);
        if (remaining > 0) {
          return {
            mode: "cooldown" as const,
            name: existing.name,
            visits: existing.visits,
            remaining,
          };
        }

        const nextVisits = existing.visits >= LOYALTY_TARGET_VISITS ? 1 : existing.visits + 1;
        const unlocked = nextVisits === LOYALTY_TARGET_VISITS;
        const nextVoucher = unlocked ? generateVoucherCode() : existing.voucherCode || null;

        tx.update(clientRef, {
          visits: nextVisits,
          totalLifetimeVisits: (existing.totalLifetimeVisits || 0) + 1,
          freeCutsAvailable: (existing.freeCutsAvailable || 0) + (unlocked ? 1 : 0),
          voucherCode: nextVoucher,
          lastVisitAt: serverTimestamp(),
        });

        return {
          mode: "updated" as const,
          name: existing.name,
          nextVisits,
          unlocked,
          nextVoucher,
        };
      });

      if (outcome.mode === "need_name") {
        toast.error("Please enter your full name to register.");
        setSubmitting(false);
        return;
      }

      autoScannedRef.current = true;
      savePhoneLocally(normPhone);

      if (outcome.mode === "created") {
        soundEffects.playSuccessChime();
        setPopup({
          badge: "CARD ACTIVATED",
          title: "This is your 1st haircut!",
          subtitle: `Welcome to CAD CUTZ, ${outcome.name}! 9 more visits until your free haircut.`,
        });
      } else if (outcome.mode === "cooldown") {
        setPopup({
          badge: "ALREADY CHECKED IN",
          title: `This is your ${formatOrdinal(outcome.visits)} haircut`,
          subtitle: `Welcome back, ${outcome.name}! Your visit is already logged.`,
          isCooldown: true,
        });
      } else {
        soundEffects.playSuccessChime();
        setPopup({
          badge: outcome.unlocked ? "10TH CUT — FREE HAIRCUT UNLOCKED!" : "VISIT RECORDED",
          title: `This is your ${formatOrdinal(outcome.nextVisits)} haircut!`,
          subtitle: outcome.unlocked
            ? `Congratulations ${outcome.name}! Show your voucher code at the counter to redeem your free haircut.`
            : `Welcome back, ${outcome.name}! ${LOYALTY_TARGET_VISITS - outcome.nextVisits} more ${
                LOYALTY_TARGET_VISITS - outcome.nextVisits === 1 ? "visit" : "visits"
              } until your free haircut.`,
          voucherCode: outcome.unlocked ? outcome.nextVoucher : null,
        });
      }
    } catch (err) {
      console.error(err);
      toast.error("Could not process check-in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSwitchAccount = () => {
    try {
      localStorage.removeItem(SAVED_PHONE_KEY);
    } catch {
      // ignore
    }
    autoScannedRef.current = false;
    setActivePhoneId("");
    setClient(null);
    setPopup(null);
  };

  const lastVisitMs = client ? toMillis(client.lastVisitAt) : null;

  return (
    <div style={{ minHeight: "100vh", background: "#050505", paddingTop: "clamp(88px, 12vw, 124px)", paddingBottom: "75px" }}>
      <div style={{ maxWidth: "660px", margin: "0 auto", padding: "0 18px" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <h1
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: "clamp(2rem, 5.5vw, 3rem)",
              fontWeight: 800,
              color: "#fff",
              margin: "0 0 8px",
              lineHeight: 1.12,
            }}
          >
            QR <span className="gold-text italic">Check-In</span>
          </h1>
          <p style={{ color: "#888", fontSize: "0.9rem", margin: 0, lineHeight: 1.6 }}>
            Every 10th haircut at CAD CUTZ is on us.
          </p>
        </div>

        {/* If opened without scanning the official QR code, direct user to /scan */}
        {!hasValidCheckInToken && !client ? (
          <div
            style={{
              background: "#0c0c0c",
              border: "1px solid rgba(197, 160, 89, 0.3)",
              borderRadius: "18px",
              padding: "32px 24px",
              textAlign: "center",
            }}
          >
            <div style={{ marginBottom: "14px" }}>
              <LuxuryIcon name="camera" size={40} color="#c5a059" />
            </div>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.5rem", color: "#fff", margin: "0 0 10px" }}>
              {hasInvalidToken ? "Invalid QR Code" : "Scan the Counter QR Code"}
            </h2>
            <p style={{ color: hasInvalidToken ? "#f87171" : "#888", fontSize: "0.88rem", lineHeight: 1.6, margin: "0 0 22px" }}>
              {hasInvalidToken
                ? "This QR code is not recognized. Only the official CAD CUTZ counter QR code is accepted."
                : "Use our QR Code scanner after your haircut to check in and track your visits toward your free 10th cut."}
            </p>
            <Link
              to="/scan"
              style={{
                display: "inline-block",
                background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                color: "#000",
                textDecoration: "none",
                padding: "13px 26px",
                borderRadius: "10px",
                fontWeight: 800,
                fontSize: "0.9rem",
              }}
            >
              Open QR Scanner
            </Link>
          </div>
        ) : loadingProfile ? (
          <div style={{ textAlign: "center", padding: "50px 20px", color: "#888" }}>
            Checking your profile...
          </div>
        ) : client ? (
          <div
            style={{
              background: "#0c0c0c",
              border: "1.5px solid rgba(197, 160, 89, 0.35)",
              borderRadius: "18px",
              padding: "clamp(20px, 4vw, 30px)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "20px" }}>
              <div style={{ flex: "1 1 0", minWidth: 0 }}>
                <div style={{ fontSize: "0.72rem", color: "#c5a059", fontWeight: 700, letterSpacing: "1.2px", textTransform: "uppercase" }}>
                  Visit Card
                </div>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(1.25rem, 4.5vw, 1.6rem)", color: "#fff", margin: "4px 0 2px", overflowWrap: "anywhere" }}>
                  {client.name}
                </h2>
                <div style={{ color: "#888", fontSize: "0.8rem" }}>
                  {client.phone} • {client.totalLifetimeVisits || client.visits} total cuts
                </div>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <div style={{ fontSize: "clamp(1.35rem, 5vw, 1.8rem)", fontWeight: 800, color: "#c5a059", lineHeight: 1, whiteSpace: "nowrap" }}>
                  {client.visits} / {LOYALTY_TARGET_VISITS}
                </div>
                <div style={{ fontSize: "0.7rem", color: "#777", marginTop: "4px", whiteSpace: "nowrap" }}>
                  {lastVisitMs ? `Last: ${new Date(lastVisitMs).toLocaleDateString()}` : ""}
                </div>
              </div>
            </div>

            {(client.freeCutsAvailable > 0 || client.voucherCode) && (
              <div
                style={{
                  background: "radial-gradient(circle at top right, rgba(197,160,89,0.22), #111 75%)",
                  border: "1.5px solid #c5a059",
                  borderRadius: "14px",
                  padding: "18px",
                  marginBottom: "22px",
                  textAlign: "center",
                }}
              >
                <div style={{ fontSize: "0.72rem", fontWeight: 800, color: "#c5a059", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "6px" }}>
                  Free Haircut Unlocked ({client.freeCutsAvailable} Available)
                </div>
                <div style={{ fontSize: "1.45rem", fontWeight: 900, color: "#fff", letterSpacing: "2px", marginBottom: "6px" }}>
                  {client.voucherCode || "CAD-FREE-READY"}
                </div>
                <div style={{ fontSize: "0.8rem", color: "#bbb" }}>
                  Show this code at the counter to redeem your free haircut.
                </div>
              </div>
            )}

            {/* 10-Stamp Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(5, 1fr)",
                gap: "10px",
                marginBottom: "22px",
              }}
            >
              {Array.from({ length: LOYALTY_TARGET_VISITS }, (_, idx) => {
                const stampNum = idx + 1;
                const filled = stampNum <= client.visits;
                const isGoal = stampNum === LOYALTY_TARGET_VISITS;
                return (
                  <div
                    key={stampNum}
                    style={{
                      aspectRatio: "1",
                      borderRadius: "12px",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "4px",
                      background: filled
                        ? "linear-gradient(135deg, rgba(197,160,89,0.28), rgba(197,160,89,0.08))"
                        : "#080808",
                      border: filled
                        ? "1.5px solid #c5a059"
                        : isGoal
                        ? "1.5px dashed rgba(197,160,89,0.45)"
                        : "1px solid rgba(255,255,255,0.08)",
                    }}
                  >
                    <LuxuryIcon
                      name={isGoal ? "crown" : "scissors"}
                      size={18}
                      color={filled ? "#c5a059" : isGoal ? "rgba(197,160,89,0.5)" : "#444"}
                    />
                    <span style={{ fontSize: "0.68rem", fontWeight: 700, color: filled ? "#fff" : "#666" }}>
                      {isGoal ? "FREE" : `#${stampNum}`}
                    </span>
                  </div>
                );
              })}
            </div>

            <div style={{ textAlign: "center" }}>
              <button
                type="button"
                onClick={handleSwitchAccount}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#888",
                  fontSize: "0.8rem",
                  textDecoration: "underline",
                  cursor: "pointer",
                }}
              >
                Not {client.name}? Use a different phone number
              </button>
            </div>
          </div>
        ) : (
          <div
            style={{
              background: "#0c0c0c",
              border: "1px solid rgba(197, 160, 89, 0.25)",
              borderRadius: "18px",
              padding: "clamp(20px, 4vw, 30px)",
            }}
          >
            <form onSubmit={handleFormSubmit}>
              <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.45rem", color: "#fff", margin: "0 0 8px" }}>
                First Time? Register Your Visit
              </h2>
              <p style={{ color: "#888", fontSize: "0.86rem", margin: "0 0 18px", lineHeight: 1.55 }}>
                Fill in your details below. If you&rsquo;ve scanned with this number before, we&rsquo;ll automatically detect your card and update your haircut count.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginBottom: "18px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", color: "#c5a059", fontWeight: 700, marginBottom: "6px" }}>
                    WhatsApp / Phone Number *
                  </label>
                  <input
                    type="tel"
                    placeholder="e.g. 08012345678"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", color: "#c5a059", fontWeight: 700, marginBottom: "6px" }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    placeholder="Your full name"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    style={inputStyle}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.78rem", color: "#888", fontWeight: 700, marginBottom: "6px" }}>
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    style={inputStyle}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{
                  width: "100%",
                  background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                  color: "#000",
                  border: "none",
                  padding: "13px 20px",
                  borderRadius: "10px",
                  fontWeight: 800,
                  fontSize: "0.92rem",
                  cursor: submitting ? "wait" : "pointer",
                }}
              >
                {submitting ? "Checking In..." : "Complete Check-In"}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Milestone Pop-Up Modal */}
      {popup && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.82)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "18px",
          }}
          onClick={() => setPopup(null)}
        >
          <div
            style={{
              background: "#0c0c0c",
              border: `1.5px solid ${popup.isCooldown ? "rgba(197, 160, 89, 0.45)" : "#c5a059"}`,
              borderRadius: "20px",
              maxWidth: "420px",
              maxHeight: "90vh",
              overflowY: "auto",
              width: "100%",
              padding: "28px 24px",
              textAlign: "center",
              boxShadow: "0 18px 50px rgba(0,0,0,0.75)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ marginBottom: "12px" }}>
              <LuxuryIcon name="crown" size={38} color="#c5a059" />
            </div>
            <div
              style={{
                fontSize: "0.7rem",
                fontWeight: 800,
                color: "#c5a059",
                letterSpacing: "1.6px",
                textTransform: "uppercase",
                marginBottom: "8px",
              }}
            >
              {popup.badge}
            </div>
            <h2
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: "1.75rem",
                color: "#fff",
                margin: "0 0 10px",
                lineHeight: 1.2,
              }}
            >
              {popup.title}
            </h2>
            <p style={{ color: "#bbb", fontSize: "0.9rem", lineHeight: 1.6, margin: "0 0 18px" }}>
              {popup.subtitle}
            </p>
            {popup.voucherCode && (
              <div
                style={{
                  background: "rgba(197, 160, 89, 0.14)",
                  border: "1px solid #c5a059",
                  borderRadius: "10px",
                  padding: "10px 14px",
                  fontSize: "1.2rem",
                  fontWeight: 900,
                  color: "#fff",
                  letterSpacing: "2px",
                  marginBottom: "18px",
                }}
              >
                {popup.voucherCode}
              </div>
            )}
            <button
              type="button"
              onClick={() => setPopup(null)}
              style={{
                width: "100%",
                background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                color: "#000",
                border: "none",
                padding: "12px 18px",
                borderRadius: "10px",
                fontWeight: 800,
                fontSize: "0.88rem",
                cursor: "pointer",
              }}
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Loyalty;
