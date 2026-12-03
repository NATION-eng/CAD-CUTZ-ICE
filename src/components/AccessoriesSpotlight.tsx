import React from "react";
import { Link } from "react-router-dom";
import { LuxuryIcon } from "./LuxuryIcon";

interface AccessoriesSpotlightProps {
  maxWidth?: string;
  margin?: string;
}

export const AccessoriesSpotlight: React.FC<AccessoriesSpotlightProps> = ({
  maxWidth = "900px",
  margin = "0 auto 44px",
}) => {
  return (
    <div style={{ maxWidth, margin, padding: "0 16px" }}>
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
          <h2
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: "clamp(1.25rem, 3.5vw, 1.65rem)",
              color: "#fff",
              margin: "0 0 6px",
              lineHeight: 1.2,
            }}
          >
            Shop Phone Accessories <span style={{ fontStyle: "italic", color: "#c5a059" }}>In-Salon</span>
          </h2>
          <p style={{ color: "#bbb", fontSize: "0.84rem", margin: 0, lineHeight: 1.55 }}>
            JBL &amp; Sony audio, power banks, Apple &amp; Samsung fast chargers, smartwatches &amp; more. Strictly
            physical purchase — <strong style={{ color: "#fff" }}>card or transfer only (no cash)</strong>.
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
          <LuxuryIcon name="accessories" size={16} color="#000" />
          BROWSE ACCESSORIES →
        </Link>
      </div>
    </div>
  );
};
