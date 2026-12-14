import React, { useState, useEffect, useRef, startTransition } from "react";
import { Link } from "react-router-dom";
import { useToast } from "../context/ToastContext";
import { soundEffects } from "../utils/soundEffects";
import { LuxuryIcon } from "./LuxuryIcon";
import type { IconName } from "./LuxuryIcon";
import "./Testimonials.css";

interface LiveReview {
  id: string;
  name: string;
  title?: string;
  quote: string;
  rating: number;
  status?: string;
  isLive?: boolean;
}

const DEFAULT_REVIEWS: LiveReview[] = [
  {
    id: "seed-1",
    name: "Eng. Victor Amadi",
    title: "Engineer at TotalEnergies",
    quote: "CAD CUTZ isn't just a barbershop — it's an executive salon. The skin fades and hot towel finish are world-class.",
    rating: 5,
  },
  {
    id: "seed-2",
    name: "Eng. Happy",
    title: "Engineer at TotalEnergies",
    quote: "The digital queue and VIP booking system are so smooth. I step straight into the chair without wasting time in waiting rooms.",
    rating: 5,
  },
];

const perks: { iconName: IconName; title: string; desc: string }[] = [
  {
    iconName: "crown",
    title: "Clean, Sharp Cuts",
    desc: "Every haircut is done carefully to match the exact style you want.",
  },
  {
    iconName: "lightning",
    title: "Live Queue & Zero Wait",
    desc: "Check the live queue on your phone and come in right when it is your turn.",
  },
  {
    iconName: "nail-locs",
    title: "Complete Nail & Locs Care",
    desc: "From pedicures, manicures, and clean nail cuts to gentle locs maintenance, texturising, and beard grooming.",
  },
  {
    iconName: "dye-lining",
    title: "Custom Dye & Edge Lining",
    desc: "Choose a clean natural cut, razor-sharp edge-lining dye, or full-head hair coloring tailored to your style.",
  },
];

