import React from "react";
import { Link } from "react-router-dom";
import { LuxuryIcon } from "./LuxuryIcon";

const Footer: React.FC = () => {
  return (
    <footer style={{ background: "#040404", borderTop: "1px solid rgba(197, 160, 89, 0.2)", padding: "clamp(40px, 6vw, 70px) 4% 30px", color: "#888" }}>
      <div className="container" style={{ maxWidth: "1240px" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "clamp(24px, 4vw, 48px)",
            marginBottom: "clamp(28px, 5vw, 48px)",
          }}
        >
          {/* Col 1: Brand */}
          <div>
            <img
              src="/icons/logo.png"
              alt="CAD CUTZ"
              style={{ height: "54px", width: "auto", display: "block", objectFit: "contain", marginBottom: "8px" }}
            />
            <p style={{ fontSize: "0.85rem", lineHeight: 1.6, marginTop: "12px", color: "#777" }}>
              Precision cuts, styling, locs care, and nail grooming crafted for everyone who values a sharp, clean finish.
            </p>
            <div style={{ marginTop: "1rem" }}>
              <Link
                to="/admin"
                style={{
                  fontSize: "0.72rem",
                  color: "#c5a059",
                  textDecoration: "none",
                  border: "1px solid rgba(197, 160, 89, 0.3)",
                  padding: "6px 12px",
                  borderRadius: "4px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  letterSpacing: "1px",
                }}
              >
                <LuxuryIcon name="shield" size={12} color="#c5a059" />
                Staff Portal →
              </Link>
            </div>
          </div>

          {/* Col 2: Operating Schedule */}
          <div>
            <h4 style={{ color: "#fff", fontSize: "0.85rem", letterSpacing: "2px", textTransform: "uppercase", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "6px" }}>
              <LuxuryIcon name="clock" size={14} color="#c5a059" />
              Opening Hours
            </h4>
            <div style={{ fontSize: "0.82rem", lineHeight: 1.8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                <span>Sun – Thu:</span>
                <span style={{ color: "#ddd" }}>9:00 AM – 10:00 PM</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                <span>Friday:</span>
                <span style={{ color: "#ddd" }}>9:00 AM – 5:00 PM</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                <span>Saturday:</span>
                <span style={{ color: "#c5a059" }}>5:00 PM – 10:00 PM</span>
              </div>
            </div>
          </div>

          {/* Col 3: Quick Navigation */}
          <div>
            <h4 style={{ color: "#fff", fontSize: "0.85rem", letterSpacing: "2px", textTransform: "uppercase", marginBottom: "1rem" }}>
              Quick Links
            </h4>
            <ul style={{ listStyle: "none", padding: 0, margin: 0, fontSize: "0.82rem", lineHeight: 2 }}>
              <li><Link to="/booking" style={{ color: "#888", textDecoration: "none" }}>Book a Cut</Link></li>
              <li><Link to="/services" style={{ color: "#888", textDecoration: "none" }}>Services &amp; Prices</Link></li>
              <li><Link to="/styles" style={{ color: "#888", textDecoration: "none" }}>Style Gallery</Link></li>
              <li><Link to="/queue" style={{ color: "#888", textDecoration: "none" }}>Live Queue</Link></li>
              <li><Link to="/scan" style={{ color: "#888", textDecoration: "none" }}>QR Code Check-In</Link></li>
            </ul>
          </div>

          {/* Col 4: Concierge Contact */}
          <div>
            <h4 style={{ color: "#fff", fontSize: "0.85rem", letterSpacing: "2px", textTransform: "uppercase", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "6px" }}>
              <LuxuryIcon name="location" size={14} color="#c5a059" />
              Location
            </h4>
            <p style={{ fontSize: "0.8rem", lineHeight: 1.5, color: "#888" }}>
              Cadcutz, Mgbaraja Junction, near Emmdav Frozen Food and Snooker hub and lounge, opposite Lifeway Christian Centre, RWXX+JP2 Rumu-Oparala, Port Harcourt, Rivers State, Nigeria
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "10px", fontSize: "0.84rem" }}>
              <a
                href="https://wa.me/2347047016150"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#22c55e", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px", fontWeight: 700 }}
              >
                <LuxuryIcon name="whatsapp" size={14} color="#22c55e" />
                WhatsApp: 07047016150
              </a>
              <a
                href="tel:07047016150"
                style={{ color: "#c5a059", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px", fontWeight: 700 }}
              >
                <LuxuryIcon name="phone" size={14} color="#c5a059" />
                Call: 07047016150
              </a>
              <a
                href="mailto:cadcutz.info@gmail.com"
                style={{ color: "#ddd", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "6px", wordBreak: "break-word" }}
              >
                <LuxuryIcon name="email" size={14} color="#c5a059" />
                cadcutz.info@gmail.com
              </a>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "8px", flexWrap: "wrap" }}>
                <a
                  href="https://www.instagram.com/officialcadcutz?cnvx=Nm0zdmI0MjF4N3Z4&utm_source=qr"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  title="Instagram"
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "50%",
                    border: "1px solid rgba(197, 160, 89, 0.35)",
                    background: "rgba(197, 160, 89, 0.08)",
                    color: "#c5a059",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textDecoration: "none",
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </a>
                <a
                  href="https://www.tiktok.com/@officialcadcutz?_r=1&_t=ZS-9C3PD1Ub0Ra"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  title="TikTok"
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "50%",
                    border: "1px solid rgba(197, 160, 89, 0.35)",
                    background: "rgba(197, 160, 89, 0.08)",
                    color: "#c5a059",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textDecoration: "none",
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
                  </svg>
                </a>
                <a
                  href="https://x.com/officialcadcutz?s=11"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X (Twitter)"
                  title="X (Twitter)"
                  style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "50%",
                    border: "1px solid rgba(197, 160, 89, 0.35)",
                    background: "rgba(197, 160, 89, 0.08)",
                    color: "#c5a059",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textDecoration: "none",
                  }}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            borderTop: "1px solid rgba(255, 255, 255, 0.05)",
            paddingTop: "24px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1rem",
            fontSize: "0.75rem",
          }}
        >
          <span>© {new Date().getFullYear()} CAD CUTZ. All Rights Reserved.</span>
          <div style={{ display: "flex", alignItems: "center", gap: "18px", flexWrap: "wrap" }}>
            <Link to="/privacy" style={{ color: "#888", textDecoration: "none" }}>Privacy Policy</Link>
            <Link to="/terms" style={{ color: "#888", textDecoration: "none" }}>Terms &amp; Conditions</Link>
            <span style={{ color: "#555" }}>Sharp Cuts for Everybody</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
