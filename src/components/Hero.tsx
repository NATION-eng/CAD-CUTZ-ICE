import React from "react";
import { Link } from "react-router-dom";
import { LuxuryIcon } from "./LuxuryIcon";
import "./Hero.css";

const Hero: React.FC = () => {
  return (
    <header className="hero">
      <div className="hero-backdrop-glow" />
      <div className="container">
        <div className="hero-content">
          {/* Floating Pill Badge */}
          <div className="hero-badge">
            <span className="hero-pulse-dot" />
            <LuxuryIcon name="crown" size={13} color="#c5a059" />
            <span>PORT HARCOURT'S PREMIER LUXURY ATELIER</span>
          </div>

          <h1 className="hero-title">
            Crafting Confidence.
            <span className="gold-text">Elevating Style.</span>
          </h1>

          <p className="hero-subtext">
            Premium cuts. Real-time queue. Zero waiting in the dark —
            book your slot, get notified, walk in fresh.
          </p>

          {/* THREE CORE CTA BUTTONS */}
          <div className="hero-cta-grid">
            <Link to="/booking" className="hero-cta-card hero-cta-primary">
              <div className="hero-cta-icon">
                <LuxuryIcon name="scissors" size={28} color="#000" />
              </div>
              <div className="hero-cta-text">
                <span className="hero-cta-label">BOOK A CUT</span>
                <span className="hero-cta-sub">Join the queue now</span>
              </div>
              <LuxuryIcon name="lightning" size={18} color="#000" />
            </Link>

            <Link to="/services" className="hero-cta-card hero-cta-secondary">
              <div className="hero-cta-icon">
                <LuxuryIcon name="sparkle" size={26} color="#c5a059" />
              </div>
              <div className="hero-cta-text">
                <span className="hero-cta-label">SERVICES</span>
                <span className="hero-cta-sub">View packages & pricing</span>
              </div>
              <LuxuryIcon name="lightning" size={18} color="#c5a059" />
            </Link>

            <Link to="/styles" className="hero-cta-card hero-cta-secondary">
              <div className="hero-cta-icon">
                <LuxuryIcon name="star" size={26} color="#c5a059" />
              </div>
              <div className="hero-cta-text">
                <span className="hero-cta-label">GALLERY</span>
                <span className="hero-cta-sub">Browse our lookbook</span>
              </div>
              <LuxuryIcon name="lightning" size={18} color="#c5a059" />
            </Link>
          </div>

          {/* Social Proof Strip */}
          <div className="hero-proof-strip">
            <div className="proof-item">
              <div className="proof-stars">
                {[...Array(5)].map((_, i) => (
                  <LuxuryIcon key={i} name="star" size={12} color="#c5a059" />
                ))}
              </div>
              <span>4.98 Rating</span>
            </div>
            <div className="proof-divider" />
            <div className="proof-item">
              <LuxuryIcon name="lightning" size={13} color="#22c55e" />
              <span>Live Queue • WhatsApp Alerts</span>
            </div>
            <div className="proof-divider" />
            <div className="proof-item">
              <LuxuryIcon name="shield" size={13} color="#c5a059" />
              <span>Open Daily Except Saturday</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Hero;
