import React from "react";
import { Link } from "react-router-dom";
import { LuxuryIcon } from "../components/LuxuryIcon";

const PACKAGES = [
  {
    id: "regular",
    name: "Regular Cut",
    price: 3000,
    duration: 30,
    icon: "scissors" as const,
    description: "Clean everyday shape-up with razor edge finish and hot towel refresh. Perfect for maintenance and walk-ins.",
    includes: ["Precision haircut", "Razor edge finish", "Hot towel refresh", "Styling"],
    popular: false,
    color: "#aaa",
  },
  {
    id: "special",
    name: "Special Cut",
    price: 5000,
    duration: 45,
    icon: "sparkle" as const,
    description: "Styled cut with precision lineup, detail work, and scalp consultation. The most popular choice.",
    includes: ["Custom styled cut", "Precision lineup", "Detail razor work", "Scalp consultation", "Styling finish"],
    popular: true,
    color: "#c5a059",
  },
  {
    id: "premium",
    name: "Premium Cut",
    price: 8000,
    duration: 60,
    icon: "crown" as const,
    description: "Full luxury experience — fade, signature design, hot towel ceremony, botanical scalp treatment & premium finish.",
    includes: ["Luxury fade & design", "Signature scissor work", "Hot towel ceremony", "Botanical scalp treatment", "Beard lineup", "Premium styling"],
    popular: false,
    color: "#f4e4bc",
  },
];

const EXTRAS = [
  { name: "Beard Grooming", price: "₦5,000", duration: "30 min", desc: "Full beard shaping, hot steam towel, beard butter & oil treatment." },
  { name: "Hair Wash & Scalp Treatment", price: "₦3,000", duration: "25 min", desc: "Tea tree shampoo, deep scalp massage, anti-dandruff oil infusion." },
  { name: "Kids' Cut", price: "₦2,000", duration: "25 min", desc: "Patient, gentle precision haircut for boys under 12." },
  { name: "Dreadlock Maintenance", price: "From ₦15,000", duration: "60+ min", desc: "Retwist, root maintenance, palm roll & setting." },
  { name: "Pedicure & Manicure", price: "₦7,000+", duration: "45–75 min", desc: "Executive hand and foot grooming package." },
  { name: "Ear / Nose Piercing", price: "₦3,000", duration: "15 min", desc: "Sterile single-use medical grade titanium." },
];

