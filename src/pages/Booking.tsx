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
import { HOLD_BANK_DETAILS, getLocalDateString } from "../types/accessories";
import { normalizePhone } from "../types/loyalty";
import {
  STANDARD_HAIRCUTS,
  CUSTOM_STYLE_OPTION,
  bookingIncludesHaircut,
  generateTeenAuthCode,
  buildTeenReceiptWhatsAppUrl,
  type TeenAuthStatus,
  type TeenPaymentMethod,
} from "../data/teenAuth";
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

// ─── Day Schedule & Time-slot generator ───────────────────────────────────────
interface DaySchedule {
  day: number; // 0=Sun … 6=Sat
  startHour: number;
  lastSlotHour: number;
  closingHour: number;
}

function getDaySchedule(dateStr: string): DaySchedule | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const dateObj = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(dateObj.getTime())) return null;

  const day = dateObj.getDay(); // 0=Sun … 6=Sat
  // Sun–Thu: 9am–10pm (slots 09:00–21:00)
  // Fri (5): 9am–5pm  (slots 09:00–16:00 — no bookings after 5pm closing)
  // Sat (6): 5pm–10pm (slots 17:00–21:00 — starts 5pm till 10pm closing)
  const startHour = day === 6 ? 17 : 9;
  const lastSlotHour = day === 5 ? 16 : 21;
  const closingHour = day === 5 ? 17 : 22;

  return { day, startHour, lastSlotHour, closingHour };
}

