import React from "react";
import { Link } from "react-router-dom";
import { LuxuryIcon } from "./LuxuryIcon";
import "../pages/Accessories.css";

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
      <div className="acc-spotlight-box">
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

        <Link to="/accessories" className="acc-spotlight-cta">
          <LuxuryIcon name="accessories" size={16} color="#000" />
          BROWSE ACCESSORIES →
        </Link>
      </div>
    </div>
  );
};
