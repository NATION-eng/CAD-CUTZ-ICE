import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { db } from "../firebase";
import {
  collection,
  doc,
  serverTimestamp,
  onSnapshot,
  query,
  where,
  runTransaction,
  getDocs,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { useToast } from "../context/ToastContext";
import { useModal } from "../context/ModalContext";
import { soundEffects } from "../utils/soundEffects";
import { LuxuryIcon } from "../components/LuxuryIcon";
import { AccessoriesSpotlight } from "../components/AccessoriesSpotlight";
import { CORE_PACKAGES, EXTRA_SERVICES, type CorePackage } from "../data/packages";
import "./Booking.css";

// ─── Constants ───────────────────────────────────────────────────────────────
const ADMIN_WHATSAPP = "2347047016150";
// Grand opening is Dec 13, 2026 — all client bookings start from Dec 14, 2026
const FIRST_BOOKING_DATE = "2026-12-14";

type PackageId = CorePackage["id"];

// Normalize time values (e.g. "9:00 AM" / "09:00" / "14:00") to "HH:00"
function normalizeSlotTime(raw: unknown): string {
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

// ─── Time-slot generator ──────────────────────────────────────────────────────
function generateSlots(dateStr: string): { label: string; value: string; isPast: boolean }[] {
  const dateObj = new Date(`${dateStr}T12:00:00`);
  const day = dateObj.getDay(); // 0=Sun … 6=Sat

  // Sun–Thu: 9am–10pm (slots 09:00–21:00)
  // Fri (5): 9am–5pm  (slots 09:00–16:00)
  // Sat (6): 5pm–10pm (slots 17:00–21:00)
  const startHour = day === 6 ? 17 : 9;
  const lastSlotHour = day === 5 ? 16 : 21;

  const now = new Date();
  const isToday = dateStr === now.toISOString().split("T")[0];
  const slots: { label: string; value: string; isPast: boolean }[] = [];

  for (let h = startHour; h <= lastSlotHour; h++) {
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
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const modal = useModal();

  const today = new Date().toISOString().split("T")[0];
  const minBookingDate = today >= FIRST_BOOKING_DATE ? today : FIRST_BOOKING_DATE;

  // Step: 1=Time, 2=Package/Services, 3=Details
  const [step, setStep] = useState(1);
  const [selectedDate, setSelectedDate] = useState(() => minBookingDate);
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedPackage, setSelectedPackage] = useState<PackageId | "">("");
  const [selectedExtras, setSelectedExtras] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeBookingId, setActiveBookingId] = useState<string | null>(() =>
    localStorage.getItem("active_booking_id")
  );
  const [confirmedBooking, setConfirmedBooking] = useState<{
    id: string;
    queuePosition: number;
    name: string;
    serviceLabel: string;
    price: number;
    duration: number;
    time: string;
    date: string;
    status?: string;
  } | null>(null);

  // Pre-select package or extra service if navigated from Services page
  useEffect(() => {
    const pkgParam = searchParams.get("package");
    const svcParam = searchParams.get("service");

    if (pkgParam && CORE_PACKAGES.some((p) => p.id === pkgParam)) {
      setSelectedPackage(pkgParam as PackageId);
    }
    if (svcParam && EXTRA_SERVICES.some((s) => s.id === svcParam)) {
      setSelectedExtras((prev) => (prev.includes(svcParam) ? prev : [...prev, svcParam]));
    }
  }, [searchParams]);

  // Live listener for this client's active booking pass
  useEffect(() => {
    if (!activeBookingId) return;

    const unsub = onSnapshot(doc(db, "queue", activeBookingId), (docSnap) => {
      if (
        docSnap.exists() &&
        (docSnap.data().status === "active" || docSnap.data().status === "in-chair")
      ) {
        const d = docSnap.data();
        setConfirmedBooking({
          id: docSnap.id,
          queuePosition: Number(d.queuePosition || 1),
          name: d.customerName || "",
          serviceLabel: d.package || d.service || "Cut Session",
          price: Number(d.price || 0),
          duration: Number(d.duration || 30),
          time: d.time || "",
          date: d.date || "",
          status: d.status,
        });
      } else {
        localStorage.removeItem("active_booking_id");
        setActiveBookingId(null);
        setConfirmedBooking(null);
      }
    });

    return () => unsub();
  }, [activeBookingId]);

  // Live booked slots from BOTH `queue` and `slot_locks` for selectedDate
  const [queueBookedSlots, setQueueBookedSlots] = useState<string[]>([]);
  const [lockedSlots, setLockedSlots] = useState<string[]>([]);

  useEffect(() => {
    if (!selectedDate) return;

    const qQueue = query(
      collection(db, "queue"),
      where("date", "==", selectedDate),
      where("status", "in", ["active", "in-chair"])
    );
    const unsubQueue = onSnapshot(qQueue, (snap) => {
      const times = snap.docs
        .map((d) => normalizeSlotTime(d.data().time))
        .filter(Boolean);
      setQueueBookedSlots(times);
    });

    const qLocks = query(
      collection(db, "slot_locks"),
      where("date", "==", selectedDate)
    );
    const unsubLocks = onSnapshot(qLocks, (snap) => {
      const times = snap.docs
        .map((d) => normalizeSlotTime(d.data().time))
        .filter(Boolean);
      setLockedSlots(times);
    });

    return () => {
      unsubQueue();
      unsubLocks();
    };
  }, [selectedDate]);

  const bookedSlots = useMemo(() => {
    return Array.from(new Set([...queueBookedSlots, ...lockedSlots]));
  }, [queueBookedSlots, lockedSlots]);

  // If the user's selected slot gets booked by someone else mid-flow, kick back to Step 1
  useEffect(() => {
    if (selectedTime && bookedSlots.includes(selectedTime) && !confirmedBooking) {
      setSelectedTime("");
      if (step > 1) setStep(1);
      toast.warning(
        "That time slot was just booked by another client. Please choose another available time.",
        "Slot Unavailable"
      );
    }
  }, [bookedSlots, selectedTime, step, confirmedBooking, toast]);

  const slots = useMemo(() => generateSlots(selectedDate), [selectedDate]);
  const isBeforeLaunch = selectedDate < FIRST_BOOKING_DATE;

  const pkg = CORE_PACKAGES.find((p) => p.id === selectedPackage);
  const chosenExtras = useMemo(
    () => EXTRA_SERVICES.filter((s) => selectedExtras.includes(s.id)),
    [selectedExtras]
  );

  const selectionSummary = useMemo(() => {
    const names: string[] = [];
    let price = 0;
    let duration = 0;

    if (pkg) {
      names.push(pkg.name);
      price += pkg.price;
      duration += pkg.duration;
    }
    chosenExtras.forEach((ex) => {
      names.push(ex.name);
      price += ex.price;
      duration += ex.duration;
    });

    return {
      hasSelection: names.length > 0,
      serviceLabel: names.join(" + "),
      price,
      duration,
    };
  }, [pkg, chosenExtras]);

  const toggleExtraService = (id: string) => {
    soundEffects.playSoftClick();
    setSelectedExtras((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = useCallback(async () => {
    if (selectedDate < FIRST_BOOKING_DATE) {
      setSelectedTime("");
      setStep(1);
      toast.warning(
        "We officially launch on December 13, 2026. Please book a session from December 14, 2026 onwards.",
        "Pre-Launch Date"
      );
      return;
    }
    if (!selectedTime || !selectionSummary.hasSelection || !name.trim() || !phone.trim()) return;
    setIsSubmitting(true);

    try {
      // Pre-check active queue docs for this exact date+time
      const existingAtSlot = await getDocs(
        query(
          collection(db, "queue"),
          where("date", "==", selectedDate),
          where("time", "==", selectedTime),
          where("status", "in", ["active", "in-chair"])
        )
      );

      if (!existingAtSlot.empty) {
        setSelectedTime("");
        setStep(1);
        toast.warning(
          "This time slot was just claimed by another client. Please select another available time.",
          "Slot Unavailable"
        );
        return;
      }

      // Count active queue entries for today's queue position
      const queueSnap = await getDocs(
        query(
          collection(db, "queue"),
          where("date", "==", selectedDate),
          where("status", "in", ["active", "in-chair"])
        )
      );
      const queuePosition = queueSnap.size + 1;

      const lockDocRef = doc(db, "slot_locks", `${selectedDate}_${selectedTime}`);
      const newQueueRef = doc(collection(db, "queue"));

      // Atomic transaction guarantees two clients cannot claim the same slot simultaneously
      await runTransaction(db, async (transaction) => {
        const lockSnap = await transaction.get(lockDocRef);
        if (lockSnap.exists()) {
          throw new Error("SLOT_TAKEN");
        }

        transaction.set(lockDocRef, {
          date: selectedDate,
          time: selectedTime,
          bookingId: newQueueRef.id,
          createdAt: serverTimestamp(),
        });

        transaction.set(newQueueRef, {
          customerName: name.trim(),
          phone: phone.trim(),
          package: selectionSummary.serviceLabel,
          service: selectionSummary.serviceLabel,
          packageId: selectedPackage || chosenExtras[0]?.id || "custom",
          extraServices: chosenExtras.map((e) => e.name),
          price: selectionSummary.price,
          duration: selectionSummary.duration,
          date: selectedDate,
          time: selectedTime,
          note: note.trim(),
          queuePosition,
          status: "active",
          createdAt: serverTimestamp(),
        });
      });

      soundEffects.playSuccessChime();
      localStorage.setItem("active_booking_id", newQueueRef.id);
      setActiveBookingId(newQueueRef.id);

      setConfirmedBooking({
        id: newQueueRef.id,
        queuePosition,
        name: name.trim(),
        serviceLabel: selectionSummary.serviceLabel,
        price: selectionSummary.price,
        duration: selectionSummary.duration,
        time: selectedTime,
        date: selectedDate,
        status: "active",
      });

      // ── Notify admin via WhatsApp ──
      const adminMsg = encodeURIComponent(
        `🔔 *NEW QUEUE BOOKING*\n\n` +
        `👤 *Client:* ${name.trim()}\n` +
        `📱 *Phone:* ${phone.trim()}\n` +
        `✂️ *Service:* ${selectionSummary.serviceLabel} (₦${selectionSummary.price.toLocaleString()})\n` +
        `📅 *Date:* ${selectedDate} @ ${selectedTime}\n` +
        `🔢 *Queue #:* ${queuePosition}\n` +
        `📝 *Note:* ${note.trim() || "None"}\n\n` +
        `Ref: #${newQueueRef.id.substring(0, 6).toUpperCase()}`
      );
      window.open(`https://wa.me/${ADMIN_WHATSAPP}?text=${adminMsg}`, "_blank");

      // ── WhatsApp confirmation to client ──
      const cleanPhone = phone.trim().replace(/\D/g, "");
      const intlPhone = cleanPhone.startsWith("0")
        ? `234${cleanPhone.slice(1)}`
        : cleanPhone;
      const clientMsg = encodeURIComponent(
        `✅ *CAD CUTZ — Queue Confirmed!*\n\n` +
        `Hi ${name.trim()}! You've joined the queue.\n\n` +
        `✂️ Service: *${selectionSummary.serviceLabel}*\n` +
        `📅 Date: *${selectedDate}*\n` +
        `⏰ Time: *${selectedTime}*\n` +
        `🔢 Queue Position: *#${queuePosition}*\n` +
        `💰 Price: *₦${selectionSummary.price.toLocaleString()}*\n\n` +
        `📍 Cadcutz, Mgbaraja Junction, near Emmdav Frozen Food and Snooker hub and lounge, opposite Lifeway Christian Centre, RWXX+JP2 Rumu-Oparala, Port Harcourt, Rivers State, Nigeria\n` +
        `Ref: #${newQueueRef.id.substring(0, 6).toUpperCase()}`
      );
      setTimeout(() => {
        window.open(`https://wa.me/${intlPhone}?text=${clientMsg}`, "_blank");
      }, 1500);
    } catch (err: unknown) {
      if (err instanceof Error && err.message === "SLOT_TAKEN") {
        setSelectedTime("");
        setStep(1);
        toast.warning(
          "This time slot was just booked by another client. Please pick another time.",
          "Slot Unavailable"
        );
      } else {
        const msg = err instanceof Error ? err.message : "Failed to join queue. Try again.";
        toast.error(msg);
      }
    } finally {
      setIsSubmitting(false);
    }
  }, [selectedDate, selectedTime, selectedPackage, chosenExtras, selectionSummary, name, phone, note, toast]);

  const handleCancelBooking = useCallback(async () => {
    if (!activeBookingId || !confirmedBooking) return;

    const confirmed = await modal.confirm({
      title: "Cancel Reservation?",
      message: "Are you sure you want to release your scheduled seat? This action cannot be undone.",
      confirmText: "YES, CANCEL PASS",
      cancelText: "KEEP APPOINTMENT",
      isDestructive: true,
    });

    if (confirmed) {
      try {
        await updateDoc(doc(db, "queue", activeBookingId), {
          status: "cancelled",
        });
        if (confirmedBooking.date && confirmedBooking.time) {
          await deleteDoc(
            doc(db, "slot_locks", `${confirmedBooking.date}_${confirmedBooking.time}`)
          ).catch(() => {});
        }
        localStorage.removeItem("active_booking_id");
        setActiveBookingId(null);
        setConfirmedBooking(null);
        setStep(1);
        setSelectedTime("");
        soundEffects.playSoftClick();
        toast.info("Your reservation has been cancelled.");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to cancel reservation.";
        toast.error("Error cancelling reservation: " + msg);
      }
    }
  }, [activeBookingId, confirmedBooking, modal, toast]);

  // ── Confirmed Screen ────────────────────────────────────────────────────────
  if (confirmedBooking) {
    const { queuePosition, name: cName, serviceLabel, price, duration, time: cTime, date: cDate, id, status } = confirmedBooking;
    const isInChair = status === "in-chair";
    const conciergeMsg = encodeURIComponent(
      `Hello CAD CUTZ Concierge! I have a confirmed reservation for ${cName} on ${cDate} at ${cTime} (${serviceLabel}). Ref: #${id.substring(0, 6).toUpperCase()}`
    );

    return (
      <div className="bk-root">
        <div className="bk-confirmed">
          <div className="bk-confirmed-icon">{isInChair ? "✂️" : "✅"}</div>
          <h2 className="bk-confirmed-title">
            {isInChair ? "You're In The Chair!" : "You're in the Queue!"}
          </h2>
          <p className="bk-confirmed-sub">
            {isInChair
              ? "Your session is currently in progress."
              : "Your booking pass is saved below. You can cancel anytime before you're seated."}
          </p>

          <div className="bk-ticket">
            <div className="bk-ticket-top">
              <span className="bk-ticket-ref">REF #{id.substring(0, 6).toUpperCase()}</span>
              <span className="bk-ticket-status">{isInChair ? "IN CHAIR" : "CONFIRMED"}</span>
            </div>
            <div className="bk-ticket-queue">#{queuePosition}</div>
            <div className="bk-ticket-queue-label">Your Queue Position</div>

            <div className="bk-ticket-grid">
              <div><span className="bk-tl">CLIENT</span><span className="bk-tv">{cName}</span></div>
              <div><span className="bk-tl">SERVICE</span><span className="bk-tv gold">{serviceLabel}</span></div>
              <div><span className="bk-tl">DATE</span><span className="bk-tv">{cDate}</span></div>
              <div><span className="bk-tl">TIME</span><span className="bk-tv">{cTime}</span></div>
              <div><span className="bk-tl">PRICE</span><span className="bk-tv green">₦{price.toLocaleString()}</span></div>
              <div><span className="bk-tl">DURATION</span><span className="bk-tv">{duration} min</span></div>
            </div>
          </div>

          <a
            href={`https://wa.me/${ADMIN_WHATSAPP}?text=${conciergeMsg}`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              background: "rgba(34, 197, 94, 0.12)",
              color: "#22c55e",
              border: "1px solid rgba(34, 197, 94, 0.35)",
              padding: "13px 16px",
              borderRadius: "12px",
              textDecoration: "none",
              fontWeight: 700,
              fontSize: "0.78rem",
              letterSpacing: "1.1px",
              boxSizing: "border-box",
            }}
          >
            <LuxuryIcon name="whatsapp" size={16} color="#22c55e" />
            WHATSAPP CONCIERGE (07047016150)
          </a>

          {!isInChair && (
            <button
              type="button"
              onClick={handleCancelBooking}
              style={{
                width: "100%",
                background: "transparent",
                color: "#ef4444",
                border: "1px solid rgba(239, 68, 68, 0.35)",
                padding: "13px 16px",
                borderRadius: "12px",
                cursor: "pointer",
                fontWeight: 700,
                fontSize: "0.76rem",
                letterSpacing: "1.4px",
              }}
            >
              CANCEL THIS RESERVATION
            </button>
          )}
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
            <p className="bk-step-sub">
              Grand opening: Dec 13, 2026 · Bookings start Dec 14 · Sun–Thu 9am–10pm · Fri 9am–5pm · Sat 5pm–10pm
            </p>

            <input
              type="date"
              className="bk-date-input"
              value={selectedDate}
              min={minBookingDate}
              onChange={(e) => {
                const val = e.target.value;
                setSelectedDate(val);
                setSelectedTime("");
                if (val && val < FIRST_BOOKING_DATE) {
                  toast.warning(
                    "Our grand opening is December 13, 2026. Please book a session after the launch date (from December 14, 2026).",
                    "Book After Launch"
                  );
                }
              }}
            />

            {isBeforeLaunch ? (
              <div
                className="bk-closed-notice"
                style={{
                  background: "rgba(197, 160, 89, 0.1)",
                  borderColor: "rgba(197, 160, 89, 0.4)",
                  color: "#f4e4bc",
                  flexDirection: "column",
                  alignItems: "flex-start",
                  gap: "10px",
                }}
              >
                <span>
                  🎉 Our official launch opening is <strong>December 13, 2026</strong>. Please book your session after the launch date (starting <strong>December 14, 2026</strong>).
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(FIRST_BOOKING_DATE);
                    setSelectedTime("");
                  }}
                  style={{
                    background: "linear-gradient(135deg, #c5a059, #f4e4bc)",
                    color: "#000",
                    border: "none",
                    borderRadius: "8px",
                    padding: "8px 14px",
                    fontSize: "0.75rem",
                    fontWeight: 800,
                    letterSpacing: "0.8px",
                    cursor: "pointer",
                  }}
                >
                  SELECT DEC 14, 2026 →
                </button>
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
                      title={isBooked ? "Already booked by another client" : slot.isPast ? "Time has passed" : `Select ${slot.label}`}
                      className={`bk-slot ${selectedTime === slot.value ? "selected" : ""} ${disabled ? "disabled" : ""} ${isBooked ? "booked" : ""}`}
                      onClick={() => { if (!disabled) { setSelectedTime(slot.value); soundEffects.playSoftClick(); } }}
                    >
                      {slot.label}
                      {isBooked && <span className="bk-slot-tag bk-slot-tag--booked">Booked</span>}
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
              NEXT: CHOOSE SERVICE →
            </button>
          </div>
        )}

        {/* ── STEP 2: Package + Clickable Additional Services ───────── */}
        {step === 2 && (
          <div className="bk-step">
            <h2 className="bk-step-title">Choose Your Package</h2>
            <p className="bk-step-sub">Time slot: <strong style={{ color: "#c5a059" }}>{selectedDate} @ {selectedTime}</strong></p>

            <div className="bk-packages">
              {CORE_PACKAGES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`bk-package-card ${selectedPackage === p.id ? "selected" : ""}`}
                  onClick={() => {
                    setSelectedPackage((prev) => (prev === p.id ? "" : p.id));
                    soundEffects.playSoftClick();
                  }}
                >
                  {p.popular && <span className="bk-popular-badge">MOST POPULAR</span>}
                  <div className="bk-pkg-top">
                    <LuxuryIcon name={p.icon} size={28} color={selectedPackage === p.id ? "#000" : "#c5a059"} />
                    <div className="bk-pkg-info">
                      <span className="bk-pkg-name">{p.name}</span>
                      <span className="bk-pkg-desc">{p.description}</span>
                      {p.note && <span className="bk-pkg-note">{p.note}</span>}
                    </div>
                  </div>
                  <div className="bk-pkg-footer">
                    <span className="bk-pkg-price">₦{p.price.toLocaleString()}</span>
                    <span className="bk-pkg-dur">{p.duration} min</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Clickable Additional Services */}
            <div className="bk-extras-section">
              <div className="bk-extras-header">
                <span className="bk-extras-title">Additional Services</span>
                <span className="bk-extras-sub">Tap to book standalone or add to your cut</span>
              </div>

              <div className="bk-extras-grid">
                {EXTRA_SERVICES.map((ex) => {
                  const isSelected = selectedExtras.includes(ex.id);
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      className={`bk-extra-card ${isSelected ? "selected" : ""}`}
                      onClick={() => toggleExtraService(ex.id)}
                    >
                      <div className="bk-extra-top">
                        <span className="bk-extra-name" style={{ display: "inline-flex", alignItems: "center", gap: "7px" }}>
                          <LuxuryIcon name={ex.icon} size={15} color="#c5a059" style={{ flexShrink: 0 }} />
                          {ex.name}
                        </span>
                        <span className="bk-extra-check">{isSelected ? "✓" : "+"}</span>
                      </div>
                      <div className="bk-extra-meta">
                        <span className="bk-extra-price">{ex.priceLabel}</span>
                        <span className="bk-extra-dur">{ex.durationLabel}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bk-nav-row">
              <button className="bk-btn-outline" onClick={() => setStep(1)}>← BACK</button>
              <button
                className="bk-btn-gold"
                disabled={!selectionSummary.hasSelection}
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
              {selectedDate} @ {selectedTime} · <span style={{ color: "#c5a059" }}>{selectionSummary.serviceLabel}</span>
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
              <div className="bk-summary-row"><span>Service</span><span>{selectionSummary.serviceLabel}</span></div>
              <div className="bk-summary-row"><span>Date & Time</span><span>{selectedDate} @ {selectedTime}</span></div>
              <div className="bk-summary-row"><span>Duration</span><span>~{selectionSummary.duration} min</span></div>
              <div className="bk-summary-row bk-summary-total"><span>Total</span><span>₦{selectionSummary.price.toLocaleString()}</span></div>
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

      {/* In-Salon Phone Accessories Showcase */}
      <AccessoriesSpotlight maxWidth="840px" margin="40px auto 0" />
    </div>
  );
};

export default Booking;
