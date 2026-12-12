import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { securityEngine } from "../utils/security";
import { db } from "../firebase";
import { useNavigate } from "react-router-dom";
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  orderBy,
  getDocs,
  Timestamp,
  writeBatch,
  addDoc,
  increment,
  runTransaction,
} from "firebase/firestore";
import "./AdminDashboard.css";
import { useNotifications } from "../hooks/useNotifications";
import { useToast } from "../context/ToastContext";
import { useModal } from "../context/ModalContext";
import { soundEffects } from "../utils/soundEffects";
import { SERVICES_CATALOG, ARTISANS } from "../data/salonData";
import { LuxuryIcon } from "../components/LuxuryIcon";
import { CounterQRModal } from "../components/CounterQRModal";
import { exportDailyPdfReport } from "../utils/pdfExport";
import type { Booking, MessageItem } from "../types";
import {
  getDaysSinceVisit,
  LOYALTY_TARGET_VISITS,
  toMillis,
  type LoyaltyClient,
} from "../types/loyalty";
import {
  HOLD_BANK_DETAILS,
  isHoldPastPickup,
  type AccessoryHold,
} from "../types/accessories";
import { buildParentContactWhatsAppUrl } from "../data/teenAuth";

// Helper to calculate exact date/time
const parseTimeWithDate = (timeStr: string, dateStr: string) => {
  if (!timeStr) return new Date();

  let time = timeStr;
  let modifier = "";

  if (timeStr.includes(" ")) {
    [time, modifier] = timeStr.split(" ");
  }

  let [hours, minutes] = time.split(":").map(Number);

  if (modifier === "PM" && hours < 12) hours += 12;
  if (modifier === "AM" && hours === 12) hours = 0;

  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day, hours, minutes);
};