const Services: React.FC = () => {
  return (
    <div style={{ minHeight: "100vh", background: "#050505", paddingTop: "clamp(80px,12vw,120px)" }}>

      {/* Header */}
      <div style={{ textAlign: "center", padding: "0 16px 48px", maxWidth: "680px", margin: "0 auto" }}>
        <span style={{ display: "inline-block", fontSize: "0.7rem", fontWeight: 800, letterSpacing: "2.5px", color: "#c5a059", textTransform: "uppercase", marginBottom: "0.7rem" }}>
          SERVICES & PRICING
        </span>
        <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(2.2rem, 6vw, 3.5rem)", fontWeight: 800, color: "#fff", margin: "0 0 1rem", lineHeight: 1.1 }}>
          Choose Your <span style={{ fontStyle: "italic", background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Package</span>
        </h1>
        <p style={{ color: "#888", fontSize: "0.95rem", lineHeight: 1.65, margin: 0 }}>
          Every cut begins with a consultation. Walk in or book online — we're open daily except Saturdays, 9am–10pm.
        </p>
      </div>

      {/* Core 3 Packages */}
      <div style={{ maxWidth: "900px", margin: "0 auto", padding: "0 16px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px", marginBottom: "64px" }}>
        {PACKAGES.map((pkg) => (
          <div
            key={pkg.id}
            style={{
              position: "relative",
              background: pkg.popular
                ? "radial-gradient(circle at top left, rgba(197,160,89,0.12) 0%, #0f0f0f 60%)"
                : "#0c0c0c",
              border: pkg.popular ? "1.5px solid #c5a059" : "1px solid rgba(255,255,255,0.1)",
              borderRadius: "20px",
              padding: "28px 24px 24px",
              boxShadow: pkg.popular ? "0 20px 50px rgba(197,160,89,0.12)" : "0 8px 30px rgba(0,0,0,0.5)",
              transition: "transform 0.3s ease",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            {pkg.popular && (
              <div style={{ position: "absolute", top: "-1px", left: "50%", transform: "translateX(-50%)", background: "linear-gradient(135deg,#c5a059,#f4e4bc)", color: "#000", fontSize: "0.62rem", fontWeight: 800, letterSpacing: "1.5px", padding: "4px 16px", borderRadius: "0 0 12px 12px", whiteSpace: "nowrap" }}>
                MOST POPULAR
              </div>
            )}

            {/* Icon + Name */}
            <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <div style={{ width: "54px", height: "54px", borderRadius: "14px", background: `rgba(197,160,89,0.1)`, border: "1px solid rgba(197,160,89,0.25)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <LuxuryIcon name={pkg.icon} size={26} color="#c5a059" />
              </div>
              <div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#fff", fontFamily: "'Playfair Display', serif" }}>{pkg.name}</div>
                <div style={{ fontSize: "0.75rem", color: "#888", marginTop: "2px" }}>{pkg.duration} min session</div>
              </div>
            </div>

            {/* Price */}
            <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
              <span style={{ fontSize: "2rem", fontWeight: 900, color: "#c5a059", fontFamily: "'Playfair Display', serif" }}>₦{pkg.price.toLocaleString()}</span>
              <span style={{ fontSize: "0.75rem", color: "#666" }}>/ session</span>
            </div>

            {/* Description */}
            <p style={{ fontSize: "0.82rem", color: "#888", lineHeight: 1.6, margin: 0 }}>{pkg.description}</p>

            {/* Includes */}
            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "8px" }}>
              {pkg.includes.map((item) => (
                <li key={item} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.8rem", color: "#ccc" }}>
                  <span style={{ color: "#22c55e", fontSize: "0.9rem" }}>✓</span>
                  {item}
                </li>
              ))}
            </ul>

            {/* CTA */}
            <Link
              to="/booking"
              style={{
                display: "flex", alignItems: "center", justifyContent: "center", gap: "8px",
                marginTop: "auto",
                padding: "14px",
                borderRadius: "12px",
                textDecoration: "none",
                fontWeight: 800,
                fontSize: "0.82rem",
                letterSpacing: "1.2px",
                transition: "all 0.3s ease",
                background: pkg.popular
                  ? "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)"
                  : "transparent",
                color: pkg.popular ? "#000" : "#c5a059",
                border: pkg.popular ? "none" : "1px solid rgba(197,160,89,0.4)",
              }}
            >
              <LuxuryIcon name="scissors" size={14} color={pkg.popular ? "#000" : "#c5a059"} />
              BOOK THIS PACKAGE
            </Link>
          </div>
        ))}
      </div>

      {/* Additional Services */}
      <div style={{ maxWidth: "900px", margin: "0 auto", padding: "0 16px 80px" }}>
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(1.5rem, 4vw, 2.2rem)", color: "#fff", margin: "0 0 0.5rem" }}>
            Additional <span style={{ fontStyle: "italic", color: "#c5a059" }}>Services</span>
          </h2>
          <p style={{ color: "#666", fontSize: "0.85rem" }}>Add-ons available alongside any package</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px", marginBottom: "40px" }}>
          {EXTRAS.map((s) => (
            <div
              key={s.name}
              style={{
                background: "#0c0c0c",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: "14px",
                padding: "18px 20px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "#fff" }}>{s.name}</span>
                <span style={{ fontSize: "0.9rem", fontWeight: 800, color: "#c5a059", whiteSpace: "nowrap" }}>{s.price}</span>
              </div>
              <p style={{ fontSize: "0.78rem", color: "#777", margin: 0, lineHeight: 1.5 }}>{s.desc}</p>
              <span style={{ fontSize: "0.68rem", color: "#555", display: "flex", alignItems: "center", gap: "4px" }}>
                ⏱ {s.duration}
              </span>
            </div>
          ))}
        </div>

        {/* Hours Strip */}
        <div style={{ background: "rgba(197,160,89,0.06)", border: "1px solid rgba(197,160,89,0.2)", borderRadius: "16px", padding: "24px 28px", display: "flex", flexWrap: "wrap", gap: "24px", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: "0.68rem", fontWeight: 800, letterSpacing: "2px", color: "#c5a059", textTransform: "uppercase", marginBottom: "6px" }}>Opening Hours</div>
            <div style={{ fontSize: "0.9rem", color: "#fff", fontWeight: 700 }}>Mon – Fri & Sun: 9:00 AM – 10:00 PM</div>
            <div style={{ fontSize: "0.82rem", color: "#777", marginTop: "2px" }}>Saturday: Closed</div>
          </div>
          <Link
            to="/booking"
            style={{
              display: "inline-flex", alignItems: "center", gap: "8px",
              background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
              color: "#000",
              padding: "14px 28px",
              borderRadius: "12px",
              textDecoration: "none",
              fontWeight: 800,
              fontSize: "0.82rem",
              letterSpacing: "1.2px",
              boxShadow: "0 8px 24px rgba(197,160,89,0.2)",
              whiteSpace: "nowrap",
            }}
          >
            <LuxuryIcon name="scissors" size={14} color="#000" />
            BOOK NOW
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Services;
