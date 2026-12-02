import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../firebase";
import {
  formatCooldown,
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

const Loyalty: React.FC = () => {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const qrParam = searchParams.get("qr")?.trim() || "";
  const hasValidCheckInToken = qrParam === LOYALTY_QR_TOKEN;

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

  // Lookup / Registration inputs
  const [lookupPhone, setLookupPhone] = useState("");
  const [needsRegistration, setNeedsRegistration] = useState(false);
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");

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
          setNeedsRegistration(false);
        } else {
          setClient(null);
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

  const savePhoneLocally = (normPhone: string) => {
    try {
      localStorage.setItem(SAVED_PHONE_KEY, normPhone);
    } catch {
      // ignore storage errors
    }
    setActivePhoneId(normPhone);
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const norm = normalizePhone(lookupPhone);
    if (norm.length < 10) {
      toast.error("Please enter a valid WhatsApp / phone number.");
      return;
    }

    setLoadingProfile(true);
    try {
      const snap = await getDoc(doc(db, "loyalty_clients", norm));
      if (snap.exists()) {
        savePhoneLocally(norm);
        setNeedsRegistration(false);
      } else {
        setRegPhone(lookupPhone.trim());
        setNeedsRegistration(true);
        if (!hasValidCheckInToken) {
          toast.info("No loyalty card found for this number yet. Scan the counter QR in salon to join.");
        }
      }
    } catch (err) {
      console.error(err);
      toast.error("Could not look up your loyalty card. Please try again.");
    } finally {
      setLoadingProfile(false);
    }
  };

  const handleFirstTimeRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasValidCheckInToken) {
      toast.error("Please scan the physical counter QR code in salon to register your first visit.");
      return;
    }

    const trimmedName = regName.trim();
    const normPhone = normalizePhone(regPhone);
    const trimmedEmail = regEmail.trim();

    if (!trimmedName) {
      toast.error("Please enter your full name.");
      return;
    }
    if (normPhone.length < 10) {
      toast.error("Please enter a valid WhatsApp / phone number.");
      return;
    }

    setSubmitting(true);
    try {
      const clientRef = doc(db, "loyalty_clients", normPhone);
      const result = await runTransaction(db, async (tx) => {
        const snap = await tx.get(clientRef);
        if (!snap.exists()) {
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
          return { mode: "created" as const };
        }

        // If profile already existed, treat as returning check-in with cooldown check
        const existing = snap.data() as Omit<LoyaltyClient, "id">;
        const remaining = getCooldownRemainingMs(existing.lastVisitAt);
        if (remaining > 0) {
          return { mode: "cooldown" as const, remaining };
        }

        const nextVisits = existing.visits >= LOYALTY_TARGET_VISITS ? 1 : existing.visits + 1;
        const unlocked = nextVisits === LOYALTY_TARGET_VISITS;
        const newVoucher = unlocked ? generateVoucherCode() : existing.voucherCode || null;

        tx.update(clientRef, {
          visits: nextVisits,
          totalLifetimeVisits: (existing.totalLifetimeVisits || 0) + 1,
          freeCutsAvailable: (existing.freeCutsAvailable || 0) + (unlocked ? 1 : 0),
          voucherCode: newVoucher,
          lastVisitAt: serverTimestamp(),
        });
        return { mode: "updated" as const, unlocked, nextVisits };
      });

      savePhoneLocally(normPhone);
      setNeedsRegistration(false);

      if (result.mode === "cooldown") {
        toast.info(`Already checked in recently. Next scan available in ${formatCooldown(result.remaining)}.`);
      } else if (result.mode === "created") {
        soundEffects.playSuccessChime();
        toast.success("Welcome to CAD CUTZ Loyalty! Visit 1 of 10 recorded.", "Card Activated");
      } else {
        soundEffects.playSuccessChime();
        if (result.unlocked) {
          toast.success("10th cut reached! Your Free Haircut voucher is unlocked.", "Free Haircut Unlocked");
        } else {
          toast.success(`Visit ${result.nextVisits} of ${LOYALTY_TARGET_VISITS} recorded!`);
        }
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to record your visit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClaimVisit = async () => {
    if (!client || !hasValidCheckInToken) return;
    setSubmitting(true);
    try {
      const clientRef = doc(db, "loyalty_clients", client.id);
      const outcome = await runTransaction(db, async (tx) => {
        const snap = await tx.get(clientRef);
        if (!snap.exists()) throw new Error("Profile not found");
        const data = snap.data() as Omit<LoyaltyClient, "id">;
        const remaining = getCooldownRemainingMs(data.lastVisitAt);
        if (remaining > 0) {
          return { status: "cooldown" as const, remaining };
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
        return { status: "claimed" as const, nextVisits, unlocked };
      });

      if (outcome.status === "cooldown") {
        toast.info(`Already checked in recently. Next scan available in ${formatCooldown(outcome.remaining)}.`);
      } else {
        soundEffects.playSuccessChime();
        if (outcome.unlocked) {
          toast.success("Congratulations! Your 10th cut Free Haircut is unlocked.", "Free Cut Ready");
        } else {
          toast.success(`Visit ${outcome.nextVisits} of ${LOYALTY_TARGET_VISITS} logged!`);
        }
      }
    } catch (err) {
      console.error(err);
      toast.error("Could not claim visit. Please try again.");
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
    setActivePhoneId("");
    setClient(null);
    setLookupPhone("");
    setNeedsRegistration(false);
  };

  const cooldownMs = client ? getCooldownRemainingMs(client.lastVisitAt) : 0;
  const lastVisitMs = client ? toMillis(client.lastVisitAt) : null;

  return (
    <div style={{ minHeight: "100vh", background: "#050505", paddingTop: "clamp(88px, 12vw, 124px)", paddingBottom: "75px" }}>
      <div style={{ maxWidth: "680px", margin: "0 auto", padding: "0 18px" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "rgba(197, 160, 89, 0.1)",
              border: "1px solid rgba(197, 160, 89, 0.3)",
              padding: "6px 14px",
              borderRadius: "20px",
              fontSize: "0.72rem",
              color: "#c5a059",
              fontWeight: 800,
              letterSpacing: "1.5px",
              textTransform: "uppercase",
              marginBottom: "14px",
            }}
          >
            <LuxuryIcon name="crown" size={13} color="#c5a059" />
            CAD CUTZ Loyalty Club
          </div>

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
            10th Cut <span className="gold-text italic">Free</span>
          </h1>
          <p style={{ color: "#888", fontSize: "0.9rem", margin: 0, lineHeight: 1.6 }}>
            Scan the counter QR after each paid visit. Reach 10 visits to unlock a complimentary haircut.
          </p>
        </div>

        {/* Status Banner */}
        {hasValidCheckInToken ? (
          <div
            style={{
              background: "rgba(34, 197, 94, 0.1)",
              border: "1px solid rgba(34, 197, 94, 0.35)",
              borderRadius: "12px",
              padding: "12px 16px",
              color: "#4ade80",
              fontSize: "0.84rem",
              fontWeight: 600,
              textAlign: "center",
              marginBottom: "22px",
            }}
          >
            ✓ Counter QR verified — ready to log your visit
          </div>
        ) : (
          <div
            style={{
              background: "rgba(197, 160, 89, 0.08)",
              border: "1px solid rgba(197, 160, 89, 0.25)",
              borderRadius: "12px",
              padding: "12px 16px",
              color: "#ddd",
              fontSize: "0.82rem",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "10px",
              marginBottom: "22px",
            }}
          >
            <span>Viewing card status. Scan the counter QR in salon to add a visit.</span>
            <Link
              to="/scan"
              style={{
                background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                color: "#000",
                textDecoration: "none",
                padding: "7px 14px",
                borderRadius: "8px",
                fontWeight: 800,
                fontSize: "0.75rem",
              }}
            >
              Open Scanner
            </Link>
          </div>
        )}

        {/* Main Card */}
        {loadingProfile ? (
          <div style={{ textAlign: "center", padding: "50px 20px", color: "#888" }}>
            Loading your loyalty card...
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
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", marginBottom: "20px" }}>
              <div>
                <div style={{ fontSize: "0.72rem", color: "#c5a059", fontWeight: 700, letterSpacing: "1.2px", textTransform: "uppercase" }}>
                  Member Card
                </div>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.6rem", color: "#fff", margin: "4px 0 2px" }}>
                  {client.name}
                </h2>
                <div style={{ color: "#888", fontSize: "0.82rem" }}>
                  {client.phone} • {client.totalLifetimeVisits || client.visits} lifetime cuts
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "#c5a059", lineHeight: 1 }}>
                  {client.visits} / {LOYALTY_TARGET_VISITS}
                </div>
                <div style={{ fontSize: "0.72rem", color: "#777", marginTop: "4px" }}>
                  {lastVisitMs ? `Last visit: ${new Date(lastVisitMs).toLocaleDateString()}` : ""}
                </div>
              </div>
            </div>

            {/* Free Haircut Voucher Banner */}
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
                  Show this voucher code at the counter to redeem your complimentary haircut.
                </div>
              </div>
            )}

            {/* 10-Stamp Punch Grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(5, 1fr)",
                gap: "10px",
                marginBottom: "24px",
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

            {/* Claim Visit Action */}
            {hasValidCheckInToken && (
              <div style={{ marginBottom: "16px" }}>
                {cooldownMs > 0 ? (
                  <div
                    style={{
                      background: "#141414",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "10px",
                      padding: "13px 16px",
                      color: "#bbb",
                      fontSize: "0.84rem",
                      textAlign: "center",
                    }}
                  >
                    Visit already logged. Next check-in available in{" "}
                    <strong style={{ color: "#c5a059" }}>{formatCooldown(cooldownMs)}</strong>.
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleClaimVisit}
                    disabled={submitting}
                    style={{
                      width: "100%",
                      background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                      color: "#000",
                      border: "none",
                      padding: "14px 20px",
                      borderRadius: "12px",
                      fontWeight: 800,
                      fontSize: "0.95rem",
                      cursor: submitting ? "wait" : "pointer",
                      letterSpacing: "0.5px",
                    }}
                  >
                    {submitting ? "Logging Visit..." : "Claim Visit (+1)"}
                  </button>
                )}
              </div>
            )}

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
                Use a different phone number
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
            {!needsRegistration ? (
              <form onSubmit={handleLookup}>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.45rem", color: "#fff", margin: "0 0 8px" }}>
                  {hasValidCheckInToken ? "Enter Your Phone Number" : "Check My Loyalty Card"}
                </h2>
                <p style={{ color: "#888", fontSize: "0.86rem", margin: "0 0 18px", lineHeight: 1.55 }}>
                  {hasValidCheckInToken
                    ? "Returning member? Enter your WhatsApp/phone number to claim your visit, or register in seconds if it's your first time."
                    : "Enter the WhatsApp/phone number you registered with to check your cut count and free haircut vouchers."}
                </p>

                <label style={{ display: "block", fontSize: "0.78rem", color: "#c5a059", fontWeight: 700, marginBottom: "6px" }}>
                  WhatsApp / Phone Number *
                </label>
                <input
                  type="tel"
                  placeholder="e.g. 08012345678"
                  value={lookupPhone}
                  onChange={(e) => setLookupPhone(e.target.value)}
                  style={{ ...inputStyle, marginBottom: "16px" }}
                  required
                />

                <button
                  type="submit"
                  style={{
                    width: "100%",
                    background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                    color: "#000",
                    border: "none",
                    padding: "13px 20px",
                    borderRadius: "10px",
                    fontWeight: 800,
                    fontSize: "0.9rem",
                    cursor: "pointer",
                  }}
                >
                  Continue
                </button>
              </form>
            ) : (
              <form onSubmit={handleFirstTimeRegister}>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.45rem", color: "#fff", margin: "0 0 8px" }}>
                  Activate Your Loyalty Card
                </h2>
                <p style={{ color: "#888", fontSize: "0.86rem", margin: "0 0 18px", lineHeight: 1.55 }}>
                  First time here? Complete your profile below to claim Visit #1 toward your free 10th haircut.
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: "14px", marginBottom: "18px" }}>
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
                  disabled={submitting || !hasValidCheckInToken}
                  style={{
                    width: "100%",
                    background: hasValidCheckInToken
                      ? "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)"
                      : "#222",
                    color: hasValidCheckInToken ? "#000" : "#777",
                    border: "none",
                    padding: "13px 20px",
                    borderRadius: "10px",
                    fontWeight: 800,
                    fontSize: "0.9rem",
                    cursor: hasValidCheckInToken ? "pointer" : "not-allowed",
                    marginBottom: "12px",
                  }}
                >
                  {submitting
                    ? "Activating..."
                    : hasValidCheckInToken
                    ? "Join & Claim Visit #1"
                    : "Scan Counter QR in Salon to Join"}
                </button>

                <div style={{ textAlign: "center" }}>
                  <button
                    type="button"
                    onClick={() => setNeedsRegistration(false)}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#888",
                      fontSize: "0.8rem",
                      textDecoration: "underline",
                      cursor: "pointer",
                    }}
                  >
                    Back to phone lookup
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Loyalty;