export const LuxuryHighlights: React.FC = () => {
  const toast = useToast();
  const [liveReviews, setLiveReviews] = useState<LiveReview[]>([]);
  const [rating, setRating] = useState<number>(5);
  const [submitting, setSubmitting] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const quoteRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    let idleId: number | null = null;

    const attachReviewsListener = async () => {
      try {
        const [{ db }, firestore] = await Promise.all([
          import("../firebase"),
          import("firebase/firestore"),
        ]);
        if (!active) return;
        const q = firestore.query(
          firestore.collection(db, "reviews"),
          firestore.orderBy("createdAt", "desc")
        );
        unsubscribe = firestore.onSnapshot(q, (snap) => {
          const docs = snap.docs.map((d) => ({
            id: d.id,
            ...d.data(),
            isLive: true,
          })) as LiveReview[];
          startTransition(() => {
            setLiveReviews(docs.filter((r) => r.status !== "hidden"));
          });
        });
      } catch {
        // Seeded reviews remain displayed when offline
      }
    };

    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const timerId = setTimeout(() => {
      if (typeof w.requestIdleCallback === "function") {
        idleId = w.requestIdleCallback(() => {
          void attachReviewsListener();
        }, { timeout: 1500 });
      } else {
        void attachReviewsListener();
      }
    }, 600);

    return () => {
      active = false;
      clearTimeout(timerId);
      if (idleId !== null) w.cancelIdleCallback?.(idleId);
      unsubscribe?.();
    };
  }, []);

  const displayedReviews = liveReviews.length > 0 ? liveReviews : DEFAULT_REVIEWS;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const clientName = nameRef.current?.value.trim() || "";
    const serviceOrRole = titleRef.current?.value.trim() || "Verified Client";
    const comment = quoteRef.current?.value.trim() || "";

    if (!clientName || !comment) {
      toast.error("Please enter your name and review.");
      return;
    }

    setSubmitting(true);
    try {
      const [{ db }, { addDoc, collection, serverTimestamp }] = await Promise.all([
        import("../firebase"),
        import("firebase/firestore"),
      ]);
      await addDoc(collection(db, "reviews"), {
        name: clientName,
        title: serviceOrRole,
        quote: comment,
        rating,
        status: "published",
        createdAt: serverTimestamp(),
      });

      soundEffects.playSuccessChime();
      toast.success("Thank you! Your review is now live.", "Review Published");
      if (nameRef.current) nameRef.current.value = "";
      if (titleRef.current) titleRef.current.value = "";
      if (quoteRef.current) quoteRef.current.value = "";
      setRating(5);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to post review. Try again.";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="lh-section">
      <div className="container" style={{ maxWidth: "1300px" }}>
        <div style={{ textAlign: "center", marginBottom: "3rem" }}>
          <h2 className="serif" style={{ fontSize: "clamp(2rem, 5vw, 3.4rem)", margin: "0 0 1rem" }}>
            Why Gentlemen Choose <span className="gold-text italic">CAD CUTZ</span>
          </h2>
        </div>

        <div className="lh-perks-grid">
          {perks.map((p, i) => (
            <div
              key={i}
              className="card-luxury"
              style={{
                background: "#0c0c0c",
                border: "1px solid rgba(197, 160, 89, 0.15)",
                padding: "clamp(20px, 3vw, 32px) clamp(16px, 2.5vw, 24px)",
                textAlign: "center",
              }}
            >
              <div style={{ marginBottom: "16px" }}>
                <LuxuryIcon name={p.iconName} size={32} color="#c5a059" />
              </div>
              <h3 style={{ fontSize: "clamp(1rem, 2.5vw, 1.2rem)", color: "#fff", marginBottom: "10px", fontFamily: "'Montserrat', sans-serif", fontWeight: 700 }}>
                {p.title}
              </h3>
              <p style={{ fontSize: "clamp(0.8rem, 1.5vw, 0.85rem)", color: "#888", lineHeight: 1.5, margin: 0 }}>
                {p.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Live Client Reviews */}
        <div className="lh-reviews-header" id="live-reviews">
          <h2 className="serif" style={{ fontSize: "clamp(1.9rem, 4.5vw, 3rem)", margin: 0 }}>
            Client <span className="gold-text italic">Reviews</span>
          </h2>
        </div>

        <div className="lh-reviews-grid">
          {displayedReviews.map((r) => (
            <div key={r.id} className="lh-review-card">
              <div>
                <div className="lh-review-top">
                  <div className="lh-review-stars">
                    {Array.from({ length: Math.max(1, Math.min(5, r.rating || 5)) }).map((_, idx) => (
                      <LuxuryIcon key={idx} name="star" size={14} color="#c5a059" />
                    ))}
                  </div>
                  {r.isLive && <span className="lh-review-tag">LIVE</span>}
                </div>
                <p className="lh-review-quote">"{r.quote}"</p>
              </div>

              <div className="lh-review-footer">
                <h4 className="lh-review-name">{r.name}</h4>
                <span className="lh-review-role">{r.title || "Verified Client"}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Leave a Live Review Form */}
        <form onSubmit={handleSubmitReview} className="lh-review-form-card">
          <div className="lh-review-form-head">
            <h3 className="serif" style={{ fontSize: "clamp(1.25rem, 3.5vw, 1.6rem)", color: "#fff", margin: 0 }}>
              Leave a <span className="gold-text italic">Live Review</span>
            </h3>

            <div className="lh-star-picker" aria-label="Select rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => { setRating(star); soundEffects.playSoftClick(); }}
                  className={`lh-star-btn ${rating >= star ? "active" : ""}`}
                  aria-label={`${star} star${star > 1 ? "s" : ""}`}
                >
                  <LuxuryIcon name="star" size={16} color={rating >= star ? "#c5a059" : "#555"} />
                </button>
              ))}
            </div>
          </div>

          <div className="lh-form-row">
            <input
              ref={nameRef}
              type="text"
              className="lh-input"
              placeholder="Your Name *"
              autoComplete="name"
              required
            />
            <input
              ref={titleRef}
              type="text"
              className="lh-input"
              placeholder="Service or Title (e.g. Special Cut)"
            />
          </div>

          <textarea
            ref={quoteRef}
            className="lh-input lh-textarea"
            placeholder="Write your honest review about CAD CUTZ... *"
            required
          />

          <button type="submit" className="lh-submit-btn" disabled={submitting}>
            <LuxuryIcon name="send" size={15} color="#000" />
            {submitting ? "PUBLISHING REVIEW..." : "POST LIVE REVIEW"}
          </button>
        </form>

        {/* CTA Banner */}
        <div
          style={{
            background: "linear-gradient(135deg, rgba(197, 160, 89, 0.15) 0%, rgba(14, 14, 14, 0.95) 100%)",
            border: "1px solid rgba(197, 160, 89, 0.35)",
            borderRadius: "16px",
            padding: "clamp(28px, 5vw, 48px) clamp(20px, 4vw, 32px)",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "1.5rem",
          }}
        >
          <h3 className="serif" style={{ fontSize: "clamp(1.8rem, 5vw, 3rem)", color: "#fff", margin: 0 }}>
            Experience the <span className="gold-text italic">Difference</span>
          </h3>
          <Link to="/booking" className="btn-gold" style={{ padding: "1.1rem 2.4rem", gap: "8px" }}>
            <LuxuryIcon name="calendar" size={16} color="#000" />
            BOOK YOUR CUT NOW
          </Link>
        </div>
      </div>
    </section>
  );
};