// In-Chair Session Timer Component
const SessionTimer: React.FC<{
  startTime: any;
  duration: number;
  onTimeUp: () => void;
}> = ({ startTime, duration, onTimeUp }) => {
  const [timeLeft, setTimeLeft] = useState("");
  const hasTriggered = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!startTime) return;
      const start = startTime.toDate ? startTime.toDate() : new Date(startTime);
      const end = start.getTime() + (duration || 30) * 60000;
      const now = new Date().getTime();
      const diff = end - now;

      if (diff <= 0) {
        setTimeLeft("TIME REACHED");
        if (!hasTriggered.current) {
          onTimeUp();
          hasTriggered.current = true;
        }
      } else {
        const mins = Math.floor(diff / 60000);
        const secs = Math.floor((diff % 60000) / 1000);
        setTimeLeft(`${mins}:${secs < 10 ? "0" : ""}${secs}`);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime, duration, onTimeUp]);

  return <span className="timer-text">{timeLeft}</span>;
};

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { permission, requestPermission, sendNotification } = useNotifications();
  const toast = useToast();
  const modal = useModal();

  const [isAdmin, setIsAdmin] = useState(
    () => securityEngine.isSessionValid()
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [isShaking, setIsShaking] = useState(false);
  const [lockoutCountdown, setLockoutCountdown] = useState(0);
  const [showStats, setShowStats] = useState(false);
  const [activeTab, setActiveTab] = useState<"queue" | "audit" | "messages" | "waitlist" | "reviews" | "loyalty" | "holds">("queue");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [projectedRevenue, setProjectedRevenue] = useState(0);
  const [history, setHistory] = useState<any[]>([]);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [waitlist, setWaitlist] = useState<any[]>([]);
  const [waitlistFilter, setWaitlistFilter] = useState<"all" | "pending" | "contacted">("all");
  const [reviewsList, setReviewsList] = useState<any[]>([]);
  const [loyaltyClients, setLoyaltyClients] = useState<LoyaltyClient[]>([]);
  const [loyaltyFilter, setLoyaltyFilter] = useState<"all" | "due" | "free">("all");
  const [loyaltySearch, setLoyaltySearch] = useState("");
  const [inactivityDays, setInactivityDays] = useState<14 | 21 | 30>(14);
  const [showCounterQRModal, setShowCounterQRModal] = useState(false);
  const [accessoryHolds, setAccessoryHolds] = useState<AccessoryHold[]>([]);
  const [holdsFilter, setHoldsFilter] = useState<"all" | "held" | "expired" | "completed" | "released">("all");
  const [holdsSearch, setHoldsSearch] = useState("");
  const [queueSearch, setQueueSearch] = useState("");
  const [teenOnlyFilter, setTeenOnlyFilter] = useState(false);
  const [commissionRate, setCommissionRate] = useState<number>(40); // 40% to barber, 60% to salon
  const [stats, setStats] = useState({
    revenue: 0,
    barberEarnings: {} as Record<string, number>,
  });

  const [selectedDate, setSelectedDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [showAllUpcoming, setShowAllUpcoming] = useState(true);

  // Quick Walk-in Modal State
  const [showWalkinModal, setShowWalkinModal] = useState(false);
  const [walkinName, setWalkinName] = useState("");
  const [walkinPhone, setWalkinPhone] = useState("");
  const [walkinService, setWalkinService] = useState(SERVICES_CATALOG[0].name);
  const [walkinArtisan, setWalkinArtisan] = useState(ARTISANS[0].name);
  const [walkinLoading, setWalkinLoading] = useState(false);

  const prevBookingsCount = useRef<number | null>(null);
  const prevMessagesCount = useRef<number | null>(null);
  const prevWaitlistCount = useRef<number | null>(null);
  const prevReviewsCount = useRef<number | null>(null);
  const alertedBookings = useRef(new Set());

  // Request notification permission if not yet granted
  useEffect(() => {
    if (isAdmin && permission === "default") {
      requestPermission();
    }
  }, [isAdmin, permission, requestPermission]);

  // Session expiry heartbeat — auto-logout when session token expires
  useEffect(() => {
    if (!isAdmin) return;
    const heartbeat = setInterval(() => {
      if (!securityEngine.isSessionValid()) {
        setIsAdmin(false);
        setPassword("");
        toast.info("Session expired. Please re-authenticate.", "Session Expired");
      }
    }, 30_000); // Check every 30 seconds
    return () => clearInterval(heartbeat);
  }, [isAdmin, toast]);

  // Lockout countdown timer
  useEffect(() => {
    if (lockoutCountdown <= 0) return;
    const tick = setInterval(() => {
      setLockoutCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(tick);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [lockoutCountdown]);

  // Secure login handler
  const handleSecureLogin = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (loginLoading) return;

    // Check lockout first
    const lockout = securityEngine.getLockoutState();
    if (lockout.lockedUntil && Date.now() < lockout.lockedUntil) {
      const secs = Math.ceil((lockout.lockedUntil - Date.now()) / 1000);
      setLockoutCountdown(secs);
      setLoginError(`Too many failed attempts. Try again in ${secs}s.`);
      return;
    }

    if (!password.trim()) {
      setLoginError("Please enter your passcode.");
      return;
    }

    setLoginLoading(true);
    setLoginError("");

    try {
      const isValid = await securityEngine.verifyPasscode(password);

      if (isValid) {
        await securityEngine.createSession();
        await requestPermission();
        setIsAdmin(true);
        setPassword("");
        soundEffects.playSuccessChime();
        toast.success("Welcome to Staff Operations Console", "Authenticated");
      } else {
        const result = securityEngine.recordFailedAttempt();
        soundEffects.playSoftClick();
        setIsShaking(true);
        setTimeout(() => setIsShaking(false), 500);

        if (result.isLocked) {
          setLockoutCountdown(result.secondsRemaining);
          setLoginError(
            `Console locked for ${result.secondsRemaining}s due to consecutive failed attempts.`
          );
        } else {
          const remaining = 5 - securityEngine.getLockoutState().failedAttempts;
          setLoginError(
            `Invalid passcode. ${remaining} attempt${remaining !== 1 ? "s" : ""} remaining before lockout.`
          );
        }
      }
    } catch {
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      setLoginError("Authentication error. Please try again.");
    } finally {
      setLoginLoading(false);
    }
  }, [password, loginLoading, requestPermission, toast]);

  // Session start scheduler
  useEffect(() => {
    if (!isAdmin) return;
    const precisionClock = setInterval(() => {
      const now = new Date();
      bookings.forEach((b) => {
        if (b.status === "active") {
          const scheduled = parseTimeWithDate(b.time, b.date || selectedDate);

          if (now >= scheduled && !alertedBookings.current.has(b.id)) {
            soundEffects.playAdminNewBooking();
            alertedBookings.current.add(b.id);

            // Trigger customer notification flag in Firestore
            updateDoc(doc(db, "queue", b.id), { isReady: true });

            sendNotification(`SALON: Session Start`, {
              body: `Time for ${b.customerName}'s ${b.time} appointment.`,
              tag: `admin-alert-${b.id}`,
            });

            toast.info(`Appointment time reached for ${b.customerName}!`, "Session Scheduled");
          }
        }
      });
    }, 1000);
    return () => clearInterval(precisionClock);
  }, [isAdmin, bookings, selectedDate, sendNotification, toast]);

  // Main Live Data Listeners
  useEffect(() => {
    if (!isAdmin) return;

    // 1. Live Bookings (show all upcoming by default, or filter by selectedDate)
    const liveQuery = showAllUpcoming
      ? query(collection(db, "queue"), where("status", "in", ["active", "in-chair"]))
      : query(
          collection(db, "queue"),
          where("status", "in", ["active", "in-chair"]),
          where("date", "==", selectedDate)
        );

    const unsubLive = onSnapshot(
      liveQuery,
      (snap) => {
        const currentDocs = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as Booking[];

        const liveTotal = currentDocs.reduce(
          (acc, curr) => acc + (Number(curr.price) || 0),
          0
        );
        setProjectedRevenue(liveTotal);

        if (
          prevBookingsCount.current !== null &&
          currentDocs.length > prevBookingsCount.current
        ) {
          soundEffects.playAdminNewBooking();
          toast.success("A new appointment reservation was booked!", "New Booking");
        }
        prevBookingsCount.current = currentDocs.length;
        setBookings(
          currentDocs.sort((a, b) => {
            const dateCmp = (a.date || "").localeCompare(b.date || "");
            return dateCmp !== 0 ? dateCmp : (a.time || "").localeCompare(b.time || "");
          })
        );
      }
    );

    // 2. Completed History for Stats
    const unsubStats = onSnapshot(
      query(
        collection(db, "queue"),
        where("status", "==", "completed"),
        where("date", "==", selectedDate)
      ),
      (snap) => {
        let dRev = 0;
        const earningsMap: Record<string, number> = {};
        const historyDocs: any[] = [];

        snap.docs.forEach((d) => {
          const data = d.data();
          const price = Number(data.price || 0);
          dRev += price;
          const packageLabel = data.package || data.service || "Cut Session";
          earningsMap[packageLabel] = (earningsMap[packageLabel] || 0) + price;

          const compDate = data.completedAt?.toDate() || new Date();
          historyDocs.push({
            id: d.id,
            ...data,
            displayTime: compDate.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
            rawComp: compDate.getTime(),
          });
        });

        setStats({ revenue: dRev, barberEarnings: earningsMap });
        setHistory(historyDocs.sort((a, b) => b.rawComp - a.rawComp));
      }
    );

    // 3. Customer Messages
    const unsubMsg = onSnapshot(
      query(collection(db, "message"), orderBy("createdAt", "desc")),
      (snap) => {
        const msgDocs = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as MessageItem[];

        if (
          prevMessagesCount.current !== null &&
          msgDocs.length > prevMessagesCount.current
        ) {
          soundEffects.playAdminNewBooking();
          toast.info("A new customer message has arrived.", "New Inquiry");
        }
        prevMessagesCount.current = msgDocs.length;
        setMessages(msgDocs);
      }
    );

    // 4. Launch Waitlist Leads
    const unsubWaitlist = onSnapshot(
      query(collection(db, "waitlist"), orderBy("createdAt", "desc")),
      (snap) => {
        const wlDocs = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));

        if (
          prevWaitlistCount.current !== null &&
          wlDocs.length > prevWaitlistCount.current
        ) {
          soundEffects.playAdminNewBooking();
          toast.info("A new VIP guest joined the launch waitlist!", "New Waitlist Lead");
        }
        prevWaitlistCount.current = wlDocs.length;
        setWaitlist(wlDocs);
      }
    );

    // 5. Live Client Reviews
    const unsubReviews = onSnapshot(
      query(collection(db, "reviews"), orderBy("createdAt", "desc")),
      (snap) => {
        const revDocs = snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));

        if (
          prevReviewsCount.current !== null &&
          revDocs.length > prevReviewsCount.current
        ) {
          soundEffects.playAdminNewBooking();
          toast.success("A client just posted a new live review!", "New Review");
        }
        prevReviewsCount.current = revDocs.length;
        setReviewsList(revDocs);
      }
    );

    // 6. Loyalty Clients
    const unsubLoyalty = onSnapshot(
      query(collection(db, "loyalty_clients"), orderBy("lastVisitAt", "desc")),
      (snap) => {
        const docs = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<LoyaltyClient, "id">),
        }));
        setLoyaltyClients(docs);
      },
      (err) => {
        console.error("Loyalty sync error:", err);
      }
    );

    // 7. Accessory Lock-In Holds
    const unsubHolds = onSnapshot(
      query(collection(db, "accessory_holds"), orderBy("createdAt", "desc")),
      (snap) => {
        const docs = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AccessoryHold, "id">),
        }));
        setAccessoryHolds(docs);
      },
      (err) => {
        console.error("Accessory holds sync error:", err);
      }
    );

    return () => {
      unsubLive();
      unsubStats();
      unsubMsg();
      unsubWaitlist();
      unsubReviews();
      unsubLoyalty();
      unsubHolds();
    };
  }, [isAdmin, selectedDate, showAllUpcoming, toast]);

  // Quick Walk-in Insertion
  const handleQuickWalkin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkinName.trim()) {
      toast.error("Please enter the guest's name.");
      return;
    }

    setWalkinLoading(true);
    try {
      const matchedService = SERVICES_CATALOG.find((s) => s.name === walkinService) || SERVICES_CATALOG[0];

      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

      await addDoc(collection(db, "queue"), {
        customerName: walkinName.trim() + " (Walk-in)",
        phone: walkinPhone.trim() || "Walk-in Guest",
        service: matchedService.name,
        services: [matchedService.name],
        price: matchedService.price,
        totalPrice: matchedService.price,
        duration: matchedService.duration,
        artisan: walkinArtisan,
        date: selectedDate,
        time: timeStr,
        status: "active",
        isReady: true,
        createdAt: serverTimestamp(),
      });

      setWalkinName("");
      setWalkinPhone("");
      setShowWalkinModal(false);
      soundEffects.playSuccessChime();
      toast.success("Walk-in client added to live queue!", "Queue Updated");
    } catch (err: any) {
      toast.error("Failed to add walk-in: " + err.message);
    } finally {
      setWalkinLoading(false);
    }
  };

  // Delay Session +15 Minutes
  const handleDelaySession = async (b: Booking) => {
    try {
      const scheduled = parseTimeWithDate(b.time, selectedDate);
      const newTime = new Date(scheduled.getTime() + 15 * 60000);
      const newTimeStr = newTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

      await updateDoc(doc(db, "queue", b.id), {
        time: newTimeStr,
      });
      soundEffects.playSoftClick();
      toast.info(`Session delayed by 15 mins for ${b.customerName} (New time: ${newTimeStr})`);
    } catch (err: any) {
      toast.error("Error delaying session: " + err.message);
    }
  };

  // Mark Client as No-Show
  const handleMarkNoShow = async (id: string, name: string) => {
    const confirmed = await modal.confirm({
      title: "Mark No-Show?",
      message: `Are you sure you want to mark ${name} as a no-show? This will release the chair.`,
      confirmText: "MARK NO-SHOW",
      cancelText: "CANCEL",
      isDestructive: true,
    });

    if (confirmed) {
      try {
        await updateDoc(doc(db, "queue", id), {
          status: "no-show",
        });
        const target = bookings.find((b) => b.id === id);
        if (target?.date && target?.time) {
          deleteDoc(doc(db, "slot_locks", `${target.date}_${target.time}`)).catch(() => {});
        }
        soundEffects.playSoftClick();
        toast.warning(`${name} marked as no-show.`);
      } catch (err: any) {
        toast.error("Error updating status: " + err.message);
      }
    }
  };

  // Delete Booking
  const handleDeleteBooking = async (id: string) => {
    const confirmed = await modal.confirm({
      title: "Delete Record?",
      message: "Are you sure you want to remove this booking from the active queue?",
      confirmText: "DELETE",
      isDestructive: true,
    });

    if (confirmed) {
      try {
        const target = bookings.find((b) => b.id === id);
        await deleteDoc(doc(db, "queue", id));
        if (target?.date && target?.time) {
          deleteDoc(doc(db, "slot_locks", `${target.date}_${target.time}`)).catch(() => {});
        }
        soundEffects.playSoftClick();
        toast.info("Booking removed from schedule.");
      } catch (err: any) {
        toast.error("Failed to delete booking: " + err.message);
      }
    }
  };

  // Export PDF Statement
  const handleExportPDF = () => {
    try {
      soundEffects.playSoftClick();
      const salonNet = Math.round(stats.revenue * ((100 - commissionRate) / 100));
      const artisanPool = Math.round(stats.revenue * (commissionRate / 100));

      exportDailyPdfReport({
        date: selectedDate,
        totalGross: stats.revenue,
        salonNet,
        artisanPool,
        commissionRate,
        barberEarnings: stats.barberEarnings,
        bookings,
        history,
      });
      toast.success("Financial statement PDF generated!");
    } catch (err: any) {
      toast.error("Failed to generate PDF: " + err.message);
    }
  };

  // Archive Cleanup
  const handleCleanup = async () => {
    const confirmed = await modal.confirm({
      title: "Prune Old Records?",
      message: "This will permanently purge completed bookings older than 30 days.",
      confirmText: "PURGE ARCHIVES",
      isDestructive: true,
    });

    if (!confirmed) return;

    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const q = query(
        collection(db, "queue"),
        where("status", "==", "completed"),
        where("completedAt", "<=", Timestamp.fromDate(thirtyDaysAgo))
      );

      const snapshot = await getDocs(q);
      const batch = writeBatch(db);
      snapshot.docs.forEach((d) => batch.delete(d.ref));

      await batch.commit();
      toast.success(`Cleanup successful! Pruned ${snapshot.size} archived records.`);
    } catch (error: any) {
      toast.error("Cleanup failed: " + error.message);
    }
  };

  // Teen Auth & Queue Action Helpers
  const handleAdvanceBookingStatus = (b: Booking) => {
    const newStatus = b.status === "active" ? "in-chair" : "completed";
    const updateData: Record<string, any> = { status: newStatus };

    if (newStatus === "in-chair") {
      updateData.sessionStartedAt = serverTimestamp();
      if (b.isTeenAuth) {
        updateData.authStatus = "verified";
        updateData.authVerifiedAt = serverTimestamp();
      }
      soundEffects.playSuccessChime();
      toast.success(
        b.isTeenAuth && b.authCode
          ? `Authenticated ${b.authCode} — ${b.teenName || b.customerName} is now in the chair!`
          : `${b.customerName} is now in the chair!`
      );
    } else {
      updateData.completedAt = serverTimestamp();
      if (b.isTeenAuth) {
        updateData.authStatus = "completed";
      }
      if (b.date && b.time) {
        deleteDoc(doc(db, "slot_locks", `${b.date}_${b.time}`)).catch(() => {});
      }
      soundEffects.playSuccessChime();
      toast.success(`Session completed & settled for ${b.customerName}!`);
    }

    updateDoc(doc(db, "queue", b.id), updateData).catch((err) => {
      toast.error("Failed to update status: " + (err?.message || "Unknown error"));
    });
  };

  const handleMarkTeenTransferPaid = (b: Booking) => {
    updateDoc(doc(db, "queue", b.id), { paymentVerified: true })
      .then(() => {
        soundEffects.playSuccessChime();
        toast.success(`Bank transfer marked PAID for ${b.teenName || b.customerName} (${b.authCode || ""}).`);
      })
      .catch((err) => {
        toast.error("Could not update transfer status: " + (err?.message || "Unknown error"));
      });
  };

  // Derived KPI metrics
  const kpis = useMemo(() => {
    const inChairCount = bookings.filter((b) => b.status === "in-chair").length;
    const queueCount = bookings.filter((b) => b.status === "active").length;
    const totalDayValue = stats.revenue + projectedRevenue;
    return { inChairCount, queueCount, totalDayValue };
  }, [bookings, stats.revenue, projectedRevenue]);

  const unreadMessagesCount = useMemo(
    () => messages.filter((m) => m.status === "unread").length,
    [messages]
  );

  // --- SECURE MODERNIZED AUTHENTICATION CONSOLE ---
  if (!isAdmin) {
    const lockout = securityEngine.getLockoutState();
    const isLockedOut = lockoutCountdown > 0 || (lockout.lockedUntil !== null && Date.now() < lockout.lockedUntil);

    return (
      <div className="login-container">
        {/* Top Back Navigation */}
        <div className="auth-topbar">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="auth-back-btn"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 19l-7-7 7-7"/>
            </svg>
            <span>RETURN TO SALON</span>
          </button>
        </div>

        {/* Centerpiece Luxury Glass Card */}
        <div className={`login-card ${isShaking ? "shake" : ""}`}>
          {/* Security Shield Badge */}
          <div className="auth-shield-badge">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#c5a059" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              <path d="M9 12l2 2 4-4"/>
            </svg>
          </div>

          <span className="auth-eyebrow">CAD CUTZ SALON</span>
          <h2 className="login-title serif">Staff Operations</h2>
          <p className="auth-subtitle">
            Secure management console. Enter your master artisan passcode to initialize operations.
          </p>

          {/* Error / Lockout Alert Banner */}
          {loginError && (
            <div className={`auth-alert-banner ${isLockedOut ? "locked" : "error"}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={isLockedOut ? "#ef4444" : "#f87171"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: "2px" }}>
                {isLockedOut ? (
                  <>
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                  </>
                ) : (
                  <>
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                  </>
                )}
              </svg>
              <div style={{ flex: 1 }}>
                <div className="auth-alert-text">{loginError}</div>
                {lockoutCountdown > 0 && (
                  <div className="auth-lockout-timer">
                    <span>â± ACCESS LOCKED:</span>
                    <span>{lockoutCountdown}s remaining</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Form */}
          <form className="login-form" onSubmit={handleSecureLogin}>
            <div className="auth-input-wrapper">
              <div className="auth-input-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              </div>

              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter Staff Passcode"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (loginError) setLoginError("");
                }}
                className="login-input"
                autoFocus
                disabled={isLockedOut || loginLoading}
                autoComplete="current-password"
                spellCheck="false"
              />

              {/* Show / Hide Toggle Button */}
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="auth-toggle-btn"
                title={showPassword ? "Hide Passcode" : "Show Passcode"}
                tabIndex={-1}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  {showPassword ? (
                    <>
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                      <line x1="1" y1="1" x2="23" y2="23"/>
                    </>
                  ) : (
                    <>
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </>
                  )}
                </svg>
              </button>
            </div>

            {/* Authenticate Submit Button */}
            <button
              type="submit"
              className="login-btn"
              disabled={isLockedOut || loginLoading}
            >
              {loginLoading ? (
                <>
                  <span className="login-spinner" />
                  <span>CHECKING...</span>
                </>
              ) : isLockedOut ? (
                <>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                  </svg>
                  <span>LOCKED ({lockoutCountdown}S)</span>
                </>
              ) : (
                <>
                  <span>SIGN IN</span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14M12 5l7 7-7 7"/>
                  </svg>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="auth-footer">
          <span>© {new Date().getFullYear()} CAD CUTZ • SALON DISPATCH SYSTEM</span>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-container">
      {/* --- TOP APP BAR --- */}
      <header className="admin-appbar">
        <div className="admin-brand">
          <span className="brand-logo-badge">CAD</span>
          <div className="brand-info">
            <h1 className="brand-title">STAFF DASHBOARD</h1>
            <span className="brand-status-indicator">
              <span className="pulse-dot" /> LIVE QUEUE
            </span>
          </div>
        </div>

        <div className="appbar-actions">
          <button
            onClick={() => setShowWalkinModal(true)}
            className="appbar-btn-primary"
          >
            <LuxuryIcon name="lightning" size={14} color="#000" />
            + QUICK WALK-IN
          </button>

          <button
            onClick={() => setShowStats(true)}
            className="appbar-icon-btn"
            title="Financial Insights & Splits"
          >
            <LuxuryIcon name="diamond" size={13} color="#c5a059" />
            <span>INSIGHTS</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="appbar-icon-btn"
            title="Export Daily Financial Statement"
          >
            <LuxuryIcon name="download" size={13} color="#c5a059" />
            <span>PDF</span>
          </button>

          <button
            onClick={() => navigate("/")}
            className="appbar-icon-btn"
            title="View Public Salon Site"
          >
            <span>SITE ↗</span>
          </button>

          <button
            onClick={() => {
              securityEngine.terminateSession();
              setIsAdmin(false);
              setPassword("");
              toast.info("Logged out of staff session.");
            }}
            className="appbar-icon-btn destructive"
            title="Logout"
          >
            <span>LOGOUT</span>
          </button>
        </div>
      </header>

      {/* --- EXECUTIVE KPI METRICS ROW --- */}
      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-label">TODAY'S TOTAL TURNOVER</span>
            <LuxuryIcon name="sparkle" size={14} color="#22c55e" />
          </div>
          <div className="kpi-value" style={{ color: "#22c55e" }}>
            ₦{kpis.totalDayValue.toLocaleString()}
          </div>
          <span className="kpi-subtext">
            Settled: ₦{stats.revenue.toLocaleString()} • Pending: ₦{projectedRevenue.toLocaleString()}
          </span>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-label">IN-CHAIR NOW</span>
            <LuxuryIcon name="scissors" size={14} color="#38bdf8" />
          </div>
          <div className="kpi-value" style={{ color: "#38bdf8" }}>
            {kpis.inChairCount} Active
          </div>
          <span className="kpi-subtext">Currently receiving treatments</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-label">WAITING IN QUEUE</span>
            <LuxuryIcon name="clock" size={14} color="#c5a059" />
          </div>
          <div className="kpi-value" style={{ color: "#c5a059" }}>
            {kpis.queueCount} Clients
          </div>
          <span className="kpi-subtext">Scheduled & awaiting seating</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-label">SETTLED SESSIONS</span>
            <LuxuryIcon name="check" size={14} color="#fff" />
          </div>
          <div className="kpi-value">
            {history.length} Done
          </div>
          <span className="kpi-subtext">Completed on {selectedDate}</span>
        </div>
      </section>

      {/* --- SEGMENTED TABS (MOBILE & DESKTOP SWITCHER) --- */}
      <nav className="segmented-nav">
        <button
          type="button"
          onClick={() => setActiveTab("queue")}
          className={`segmented-tab ${activeTab === "queue" ? "active" : ""}`}
        >
          <LuxuryIcon name="lightning" size={13} color={activeTab === "queue" ? "#c5a059" : "#888"} />
          <span>LIVE QUEUE ({bookings.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("audit")}
          className={`segmented-tab ${activeTab === "audit" ? "active" : ""}`}
        >
          <LuxuryIcon name="diamond" size={13} color={activeTab === "audit" ? "#c5a059" : "#888"} />
          <span>FINANCIAL AUDIT</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("messages")}
          className={`segmented-tab ${activeTab === "messages" ? "active" : ""}`}
        >
          <LuxuryIcon name="crown" size={13} color={activeTab === "messages" ? "#c5a059" : "#888"} />
          <span>INQUIRIES</span>
          {unreadMessagesCount > 0 && (
            <span className="tab-badge">{unreadMessagesCount}</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("waitlist")}
          className={`segmented-tab ${activeTab === "waitlist" ? "active" : ""}`}
        >
          <LuxuryIcon name="clock" size={13} color={activeTab === "waitlist" ? "#c5a059" : "#888"} />
          <span>WAITLIST ({waitlist.length})</span>
          {waitlist.filter((w) => w.status !== "contacted").length > 0 && (
            <span className="tab-badge">
              {waitlist.filter((w) => w.status !== "contacted").length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("reviews")}
          className={`segmented-tab ${activeTab === "reviews" ? "active" : ""}`}
        >
          <LuxuryIcon name="star" size={13} color={activeTab === "reviews" ? "#c5a059" : "#888"} />
          <span>REVIEWS ({reviewsList.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("loyalty")}
          className={`segmented-tab ${activeTab === "loyalty" ? "active" : ""}`}
        >
          <LuxuryIcon name="crown" size={13} color={activeTab === "loyalty" ? "#c5a059" : "#888"} />
          <span>LOYALTY ({loyaltyClients.length})</span>
          {loyaltyClients.filter((c) => (c.freeCutsAvailable || 0) > 0).length > 0 && (
            <span className="tab-badge">
              {loyaltyClients.filter((c) => (c.freeCutsAvailable || 0) > 0).length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("holds")}
          className={`segmented-tab ${activeTab === "holds" ? "active" : ""}`}
        >
          <LuxuryIcon name="accessories" size={13} color={activeTab === "holds" ? "#c5a059" : "#888"} />
          <span>ACCESSORY HOLDS ({accessoryHolds.length})</span>
          {accessoryHolds.filter((h) => h.status === "held").length > 0 && (
            <span className="tab-badge">
              {accessoryHolds.filter((h) => h.status === "held").length}
            </span>
          )}
        </button>
      </nav>

      {/* --- TAB 1: LIVE QUEUE & IN-CHAIR DISPATCH --- */}
      {activeTab === "queue" && (
        <div>
          {/* Date controls bar */}
          <div className="date-control-bar">
            <div className="date-preset-group" style={{ flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setShowAllUpcoming(true)}
                className={`date-preset-btn ${showAllUpcoming ? "active" : ""}`}
              >
                All Upcoming
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAllUpcoming(false);
                  setSelectedDate("2026-12-14");
                }}
                className={`date-preset-btn ${!showAllUpcoming && selectedDate === "2026-12-14" ? "active" : ""}`}
              >
                Dec 14
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAllUpcoming(false);
                  setSelectedDate(new Date().toISOString().split("T")[0]);
                }}
                className={`date-preset-btn ${!showAllUpcoming && selectedDate === new Date().toISOString().split("T")[0] ? "active" : ""}`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  const y = new Date();
                  y.setDate(y.getDate() - 1);
                  setShowAllUpcoming(false);
                  setSelectedDate(y.toISOString().split("T")[0]);
                }}
                className="date-preset-btn"
              >
                Yesterday
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "0.72rem", color: "#888", fontWeight: 700 }}>DATE:</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  setShowAllUpcoming(false);
                  setSelectedDate(e.target.value);
                }}
                className="date-input-picker"
              />
            </div>
          </div>

          <div className="admin-main-grid">
            {/* LEFT COLUMN: ACTIVE SESSIONS */}
            <div>
              {(() => {
                const q = queueSearch.trim().toLowerCase();
                const teenCount = bookings.filter((b) => b.isTeenAuth).length;
                const visibleBookings = bookings.filter((b) => {
                  if (teenOnlyFilter && !b.isTeenAuth) return false;
                  if (!q) return true;
                  return (
                    (b.customerName || "").toLowerCase().includes(q) ||
                    (b.teenName || "").toLowerCase().includes(q) ||
                    (b.parentName || "").toLowerCase().includes(q) ||
                    (b.parentPhone || "").toLowerCase().includes(q) ||
                    (b.phone || "").toLowerCase().includes(q) ||
                    (b.authCode || "").toLowerCase().includes(q) ||
                    (b.approvedStyle || "").toLowerCase().includes(q) ||
                    (b.service || "").toLowerCase().includes(q)
                  );
                });

                return (
                  <>
                    <div className="section-header-row" style={{ flexWrap: "wrap", gap: "10px" }}>
                      <h3 className="section-headline">
                        <LuxuryIcon name="chair" size={16} color="#c5a059" />
                        Active Appointments ({visibleBookings.length})
                      </h3>
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          onClick={() => setTeenOnlyFilter(false)}
                          className={`date-preset-btn ${!teenOnlyFilter ? "active" : ""}`}
                        >
                          All ({bookings.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setTeenOnlyFilter(true)}
                          className={`date-preset-btn ${teenOnlyFilter ? "active" : ""}`}
                        >
                          🔐 Teen Auth ({teenCount})
                        </button>
                      </div>
                    </div>

                    {/* Quick Auth Code / Client Search Bar */}
                    <div className="queue-lookup-bar">
                      <input
                        type="text"
                        className="queue-lookup-input"
                        placeholder="Lookup Auth Code (e.g. CAD-AUTH-...), teen or parent name..."
                        value={queueSearch}
                        onChange={(e) => setQueueSearch(e.target.value)}
                      />
                      {queueSearch.trim() && (
                        <button
                          type="button"
                          onClick={() => setQueueSearch("")}
                          className="queue-lookup-clear"
                          aria-label="Clear search"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    <div className="bookings-grid">
                      {visibleBookings.length === 0 ? (
                        <div style={{ gridColumn: "1 / -1", padding: "50px 20px", textAlign: "center", border: "1px dashed #222", borderRadius: "12px", background: "#0c0c0c" }}>
                          <div style={{ marginBottom: "12px" }}>
                            <LuxuryIcon name={q || teenOnlyFilter ? "search" : "chair"} size={32} color="#c5a059" />
                          </div>
                          <h4 className="serif" style={{ color: "#fff", fontSize: "1.2rem", margin: "0 0 6px" }}>
                            {q || teenOnlyFilter ? "No Matching Appointments" : "All Chairs Available"}
                          </h4>
                          <p style={{ fontSize: "0.8rem", color: "#777", margin: "0 auto", maxWidth: "340px" }}>
                            {q || teenOnlyFilter
                              ? "No active booking matches that Teen Auth code or filter."
                              : `No active reservations queued for ${selectedDate}. Use "+ QUICK WALK-IN" to seat an in-person guest.`}
                          </p>
                          {(q || teenOnlyFilter) && (
                            <button
                              type="button"
                              onClick={() => {
                                setQueueSearch("");
                                setTeenOnlyFilter(false);
                              }}
                              className="date-preset-btn active"
                              style={{ marginTop: "14px" }}
                            >
                              Show All Queue ({bookings.length})
                            </button>
                          )}
                        </div>
                      ) : (
                        visibleBookings.map((b) => {
                          const isInChair = b.status === "in-chair";
                          const isTeenVerified = Boolean(b.isTeenAuth && (b.authStatus === "verified" || isInChair));
                          const parentContactUrl = b.isTeenAuth
                            ? buildParentContactWhatsAppUrl(
                                b.parentPhone || b.phone,
                                isInChair
                                  ? `Hello ${b.parentName || "Parent"}, ${b.teenName || b.customerName}'s ${b.approvedStyle ? `haircut (${b.approvedStyle})` : b.service} at CAD CUTZ is completed! Auth Code: ${b.authCode || ""}.`
                                  : `Hello ${b.parentName || "Parent"}, quick check regarding ${b.teenName || b.customerName}'s Teen Auth appointment (${b.authCode || ""}) — Authorized: ${b.approvedStyle ? `${b.approvedStyle} (${b.service})` : b.service}. Please confirm any change here.`
                              )
                            : null;

                          return (
                            <div
                              key={b.id}
                              className={`booking-card ${isInChair ? "in-chair" : ""} ${b.isTeenAuth ? "teen-auth-card" : ""}`}
                            >
                              <div>
                                <div className="booking-card-top">
                                  <span className="time-slot-badge">
                                    <LuxuryIcon name="clock" size={12} color={isInChair ? "#22c55e" : "#c5a059"} />
                                    {b.time}
                                  </span>
                                  <span className="booking-price-tag">
                                    ₦{Number(b.price || 0).toLocaleString()}
                                  </span>
                                </div>

                                {b.isTeenAuth && (
                                  <div className="teen-badge-row">
                                    <span className={`teen-auth-pill ${isTeenVerified ? "verified" : ""}`}>
                                      🔐 {b.authCode || "TEEN AUTH"}
                                    </span>
                                    <span className={`teen-state-pill ${isTeenVerified ? "verified" : ""}`}>
                                      {isTeenVerified ? "AUTHENTICATED ✓" : "PENDING CODE CHECK"}
                                    </span>
                                  </div>
                                )}

                                <h3 className="booking-client-name">
                                  {b.isTeenAuth ? b.teenName || b.customerName : b.customerName}
                                </h3>
                                <p className="booking-service-title">{b.service}</p>

                                {b.isTeenAuth && (
                                  <div className="teen-auth-box">
                                    <div className="teen-info-line">
                                      <span>{b.approvedStyle ? "LOCKED HAIRCUT:" : "AUTHORIZED SERVICE:"}</span>
                                      <strong className="gold">{b.approvedStyle || b.service}</strong>
                                    </div>
                                    <div className="teen-info-line">
                                      <span>PARENT:</span>
                                      <strong>{b.parentName || "Parent"} ({b.parentPhone || b.phone})</strong>
                                    </div>
                                    {(b.note || b.notes) && (
                                      <div className="teen-info-line">
                                        <span>INSTRUCTION:</span>
                                        <strong>{b.note || b.notes}</strong>
                                      </div>
                                    )}
                                    <div className="teen-pay-row">
                                      {b.paymentMethod === "transfer" ? (
                                        b.paymentVerified ? (
                                          <span className="teen-pay-badge paid">✅ BANK TRANSFER PAID</span>
                                        ) : (
                                          <>
                                            <span className="teen-pay-badge pending">🏦 TRANSFER — CHECK WHATSAPP RECEIPT</span>
                                            <button
                                              type="button"
                                              onClick={() => handleMarkTeenTransferPaid(b)}
                                              className="teen-mark-paid-btn"
                                            >
                                              MARK PAID
                                            </button>
                                          </>
                                        )
                                      ) : (
                                        <span className="teen-pay-badge salon">💵 PAY IN SALON (CASH / CARD / TRANSFER)</span>
                                      )}
                                    </div>
                                  </div>
                                )}

                                <div className="booking-meta-row" style={{ marginTop: "8px" }}>
                                  {b.date && (
                                    <span>Date: <strong className="meta-artisan">{b.date}</strong></span>
                                  )}
                                  {b.artisan && (
                                    <span>Artisan: <strong className="meta-artisan">{b.artisan}</strong></span>
                                  )}
                                  {b.phone && b.phone !== "Walk-in Guest" && (
                                    <a href={`tel:${b.phone}`} className="meta-phone">
                                      <LuxuryIcon name="phone" size={11} color="#888" />
                                      {b.phone}
                                    </a>
                                  )}
                                </div>
                              </div>

                              {/* IN-CHAIR LIVE COUNTDOWN */}
                              {isInChair && (
                                <div className="session-timer-box">
                                  <span style={{ fontSize: "0.65rem", color: "#888", display: "block", letterSpacing: "1px", textTransform: "uppercase" }}>
                                    TIME REMAINING IN CHAIR
                                  </span>
                                  <SessionTimer
                                    startTime={b.sessionStartedAt}
                                    duration={b.duration}
                                    onTimeUp={() => {
                                      soundEffects.playSessionReadyAlert();
                                      toast.info(`Session for ${b.customerName} has reached allocated time.`);
                                    }}
                                  />
                                </div>
                              )}

                              {/* CONTROLS */}
                              <div className="card-actions-row">
                                <button
                                  type="button"
                                  onClick={() => handleAdvanceBookingStatus(b)}
                                  className="btn-primary-action"
                                >
                                  <LuxuryIcon name={b.status === "active" ? "lightning" : "check"} size={13} color={isInChair ? "#fff" : "#000"} />
                                  {b.status === "active"
                                    ? b.isTeenAuth && !isTeenVerified
                                      ? "AUTHENTICATE & START CUT"
                                      : "SEAT IN CHAIR"
                                    : "COMPLETE & SETTLE"}
                                </button>

                                <div className="card-secondary-group">
                                  {parentContactUrl && (
                                    <a
                                      href={parentContactUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="btn-secondary-action teen-wa-btn"
                                      title={isInChair ? "Notify Parent Done" : "Message Parent on WhatsApp"}
                                    >
                                      <LuxuryIcon name="whatsapp" size={12} color="#22c55e" />
                                      {isInChair ? "Notify Parent" : "Parent WA"}
                                    </a>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handleDelaySession(b)}
                                    className="btn-secondary-action"
                                    title="Delay 15 Minutes"
                                  >
                                    +15m
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleMarkNoShow(b.id, b.customerName)}
                                    className="btn-secondary-action danger"
                                    title="Mark No-Show"
                                  >
                                    No-Show
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteBooking(b.id)}
                                    className="btn-secondary-action danger"
                                    title="Delete Record"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </>
                );
              })()}
            </div>

            {/* RIGHT COLUMN: QUICK SETTLED OVERVIEW */}
            <div className="audit-container">
              <div className="section-header-row">
                <h3 className="section-headline" style={{ fontSize: "0.95rem" }}>
                  <LuxuryIcon name="check" size={14} color="#22c55e" />
                  Settled Today ({history.length})
                </h3>
                <span style={{ fontSize: "0.85rem", color: "#22c55e", fontWeight: 800 }}>
                  ₦{stats.revenue.toLocaleString()}
                </span>
              </div>

              <div className="audit-history-list">
                {history.length === 0 ? (
                  <p style={{ color: "#666", fontSize: "0.78rem", textAlign: "center", padding: "20px" }}>
                    No sessions settled yet for this date.
                  </p>
                ) : (
                  history.slice(0, 8).map((h: any) => (
                    <div key={h.id} className="history-card-item">
                      <div className="history-client-info">
                        <h5>{h.customerName}</h5>
                        <p>{h.package || h.service || "Cut Session"}</p>
                      </div>
                      <div className="history-amount-badge">
                        <span className="amount">+₦{Number(h.price || 0).toLocaleString()}</span>
                        <span className="time">{h.displayTime}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- TAB 2: FINANCIAL AUDIT & COMMISSION STATEMENT --- */}
      {activeTab === "audit" && (
        <div className="audit-container">
          <div className="section-header-row" style={{ flexWrap: "wrap", gap: "12px", marginBottom: "1.5rem" }}>
            <div>
              <h2 className="serif" style={{ fontSize: "1.4rem", margin: "0 0 4px" }}>
                Daily Sales &amp; Audit
              </h2>
              <p style={{ color: "#888", fontSize: "0.78rem", margin: 0 }}>
                Gross collections, net salon revenue, and package breakdown for {selectedDate}.
              </p>
            </div>

            <button
              onClick={handleExportPDF}
              className="appbar-btn-primary"
            >
              <LuxuryIcon name="download" size={14} color="#000" />
              DOWNLOAD PDF REPORT
            </button>
          </div>

          <div className="audit-kpi-summary">
            <div>
              <span className="kpi-label">GROSS SETTLED REVENUE</span>
              <div className="kpi-value" style={{ color: "#22c55e" }}>
                ₦{stats.revenue.toLocaleString()}
              </div>
              <span className="kpi-subtext">{history.length} settled session{history.length !== 1 ? "s" : ""}</span>
            </div>
            <div>
              <span className="kpi-label">PENDING QUEUE VALUE</span>
              <div className="kpi-value" style={{ color: "#c5a059" }}>
                ₦{projectedRevenue.toLocaleString()}
              </div>
              <span className="kpi-subtext">{bookings.length} upcoming / in-chair</span>
            </div>
          </div>

          <h4 style={{ fontSize: "0.9rem", letterSpacing: "1px", color: "#fff", marginBottom: "12px", textTransform: "uppercase" }}>
            Package &amp; Service Revenue Breakdown
          </h4>

          {Object.keys(stats.barberEarnings).length === 0 ? (
            <p style={{ color: "#666", textAlign: "center", padding: "18px", fontSize: "0.82rem", background: "#070707", borderRadius: "10px", border: "1px dashed #222", marginBottom: "1.5rem" }}>
              No settled packages for {selectedDate} yet.
            </p>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "10px", marginBottom: "2rem" }}>
              {Object.entries(stats.barberEarnings).map(([name, val]: [string, any]) => {
                const percentage = stats.revenue > 0 ? Math.round((val / stats.revenue) * 100) : 0;

                return (
                  <div key={name} style={{ background: "#070707", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "10px", padding: "14px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px", gap: "8px" }}>
                      <span style={{ fontWeight: 800, color: "#fff", fontSize: "0.9rem" }}>{name}</span>
                      <span style={{ color: "#22c55e", fontWeight: 700, fontSize: "0.85rem", whiteSpace: "nowrap" }}>₦{val.toLocaleString()}</span>
                    </div>
                    <div style={{ fontSize: "0.72rem", color: "#c5a059", fontWeight: 600 }}>
                      {percentage}% of settled revenue
                    </div>
                    <div className="commission-progress-bar">
                      <div className="commission-progress-fill" style={{ width: `${percentage}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <h4 style={{ fontSize: "0.9rem", letterSpacing: "1px", color: "#fff", marginBottom: "12px", textTransform: "uppercase" }}>
            Complete Settled Transactions Log ({history.length})
          </h4>

          <div className="audit-history-list">
            {history.length === 0 ? (
              <p style={{ color: "#666", textAlign: "center", padding: "20px", fontSize: "0.82rem" }}>
                No completed records for {selectedDate}.
              </p>
            ) : (
              history.map((h: any) => (
                <div key={h.id} className="history-card-item">
                  <div className="history-client-info">
                    <h5>{h.customerName}</h5>
                    <p>{h.package || h.service || "Cut Session"} • {h.phone || "Walk-in"}</p>
                  </div>
                  <div className="history-amount-badge">
                    <span className="amount">+₦{Number(h.price || 0).toLocaleString()}</span>
                    <span className="time">{h.displayTime}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* --- TAB 3: CONCIERGE INQUIRIES --- */}
      {activeTab === "messages" && (
        <div className="messages-wrapper">
          <div className="section-header-row">
            <h3 className="section-headline">
              <LuxuryIcon name="crown" size={16} color="#c5a059" />
              Customer Messages ({messages.length})
            </h3>
          </div>

          {messages.length === 0 ? (
            <div style={{ textAlign: "center", padding: "60px 20px", background: "#0c0c0c", borderRadius: "12px", border: "1px dashed #222" }}>
              <p style={{ color: "#666", margin: 0, fontSize: "0.85rem" }}>
                No guest messages or inquiries in the inbox.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`inbox-card ${m.status === "unread" ? "unread" : ""}`}
              >
                <div className="inbox-card-header">
                  <div>
                    <h4 style={{ margin: "0 0 2px", color: "#c5a059", fontSize: "1rem", fontWeight: 700 }}>
                      {m.name || "Guest"}
                    </h4>
                    <p style={{ margin: 0, fontSize: "0.75rem", color: "#888" }}>
                      {m.email} {m.phone && `• ${m.phone}`}
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: "8px" }}>
                    {m.status === "unread" && (
                      <button
                        type="button"
                        onClick={() => {
                          updateDoc(doc(db, "message", m.id), { status: "read" });
                          toast.info("Message marked as read.");
                        }}
                        style={{
                          background: "transparent",
                          border: "1px solid #c5a059",
                          color: "#c5a059",
                          padding: "4px 10px",
                          borderRadius: "4px",
                          fontSize: "0.68rem",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        MARK READ
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={async () => {
                        const confirmed = await modal.confirm({
                          title: "Delete Message?",
                          message: "Permanently delete this inquiry from the inbox?",
                          confirmText: "DELETE",
                          isDestructive: true,
                        });
                        if (confirmed) {
                          deleteDoc(doc(db, "message", m.id));
                          toast.info("Message deleted.");
                        }
                      }}
                      style={{
                        background: "transparent",
                        border: "1px solid rgba(239, 68, 68, 0.3)",
                        color: "#ef4444",
                        padding: "4px 10px",
                        borderRadius: "4px",
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      DELETE
                    </button>
                  </div>
                </div>

                <p style={{ fontWeight: 700, fontSize: "0.9rem", color: "#fff", margin: "10px 0 6px" }}>
                  {m.subject}
                </p>
                <p style={{ color: "#bbb", fontSize: "0.82rem", lineHeight: 1.6, margin: 0 }}>
                  {m.message}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* --- TAB 4: LAUNCH WAITLIST FOLLOW-UPS --- */}
      {activeTab === "waitlist" && (
        <div className="messages-wrapper">
          <div className="section-header-row" style={{ flexWrap: "wrap", gap: "10px" }}>
            <h3 className="section-headline">
              <LuxuryIcon name="sparkle" size={16} color="#c5a059" />
              Grand Launch Waitlist ({waitlist.length})
            </h3>

            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {(["all", "pending", "contacted"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setWaitlistFilter(f)}
                  className={`date-preset-btn ${waitlistFilter === f ? "active" : ""}`}
                  style={{ textTransform: "capitalize" }}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {waitlist.filter((w) =>
            waitlistFilter === "all"
              ? true
              : waitlistFilter === "contacted"
              ? w.status === "contacted"
              : w.status !== "contacted"
          ).length === 0 ? (
            <div style={{ textAlign: "center", padding: "60px 20px", background: "#0c0c0c", borderRadius: "12px", border: "1px dashed #222" }}>
              <p style={{ color: "#666", margin: 0, fontSize: "0.85rem" }}>
                No waitlist leads in this view yet.
              </p>
            </div>
          ) : (
            waitlist
              .filter((w) =>
                waitlistFilter === "all"
                  ? true
                  : waitlistFilter === "contacted"
                  ? w.status === "contacted"
                  : w.status !== "contacted"
              )
              .map((w) => {
                const isContacted = w.status === "contacted";
                const digits = String(w.phone || "").replace(/\D/g, "");
                const intlPhone = digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
                const followUpText = encodeURIComponent(
                  `Hello ${w.name || "VIP Guest"}! Thank you for joining the CAD CUTZ Grand Opening Waitlist for December 13, 2026. We're reaching out to follow up with you ahead of launch day.`
                );

                return (
                  <div
                    key={w.id}
                    className={`inbox-card ${!isContacted ? "unread" : ""}`}
                  >
                    <div className="inbox-card-header" style={{ flexWrap: "wrap", gap: "10px" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <h4 style={{ margin: 0, color: "#c5a059", fontSize: "1rem", fontWeight: 700 }}>
                            {w.name || "Guest"}
                          </h4>
                          <span
                            style={{
                              fontSize: "0.62rem",
                              fontWeight: 800,
                              padding: "2px 8px",
                              borderRadius: "20px",
                              letterSpacing: "1px",
                              background: isContacted ? "rgba(34,197,94,0.12)" : "rgba(197,160,89,0.15)",
                              color: isContacted ? "#22c55e" : "#c5a059",
                              border: `1px solid ${isContacted ? "rgba(34,197,94,0.35)" : "rgba(197,160,89,0.35)"}`,
                            }}
                          >
                            {isContacted ? "CONTACTED" : "PENDING FOLLOW-UP"}
                          </span>
                        </div>
                        <p style={{ margin: "4px 0 0", fontSize: "0.78rem", color: "#bbb" }}>
                          📱 {w.phone} {w.email ? `• ✉️ ${w.email}` : ""}
                        </p>
                      </div>

                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {intlPhone && (
                          <a
                            href={`https://wa.me/${intlPhone}?text=${followUpText}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              background: "rgba(34,197,94,0.12)",
                              border: "1px solid rgba(34,197,94,0.35)",
                              color: "#22c55e",
                              padding: "5px 10px",
                              borderRadius: "6px",
                              fontSize: "0.68rem",
                              fontWeight: 800,
                              textDecoration: "none",
                            }}
                          >
                            WHATSAPP
                          </a>
                        )}

                        {w.phone && (
                          <a
                            href={`tel:${w.phone}`}
                            style={{
                              background: "rgba(255,255,255,0.05)",
                              border: "1px solid rgba(255,255,255,0.15)",
                              color: "#fff",
                              padding: "5px 10px",
                              borderRadius: "6px",
                              fontSize: "0.68rem",
                              fontWeight: 700,
                              textDecoration: "none",
                            }}
                          >
                            CALL
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            const nextStatus = isContacted ? "pending" : "contacted";
                            updateDoc(doc(db, "waitlist", w.id), { status: nextStatus });
                            toast.info(`Marked ${w.name} as ${nextStatus}.`);
                          }}
                          style={{
                            background: "transparent",
                            border: "1px solid #c5a059",
                            color: "#c5a059",
                            padding: "5px 10px",
                            borderRadius: "6px",
                            fontSize: "0.68rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          {isContacted ? "REOPEN" : "MARK CONTACTED"}
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            const confirmed = await modal.confirm({
                              title: "Remove Waitlist Lead?",
                              message: `Remove ${w.name} from the launch waitlist?`,
                              confirmText: "REMOVE",
                              isDestructive: true,
                            });
                            if (confirmed) {
                              deleteDoc(doc(db, "waitlist", w.id));
                              toast.info("Waitlist entry removed.");
                            }
                          }}
                          style={{
                            background: "transparent",
                            border: "1px solid rgba(239, 68, 68, 0.3)",
                            color: "#ef4444",
                            padding: "5px 10px",
                            borderRadius: "6px",
                            fontSize: "0.68rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          DELETE
                        </button>
                      </div>
                    </div>

                    {w.interest && (
                      <p style={{ fontWeight: 700, fontSize: "0.85rem", color: "#fff", margin: "10px 0 4px" }}>
                        Interested in: <span style={{ color: "#c5a059" }}>{w.interest}</span>
                      </p>
                    )}
                    {w.note && (
                      <p style={{ color: "#aaa", fontSize: "0.8rem", lineHeight: 1.5, margin: 0 }}>
                        Note: {w.note}
                      </p>
                    )}
                  </div>
                );
              })
          )}
        </div>
      )}

      {/* --- TAB 5: LIVE CLIENT REVIEWS --- */}
      {activeTab === "reviews" && (
        <div className="messages-wrapper">
          <div className="section-header-row" style={{ flexWrap: "wrap", gap: "10px" }}>
            <h3 className="section-headline">
              <LuxuryIcon name="star" size={16} color="#c5a059" />
              Live Client Reviews ({reviewsList.length})
            </h3>
            {reviewsList.length > 0 && (
              <span
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 800,
                  color: "#c5a059",
                  background: "rgba(197, 160, 89, 0.12)",
                  border: "1px solid rgba(197, 160, 89, 0.3)",
                  padding: "4px 12px",
                  borderRadius: "20px",
                }}
              >
                Avg Rating:{" "}
                {(
                  reviewsList.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) /
                  reviewsList.length
                ).toFixed(1)}{" "}
                / 5.0
              </span>
            )}
          </div>

          {reviewsList.length === 0 ? (
            <div style={{ textAlign: "center", padding: "60px 20px", background: "#0c0c0c", borderRadius: "12px", border: "1px dashed #222" }}>
              <p style={{ color: "#666", margin: 0, fontSize: "0.85rem" }}>
                No live client reviews submitted yet.
              </p>
            </div>
          ) : (
            reviewsList.map((rev) => {
              const isHidden = rev.status === "hidden";
              return (
                <div
                  key={rev.id}
                  className={`inbox-card ${!isHidden ? "unread" : ""}`}
                >
                  <div className="inbox-card-header" style={{ flexWrap: "wrap", gap: "10px" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                        <h4 style={{ margin: 0, color: "#c5a059", fontSize: "1rem", fontWeight: 700 }}>
                          {rev.name || "Client"}
                        </h4>
                        <span style={{ display: "inline-flex", gap: "2px" }}>
                          {Array.from({ length: Math.max(1, Math.min(5, Number(rev.rating) || 5)) }).map((_, i) => (
                            <LuxuryIcon key={i} name="star" size={12} color="#c5a059" />
                          ))}
                        </span>
                        <span
                          style={{
                            fontSize: "0.62rem",
                            fontWeight: 800,
                            padding: "2px 8px",
                            borderRadius: "20px",
                            letterSpacing: "1px",
                            background: isHidden ? "rgba(239,68,68,0.12)" : "rgba(34,197,94,0.12)",
                            color: isHidden ? "#f87171" : "#22c55e",
                            border: `1px solid ${isHidden ? "rgba(239,68,68,0.35)" : "rgba(34,197,94,0.35)"}`,
                          }}
                        >
                          {isHidden ? "HIDDEN" : "PUBLISHED"}
                        </span>
                      </div>
                      <p style={{ margin: "4px 0 0", fontSize: "0.75rem", color: "#888" }}>
                        {rev.title || "Verified Client"}
                      </p>
                    </div>

                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => {
                          const nextStatus = isHidden ? "published" : "hidden";
                          updateDoc(doc(db, "reviews", rev.id), { status: nextStatus });
                          toast.info(`Review ${nextStatus === "published" ? "published to site" : "hidden from site"}.`);
                        }}
                        style={{
                          background: "transparent",
                          border: "1px solid #c5a059",
                          color: "#c5a059",
                          padding: "5px 10px",
                          borderRadius: "6px",
                          fontSize: "0.68rem",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {isHidden ? "PUBLISH" : "HIDE"}
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          const confirmed = await modal.confirm({
                            title: "Delete Review?",
                            message: `Permanently delete ${rev.name || "this client"}'s review?`,
                            confirmText: "DELETE",
                            isDestructive: true,
                          });
                          if (confirmed) {
                            deleteDoc(doc(db, "reviews", rev.id));
                            toast.info("Review deleted.");
                          }
                        }}
                        style={{
                          background: "transparent",
                          border: "1px solid rgba(239, 68, 68, 0.3)",
                          color: "#ef4444",
                          padding: "5px 10px",
                          borderRadius: "6px",
                          fontSize: "0.68rem",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        DELETE
                      </button>
                    </div>
                  </div>

                  <p style={{ color: "#ddd", fontSize: "0.85rem", lineHeight: 1.6, margin: "10px 0 0", fontStyle: "italic" }}>
                    "{rev.quote}"
                  </p>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* --- TAB 6: LOYALTY & RETENTION --- */}
      {activeTab === "loyalty" && (() => {
        const q = loyaltySearch.trim().toLowerCase();
        const filteredLoyalty = loyaltyClients.filter((c) => {
          const days = getDaysSinceVisit(c.lastVisitAt);
          if (loyaltyFilter === "due" && days < inactivityDays) return false;
          if (loyaltyFilter === "free" && (c.freeCutsAvailable || 0) <= 0) return false;
          if (!q) return true;
          return (
            c.name.toLowerCase().includes(q) ||
            c.phone.toLowerCase().includes(q) ||
            (c.voucherCode || "").toLowerCase().includes(q)
          );
        });

        const freeReadyCount = loyaltyClients.filter((c) => (c.freeCutsAvailable || 0) > 0).length;
        const dueCount = loyaltyClients.filter((c) => getDaysSinceVisit(c.lastVisitAt) >= inactivityDays).length;

        return (
          <div className="messages-wrapper">
            <div className="section-header-row" style={{ flexWrap: "wrap", gap: "10px" }}>
              <h3 className="section-headline">
                <LuxuryIcon name="crown" size={16} color="#c5a059" />
                Loyalty Club ({loyaltyClients.length})
              </h3>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                <select
                  value={inactivityDays}
                  onChange={(e) => setInactivityDays(Number(e.target.value) as 14 | 21 | 30)}
                  aria-label="Inactivity threshold"
                  style={{
                    background: "#0c0c0c",
                    border: "1px solid rgba(197, 160, 89, 0.35)",
                    color: "#c5a059",
                    padding: "7px 12px",
                    borderRadius: "8px",
                    fontSize: "16px",
                    fontWeight: 700,
                  }}
                >
                  <option value={14}>Inactivity: 14+ Days</option>
                  <option value={21}>Inactivity: 21+ Days</option>
                  <option value={30}>Inactivity: 30+ Days</option>
                </select>

                <button
                  type="button"
                  onClick={() => setShowCounterQRModal(true)}
                  style={{
                    background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                    color: "#000",
                    border: "none",
                    padding: "8px 14px",
                    borderRadius: "8px",
                    fontSize: "0.74rem",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Print Counter QR
                </button>
              </div>
            </div>

            {/* Search & Filter Row */}
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "16px", alignItems: "center" }}>
              <input
                type="text"
                placeholder="Search name, phone, or voucher..."
                value={loyaltySearch}
                onChange={(e) => setLoyaltySearch(e.target.value)}
                style={{
                  flex: "1 1 220px",
                  background: "#0c0c0c",
                  border: "1px solid rgba(197, 160, 89, 0.25)",
                  color: "#fff",
                  padding: "9px 14px",
                  borderRadius: "8px",
                  fontSize: "16px",
                }}
              />
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {(
                  [
                    { id: "all", label: `All (${loyaltyClients.length})` },
                    { id: "due", label: `Due / Overdue (${dueCount})` },
                    { id: "free", label: `Free Cut Ready (${freeReadyCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLoyaltyFilter(tab.id)}
                    style={{
                      background: loyaltyFilter === tab.id ? "rgba(197,160,89,0.2)" : "#0c0c0c",
                      border: `1px solid ${loyaltyFilter === tab.id ? "#c5a059" : "rgba(255,255,255,0.12)"}`,
                      color: loyaltyFilter === tab.id ? "#c5a059" : "#888",
                      padding: "7px 12px",
                      borderRadius: "8px",
                      fontSize: "0.74rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredLoyalty.length === 0 ? (
              <div style={{ textAlign: "center", padding: "50px 20px", background: "#0c0c0c", borderRadius: "12px", border: "1px dashed #222" }}>
                <p style={{ color: "#666", margin: 0, fontSize: "0.85rem" }}>
                  No loyalty members match the current filter.
                </p>
              </div>
            ) : (
              filteredLoyalty.map((member) => {
                const daysAgo = getDaysSinceVisit(member.lastVisitAt);
                const isDue = daysAgo >= inactivityDays;
                const isOverdue = daysAgo >= Math.max(21, inactivityDays + 7);
                const hasFreeCut = (member.freeCutsAvailable || 0) > 0;
                const lastMs = toMillis(member.lastVisitAt);

                const waDigits = member.id.replace(/\D/g, "");
                const waText = hasFreeCut
                  ? `Hi ${member.name}, your FREE haircut (${member.voucherCode || "10th Cut Reward"}) is ready at CAD CUTZ! Book your chair anytime at https://cadcutz.com/booking`
                  : `Hi ${member.name}, it's been ${daysAgo} days since your last fresh cut at CAD CUTZ! You're at ${member.visits}/${LOYALTY_TARGET_VISITS} toward your free haircut. Book your next slot at https://cadcutz.com/booking`;

                return (
                  <div key={member.id} className={`inbox-card ${hasFreeCut || isDue ? "unread" : ""}`}>
                    <div className="inbox-card-header" style={{ flexWrap: "wrap", gap: "10px" }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <h4 style={{ margin: 0, color: "#c5a059", fontSize: "1rem", fontWeight: 700 }}>
                            {member.name}
                          </h4>
                          <span style={{ fontSize: "0.72rem", fontWeight: 800, color: "#fff", background: "rgba(255,255,255,0.08)", padding: "2px 8px", borderRadius: "20px" }}>
                            {member.visits}/{LOYALTY_TARGET_VISITS} Visits
                          </span>
                          {hasFreeCut && (
                            <span style={{ fontSize: "0.62rem", fontWeight: 800, padding: "2px 8px", borderRadius: "20px", background: "rgba(34,197,94,0.16)", color: "#22c55e", border: "1px solid rgba(34,197,94,0.4)" }}>
                              FREE CUT READY ({member.freeCutsAvailable})
                            </span>
                          )}
                          {isDue && (
                            <span style={{ fontSize: "0.62rem", fontWeight: 800, padding: "2px 8px", borderRadius: "20px", background: isOverdue ? "rgba(239,68,68,0.16)" : "rgba(245,158,11,0.16)", color: isOverdue ? "#f87171" : "#fbbf24", border: `1px solid ${isOverdue ? "rgba(239,68,68,0.4)" : "rgba(245,158,11,0.4)"}` }}>
                              {isOverdue ? `OVERDUE (${daysAgo}d)` : `DUE SOON (${daysAgo}d)`}
                            </span>
                          )}
                        </div>
                        <p style={{ margin: "4px 0 0", fontSize: "0.78rem", color: "#888", overflowWrap: "anywhere" }}>
                          {member.phone}
                          {member.email ? ` • ${member.email}` : ""} • Lifetime: {member.totalLifetimeVisits || member.visits}
                          {lastMs ? ` • Last Visit: ${new Date(lastMs).toLocaleDateString()}` : ""}
                          {member.voucherCode ? ` • Voucher: ${member.voucherCode}` : ""}
                        </p>
                      </div>

                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {hasFreeCut && (
                          <button
                            type="button"
                            onClick={async () => {
                              const confirmed = await modal.confirm({
                                title: "Redeem Free Haircut?",
                                message: `Mark 1 free haircut as redeemed for ${member.name}?`,
                                confirmText: "REDEEM",
                              });
                              if (!confirmed) return;
                              try {
                                await runTransaction(db, async (tx) => {
                                  const ref = doc(db, "loyalty_clients", member.id);
                                  const snap = await tx.get(ref);
                                  if (!snap.exists()) return;
                                  const current = Number(snap.data().freeCutsAvailable || 0);
                                  if (current <= 0) return;
                                  const nextFree = current - 1;
                                  tx.update(ref, {
                                    freeCutsAvailable: nextFree,
                                    voucherCode: nextFree === 0 ? null : snap.data().voucherCode || null,
                                  });
                                });
                                soundEffects.playSuccessChime();
                                toast.success(`Free haircut redeemed for ${member.name}!`);
                              } catch (err) {
                                console.error("Redeem error:", err);
                                toast.error("Could not redeem free cut. Please try again.");
                              }
                            }}
                            style={{
                              background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                              color: "#000",
                              border: "none",
                              padding: "6px 12px",
                              borderRadius: "6px",
                              fontSize: "0.7rem",
                              fontWeight: 800,
                              cursor: "pointer",
                            }}
                          >
                            REDEEM FREE CUT
                          </button>
                        )}

                        {waDigits && (
                          <a
                            href={`https://wa.me/${waDigits}?text=${encodeURIComponent(waText)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => {
                              updateDoc(doc(db, "loyalty_clients", member.id), {
                                lastReminderSentAt: serverTimestamp(),
                                reminderCount: increment(1),
                              }).catch(() => {});
                            }}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "5px",
                              background: "rgba(34, 197, 94, 0.14)",
                              border: "1px solid rgba(34, 197, 94, 0.4)",
                              color: "#22c55e",
                              padding: "6px 12px",
                              borderRadius: "6px",
                              fontSize: "0.7rem",
                              fontWeight: 800,
                              textDecoration: "none",
                            }}
                          >
                            <LuxuryIcon name="whatsapp" size={12} color="#22c55e" />
                            WHATSAPP REMIND ({member.reminderCount || 0})
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        );
      })()}

      <CounterQRModal
        isOpen={showCounterQRModal}
        onClose={() => setShowCounterQRModal(false)}
        onCopied={() => toast.success("Counter QR check-in link copied!")}
      />

      {/* --- TAB 7: ACCESSORY LOCK-IN HOLDS --- */}
      {activeTab === "holds" && (() => {
        const q = holdsSearch.trim().toLowerCase();
        const activeHeldCount = accessoryHolds.filter((h) => h.status === "held").length;
        const pastPickupCount = accessoryHolds.filter(
          (h) => h.status === "held" && isHoldPastPickup(h.pickupDate, h.pickupTime)
        ).length;

        const filteredHolds = accessoryHolds.filter((h) => {
          const past = h.status === "held" && isHoldPastPickup(h.pickupDate, h.pickupTime);
          if (holdsFilter === "held" && h.status !== "held") return false;
          if (holdsFilter === "expired" && !past) return false;
          if (holdsFilter === "completed" && h.status !== "completed") return false;
          if (holdsFilter === "released" && h.status !== "released") return false;
          if (!q) return true;
          const itemsText = (h.items || []).map((i) => i.name.toLowerCase()).join(" ");
          return (
            h.customerName.toLowerCase().includes(q) ||
            h.phone.toLowerCase().includes(q) ||
            h.holdCode.toLowerCase().includes(q) ||
            itemsText.includes(q)
          );
        });

        return (
          <div className="messages-wrapper">
            <div className="section-header-row" style={{ flexWrap: "wrap", gap: "10px" }}>
              <h3 className="section-headline">
                <LuxuryIcon name="accessories" size={16} color="#c5a059" />
                Accessory Lock-In Holds ({accessoryHolds.length})
              </h3>
              <span
                style={{
                  fontSize: "0.72rem",
                  color: "#c5a059",
                  background: "rgba(197, 160, 89, 0.1)",
                  border: "1px solid rgba(197, 160, 89, 0.3)",
                  padding: "6px 12px",
                  borderRadius: "8px",
                  fontWeight: 700,
                }}
              >
                Transfer Bank: {HOLD_BANK_DETAILS.bankName} • {HOLD_BANK_DETAILS.accountNumber}
              </span>
            </div>

            {/* Search & Filter Row */}
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "16px", alignItems: "center" }}>
              <input
                type="text"
                placeholder="Search customer, phone, hold code, or item..."
                value={holdsSearch}
                onChange={(e) => setHoldsSearch(e.target.value)}
                style={{
                  flex: "1 1 220px",
                  background: "#0c0c0c",
                  border: "1px solid rgba(197, 160, 89, 0.25)",
                  color: "#fff",
                  padding: "9px 14px",
                  borderRadius: "8px",
                  fontSize: "16px",
                }}
              />
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {(
                  [
                    { id: "all", label: `All (${accessoryHolds.length})` },
                    { id: "held", label: `Active Holds (${activeHeldCount})` },
                    { id: "expired", label: `Past Pickup (${pastPickupCount})` },
                    { id: "completed", label: "Completed" },
                    { id: "released", label: "Released" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHoldsFilter(tab.id)}
                    style={{
                      background: holdsFilter === tab.id ? "rgba(197,160,89,0.2)" : "#0c0c0c",
                      border: `1px solid ${holdsFilter === tab.id ? "#c5a059" : "rgba(255,255,255,0.12)"}`,
                      color: holdsFilter === tab.id ? "#c5a059" : "#888",
                      padding: "7px 12px",
                      borderRadius: "8px",
                      fontSize: "0.74rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredHolds.length === 0 ? (
              <div style={{ textAlign: "center", padding: "50px 20px", background: "#0c0c0c", borderRadius: "12px", border: "1px dashed #222" }}>
                <p style={{ color: "#666", margin: 0, fontSize: "0.85rem" }}>
                  No accessory lock-in holds match the current filter.
                </p>
              </div>
            ) : (
              filteredHolds.map((hold) => {
                const isHeld = hold.status === "held";
                const isPast = isHeld && isHoldPastPickup(hold.pickupDate, hold.pickupTime);
                const waDigits = (hold.normalizedPhone || hold.phone || "").replace(/\D/g, "");
                const itemSummary = (hold.items || [])
                  .map((i) => `${i.quantity}x ${i.name}`)
                  .join(", ");
                const waText = `Hi ${hold.customerName}, your CAD CUTZ accessory hold (${hold.holdCode}) is reserved for you until ${hold.pickupDate} at ${hold.pickupTime}: ${itemSummary}. Payment is card or bank transfer only (no cash): ${HOLD_BANK_DETAILS.bankName} / ${HOLD_BANK_DETAILS.accountName} / ${HOLD_BANK_DETAILS.accountNumber}.`;

                return (
                  <div key={hold.id} className={`inbox-card ${isHeld ? "unread" : ""}`}>
                    <div className="inbox-card-header" style={{ flexWrap: "wrap", gap: "10px" }}>
                      <div style={{ flex: "1 1 260px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <h4 style={{ margin: 0, color: "#c5a059", fontSize: "1rem", fontWeight: 700 }}>
                            {hold.customerName}
                          </h4>
                          <span style={{ fontSize: "0.7rem", fontWeight: 800, color: "#fff", background: "rgba(197,160,89,0.16)", border: "1px solid rgba(197,160,89,0.4)", padding: "2px 8px", borderRadius: "20px" }}>
                            {hold.holdCode}
                          </span>
                          <span
                            style={{
                              fontSize: "0.62rem",
                              fontWeight: 800,
                              padding: "2px 8px",
                              borderRadius: "20px",
                              background:
                                hold.status === "completed"
                                  ? "rgba(34,197,94,0.16)"
                                  : isPast
                                  ? "rgba(239,68,68,0.16)"
                                  : isHeld
                                  ? "rgba(245,158,11,0.16)"
                                  : "rgba(255,255,255,0.08)",
                              color:
                                hold.status === "completed"
                                  ? "#22c55e"
                                  : isPast
                                  ? "#f87171"
                                  : isHeld
                                  ? "#fbbf24"
                                  : "#888",
                              border: `1px solid ${
                                hold.status === "completed"
                                  ? "rgba(34,197,94,0.4)"
                                  : isPast
                                  ? "rgba(239,68,68,0.4)"
                                  : isHeld
                                  ? "rgba(245,158,11,0.4)"
                                  : "rgba(255,255,255,0.15)"
                              }`,
                            }}
                          >
                            {hold.status === "completed"
                              ? "PAID & PICKED UP"
                              : isPast
                              ? "PAST PICKUP TIME"
                              : isHeld
                              ? "ACTIVE HOLD"
                              : "RELEASED"}
                          </span>
                        </div>

                        <p style={{ margin: "4px 0 0", fontSize: "0.78rem", color: "#888", overflowWrap: "anywhere" }}>
                          {hold.phone} • Pickup: <strong style={{ color: "#ddd" }}>{hold.pickupDate} @ {hold.pickupTime}</strong> • {hold.totalQuantity} units
                          {typeof hold.estimatedTotal === "number" ? ` • ₦${hold.estimatedTotal.toLocaleString()}` : ""}
                        </p>

                        <div style={{ marginTop: "8px", padding: "8px 10px", background: "#080808", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.06)" }}>
                          {(hold.items || []).map((it, idx) => (
                            <div key={`${it.accessoryId}-${idx}`} style={{ fontSize: "0.8rem", color: "#ddd", padding: "2px 0" }}>
                              • <strong style={{ color: "#c5a059" }}>{it.quantity}×</strong> {it.name}
                            </div>
                          ))}
                          {hold.note && (
                            <div style={{ marginTop: "6px", fontSize: "0.76rem", color: "#999", fontStyle: "italic" }}>
                              Note: {hold.note}
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "flex-start" }}>
                        {isHeld && (
                          <>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await updateDoc(doc(db, "accessory_holds", hold.id), {
                                    status: "completed",
                                    updatedAt: serverTimestamp(),
                                  });
                                  soundEffects.playSuccessChime();
                                  toast.success(`Hold ${hold.holdCode} marked Paid & Picked Up!`);
                                } catch (err) {
                                  console.error(err);
                                  toast.error("Failed to update hold status.");
                                }
                              }}
                              style={{
                                background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                                color: "#000",
                                border: "none",
                                padding: "7px 12px",
                                borderRadius: "6px",
                                fontSize: "0.7rem",
                                fontWeight: 800,
                                cursor: "pointer",
                              }}
                            >
                              MARK PAID &amp; PICKED UP
                            </button>

                            <button
                              type="button"
                              onClick={async () => {
                                const confirmed = await modal.confirm({
                                  title: "Release Hold?",
                                  message: `Release reserved items for ${hold.customerName} (${hold.holdCode}) back to stock?`,
                                  confirmText: "RELEASE",
                                  isDestructive: true,
                                });
                                if (!confirmed) return;
                                try {
                                  await updateDoc(doc(db, "accessory_holds", hold.id), {
                                    status: "released",
                                    updatedAt: serverTimestamp(),
                                  });
                                  toast.info(`Hold ${hold.holdCode} released.`);
                                } catch (err) {
                                  console.error(err);
                                  toast.error("Failed to release hold.");
                                }
                              }}
                              style={{
                                background: "transparent",
                                border: "1px solid rgba(245, 158, 11, 0.45)",
                                color: "#fbbf24",
                                padding: "6px 12px",
                                borderRadius: "6px",
                                fontSize: "0.7rem",
                                fontWeight: 800,
                                cursor: "pointer",
                              }}
                            >
                              RELEASE HOLD
                            </button>
                          </>
                        )}

                        {waDigits && (
                          <a
                            href={`https://wa.me/${waDigits}?text=${encodeURIComponent(waText)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "5px",
                              background: "rgba(34, 197, 94, 0.14)",
                              border: "1px solid rgba(34, 197, 94, 0.4)",
                              color: "#22c55e",
                              padding: "6px 12px",
                              borderRadius: "6px",
                              fontSize: "0.7rem",
                              fontWeight: 800,
                              textDecoration: "none",
                            }}
                          >
                            <LuxuryIcon name="whatsapp" size={12} color="#22c55e" />
                            WHATSAPP
                          </a>
                        )}

                        <button
                          type="button"
                          onClick={async () => {
                            const confirmed = await modal.confirm({
                              title: "Delete Hold Record?",
                              message: `Permanently delete hold ${hold.holdCode} (${hold.customerName})?`,
                              confirmText: "DELETE",
                              isDestructive: true,
                            });
                            if (!confirmed) return;
                            try {
                              await deleteDoc(doc(db, "accessory_holds", hold.id));
                              toast.info("Hold record deleted.");
                            } catch (err) {
                              console.error(err);
                              toast.error("Failed to delete hold record.");
                            }
                          }}
                          style={{
                            background: "transparent",
                            border: "1px solid rgba(239, 68, 68, 0.3)",
                            color: "#ef4444",
                            padding: "6px 10px",
                            borderRadius: "6px",
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          DELETE
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        );
      })()}

      {/* --- QUICK WALK-IN MODAL --- */}
      {showWalkinModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.85)",
            backdropFilter: "blur(12px)",
            zIndex: 99999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
        >
          <div
            style={{
              background: "#0c0c0c",
              border: "1px solid rgba(197, 160, 89, 0.35)",
              borderRadius: "16px",
              padding: "clamp(20px, 4vw, 32px)",
              maxWidth: "460px",
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 25px 60px rgba(0, 0, 0, 0.9)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.2rem" }}>
              <h3 className="serif" style={{ fontSize: "1.3rem", margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                <LuxuryIcon name="lightning" size={16} color="#c5a059" />
                Quick <span className="gold-text">Walk-in Entry</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowWalkinModal(false)}
                style={{ background: "none", border: "none", color: "#666", fontSize: "1.2rem", cursor: "pointer", padding: "4px" }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleQuickWalkin}>
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.72rem", color: "#c5a059", fontWeight: 700, marginBottom: "4px" }}>
                    CLIENT NAME *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Guest Name"
                    value={walkinName}
                    onChange={(e) => setWalkinName(e.target.value)}
                    style={{
                      width: "100%",
                      background: "#050505",
                      border: "1px solid rgba(197, 160, 89, 0.3)",
                      padding: "12px",
                      color: "#fff",
                      borderRadius: "6px",
                      fontSize: "16px",
                      fontFamily: "inherit",
                    }}
                    autoFocus
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.72rem", color: "#c5a059", fontWeight: 700, marginBottom: "4px" }}>
                    PHONE NUMBER (OPTIONAL)
                  </label>
                  <input
                    type="tel"
                    placeholder="e.g. 07047016150"
                    value={walkinPhone}
                    onChange={(e) => setWalkinPhone(e.target.value)}
                    style={{
                      width: "100%",
                      background: "#050505",
                      border: "1px solid rgba(197, 160, 89, 0.3)",
                      padding: "12px",
                      color: "#fff",
                      borderRadius: "6px",
                      fontSize: "16px",
                      fontFamily: "inherit",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.72rem", color: "#c5a059", fontWeight: 700, marginBottom: "4px" }}>
                    SERVICE
                  </label>
                  <select
                    value={walkinService}
                    onChange={(e) => setWalkinService(e.target.value)}
                    style={{
                      width: "100%",
                      background: "#050505",
                      border: "1px solid rgba(197, 160, 89, 0.3)",
                      padding: "12px",
                      color: "#fff",
                      borderRadius: "6px",
                      fontSize: "16px",
                      fontFamily: "inherit",
                    }}
                  >
                    {SERVICES_CATALOG.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name} — ₦{s.price.toLocaleString()}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.72rem", color: "#c5a059", fontWeight: 700, marginBottom: "4px" }}>
                    ASSIGN ARTISAN
                  </label>
                  <select
                    value={walkinArtisan}
                    onChange={(e) => setWalkinArtisan(e.target.value)}
                    style={{
                      width: "100%",
                      background: "#050505",
                      border: "1px solid rgba(197, 160, 89, 0.3)",
                      padding: "12px",
                      color: "#fff",
                      borderRadius: "6px",
                      fontSize: "16px",
                      fontFamily: "inherit",
                    }}
                  >
                    <option value="First Available Artisan">First Available Artisan</option>
                    {ARTISANS.map((a) => (
                      <option key={a.id} value={a.name}>
                        {a.name} ({a.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: "flex", gap: "10px", marginTop: "1rem" }}>
                  <button
                    type="button"
                    onClick={() => setShowWalkinModal(false)}
                    className="btn-secondary-action"
                    style={{ flex: 1, padding: "12px" }}
                  >
                    CANCEL
                  </button>
                  <button
                    type="submit"
                    disabled={walkinLoading}
                    className="appbar-btn-primary"
                    style={{ flex: 1, padding: "12px", justifyContent: "center" }}
                  >
                    {walkinLoading ? "QUEUING..." : "ADD TO QUEUE"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- STATS DRAWER (FOR QUICK DRILL-DOWN) --- */}
      <div className={`stats-drawer ${showStats ? "open" : ""}`}>
        <div className="drawer-header">
          <h2 className="drawer-title">FINANCIAL INSIGHTS</h2>
          <button
            onClick={() => setShowStats(false)}
            className="drawer-close-btn"
          >
            ✕
          </button>
        </div>

        <MiniStat label="DAILY SETTLED GROSS" value={stats.revenue} color="#22c55e" />
        <MiniStat
          label={`SALON NET (${100 - commissionRate}%)`}
          value={Math.round(stats.revenue * ((100 - commissionRate) / 100))}
          color="#c5a059"
        />
        <MiniStat
          label={`ARTISANS POOL (${commissionRate}%)`}
          value={Math.round(stats.revenue * (commissionRate / 100))}
          color="#38bdf8"
        />

        <div style={{ margin: "20px 0" }}>
          <label style={{ fontSize: "0.68rem", color: "#888", display: "block", marginBottom: "6px" }}>
            ADJUST ARTISAN COMMISSION SPLIT: {commissionRate}%
          </label>
          <input
            type="range"
            min="20"
            max="70"
            step="5"
            value={commissionRate}
            onChange={(e) => setCommissionRate(Number(e.target.value))}
            style={{ width: "100%", accentColor: "#c5a059" }}
          />
        </div>

        <hr style={{ border: "none", borderTop: "1px solid rgba(255,255,255,0.08)", margin: "20px 0" }} />

        <button
          onClick={handleExportPDF}
          className="appbar-btn-primary"
          style={{ width: "100%", marginBottom: "10px", justifyContent: "center" }}
        >
          <LuxuryIcon name="download" size={14} color="#000" />
          EXPORT OFFICIAL PDF STATEMENT
        </button>

        <button
          onClick={handleCleanup}
          style={{
            width: "100%",
            background: "transparent",
            color: "#ef4444",
            border: "1px solid rgba(239,68,68,0.3)",
            padding: "10px",
            borderRadius: "8px",
            fontSize: "0.72rem",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          PURGE ARCHIVED RECORDS (&gt;30 DAYS)
        </button>
      </div>
    </div>
  );
};

const MiniStat = ({ label, value, color }: any) => (
  <div style={{ marginBottom: "16px" }}>
    <div style={{ fontSize: "0.65rem", color: "#888", letterSpacing: "1px", marginBottom: "2px", textTransform: "uppercase" }}>
      {label}
    </div>
    <div style={{ fontSize: "1.4rem", fontWeight: 800, color: color, fontFamily: "'Playfair Display', serif" }}>
      ₦{Number(value || 0).toLocaleString()}
    </div>
  </div>
);

export default AdminDashboard;
