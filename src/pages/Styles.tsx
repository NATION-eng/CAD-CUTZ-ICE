import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import SafeImage from "../components/SafeImage";
import { soundEffects } from "../utils/soundEffects";
import { LuxuryIcon } from "../components/LuxuryIcon";

interface StyleItem {
  id: number;
  name: string;
  category: "Fades" | "Short & Natural" | "Classic Cuts";
  description: string;
  img: string;
  tag: string;
}

export const stylesList: StyleItem[] = [
  {
    id: 1,
    name: "Low Fade",
    category: "Fades",
    description: "Clean fade that starts low near the ears and neck with a neat top and sharp lineup.",
    img: "/styles/low-fade.jpg",
    tag: "POPULAR",
  },
  {
    id: 2,
    name: "Mid Fade",
    category: "Fades",
    description: "Balanced fade around the middle of the head with a short, clean top.",
    img: "/styles/mid-fade.jpg",
    tag: "CLASSIC",
  },
  {
    id: 3,
    name: "High Skin Fade",
    category: "Fades",
    description: "Shaved close to the skin high on the sides with a crisp, sharp hairline.",
    img: "/styles/high-skin-fade.jpg",
    tag: "SHARP",
  },
  {
    id: 4,
    name: "Taper Fade",
    category: "Fades",
    description: "Natural length kept on top with clean, neat tapers at the sides and back neck.",
    img: "https://images.unsplash.com/photo-1599351431202-1e0f0137899a?auto=format&fit=crop&w=800&q=80",
    tag: "CLEAN",
  },
  {
    id: 5,
    name: "Drop Fade",
    category: "Fades",
    description: "Smooth fade that curves down behind the ear for a clean, rounded shape.",
    img: "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=800&q=80",
    tag: "TRENDING",
  },
  {
    id: 6,
    name: "Buzz Cut",
    category: "Short & Natural",
    description: "Even, ultra-short cut all over with a clean razor hairline.",
    img: "/styles/buzz-cut.jpg",
    tag: "SIMPLE",
  },
  {
    id: 7,
    name: "Crew Cut",
    category: "Short & Natural",
    description: "Short sides with slightly longer hair on top brushed neatly forward or up.",
    img: "/styles/crew-cut.jpg",
    tag: "EVERYDAY",
  },
  {
    id: 8,
    name: "Afro Fade",
    category: "Short & Natural",
    description: "Full natural afro on top paired with clean faded sides and a sharp lineup.",
    img: "/styles/afro-fade.jpg",
    tag: "NATURAL",
  },
  {
    id: 9,
    name: "Side Part",
    category: "Classic Cuts",
    description: "Clean parted haircut combed neatly to one side with trimmed edges.",
    img: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80",
    tag: "CLASSIC",
  },
  {
    id: 10,
    name: "Slick Back",
    category: "Classic Cuts",
    description: "Hair styled smoothly back with a clean fade on the sides.",
    img: "https://images.unsplash.com/photo-1517832606299-7ae9b720a186?auto=format&fit=crop&w=800&q=80",
    tag: "SLEEK",
  },
];

const CATEGORIES = [
  "All",
  "Fades",
  "Short & Natural",
  "Classic Cuts",
] as const;