function isTimeAllowedForDate(dateStr: string, timeStr: string): boolean {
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

function generateSlots(dateStr: string): { label: string; value: string; isPast: boolean }[] {
  const schedule = getDaySchedule(dateStr);
  if (!schedule) return [];

  const now = new Date();
  const isToday = dateStr === getLocalDateString(now);
  const slots: { label: string; value: string; isPast: boolean }[] = [];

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

// ─── Component ───────────────────────────────────────────────────────────────
const Booking: React.FC = () => {
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const modal = useModal();

  const today = getLocalDateString();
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
  const [isTeenAuth, setIsTeenAuth] = useState(false);
  const [teenName, setTeenName] = useState("");
  const [selectedApprovedStyle, setSelectedApprovedStyle] = useState<string>(STANDARD_HAIRCUTS[0]);
  const [customApprovedStyle, setCustomApprovedStyle] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<TeenPaymentMethod>("salon");
  const [copiedAuthCode, setCopiedAuthCode] = useState(false);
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
    isTeenAuth?: boolean;
    authCode?: string;
    authStatus?: TeenAuthStatus;
    teenName?: string;
    parentName?: string;
    parentPhone?: string;
    approvedStyle?: string;
    paymentMethod?: TeenPaymentMethod;
    paymentVerified?: boolean;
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
          isTeenAuth: Boolean(d.isTeenAuth),
          authCode: d.authCode || "",
          authStatus: d.authStatus,
          teenName: d.teenName || "",
          parentName: d.parentName || "",
          parentPhone: d.parentPhone || "",
          approvedStyle: d.approvedStyle || "",
          paymentMethod: d.paymentMethod,
          paymentVerified: Boolean(d.paymentVerified),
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

  const daySchedule = useMemo(() => getDaySchedule(selectedDate), [selectedDate]);
  const slots = useMemo(() => generateSlots(selectedDate), [selectedDate]);
  const isBeforeLaunch = selectedDate < FIRST_BOOKING_DATE;

  // Ensure selectedTime always obeys the chosen day's booking hours (Fri <= 5pm close, Sat >= 5pm)
  useEffect(() => {
    if (selectedTime && !confirmedBooking && !isTimeAllowedForDate(selectedDate, selectedTime)) {
      setSelectedTime("");
      if (step > 1) setStep(1);
    }
  }, [selectedDate, selectedTime, step, confirmedBooking]);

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

  const includesHaircut = useMemo(
    () => bookingIncludesHaircut(selectedPackage, selectedExtras),
    [selectedPackage, selectedExtras]
  );

  const resolvedApprovedStyle = includesHaircut
    ? selectedApprovedStyle === CUSTOM_STYLE_OPTION
      ? customApprovedStyle.trim()
      : selectedApprovedStyle
    : "";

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
    if (!isTimeAllowedForDate(selectedDate, selectedTime)) {
      const sched = getDaySchedule(selectedDate);
      setSelectedTime("");
      setStep(1);
      toast.warning(
        sched?.day === 5
          ? "On Fridays, no bookings are accepted after 5:00 PM. Please choose a slot from 9:00 AM to 4:00 PM."
          : sched?.day === 6
          ? "On Saturdays, all bookings start from 5:00 PM until 10:00 PM closing."
          : "Selected time slot is unavailable or outside operating hours. Please pick another slot.",
        "Outside Booking Hours"
      );
      return;
    }
    if (!selectedTime || !selectionSummary.hasSelection || !name.trim() || !phone.trim()) return;
    if (isTeenAuth && (!teenName.trim() || (includesHaircut && !resolvedApprovedStyle))) {
      toast.warning(
        includesHaircut
          ? "Please enter your teen's name and select the approved hairstyle."
          : "Please enter your teen's full name."
      );
      return;
    }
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
      const generatedAuthCode = isTeenAuth ? generateTeenAuthCode() : "";
      const bookingClientName = isTeenAuth ? teenName.trim() : name.trim();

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
          customerName: bookingClientName,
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
          ...(isTeenAuth
            ? {
                isTeenAuth: true,
                authCode: generatedAuthCode,
                authStatus: "pending",
                teenName: teenName.trim(),
                parentName: name.trim(),
                parentPhone: phone.trim(),
                approvedStyle: resolvedApprovedStyle,
                paymentMethod,
                paymentVerified: false,
              }
            : {}),
        });
      });

      soundEffects.playSuccessChime();
      localStorage.setItem("active_booking_id", newQueueRef.id);
      setActiveBookingId(newQueueRef.id);

      setConfirmedBooking({
        id: newQueueRef.id,
        queuePosition,
        name: bookingClientName,
        serviceLabel: selectionSummary.serviceLabel,
        price: selectionSummary.price,
        duration: selectionSummary.duration,
        time: selectedTime,
        date: selectedDate,
        status: "active",
        ...(isTeenAuth
          ? {
              isTeenAuth: true,
              authCode: generatedAuthCode,
              authStatus: "pending",
              teenName: teenName.trim(),
              parentName: name.trim(),
              parentPhone: phone.trim(),
              approvedStyle: resolvedApprovedStyle,
              paymentMethod,
              paymentVerified: false,
            }
          : {}),
      });

      // ── Notify admin via WhatsApp ──
      const styleWaLine = resolvedApprovedStyle
        ? `💈 *Locked Haircut Style:* ${resolvedApprovedStyle}\n`
        : "";
      const adminMsg = encodeURIComponent(
        isTeenAuth
          ? `🔔 *NEW TEEN AUTH BOOKING*\n\n` +
            `🔐 *Auth Code:* ${generatedAuthCode}\n` +
            `👦 *Teen Client:* ${teenName.trim()}\n` +
            `👤 *Parent:* ${name.trim()} (${phone.trim()})\n` +
            styleWaLine +
            `💳 *Payment:* ${paymentMethod === "transfer" ? "Parent Bank Transfer (Receipt via WhatsApp)" : "Pay in Salon (Cash / Card / Transfer)"}\n` +
            `✂️ *Authorized Service:* ${selectionSummary.serviceLabel} (₦${selectionSummary.price.toLocaleString()})\n` +
            `📅 *Date:* ${selectedDate} @ ${selectedTime}\n` +
            `🔢 *Queue #:* ${queuePosition}\n` +
            `📝 *Note:* ${note.trim() || "None"}\n\n` +
            `Ref: #${newQueueRef.id.substring(0, 6).toUpperCase()}`
          : `🔔 *NEW QUEUE BOOKING*\n\n` +
            `👤 *Client:* ${name.trim()}\n` +
            `📱 *Phone:* ${phone.trim()}\n` +
            `✂️ *Service:* ${selectionSummary.serviceLabel} (₦${selectionSummary.price.toLocaleString()})\n` +
            `📅 *Date:* ${selectedDate} @ ${selectedTime}\n` +
            `🔢 *Queue #:* ${queuePosition}\n` +
            `📝 *Note:* ${note.trim() || "None"}\n\n` +
            `Ref: #${newQueueRef.id.substring(0, 6).toUpperCase()}`
      );
      window.open(`https://wa.me/${ADMIN_WHATSAPP}?text=${adminMsg}`, "_blank");

      // ── WhatsApp confirmation to client / parent ──
      const intlPhone = normalizePhone(phone.trim());
      if (intlPhone) {
        const clientMsg = encodeURIComponent(
          isTeenAuth
            ? `✅ *CAD CUTZ — Teen Auth Booking Confirmed!*\n\n` +
              `Hi ${name.trim()}, ${teenName.trim()}'s appointment is locked in.\n\n` +
              `🔐 *Teen Auth Code (Single-Use):* *${generatedAuthCode}*\n` +
              `_(Give this code to ${teenName.trim()} to present at the counter)_\n\n` +
              styleWaLine +
              `✂️ *Authorized Service:* ${selectionSummary.serviceLabel}\n` +
              `📅 *Date & Time:* ${selectedDate} @ ${selectedTime}\n` +
              `🔢 *Queue Position:* #${queuePosition}\n` +
              `💰 *Price:* ₦${selectionSummary.price.toLocaleString()}\n` +
              `💳 *Payment:* ${paymentMethod === "transfer" ? "Bank Transfer — Please send transfer receipt with code to WhatsApp 07047016150" : "Pay at Salon (Cash / Card / Transfer)"}\n\n` +
              `📍 Cadcutz, Mgbaraja Junction, near Emmdav Frozen Food and Snooker hub and lounge, opposite Lifeway Christian Centre, RWXX+JP2 Rumu-Oparala, Port Harcourt, Rivers State, Nigeria\n` +
              `Ref: #${newQueueRef.id.substring(0, 6).toUpperCase()}`
            : `✅ *CAD CUTZ — Queue Confirmed!*\n\n` +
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
      }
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
  }, [
    selectedDate,
    selectedTime,
    selectedPackage,
    chosenExtras,
    selectionSummary,
    name,
    phone,
    note,
    isTeenAuth,
    teenName,
    includesHaircut,
    resolvedApprovedStyle,
    paymentMethod,
    toast,
  ]);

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
    const {
      queuePosition,
      name: cName,
      serviceLabel,
      price,
      duration,
      time: cTime,
      date: cDate,
      id,
      status,
      isTeenAuth: cIsTeen,
      authCode: cAuthCode,
      authStatus: cAuthStatus,
      teenName: cTeenName,
      parentName: cParentName,
      parentPhone: cParentPhone,
      approvedStyle: cApprovedStyle,
      paymentMethod: cPaymentMethod,
      paymentVerified: cPaymentVerified,
    } = confirmedBooking;
    const isInChair = status === "in-chair";
    const isAuthVerified = cAuthStatus === "verified" || isInChair;
    const conciergeMsg = encodeURIComponent(
      cIsTeen && cAuthCode
        ? `Hello CAD CUTZ Concierge! Parent inquiry for Teen Auth Booking ${cAuthCode} (${cTeenName || cName}) on ${cDate} at ${cTime} — Authorized: ${cApprovedStyle ? `${cApprovedStyle} (${serviceLabel})` : serviceLabel}. Ref: #${id.substring(0, 6).toUpperCase()}`
        : `Hello CAD CUTZ Concierge! I have a confirmed reservation for ${cName} on ${cDate} at ${cTime} (${serviceLabel}). Ref: #${id.substring(0, 6).toUpperCase()}`
    );

    const receiptUrl =
      cIsTeen && cAuthCode
        ? buildTeenReceiptWhatsAppUrl({
            adminWhatsapp: ADMIN_WHATSAPP,
            authCode: cAuthCode,
            teenName: cTeenName || cName,
            parentName: cParentName || "Parent",
            parentPhone: cParentPhone || "",
            approvedStyle: cApprovedStyle,
            serviceLabel,
            price,
            date: cDate,
            time: cTime,
          })
        : "";

    const handleCopyAuthCode = () => {
      if (!cAuthCode) return;
      navigator.clipboard
        .writeText(cAuthCode)
        .then(() => {
          setCopiedAuthCode(true);
          toast.success(`Copied ${cAuthCode}. Share this code with ${cTeenName || "your teen"}.`);
          setTimeout(() => setCopiedAuthCode(false), 2500);
        })
        .catch(() => {
          toast.info(`Auth Code: ${cAuthCode}`);
        });
    };

    return (
      <div className="bk-root">
        <div className="bk-confirmed">
          <div className="bk-confirmed-icon">{isInChair ? "✂️" : cIsTeen ? "🔐" : "✅"}</div>
          <h2 className="bk-confirmed-title">
            {isInChair
              ? cIsTeen
                ? "Teen Authenticated & In Chair!"
                : "You're In The Chair!"
              : cIsTeen
              ? "Teen Authorization Confirmed!"
              : "You're in the Queue!"}
          </h2>
          <p className="bk-confirmed-sub">
            {isInChair
              ? "Your session is currently in progress."
              : cIsTeen
              ? "Give the single-use code below to your teen to present when they arrive at CAD CUTZ."
              : "Your booking pass is saved below. You can cancel anytime before you're seated."}
          </p>

          {/* Teen Auth Code Spotlight */}
          {cIsTeen && cAuthCode && (
            <div className={`bk-auth-card ${isAuthVerified ? "verified" : ""}`}>
              <div className="bk-auth-badge">
                <LuxuryIcon name={isAuthVerified ? "check" : "shield"} size={13} color={isAuthVerified ? "#22c55e" : "#c5a059"} />
                <span>
                  {isAuthVerified ? "CODE AUTHENTICATED (SINGLE-USE USED)" : "TEEN AUTHENTICATION CODE (SINGLE-USE)"}
                </span>
              </div>

              <div className="bk-auth-code-row">
                <span className="bk-auth-code">{cAuthCode}</span>
                <button
                  type="button"
                  onClick={handleCopyAuthCode}
                  className="bk-auth-copy-btn"
                >
                  {copiedAuthCode ? "COPIED ✓" : "COPY CODE"}
                </button>
              </div>

              <p className="bk-auth-note">
                {cApprovedStyle ? (
                  <>
                    Locked Haircut for <strong>{cTeenName || cName}</strong>:{" "}
                    <strong style={{ color: "#c5a059" }}>{cApprovedStyle}</strong> ({serviceLabel})
                  </>
                ) : (
                  <>
                    Authorized Service for <strong>{cTeenName || cName}</strong>:{" "}
                    <strong style={{ color: "#c5a059" }}>{serviceLabel}</strong>
                  </>
                )}
              </p>
            </div>
          )}

          {/* Transfer Instructions & Bank Account Card when Parent chooses Bank Transfer */}
          {cIsTeen && cPaymentMethod === "transfer" && (
            <div className={`bk-transfer-card ${cPaymentVerified ? "paid" : ""}`}>
              <div className="bk-transfer-header">
                <span>{cPaymentVerified ? "✅ BANK TRANSFER VERIFIED" : "🏦 PARENT BANK TRANSFER DETAILS"}</span>
                <strong>₦{price.toLocaleString()}</strong>
              </div>

              {cPaymentVerified ? (
                <p className="bk-transfer-desc">
                  Payment has been verified by CAD CUTZ. {cTeenName || cName} does not need to bring cash.
                </p>
              ) : (
                <>
                  <div className="bk-bank-box">
                    <div><span>BANK</span><strong>{HOLD_BANK_DETAILS.bankName}</strong></div>
                    <div><span>ACCOUNT NAME</span><strong>{HOLD_BANK_DETAILS.accountName}</strong></div>
                    <div>
                      <span>ACCOUNT NUMBER</span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                        <strong className="gold">{HOLD_BANK_DETAILS.accountNumber}</strong>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard
                              .writeText(HOLD_BANK_DETAILS.accountNumber)
                              .then(() => toast.success("Account number copied!"))
                              .catch(() => toast.info(`Account: ${HOLD_BANK_DETAILS.accountNumber}`));
                          }}
                          style={{
                            background: "rgba(197, 160, 89, 0.16)",
                            border: "1px solid rgba(197, 160, 89, 0.45)",
                            color: "#c5a059",
                            padding: "4px 9px",
                            borderRadius: "6px",
                            fontSize: "0.68rem",
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          COPY
                        </button>
                      </span>
                    </div>
                  </div>
                  <p className="bk-transfer-desc">
                    After transferring <strong>₦{price.toLocaleString()}</strong>, send your payment receipt along with{" "}
                    <strong>{cAuthCode}</strong> to our official WhatsApp (<strong>07047016150</strong>) so your teen can walk in cashless.
                  </p>
                  {receiptUrl && (
                    <a
                      href={receiptUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bk-transfer-wa-btn"
                    >
                      <LuxuryIcon name="whatsapp" size={16} color="#000" />
                      SEND RECEIPT &amp; CODE ON WHATSAPP (07047016150)
                    </a>
                  )}
                </>
              )}
            </div>
          )}

          <div className="bk-ticket">
            <div className="bk-ticket-top">
              <span className="bk-ticket-ref">REF #{id.substring(0, 6).toUpperCase()}</span>
              <span className="bk-ticket-status">{isInChair ? "IN CHAIR" : "CONFIRMED"}</span>
            </div>
            <div className="bk-ticket-queue">#{queuePosition}</div>
            <div className="bk-ticket-queue-label">Your Queue Position</div>

            <div className="bk-ticket-grid">
              <div><span className="bk-tl">{cIsTeen ? "TEEN CLIENT" : "CLIENT"}</span><span className="bk-tv">{cName}</span></div>
              <div>
                <span className="bk-tl">
                  {cIsTeen ? (cApprovedStyle ? "LOCKED STYLE & SERVICE" : "AUTHORIZED SERVICE") : "SERVICE"}
                </span>
                <span className="bk-tv gold">{cIsTeen && cApprovedStyle ? `${cApprovedStyle} (${serviceLabel})` : serviceLabel}</span>
              </div>
              {cIsTeen && cParentName && (
                <div><span className="bk-tl">PARENT GUARDIAN</span><span className="bk-tv">{cParentName}</span></div>
              )}
              {cIsTeen && (
                <div>
                  <span className="bk-tl">PAYMENT MODE</span>
                  <span className={`bk-tv ${cPaymentVerified || cPaymentMethod === "salon" ? "green" : "gold"}`}>
                    {cPaymentMethod === "transfer"
                      ? cPaymentVerified
                        ? "Transfer Verified"
                        : "Transfer (Send Receipt)"
                      : "Pay at Salon (Cash / Card / Transfer)"}
                  </span>
                </div>
              )}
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
              Sun–Thu 9:00 AM – 10:00 PM · Fri 9:00 AM – 5:00 PM (No bookings after 5pm) · Sat 5:00 PM – 10:00 PM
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

            {!isBeforeLaunch && daySchedule && (daySchedule.day === 5 || daySchedule.day === 6) && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  background: "rgba(197, 160, 89, 0.1)",
                  border: "1px solid rgba(197, 160, 89, 0.3)",
                  color: "#f4e4bc",
                  fontSize: "0.78rem",
                  lineHeight: 1.45,
                }}
              >
                <LuxuryIcon name="clock" size={14} color="#c5a059" style={{ flexShrink: 0 }} />
                <span>
                  {daySchedule.day === 5
                    ? "Friday Hours: 9:00 AM – 5:00 PM · Last booking starts at 4:00 PM (no bookings after 5:00 PM)."
                    : "Saturday Hours: 5:00 PM – 10:00 PM · All bookings start from 5:00 PM till 10:00 PM closing."}
                </span>
              </div>
            )}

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
              <>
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
                {slots.every((slot) => slot.isPast || bookedSlots.includes(slot.value)) && (
                  <div className="bk-closed-notice">
                    All booking slots for this date have passed or are booked. Please select another date above.
                  </div>
                )}
              </>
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
              {/* Parent Authorization Mode Toggle */}
              <button
                type="button"
                role="switch"
                aria-checked={isTeenAuth}
                onClick={() => {
                  soundEffects.playSoftClick();
                  setIsTeenAuth((prev) => !prev);
                }}
                className={`bk-teen-toggle ${isTeenAuth ? "active" : ""}`}
              >
                <div className="bk-teen-toggle-text">
                  <div className="bk-teen-toggle-title">
                    <LuxuryIcon name="shield" size={16} color={isTeenAuth ? "#000" : "#c5a059"} />
                    <span>Booking for a Teen / Child (Send Alone with Auth Code)</span>
                  </div>
                  <span className="bk-teen-toggle-sub">
                    Generate a single-use verification code, lock in the approved service/style, and pay in salon or transfer ahead.
                  </span>
                </div>
                <span className="bk-switch-pill">{isTeenAuth ? "ON" : "OFF"}</span>
              </button>

              <div className="bk-field">
                <label className="bk-label">
                  {isTeenAuth ? "Parent / Guardian Full Name *" : "Full Name *"}
                </label>
                <input
                  className="bk-input"
                  type="text"
                  placeholder={isTeenAuth ? "e.g. Mr. Chinedu Okafor" : "e.g. Emmanuel Okafor"}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </div>

              <div className="bk-field">
                <label className="bk-label">
                  {isTeenAuth ? "Parent WhatsApp Number *" : "WhatsApp Phone Number *"}
                </label>
                <input
                  className="bk-input"
                  type="tel"
                  placeholder="e.g. 08012345678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                />
                {isTeenAuth && (
                  <span className="bk-field-hint">
                    <LuxuryIcon name="whatsapp" size={12} color="#22c55e" />
                    Auth code &amp; any service or style approval checks are sent to this WhatsApp.
                  </span>
                )}
              </div>

              {isTeenAuth && (
                <div className="bk-teen-panel">
                  <div className="bk-field">
                    <label className="bk-label">Teen&apos;s Full Name *</label>
                    <input
                      className="bk-input"
                      type="text"
                      placeholder="e.g. David Okafor"
                      value={teenName}
                      onChange={(e) => setTeenName(e.target.value)}
                    />
                  </div>

                  {includesHaircut ? (
                    <>
                      <div className="bk-field">
                        <label className="bk-label">Approved Haircut / Style *</label>
                        <select
                          className="bk-input bk-select"
                          value={selectedApprovedStyle}
                          onChange={(e) => setSelectedApprovedStyle(e.target.value)}
                        >
                          {STANDARD_HAIRCUTS.map((styleName) => (
                            <option key={styleName} value={styleName}>
                              {styleName}
                            </option>
                          ))}
                          <option value={CUSTOM_STYLE_OPTION}>{CUSTOM_STYLE_OPTION}</option>
                        </select>
                        <span className="bk-field-hint">
                          <LuxuryIcon name="shield" size={12} color="#c5a059" />
                          <span style={{ color: "#c5a059" }}>
                            Locked on your teen&apos;s ticket — barbers will only cut this style.
                          </span>
                        </span>
                      </div>

                      {selectedApprovedStyle === CUSTOM_STYLE_OPTION && (
                        <div className="bk-field">
                          <label className="bk-label">Specify Custom Approved Style *</label>
                          <input
                            className="bk-input"
                            type="text"
                            placeholder="e.g. Low fade with sponge curls, no dye"
                            value={customApprovedStyle}
                            onChange={(e) => setCustomApprovedStyle(e.target.value)}
                          />
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="bk-locked-service-box">
                      <div className="bk-locked-service-top">
                        <LuxuryIcon name="shield" size={14} color="#c5a059" />
                        <span>LOCKED AUTHORIZED SERVICE</span>
                      </div>
                      <strong>{selectionSummary.serviceLabel}</strong>
                      <p>
                        Automatically locked from your booking cart — staff will only perform this approved service unless confirmed with you.
                      </p>
                    </div>
                  )}

                  <div className="bk-field">
                    <label className="bk-label">Payment Method (Cash or Bank Transfer) *</label>
                    <div className="bk-payment-grid">
                      <button
                        type="button"
                        onClick={() => {
                          soundEffects.playSoftClick();
                          setPaymentMethod("salon");
                        }}
                        className={`bk-pay-option ${paymentMethod === "salon" ? "selected" : ""}`}
                      >
                        <strong>Pay at Salon</strong>
                        <span>Teen pays on arrival (Cash, Card, or Transfer accepted)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          soundEffects.playSoftClick();
                          setPaymentMethod("transfer");
                        }}
                        className={`bk-pay-option ${paymentMethod === "transfer" ? "selected" : ""}`}
                      >
                        <strong>Parent Bank Transfer</strong>
                        <span>Transfer now &amp; send receipt + code to WhatsApp (07047016150)</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="bk-field">
                <label className="bk-label">
                  {isTeenAuth ? "Parent Instructions / Special Request " : "Special Request "}
                  <span style={{ color: "#666" }}>(optional)</span>
                </label>
                <textarea
                  className="bk-input bk-textarea"
                  placeholder={
                    isTeenAuth && !includesHaircut
                      ? "Any care instructions? (e.g. trim nails short, no polish, sensitive feet...)"
                      : "Anything specific you'd like? (e.g. low fade, leave top long...)"
                  }
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                />
              </div>
            </div>

            {/* Summary */}
            <div className="bk-summary">
              <div className="bk-summary-row"><span>Service</span><span>{selectionSummary.serviceLabel}</span></div>
              {isTeenAuth && (
                <>
                  <div className="bk-summary-row"><span>Teen Client</span><span>{teenName.trim() || "—"}</span></div>
                  {includesHaircut && (
                    <div className="bk-summary-row"><span>Locked Style</span><span style={{ color: "#c5a059" }}>{resolvedApprovedStyle || "—"}</span></div>
                  )}
                  <div className="bk-summary-row"><span>Payment Mode</span><span>{paymentMethod === "transfer" ? "Parent Bank Transfer" : "Pay at Salon (Cash / Card / Transfer)"}</span></div>
                </>
              )}
              <div className="bk-summary-row"><span>Date & Time</span><span>{selectedDate} @ {selectedTime}</span></div>
              <div className="bk-summary-row"><span>Duration</span><span>~{selectionSummary.duration} min</span></div>
              <div className="bk-summary-row bk-summary-total"><span>Total</span><span>₦{selectionSummary.price.toLocaleString()}</span></div>
            </div>

            <div className="bk-nav-row">
              <button className="bk-btn-outline" onClick={() => setStep(2)}>← BACK</button>
              <button
                className="bk-btn-gold"
                disabled={
                  !name.trim() ||
                  !phone.trim() ||
                  (isTeenAuth && (!teenName.trim() || (includesHaircut && !resolvedApprovedStyle))) ||
                  isSubmitting
                }
                onClick={handleSubmit}
              >
                {isSubmitting ? (
                  <><span className="bk-spinner" /> JOINING QUEUE...</>
                ) : (
                  <>{isTeenAuth ? "🔐 GENERATE AUTH CODE & BOOK" : "✂️ JOIN THE QUEUE"}</>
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
