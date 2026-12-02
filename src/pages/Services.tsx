import React from "react";
import { Link } from "react-router-dom";
import { LuxuryIcon } from "../components/LuxuryIcon";
import { CORE_PACKAGES, EXTRA_SERVICES } from "../data/packages";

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
      </div>

      {/* Eye-Catching In-Salon Phone Accessories Spotlight */}
      <div style={{ maxWidth: "900px", margin: "0 auto 44px", padding: "0 16px" }}>
        <div
          style={{
            background: "radial-gradient(circle at top right, rgba(197,160,89,0.22) 0%, #0d0d0d 72%)",
            border: "1.5px solid #c5a059",
            borderRadius: "20px",
            padding: "clamp(18px, 3vw, 26px)",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            boxShadow: "0 14px 40px rgba(197,160,89,0.14)",
          }}
        >
          <div style={{ flex: "1 1 280px" }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "rgba(197,160,89,0.16)", border: "1px solid rgba(197,160,89,0.4)", color: "#c5a059", fontSize: "0.66rem", fontWeight: 800, letterSpacing: "1.4px", padding: "4px 10px", borderRadius: "20px", textTransform: "uppercase", marginBottom: "8px" }}>
              <LuxuryIcon name="sparkle" size={12} color="#c5a059" />
              NOW LIVE IN SALON
            </div>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(1.25rem, 3.5vw, 1.65rem)", color: "#fff", margin: "0 0 6px", lineHeight: 1.2 }}>
              Shop Phone Accessories <span style={{ fontStyle: "italic", color: "#c5a059" }}>In-Salon</span>
            </h2>
            <p style={{ color: "#bbb", fontSize: "0.84rem", margin: 0, lineHeight: 1.55 }}>
              JBL &amp; Sony audio, power banks, Apple &amp; Samsung fast chargers, smartwatches &amp; more. Strictly physical purchase — <strong style={{ color: "#fff" }}>card or transfer only (no cash)</strong>.
            </p>
          </div>

          <Link
            to="/accessories"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
              color: "#000",
              textDecoration: "none",
              padding: "14px 24px",
              borderRadius: "12px",
              fontWeight: 900,
              fontSize: "0.82rem",
              letterSpacing: "1px",
              boxShadow: "0 8px 24px rgba(197,160,89,0.3)",
              whiteSpace: "nowrap",
            }}
          >
            <LuxuryIcon name="lightning" size={15} color="#000" />
            BROWSE ACCESSORIES →
          </Link>
        </div>
      </div>

      {/* Core 3 Packages */}
      <div style={{ maxWidth: "900px", margin: "0 auto", padding: "0 16px", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px", marginBottom: "64px" }}>
        {CORE_PACKAGES.map((pkg) => (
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
              <div style={{ width: "54px", height: "54px", borderRadius: "14px", background: "rgba(197,160,89,0.1)", border: "1px solid rgba(197,160,89,0.25)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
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
              to={`/booking?package=${pkg.id}`}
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

      {/* Additional Services — All Clickable */}
      <div style={{ maxWidth: "900px", margin: "0 auto", padding: "0 16px 80px" }}>
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(1.5rem, 4vw, 2.2rem)", color: "#fff", margin: "0 0 0.5rem" }}>
            Additional <span style={{ fontStyle: "italic", color: "#c5a059" }}>Services</span>
          </h2>
          <p style={{ color: "#888", fontSize: "0.85rem" }}>Tap any service to book it directly or add it to a cut package</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "12px", marginBottom: "40px" }}>
          {EXTRA_SERVICES.map((s) => (
            <Link
              key={s.id}
              to={`/booking?service=${s.id}`}
              className="extra-service-link"
              style={{
                background: "#0c0c0c",
                border: "1px solid rgba(197,160,89,0.22)",
                borderRadius: "14px",
                padding: "18px 20px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                textDecoration: "none",
                transition: "all 0.25s ease",
                cursor: "pointer",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "#c5a059";
                e.currentTarget.style.background = "rgba(197,160,89,0.06)";
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "rgba(197,160,89,0.22)";
                e.currentTarget.style.background = "#0c0c0c";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "#fff", display: "inline-flex", alignItems: "center", gap: "8px" }}>
                  <LuxuryIcon name={s.icon} size={15} color="#c5a059" />
                  {s.name}
                </span>
                <span style={{ fontSize: "0.9rem", fontWeight: 800, color: "#c5a059", whiteSpace: "nowrap" }}>{s.priceLabel}</span>
              </div>
              <p style={{ fontSize: "0.78rem", color: "#888", margin: 0, lineHeight: 1.5 }}>{s.desc}</p>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto", paddingTop: "6px", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                <span style={{ fontSize: "0.68rem", color: "#666", display: "flex", alignItems: "center", gap: "4px" }}>
                  ⏱ {s.durationLabel}
                </span>
                <span style={{ fontSize: "0.7rem", fontWeight: 800, color: "#c5a059", letterSpacing: "1px" }}>
                  BOOK SERVICE →
                </span>
              </div>
            </Link>
          ))}
        </div>

        {/* Hours Strip */}
        <div style={{ background: "rgba(197,160,89,0.06)", border: "1px solid rgba(197,160,89,0.2)", borderRadius: "16px", padding: "24px 28px", display: "flex", flexWrap: "wrap", gap: "24px", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: "0.68rem", fontWeight: 800, letterSpacing: "2px", color: "#c5a059", textTransform: "uppercase", marginBottom: "6px" }}>Opening Hours</div>
            <div style={{ fontSize: "0.9rem", color: "#fff", fontWeight: 700 }}>Sun – Thu: 9:00 AM – 10:00 PM</div>
            <div style={{ fontSize: "0.82rem", color: "#aaa", marginTop: "2px" }}>Friday: 9:00 AM – 5:00 PM • Saturday: 5:00 PM – 10:00 PM</div>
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