const Styles: React.FC = () => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredStyles = useMemo(() => {
    return stylesList.filter((item) => {
      const matchCategory =
        selectedCategory === "All" || item.category === selectedCategory;
      const matchSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tag.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [selectedCategory, searchQuery]);

  const handleStyleSelect = (styleName: string) => {
    soundEffects.playSoftClick();
    localStorage.setItem("temp_selected_style", styleName);
    navigate("/booking");
  };

  return (
    <div className="page-wrapper">
      <div className="container">
        {/* Modern Header */}
        <div style={{ textAlign: "center", marginBottom: "2.8rem" }}>
          <h1 className="serif" style={{ margin: "0 0 1rem", fontSize: "clamp(2.4rem, 6vw, 4rem)" }}>
            Style <span className="gold-text italic">Gallery</span>
          </h1>
          <p style={{ color: "#888", maxWidth: "620px", margin: "0 auto", fontSize: "0.92rem", lineHeight: 1.6 }}>
            Browse haircut, locs, and beard styles. Tap any style to book it.
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1rem",
            marginBottom: "2.5rem",
            background: "rgba(14, 14, 14, 0.8)",
            backdropFilter: "blur(14px)",
            padding: "12px 18px",
            borderRadius: "14px",
            border: "1px solid rgba(197, 160, 89, 0.2)",
          }}
        >
          {/* Category Tabs */}
          <div style={{ display: "flex", gap: "8px", overflowX: "auto", maxWidth: "100%", paddingBottom: "4px", WebkitOverflowScrolling: "touch", scrollbarWidth: "none", msOverflowStyle: "none" }}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  soundEffects.playSoftClick();
                  setSelectedCategory(cat);
                }}
                style={{
                  background: selectedCategory === cat ? "var(--gold-gradient)" : "rgba(255, 255, 255, 0.04)",
                  color: selectedCategory === cat ? "#000" : "#aaa",
                  border: selectedCategory === cat ? "none" : "1px solid rgba(255, 255, 255, 0.08)",
                  padding: "7px 16px",
                  borderRadius: "20px",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                  letterSpacing: "0.8px",
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                  transition: "all 0.2s ease",
                  fontFamily: "inherit",
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div style={{ position: "relative", flex: "1 1 220px", maxWidth: "100%" }}>
            <input
              type="text"
              placeholder="Search style or cut..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                background: "#050505",
                border: "1px solid rgba(197, 160, 89, 0.3)",
                padding: "10px 16px",
                color: "#fff",
                borderRadius: "20px",
                fontSize: "16px",
                fontFamily: "inherit",
                outline: "none",
              }}
            />
          </div>
        </div>

        {/* Lookbook Grid */}
        {filteredStyles.length === 0 ? (
          <div style={{ padding: "60px 20px", textAlign: "center", border: "1px dashed #333", borderRadius: "12px", color: "#888", background: "#0c0c0c" }}>
            No styles match "{searchQuery}". Try browsing all categories.
          </div>
        ) : (
          <div className="responsive-card-grid">
            {filteredStyles.map((style) => (
              <div
                key={style.id}
                className="card-luxury"
                onClick={() => handleStyleSelect(style.name)}
                style={{
                  padding: 0,
                  cursor: "pointer",
                  background: "#0c0c0c",
                  border: "1px solid rgba(255, 255, 255, 0.08)",
                  display: "flex",
                  flexDirection: "column",
                  borderRadius: "14px",
                  overflow: "hidden",
                  transition: "all 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              >
                {/* Image Frame */}
                <div style={{ position: "relative", height: "clamp(260px, 70vw, 360px)", overflow: "hidden", background: "#111" }}>
                  <SafeImage
                    src={style.img}
                    alt={style.name}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      filter: "grayscale(100%)",
                      transition: "all 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
                    }}
                    className="style-cover-img"
                  />

                  {/* Badge */}
                  <span
                    style={{
                      position: "absolute",
                      top: "14px",
                      left: "14px",
                      background: "rgba(5, 5, 5, 0.85)",
                      backdropFilter: "blur(8px)",
                      color: "#c5a059",
                      border: "1px solid rgba(197, 160, 89, 0.35)",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      fontSize: "0.65rem",
                      fontWeight: 800,
                      letterSpacing: "1.5px",
                    }}
                  >
                    {style.tag}
                  </span>

                  {/* Hover Overlay */}
                  <div
                    className="style-overlay"
                    style={{
                      position: "absolute",
                      inset: 0,
                      background: "rgba(5, 5, 5, 0.65)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      opacity: 0,
                      transition: "opacity 0.3s ease",
                    }}
                  >
                    <span className="btn-gold" style={{ padding: "12px 24px", fontSize: "0.75rem", gap: "6px" }}>
                      <LuxuryIcon name="scissors" size={14} color="#000" />
                      RESERVE THIS STYLE
                    </span>
                  </div>
                </div>

                {/* Details */}
                <div style={{ padding: "20px", display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
                  <div>
                    <span style={{ fontSize: "0.68rem", color: "#c5a059", letterSpacing: "1.5px", textTransform: "uppercase", fontWeight: 700 }}>
                      {style.category}
                    </span>
                    <h3 style={{ fontSize: "1.15rem", color: "#fff", margin: "4px 0 6px", fontFamily: "'Playfair Display', serif", fontWeight: 700 }}>
                      {style.name}
                    </h3>
                    <p style={{ fontSize: "0.8rem", color: "#888", lineHeight: 1.5, margin: 0 }}>
                      {style.description}
                    </p>
                  </div>

                  <div style={{ marginTop: "14px", paddingTop: "12px", borderTop: "1px solid rgba(255, 255, 255, 0.05)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "0.72rem", color: "#c5a059", fontWeight: 700, letterSpacing: "0.5px" }}>
                      1-Tap VIP Selection →
                    </span>
                    <LuxuryIcon name="scissors" size={12} color="#c5a059" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        .card-luxury:hover {
          border-color: rgba(197, 160, 89, 0.5) !important;
          transform: translateY(-4px);
          box-shadow: 0 15px 35px rgba(0,0,0,0.8), 0 0 20px rgba(197,160,89,0.15);
        }
        .card-luxury:hover .style-cover-img {
          filter: grayscale(0%) !important;
          transform: scale(1.06);
        }
        .card-luxury:hover .style-overlay {
          opacity: 1 !important;
        }
      `}</style>
    </div>
  );
};

export default Styles;
