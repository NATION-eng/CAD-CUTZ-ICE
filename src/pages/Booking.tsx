import React, { useState, useEffect, useMemo, useCallback } from "react";
import { db } from "../firebase";
import {
  collection,
  addDoc,
  serverTimestamp,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { useToast } from "../context/ToastContext";
import { soundEffects } from "../utils/soundEffects";
import { LuxuryIcon } from "../components/LuxuryIcon";
import "./Booking.css";

// ─── Constants ───────────────────────────────────────────────────────────────
const ADMIN_WHATSAPP = "2348116079309";

const PACKAGES = [
  {
    id: "regular",
    name: "Regular Cut",
    price: 3000,
    duration: 30,
    icon: "scissors",
    description: "Clean everyday shape-up with razor edge finish.",
    popular: false,
  },
  {
    id: "special",
    name: "Special Cut",
    price: 5000,
    duration: 45,
    icon: "sparkle",
    description: "Styled cut + precision lineup + detail work.",
    popular: true,
  },
  {
    id: "premium",
    name: "Premium Cut",
    price: 8000,
    duration: 60,
    icon: "crown",
    description: "Full luxury — fade, signature design & hot towel finish.",
    popular: false,
  },
] as const;

type PackageId = typeof PACKAGES[number]["id"];

// ─── Time-slot generator ──────────────────────────────────────────────────────
function generateSlots(dateStr: string): { label: string; value: string; isPast: boolean }[] {
  const dateObj = new Date(`${dateStr}T12:00:00`);
  const day = dateObj.getDay(); // 0=Sun … 6=Sat

  // Closed on Saturday (6)
  if (day === 6) return [];

  const now = new Date();
  const isToday = dateStr === now.toISOString().split("T")[0];
  const slots: { label: string; value: string; isPast: boolean }[] = [];

  // 9 am (9) to 9 pm (21) — last slot is 21:00, salon closes at 22:00
  for (let h = 9; h <= 21; h++) {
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

// ─── Component ───────────────────────────────────────────────────────────────
const Booking: React.FC = () => {
  const toast = useToast();

  // Step: 1=Time, 2=Package, 3=Details, 4=Confirmation
  const [step, setStep] = useState(1);
  const [selectedDate, setSelectedDate] = useState(() => {
    // Default to today (or tomorrow if Sunday 10 pm+)
    return new Date().toISOString().split("T")[0];
  });
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedPackage, setSelectedPackage] = useState<PackageId | "">("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    id: string;
    queuePosition: number;
    name: string;
    pkg: (typeof PACKAGES)[number];
    time: string;
    date: string;
  } | null>(null);

  // Booked slots for selected date (live)
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);

  useEffect(() => {
    if (!selectedDate) return;
    const q = query(
      collection(db, "queue"),
      where("date", "==", selectedDate),
      where("status", "in", ["waiting", "in-chair"])
    );
    const unsub = onSnapshot(q, (snap) => {
      setBookedSlots(snap.docs.map((d) => d.data().time as string));
    });
    return () => unsub();
  }, [selectedDate]);

  const slots = useMemo(() => generateSlots(selectedDate), [selectedDate]);
  const isSaturday = new Date(`${selectedDate}T12:00:00`).getDay() === 6;

  const pkg = PACKAGES.find((p) => p.id === selectedPackage);

  // Min date = today, no past booking
  const today = new Date().toISOString().split("T")[0];

  const handleSubmit = useCallback(async () => {
    if (!selectedTime || !selectedPackage || !name.trim() || !phone.trim()) return;
    setIsSubmitting(true);

    try {
      // Count how many are already in queue today
      const qRef = query(
        collection(db, "queue"),
        where("date", "==", selectedDate),
        where("status", "in", ["waiting", "in-chair"])
      );

      const snap = await new Promise<number>((resolve) => {
        const unsub = onSnapshot(qRef, (s) => {
          resolve(s.size);
          unsub();
        });
      });

      const queuePosition = snap + 1;
      const pkgObj = PACKAGES.find((p) => p.id === selectedPackage)!;

      const docRef = await addDoc(collection(db, "queue"), {
        customerName: name.trim(),
        phone: phone.trim(),
        package: pkgObj.name,
        packageId: selectedPackage,
        price: pkgObj.price,
        duration: pkgObj.duration,
        date: selectedDate,
        time: selectedTime,
        note: note.trim(),
        queuePosition,
        status: "waiting",
        createdAt: serverTimestamp(),
      });

      soundEffects.playSuccessChime();

      setConfirmedBooking({
        id: docRef.id,
        queuePosition,
        name: name.trim(),
        pkg: pkgObj,
        time: selectedTime,
        date: selectedDate,
      });

      // ── Notify admin via WhatsApp (opens in background tab) ──
      const adminMsg = encodeURIComponent(
        `🔔 *NEW QUEUE BOOKING*\n\n` +
        `👤 *Client:* ${name.trim()}\n` +
        `📱 *Phone:* ${phone.trim()}\n` +
        `✂️ *Package:* ${pkgObj.name} (₦${pkgObj.price.toLocaleString()})\n` +
        `📅 *Date:* ${selectedDate} @ ${selectedTime}\n` +
        `🔢 *Queue #:* ${queuePosition}\n` +
        `📝 *Note:* ${note.trim() || "None"}\n\n` +
        `Ref: #${docRef.id.substring(0, 6).toUpperCase()}`
      );
      window.open(`https://wa.me/${ADMIN_WHATSAPP}?text=${adminMsg}`, "_blank");

      // ── WhatsApp to client (opens so client can send themselves a copy) ──
      const cleanPhone = phone.trim().replace(/\D/g, "");
      const intlPhone = cleanPhone.startsWith("0")
        ? `234${cleanPhone.slice(1)}`
        : cleanPhone;
      const clientMsg = encodeURIComponent(
        `✅ *CAD CUTZ & ICE — Queue Confirmed!*\n\n` +
        `Hi ${name.trim()}! You've joined the queue.\n\n` +
        `✂️ Package: *${pkgObj.name}*\n` +
        `📅 Date: *${selectedDate}*\n` +
        `⏰ Time: *${selectedTime}*\n` +
        `🔢 Queue Position: *#${queuePosition}*\n` +
        `💰 Price: *₦${pkgObj.price.toLocaleString()}*\n\n` +
        `📍 CAD CUTZ & ICE, Egbelu-Ogbogoro Rd, Port Harcourt\n` +
        `Ref: #${docRef.id.substring(0, 6).toUpperCase()}`
      );
      setTimeout(() => {
        window.open(`https://wa.me/${intlPhone}?text=${clientMsg}`, "_blank");
      }, 1500);

    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to join queue. Try again.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedDate, selectedTime, selectedPackage, name, phone, note, toast]);

  // ── Confirmed Screen ────────────────────────────────────────────────────────
  if (confirmedBooking) {
    const { queuePosition, name: cName, pkg: cPkg, time: cTime, date: cDate, id } = confirmedBooking;
    return (
      <div className="bk-root">
        <div className="bk-confirmed">
          <div className="bk-confirmed-icon">✅</div>
          <h2 className="bk-confirmed-title">You're in the Queue!</h2>
          <p className="bk-confirmed-sub">
            WhatsApp confirmations are opening — check both your phone and the admin.
          </p>

          <div className="bk-ticket">
            <div className="bk-ticket-top">
              <span className="bk-ticket-ref">REF #{id.substring(0, 6).toUpperCase()}</span>
              <span className="bk-ticket-status">CONFIRMED</span>
            </div>
            <div className="bk-ticket-queue">#{queuePosition}</div>
            <div className="bk-ticket-queue-label">Your Queue Position</div>

            <div className="bk-ticket-grid">
              <div><span className="bk-tl">CLIENT</span><span className="bk-tv">{cName}</span></div>
              <div><span className="bk-tl">PACKAGE</span><span className="bk-tv gold">{cPkg.name}</span></div>
              <div><span className="bk-tl">DATE</span><span className="bk-tv">{cDate}</span></div>
              <div><span className="bk-tl">TIME</span><span className="bk-tv">{cTime}</span></div>
              <div><span className="bk-tl">PRICE</span><span className="bk-tv green">₦{cPkg.price.toLocaleString()}</span></div>
              <div><span className="bk-tl">DURATION</span><span className="bk-tv">{cPkg.duration} min</span></div>
            </div>
          </div>

          <button className="bk-btn-gold" onClick={() => { setStep(1); setSelectedTime(""); setSelectedPackage(""); setName(""); setPhone(""); setNote(""); setConfirmedBooking(null); }}>
            Book Another
          </button>
        </div>
      </div>
    );
  }

  // ── Booking Wizard ──────────────────────────────────────────────────────────
  return (
    <div className="bk-root">
      {/* Header */}
      <div className="bk-header">
        <span className="bk-eyebrow">JOIN THE QUEUE</span>
        <h1 className="bk-title">Book Your <span className="gold-text italic">Cut</span></h1>
        <p className="bk-subtitle">3 quick steps — name, package, done.</p>
      </div>

      {/* Progress Bar */}
      <div className="bk-progress">
        {["Time Slot", "Package", "Your Details"].map((label, i) => (
          <button
            key={label}
            type="button"
            className={`bk-progress-step ${step === i + 1 ? "active" : step > i + 1 ? "done" : ""}`}
            onClick={() => { if (step > i + 1) setStep(i + 1); }}
          >
            <div className="bk-step-num">{step > i + 1 ? "✓" : i + 1}</div>
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="bk-card">

        {/* ── STEP 1: Date + Time ───────────────────────────────────── */}
        {step === 1 && (
          <div className="bk-step">
            <h2 className="bk-step-title">Pick a Date & Time</h2>
            <p className="bk-step-sub">Open daily 9am–10pm · Closed Saturdays</p>

            <input
              type="date"
              className="bk-date-input"
              value={selectedDate}
              min={today}
              onChange={(e) => { setSelectedDate(e.target.value); setSelectedTime(""); }}
            />

            {isSaturday ? (
              <div className="bk-closed-notice">
                <span>🚫</span>
                <span>We are closed on Saturdays. Please pick another day.</span>
              </div>
            ) : slots.length === 0 ? (
              <div className="bk-closed-notice">No slots available for this date.</div>
            ) : (
              <div className="bk-slots-grid">
                {slots.map((slot) => {
                  const isBooked = bookedSlots.includes(slot.value);
                  const disabled = slot.isPast || isBooked;
                  return (
                    <button
                      key={slot.value}
                      type="button"
                      disabled={disabled}
                      className={`bk-slot ${selectedTime === slot.value ? "selected" : ""} ${disabled ? "disabled" : ""}`}
                      onClick={() => { if (!disabled) { setSelectedTime(slot.value); soundEffects.playSoftClick(); } }}
                    >
                      {slot.label}
                      {isBooked && <span className="bk-slot-tag">Booked</span>}
                      {slot.isPast && !isBooked && <span className="bk-slot-tag">Past</span>}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              className="bk-btn-gold"
              disabled={!selectedTime}
              onClick={() => { soundEffects.playSoftClick(); setStep(2); }}
            >
              NEXT: CHOOSE PACKAGE →
            </button>
          </div>
        )}

        {/* ── STEP 2: Package ───────────────────────────────────────── */}
        {step === 2 && (
          <div className="bk-step">
            <h2 className="bk-step-title">Choose Your Package</h2>
            <p className="bk-step-sub">Time slot: <strong style={{ color: "#c5a059" }}>{selectedDate} @ {selectedTime}</strong></p>

            <div className="bk-packages">
              {PACKAGES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`bk-package-card ${selectedPackage === p.id ? "selected" : ""}`}
                  onClick={() => { setSelectedPackage(p.id); soundEffects.playSoftClick(); }}
                >
                  {p.popular && <span className="bk-popular-badge">MOST POPULAR</span>}
                  <div className="bk-pkg-top">
                    <LuxuryIcon name={p.icon} size={28} color={selectedPackage === p.id ? "#000" : "#c5a059"} />
                    <div className="bk-pkg-info">
                      <span className="bk-pkg-name">{p.name}</span>
                      <span className="bk-pkg-desc">{p.description}</span>
                    </div>
                  </div>
                  <div className="bk-pkg-footer">
                    <span className="bk-pkg-price">₦{p.price.toLocaleString()}</span>
                    <span className="bk-pkg-dur">{p.duration} min</span>
                  </div>
                </button>
              ))}
            </div>

            <div className="bk-nav-row">
              <button className="bk-btn-outline" onClick={() => setStep(1)}>← BACK</button>
              <button
                className="bk-btn-gold"
                disabled={!selectedPackage}
                onClick={() => { soundEffects.playSoftClick(); setStep(3); }}
              >
                NEXT: YOUR DETAILS →
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 3: Details ───────────────────────────────────────── */}
        {step === 3 && (
          <div className="bk-step">
            <h2 className="bk-step-title">Your Details</h2>
            <p className="bk-step-sub">
              {selectedDate} @ {selectedTime} · <span style={{ color: "#c5a059" }}>{pkg?.name}</span>
            </p>

            <div className="bk-form">
              <div className="bk-field">
                <label className="bk-label">Full Name *</label>
                <input
                  className="bk-input"
                  type="text"
                  placeholder="e.g. Emmanuel Okafor"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </div>

              <div className="bk-field">
                <label className="bk-label">WhatsApp Phone Number *</label>
                <input
                  className="bk-input"
                  type="tel"
                  placeholder="e.g. 08012345678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                />
                <span className="bk-field-hint">Your confirmation will be sent to this number via WhatsApp</span>
              </div>

              <div className="bk-field">
                <label className="bk-label">Special Request <span style={{ color: "#666" }}>(optional)</span></label>
                <textarea
                  className="bk-input bk-textarea"
                  placeholder="Anything specific you'd like? (e.g. low fade, leave top long...)"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                />
              </div>
            </div>

            {/* Summary */}
            <div className="bk-summary">
              <div className="bk-summary-row"><span>Package</span><span>{pkg?.name}</span></div>
              <div className="bk-summary-row"><span>Date & Time</span><span>{selectedDate} @ {selectedTime}</span></div>
              <div className="bk-summary-row"><span>Duration</span><span>~{pkg?.duration} min</span></div>
              <div className="bk-summary-row bk-summary-total"><span>Total</span><span>₦{pkg?.price.toLocaleString()}</span></div>
            </div>

            <div className="bk-nav-row">
              <button className="bk-btn-outline" onClick={() => setStep(2)}>← BACK</button>
              <button
                className="bk-btn-gold"
                disabled={!name.trim() || !phone.trim() || isSubmitting}
                onClick={handleSubmit}
              >
                {isSubmitting ? (
                  <><span className="bk-spinner" /> JOINING QUEUE...</>
                ) : (
                  <>✂️ JOIN THE QUEUE</>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Booking;
