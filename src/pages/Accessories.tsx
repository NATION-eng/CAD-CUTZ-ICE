import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ACCESSORY_CATEGORIES,
  PHONE_ACCESSORIES,
  type AccessoryCategory,
} from "../data/accessories";
import { LuxuryIcon } from "../components/LuxuryIcon";

const Accessories: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<"All" | AccessoryCategory>("All");
  const [search, setSearch] = useState("");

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

  return (
    <div style={{ minHeight: "100vh", background: "#050505", paddingTop: "clamp(88px, 12vw, 124px)", paddingBottom: "80px" }}>
      <div style={{ maxWidth: "1040px", margin: "0 auto", padding: "0 16px" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <span
            style={{
              display: "inline-block",
              fontSize: "0.7rem",
              fontWeight: 800,
              letterSpacing: "2.2px",
              color: "#c5a059",
              textTransform: "uppercase",
              marginBottom: "10px",
            }}
          >
            IN-SALON TECH &amp; ACCESSORIES
          </span>
          <h1
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: "clamp(2rem, 5.5vw, 3.2rem)",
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
          <p style={{ color: "#888", fontSize: "0.9rem", maxWidth: "600px", margin: "0 auto", lineHeight: 1.65 }}>
            Browse the full range of phone accessories, audio gear, power banks, and smart tech available at our Port Harcourt salon.
          </p>
        </div>

        {/* Strictly Physical & Cashless Policy Notice */}
        <div
          style={{
            background: "radial-gradient(circle at top right, rgba(197,160,89,0.16), #0c0c0c 70%)",
            border: "1.5px solid rgba(197, 160, 89, 0.45)",
            borderRadius: "16px",
            padding: "18px 20px",
            marginBottom: "26px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "14px",
          }}
        >
          <div style={{ flex: "1 1 300px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
              <LuxuryIcon name="shield" size={15} color="#c5a059" />
              <span style={{ fontSize: "0.78rem", fontWeight: 800, color: "#c5a059", letterSpacing: "1px", textTransform: "uppercase" }}>
                In-Salon Purchase Only • No Cash
              </span>
            </div>
            <p style={{ color: "#ccc", fontSize: "0.84rem", margin: 0, lineHeight: 1.55 }}>
              Phone accessories cannot be purchased online—all sales are strictly physical in our salon.{" "}
              <strong style={{ color: "#fff" }}>Cash is not accepted</strong>; only{" "}
              <strong style={{ color: "#fff" }}>card or bank transfer</strong> payments are accepted.
            </p>
          </div>

          <a
            href="https://wa.me/2348116079309?text=Hello%20CAD%20CUTZ%2C%20I%20would%20like%20to%20inquire%20about%20in-salon%20phone%20accessories."
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
              color: "#000",
              textDecoration: "none",
              padding: "11px 18px",
              borderRadius: "10px",
              fontWeight: 800,
              fontSize: "0.78rem",
              letterSpacing: "0.8px",
              whiteSpace: "nowrap",
            }}
          >
            <LuxuryIcon name="whatsapp" size={14} color="#000" />
            ASK ON WHATSAPP
          </a>
        </div>

        {/* Search + Category Filters */}
        <div style={{ marginBottom: "24px", display: "flex", flexDirection: "column", gap: "12px" }}>
          <input
            type="text"
            placeholder="Search accessories (e.g. JBL, power bank, Apple cable, watch)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%",
              background: "#0c0c0c",
              border: "1px solid rgba(197, 160, 89, 0.28)",
              color: "#fff",
              padding: "12px 16px",
              borderRadius: "12px",
              fontSize: "16px",
              outline: "none",
            }}
          />

          <div
            style={{
              display: "flex",
              gap: "8px",
              overflowX: "auto",
              paddingBottom: "4px",
              WebkitOverflowScrolling: "touch",
            }}
          >
            {ACCESSORY_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    flex: "0 0 auto",
                    background: active ? "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)" : "#0c0c0c",
                    color: active ? "#000" : "#bbb",
                    border: active ? "none" : "1px solid rgba(255,255,255,0.12)",
                    padding: "9px 14px",
                    borderRadius: "20px",
                    fontSize: "0.76rem",
                    fontWeight: 800,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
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
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))",
              gap: "12px",
              marginBottom: "42px",
            }}
          >
            {filteredItems.map((item) => (
              <div
                key={item.id}
                style={{
                  background: "#0c0c0c",
                  border: "1px solid rgba(197, 160, 89, 0.18)",
                  borderRadius: "14px",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "10px",
                }}
              >
                <div>
                  <span
                    style={{
                      display: "inline-block",
                      fontSize: "0.64rem",
                      fontWeight: 800,
                      color: "#c5a059",
                      letterSpacing: "1px",
                      textTransform: "uppercase",
                      marginBottom: "6px",
                    }}
                  >
                    {item.category}
                  </span>
                  <h3
                    style={{
                      fontFamily: "'Montserrat', sans-serif",
                      fontSize: "0.95rem",
                      fontWeight: 700,
                      color: "#fff",
                      margin: 0,
                      lineHeight: 1.4,
                    }}
                  >
                    {item.name}
                  </h3>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingTop: "10px",
                    borderTop: "1px solid rgba(255,255,255,0.06)",
                    fontSize: "0.72rem",
                    color: "#888",
                  }}
                >
                  <span>In-Salon Only</span>
                  <span style={{ color: "#22c55e", fontWeight: 700 }}>Card / Transfer</span>
                </div>
              </div>
            ))}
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
    </div>
  );
};

export default Accessories;
