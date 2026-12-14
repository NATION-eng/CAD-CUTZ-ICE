import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  addDoc,
  collection,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "../firebase";
import {
  ACCESSORY_CATEGORIES,
  PHONE_ACCESSORIES,
  type AccessoryCategory,
  type AccessoryItem,
} from "../data/accessories";
import {
  generateHoldCode,
  getPickupSlotsForDate,
  HOLD_BANK_DETAILS,
  type AccessoryHold,
  type HoldCartItem,
} from "../types/accessories";
import {
  getDaySchedule,
  getLocalDateString,
  isTimeAllowedForDate,
} from "../utils/schedule";
import { normalizePhone } from "../types/loyalty";
import { useToast } from "../context/ToastContext";
import { soundEffects } from "../utils/soundEffects";
import { LuxuryIcon } from "../components/LuxuryIcon";
import "./Accessories.css";

const inputStyle: React.CSSProperties = {
  width: "100%",
  background: "#080808",
  border: "1px solid rgba(197, 160, 89, 0.28)",
  color: "#fff",
  padding: "11px 14px",
  borderRadius: "10px",
  fontSize: "16px",
  fontFamily: "inherit",
  outline: "none",
};

const Accessories: React.FC = () => {
  const toast = useToast();

  const [selectedCategory, setSelectedCategory] = useState<"All" | AccessoryCategory>("All");
  const [search, setSearch] = useState("");

  // Live held quantities from Firestore (for stock-tracked items)
  const [heldQtyById, setHeldQtyById] = useState<Record<number, number>>({});

  // Multi-item Lock-In bag: accessoryId -> quantity
  const [cart, setCart] = useState<Record<number, number>>({});
  const [showHoldModal, setShowHoldModal] = useState(false);

  // Reservation form state
  const todayStr = useMemo(() => getLocalDateString(), []);
  const initialPickupDate = useMemo(() => {
    const todaySlots = getPickupSlotsForDate(todayStr);
    if (todaySlots.length > 0) return todayStr;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return getLocalDateString(tomorrow);
  }, [todayStr]);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [pickupDate, setPickupDate] = useState(initialPickupDate);
  const [pickupTime, setPickupTime] = useState(() => {
    const slots = getPickupSlotsForDate(initialPickupDate);
    return slots[0] || "";
  });
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedHold, setConfirmedHold] = useState<{
    holdCode: string;
    customerName: string;
    phone: string;
    pickupDate: string;
    pickupTime: string;
    items: HoldCartItem[];
    estimatedTotal: number | null;
  } | null>(null);

  // Sync active holds to reflect live remaining stock
  useEffect(() => {
    const qHolds = query(
      collection(db, "accessory_holds"),
      where("status", "==", "held")
    );
    const unsub = onSnapshot(
      qHolds,
      (snap) => {
        const counts: Record<number, number> = {};
        snap.docs.forEach((d) => {
          const data = d.data() as Partial<AccessoryHold>;
          if (Array.isArray(data.items)) {
            data.items.forEach((it) => {
              if (typeof it.accessoryId === "number") {
                counts[it.accessoryId] = (counts[it.accessoryId] || 0) + (Number(it.quantity) || 0);
              }
            });
          }
        });
        setHeldQtyById(counts);
      },
      (err) => {
        console.error("Accessory holds sync error:", err);
      }
    );
    return () => unsub();
  }, []);

  const pickupSchedule = useMemo(() => getDaySchedule(pickupDate), [pickupDate]);

  const availableSlots = useMemo(() => {
    return getPickupSlotsForDate(pickupDate);
  }, [pickupDate]);

  useEffect(() => {
    if (availableSlots.length === 0) {
      if (pickupTime) setPickupTime("");
    } else if (!availableSlots.includes(pickupTime)) {
      setPickupTime(availableSlots[0]);
    }
  }, [availableSlots, pickupTime]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PHONE_ACCESSORIES.filter((item) => {
      if (selectedCategory !== "All" && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, search]);

  const getAvailableStock = (item: AccessoryItem): number | null => {
    if (typeof item.stock !== "number") return null;
    return Math.max(0, item.stock - (heldQtyById[item.id] || 0));
  };

  const updateCartQty = (item: AccessoryItem, delta: number) => {
    const current = cart[item.id] || 0;
    const next = current + delta;
    if (next <= 0) {
      setCart((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
      return;
    }
    const maxStock = getAvailableStock(item);
    if (maxStock !== null && next > maxStock) {
      toast.info(`Only ${maxStock} left in stock for ${item.name}.`);
      return;
    }
    setCart((prev) => ({ ...prev, [item.id]: next }));
  };

  const cartItems: HoldCartItem[] = useMemo(() => {
    return Object.entries(cart)
      .map(([idStr, qty]) => {
        const item = PHONE_ACCESSORIES.find((p) => p.id === Number(idStr));
        if (!item || qty <= 0) return null;
        return {
          accessoryId: item.id,
          name: item.name,
          category: item.category,
          quantity: qty,
          unitPrice: typeof item.price === "number" ? item.price : null,
        } as HoldCartItem;
      })
      .filter((x): x is HoldCartItem => x !== null);
  }, [cart]);

  const totalUnits = useMemo(
    () => cartItems.reduce((sum, it) => sum + it.quantity, 0),
    [cartItems]
  );

  const estimatedTotal = useMemo(() => {
    const priced = cartItems.filter((it) => typeof it.unitPrice === "number");
    if (priced.length !== cartItems.length || cartItems.length === 0) return null;
    return priced.reduce((sum, it) => sum + (it.unitPrice || 0) * it.quantity, 0);
  }, [cartItems]);

  const openHoldModal = () => {
    setConfirmedHold(null);
    setShowHoldModal(true);
  };

  const handleSubmitHold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) {
      toast.error("Please select at least one accessory to lock in.");
      return;
    }
    const trimmedName = customerName.trim();
    const normPhone = normalizePhone(phone);
    if (!trimmedName) {
      toast.error("Please enter your full name.");
      return;
    }
    if (normPhone.length < 11 || normPhone.startsWith("0")) {
      toast.error("Please enter a valid 11-digit WhatsApp / phone number.");
      return;
    }
    if (!pickupDate || !pickupTime) {
      toast.error("Please select your expected pickup date and time.");
      return;
    }
    if (!isTimeAllowedForDate(pickupDate, pickupTime)) {
      toast.warning(
        pickupSchedule?.day === 5
          ? "On Fridays, pickup reservations end by 5:00 PM. Please select a slot from 9:00 AM to 4:00 PM."
          : pickupSchedule?.day === 6
          ? "On Saturdays, all pickup slots start from 5:00 PM until 10:00 PM closing."
          : "Selected pickup time is unavailable or outside operating hours. Please pick another slot.",
        "Outside Pickup Hours"
      );
      return;
    }

    setSubmitting(true);
    try {
      // Re-verify live stock right before writing for any stock-tracked items
      const stockTracked = cartItems.filter((ci) => {
        const p = PHONE_ACCESSORIES.find((x) => x.id === ci.accessoryId);
        return typeof p?.stock === "number";
      });
      if (stockTracked.length > 0) {
        const snap = await getDocs(
          query(collection(db, "accessory_holds"), where("status", "==", "held"))
        );
        const liveHeld: Record<number, number> = {};
        snap.docs.forEach((d) => {
          const data = d.data() as Partial<AccessoryHold>;
          if (Array.isArray(data.items)) {
            data.items.forEach((it) => {
              liveHeld[it.accessoryId] = (liveHeld[it.accessoryId] || 0) + (Number(it.quantity) || 0);
            });
          }
        });
        for (const ci of stockTracked) {
          const prod = PHONE_ACCESSORIES.find((x) => x.id === ci.accessoryId);
          if (prod && typeof prod.stock === "number") {
            const avail = Math.max(0, prod.stock - (liveHeld[ci.accessoryId] || 0));
            if (ci.quantity > avail) {
              toast.error(`Sorry, only ${avail} left for ${prod.name}. Please adjust quantity.`);
              setSubmitting(false);
              return;
            }
          }
        }
      }

      const holdCode = generateHoldCode();
      await addDoc(collection(db, "accessory_holds"), {
        holdCode,
        customerName: trimmedName,
        phone: phone.trim(),
        normalizedPhone: normPhone,
        items: cartItems,
        totalQuantity: totalUnits,
        estimatedTotal,
        pickupDate,
        pickupTime,
        note: note.trim(),
        status: "held",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      soundEffects.playSuccessChime();
      toast.success("Items locked in until your pickup time!", "Hold Confirmed");

      setConfirmedHold({
        holdCode,
        customerName: trimmedName,
        phone: phone.trim(),
        pickupDate,
        pickupTime,
        items: cartItems,
        estimatedTotal,
      });
      setCart({});
      setNote("");
    } catch (err) {
      console.error("Failed to create hold:", err);
      toast.error("Could not complete reservation. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(HOLD_BANK_DETAILS.accountNumber);
      toast.success("Account number copied!");
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className={`acc-page ${totalUnits > 0 ? "acc-page--with-bar" : ""}`}>
      <div className="acc-container">
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <h1
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: "clamp(1.9rem, 5.5vw, 3.2rem)",
              fontWeight: 800,
              color: "#fff",
              margin: "0 0 10px",
              lineHeight: 1.12,
            }}
          >
            Phone{" "}
            <span
              style={{
                fontStyle: "italic",
                background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Accessories
            </span>
          </h1>
          <p style={{ color: "#888", fontSize: "0.88rem", maxWidth: "620px", margin: "0 auto", lineHeight: 1.6 }}>
            Select one or more items below to <strong style={{ color: "#ddd" }}>lock them in</strong> until your pickup time. Payment is via{" "}
            <strong style={{ color: "#ddd" }}>card or bank transfer only</strong> (no cash).
          </p>
        </div>

        {/* Strictly Physical & Cashless Policy Notice */}
        <div className="acc-policy-banner">
          <div style={{ flex: "1 1 260px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
              <LuxuryIcon name="shield" size={15} color="#c5a059" />
              <span style={{ fontSize: "0.76rem", fontWeight: 800, color: "#c5a059", letterSpacing: "1px", textTransform: "uppercase" }}>
                In-Salon Lock-In • No Cash
              </span>
            </div>
            <p style={{ color: "#ccc", fontSize: "0.82rem", margin: 0, lineHeight: 1.55 }}>
              Lock in the items you need so we reserve them behind the counter until your pickup time.{" "}
              <strong style={{ color: "#fff" }}>Cash is not accepted</strong> — card or bank transfer only.
            </p>
          </div>

          <a
            href="https://wa.me/2347047016150?text=Hello%20CAD%20CUTZ%2C%20I%20would%20like%20to%20inquire%20about%20in-salon%20phone%20accessories."
            target="_blank"
            rel="noopener noreferrer"
            className="acc-whatsapp-btn"
          >
            <LuxuryIcon name="whatsapp" size={14} color="#000" />
            ASK ON WHATSAPP
          </a>
        </div>

        {/* Search + Category Filters */}
        <div className="acc-controls">
          <input
            type="text"
            className="acc-search"
            placeholder="Search accessories (e.g. JBL, power bank, watch)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="acc-cats">
            {ACCESSORY_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className="acc-cat-pill"
                  style={{
                    background: active ? "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)" : "#0c0c0c",
                    color: active ? "#000" : "#bbb",
                    border: active ? "none" : "1px solid rgba(255,255,255,0.12)",
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Grid */}
        {filteredItems.length === 0 ? (
          <div style={{ textAlign: "center", padding: "50px 20px", background: "#0c0c0c", borderRadius: "14px", border: "1px dashed #222", color: "#777" }}>
            No accessories match &ldquo;{search}&rdquo;.
          </div>
        ) : (
          <div className="acc-grid">
            {filteredItems.map((item) => {
              const qty = cart[item.id] || 0;
              const availStock = getAvailableStock(item);
              const isOutOfStock = availStock !== null && availStock <= 0;

              return (
                <div
                  key={item.id}
                  className={`acc-card ${qty > 0 ? "acc-card--selected" : ""}`}
                  style={{ opacity: isOutOfStock ? 0.55 : 1 }}
                >
                  <div>
                    {item.image && (
                      <div style={{ marginBottom: "10px", borderRadius: "10px", overflow: "hidden", aspectRatio: "4 / 3", background: "#070707" }}>
                        <img src={item.image} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} loading="lazy" />
                      </div>
                    )}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "6px", marginBottom: "6px", flexWrap: "wrap" }}>
                      <span
                        style={{
                          display: "inline-block",
                          fontSize: "0.6rem",
                          fontWeight: 800,
                          color: "#c5a059",
                          letterSpacing: "0.8px",
                          textTransform: "uppercase",
                        }}
                      >
                        {item.category}
                      </span>
                      {availStock !== null && (
                        <span
                          style={{
                            fontSize: "0.62rem",
                            fontWeight: 800,
                            color: isOutOfStock ? "#f87171" : "#22c55e",
                          }}
                        >
                          {isOutOfStock ? "OUT OF STOCK" : `${availStock} LEFT`}
                        </span>
                      )}
                    </div>
                    <h3 className="acc-card-title">{item.name}</h3>
                    <div style={{ marginTop: "6px", fontSize: "0.78rem", fontWeight: 700, color: typeof item.price === "number" ? "#c5a059" : "#777" }}>
                      {typeof item.price === "number" ? `₦${item.price.toLocaleString()}` : "Price in salon"}
                    </div>
                  </div>

                  <div className="acc-card-footer">
                    <span style={{ fontSize: "0.68rem", color: "#22c55e", fontWeight: 700 }}>
                      Card / Transfer
                    </span>

                    {isOutOfStock ? (
                      <span style={{ fontSize: "0.72rem", color: "#f87171", fontWeight: 700 }}>
                        Unavailable
                      </span>
                    ) : qty === 0 ? (
                      <button
                        type="button"
                        onClick={() => updateCartQty(item, 1)}
                        className="acc-lock-btn"
                      >
                        + Lock In
                      </button>
                    ) : (
                      <div className="acc-stepper">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item, -1)}
                          aria-label={`Decrease quantity for ${item.name}`}
                          className="acc-step-btn"
                          style={{
                            border: "1px solid rgba(197,160,89,0.4)",
                            background: "#141414",
                            color: "#c5a059",
                          }}
                        >
                          -
                        </button>
                        <span style={{ color: "#fff", fontWeight: 800, fontSize: "0.88rem", minWidth: "18px", textAlign: "center" }}>
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item, 1)}
                          aria-label={`Increase quantity for ${item.name}`}
                          className="acc-step-btn"
                          style={{
                            border: "none",
                            background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                            color: "#000",
                          }}
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Back to Services */}
        <div style={{ textAlign: "center" }}>
          <Link
            to="/services"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              color: "#c5a059",
              textDecoration: "none",
              border: "1px solid rgba(197, 160, 89, 0.35)",
              padding: "11px 22px",
              borderRadius: "10px",
              fontSize: "0.82rem",
              fontWeight: 700,
            }}
          >
            ← Back to Services &amp; Pricing
          </Link>
        </div>
      </div>

      {/* Sticky Bottom Hold Bar */}
      {totalUnits > 0 && (
        <div className="acc-hold-bar">
          <div className="acc-hold-bar-inner">
            <div style={{ minWidth: 0 }}>
              <div style={{ color: "#fff", fontWeight: 800, fontSize: "0.88rem" }}>
                {cartItems.length} {cartItems.length === 1 ? "Product" : "Products"} ({totalUnits}{" "}
                {totalUnits === 1 ? "unit" : "units"})
              </div>
              <div style={{ color: "#c5a059", fontSize: "0.72rem", fontWeight: 600 }}>
                {estimatedTotal !== null ? `₦${estimatedTotal.toLocaleString()} • ` : ""}
                Held until pickup
              </div>
            </div>

            <button
              type="button"
              onClick={openHoldModal}
              style={{
                background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                color: "#000",
                border: "none",
                padding: "11px 18px",
                minHeight: "42px",
                borderRadius: "10px",
                fontWeight: 900,
                fontSize: "0.8rem",
                letterSpacing: "0.6px",
                cursor: "pointer",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              LOCK IN ({totalUnits}) →
            </button>
          </div>
        </div>
      )}

      {/* Lock-In Form & Confirmation Modal */}
      {showHoldModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="acc-modal-overlay"
          onClick={() => setShowHoldModal(false)}
        >
          <div
            className="acc-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="acc-sheet-handle" />
            <button
              type="button"
              onClick={() => setShowHoldModal(false)}
              aria-label="Close modal"
              style={{
                position: "absolute",
                top: "14px",
                right: "14px",
                background: "transparent",
                border: "none",
                color: "#888",
                fontSize: "1.5rem",
                cursor: "pointer",
                lineHeight: 1,
              }}
            >
              ×
            </button>

            {confirmedHold ? (
              <div style={{ textAlign: "center" }}>
                <div style={{ marginBottom: "10px" }}>
                  <LuxuryIcon name="check" size={38} color="#22c55e" />
                </div>
                <div style={{ fontSize: "0.7rem", fontWeight: 800, color: "#22c55e", letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "6px" }}>
                  ITEMS LOCKED IN
                </div>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.6rem", color: "#fff", margin: "0 0 8px" }}>
                  Reservation Confirmed
                </h2>
                <p style={{ color: "#aaa", fontSize: "0.84rem", margin: "0 0 16px", lineHeight: 1.55 }}>
                  Held for <strong style={{ color: "#fff" }}>{confirmedHold.customerName}</strong> until{" "}
                  <strong style={{ color: "#c5a059" }}>
                    {confirmedHold.pickupDate} at {confirmedHold.pickupTime}
                  </strong>
                  .
                </p>

                <div
                  style={{
                    background: "rgba(197, 160, 89, 0.14)",
                    border: "1px solid #c5a059",
                    borderRadius: "10px",
                    padding: "10px",
                    fontSize: "1.2rem",
                    fontWeight: 900,
                    color: "#fff",
                    letterSpacing: "2px",
                    marginBottom: "16px",
                  }}
                >
                  {confirmedHold.holdCode}
                </div>

                {/* Selected Items Summary */}
                <div
                  style={{
                    textAlign: "left",
                    background: "#080808",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: "12px",
                    padding: "12px 14px",
                    marginBottom: "16px",
                  }}
                >
                  <div style={{ fontSize: "0.7rem", fontWeight: 800, color: "#c5a059", letterSpacing: "1px", marginBottom: "8px", textTransform: "uppercase" }}>
                    Reserved Items
                  </div>
                  {confirmedHold.items.map((it) => (
                    <div
                      key={it.accessoryId}
                      style={{ display: "flex", justifyContent: "space-between", fontSize: "0.82rem", color: "#ddd", padding: "3px 0" }}
                    >
                      <span>{it.quantity}× {it.name}</span>
                      {typeof it.unitPrice === "number" && (
                        <span style={{ color: "#c5a059", fontWeight: 700 }}>
                          ₦{(it.unitPrice * it.quantity).toLocaleString()}
                        </span>
                      )}
                    </div>
                  ))}
                </div>

                {/* Bank Transfer Details Box */}
                <div
                  style={{
                    textAlign: "left",
                    background: "radial-gradient(circle at top right, rgba(197,160,89,0.14), #080808 75%)",
                    border: "1px solid rgba(197,160,89,0.4)",
                    borderRadius: "12px",
                    padding: "14px",
                    marginBottom: "18px",
                  }}
                >
                  <div style={{ fontSize: "0.72rem", fontWeight: 800, color: "#c5a059", letterSpacing: "1px", marginBottom: "8px", textTransform: "uppercase" }}>
                    Bank Transfer Details (No Cash Accepted)
                  </div>
                  <div style={{ fontSize: "0.83rem", color: "#ddd", lineHeight: 1.7 }}>
                    <div><span style={{ color: "#888" }}>Bank:</span> <strong style={{ color: "#fff" }}>{HOLD_BANK_DETAILS.bankName}</strong></div>
                    <div><span style={{ color: "#888" }}>Account Name:</span> <strong style={{ color: "#fff" }}>{HOLD_BANK_DETAILS.accountName}</strong></div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexWrap: "wrap", marginTop: "4px" }}>
                      <span><span style={{ color: "#888" }}>Account No:</span> <strong style={{ color: "#c5a059", fontSize: "0.95rem" }}>{HOLD_BANK_DETAILS.accountNumber}</strong></span>
                      <button
                        type="button"
                        onClick={handleCopyAccount}
                        style={{
                          background: "rgba(197,160,89,0.15)",
                          border: "1px solid rgba(197,160,89,0.4)",
                          color: "#c5a059",
                          padding: "4px 10px",
                          borderRadius: "6px",
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                  <div
                    style={{
                      marginTop: "10px",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      background: "rgba(34, 197, 94, 0.1)",
                      border: "1px solid rgba(34, 197, 94, 0.35)",
                      color: "#ddd",
                      fontSize: "0.78rem",
                      lineHeight: 1.55,
                    }}
                  >
                    <strong style={{ color: "#22c55e" }}>Already transferred?</strong> If you make payment by bank transfer, please send your transfer receipt with hold code{" "}
                    <strong style={{ color: "#fff" }}>{confirmedHold.holdCode}</strong> to our official WhatsApp number{" "}
                    <strong style={{ color: "#fff" }}>07047016150</strong> for confirmation.
                  </div>
                  <p style={{ color: "#888", fontSize: "0.75rem", margin: "8px 0 0", lineHeight: 1.5 }}>
                    You can also pay by <strong style={{ color: "#ddd" }}>Card</strong> or{" "}
                    <strong style={{ color: "#ddd" }}>Bank Transfer</strong> in salon when picking up.
                  </p>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <a
                    href={`https://wa.me/2347047016150?text=${encodeURIComponent(
                      `Hello CAD CUTZ! Hold Code: ${confirmedHold.holdCode}\n` +
                        confirmedHold.items.map((i) => `- ${i.quantity}x ${i.name}`).join("\n") +
                        `\nName: ${confirmedHold.customerName}\nPhone: ${confirmedHold.phone}\nPickup: ${confirmedHold.pickupDate} @ ${confirmedHold.pickupTime}\n(Attaching transfer receipt if paid via transfer)`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                      color: "#000",
                      textDecoration: "none",
                      padding: "12px 16px",
                      borderRadius: "10px",
                      fontWeight: 800,
                      fontSize: "0.84rem",
                    }}
                  >
                    <LuxuryIcon name="whatsapp" size={15} color="#000" />
                    Send Hold / Receipt on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowHoldModal(false)}
                    style={{
                      background: "#151515",
                      border: "1px solid rgba(255,255,255,0.12)",
                      color: "#ccc",
                      padding: "11px",
                      borderRadius: "10px",
                      fontWeight: 700,
                      fontSize: "0.82rem",
                      cursor: "pointer",
                    }}
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitHold}>
                <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.45rem", color: "#fff", margin: "0 0 6px" }}>
                  Lock In Accessories
                </h2>
                <p style={{ color: "#888", fontSize: "0.82rem", margin: "0 0 16px", lineHeight: 1.5 }}>
                  We&rsquo;ll reserve your items until your pickup time. Payment is strictly physical in salon (Card or Transfer only — no cash).
                </p>

                {/* Cart Items List inside Modal */}
                <div
                  style={{
                    background: "#080808",
                    border: "1px solid rgba(197, 160, 89, 0.2)",
                    borderRadius: "12px",
                    padding: "10px 12px",
                    marginBottom: "16px",
                    maxHeight: "170px",
                    overflowY: "auto",
                  }}
                >
                  {cartItems.map((it) => {
                    const sourceItem = PHONE_ACCESSORIES.find((p) => p.id === it.accessoryId);
                    return (
                      <div
                        key={it.accessoryId}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "10px",
                          padding: "6px 0",
                          borderBottom: "1px solid rgba(255,255,255,0.05)",
                        }}
                      >
                        <div style={{ fontSize: "0.82rem", color: "#fff", fontWeight: 600, flex: 1 }}>
                          {it.name}
                        </div>
                        {sourceItem && (
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                            <button
                              type="button"
                              onClick={() => updateCartQty(sourceItem, -1)}
                              style={{ width: "26px", height: "26px", borderRadius: "6px", border: "1px solid #333", background: "#141414", color: "#c5a059", fontWeight: 800, cursor: "pointer" }}
                            >
                              -
                            </button>
                            <span style={{ color: "#fff", fontWeight: 700, fontSize: "0.84rem", minWidth: "16px", textAlign: "center" }}>
                              {it.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(sourceItem, 1)}
                              style={{ width: "26px", height: "26px", borderRadius: "6px", border: "1px solid #333", background: "#141414", color: "#c5a059", fontWeight: 800, cursor: "pointer" }}
                            >
                              +
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "16px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.76rem", color: "#c5a059", fontWeight: 700, marginBottom: "5px" }}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="Your full name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      style={inputStyle}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "0.76rem", color: "#c5a059", fontWeight: 700, marginBottom: "5px" }}>
                      WhatsApp / Phone Number *
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. 07047016150"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      style={inputStyle}
                      required
                    />
                  </div>

                  <div className="acc-dt-grid">
                    <div>
                      <label style={{ display: "block", fontSize: "0.76rem", color: "#c5a059", fontWeight: 700, marginBottom: "5px" }}>
                        Pickup Date *
                      </label>
                      <input
                        type="date"
                        min={todayStr}
                        value={pickupDate}
                        onChange={(e) => setPickupDate(e.target.value)}
                        style={inputStyle}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.76rem", color: "#c5a059", fontWeight: 700, marginBottom: "5px" }}>
                        Pickup Time *
                      </label>
                      <select
                        value={pickupTime}
                        onChange={(e) => setPickupTime(e.target.value)}
                        style={inputStyle}
                        disabled={availableSlots.length === 0}
                        required
                      >
                        {availableSlots.length === 0 ? (
                          <option value="">Closed / no pickup slots left</option>
                        ) : (
                          availableSlots.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  </div>

                  {pickupSchedule && (pickupSchedule.day === 5 || pickupSchedule.day === 6) && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "9px 12px",
                        borderRadius: "8px",
                        background: "rgba(197, 160, 89, 0.1)",
                        border: "1px solid rgba(197, 160, 89, 0.3)",
                        color: "#f4e4bc",
                        fontSize: "0.74rem",
                        lineHeight: 1.45,
                      }}
                    >
                      <LuxuryIcon name="clock" size={14} color="#c5a059" style={{ flexShrink: 0 }} />
                      <span>
                        {pickupSchedule.day === 5
                          ? "Friday Hours: 9:00 AM – 5:00 PM · Last pickup slot starts at 4:00 PM (no pickups after 5:00 PM)."
                          : "Saturday Hours: 5:00 PM – 10:00 PM · All pickups start from 5:00 PM till 10:00 PM closing."}
                      </span>
                    </div>
                  )}

                  {availableSlots.length === 0 && (
                    <div
                      style={{
                        padding: "9px 12px",
                        borderRadius: "8px",
                        background: "rgba(239, 68, 68, 0.1)",
                        border: "1px solid rgba(239, 68, 68, 0.3)",
                        color: "#fca5a5",
                        fontSize: "0.75rem",
                      }}
                    >
                      All pickup slots for this date have passed. Please choose another pickup date.
                    </div>
                  )}

                  <div>
                    <label style={{ display: "block", fontSize: "0.76rem", color: "#888", fontWeight: 700, marginBottom: "5px" }}>
                      Note (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="Any color preference or pickup note..."
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || cartItems.length === 0 || availableSlots.length === 0 || !pickupTime}
                  style={{
                    width: "100%",
                    background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                    color: "#000",
                    border: "none",
                    padding: "13px 20px",
                    borderRadius: "10px",
                    fontWeight: 900,
                    fontSize: "0.9rem",
                    cursor: submitting ? "wait" : "pointer",
                  }}
                >
                  {submitting ? "Locking In Items..." : `Confirm Lock-In (${totalUnits} ${totalUnits === 1 ? "item" : "items"})`}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Accessories;
