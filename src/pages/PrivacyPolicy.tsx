import React from "react";
import { Link } from "react-router-dom";

const sectionStyle: React.CSSProperties = {
  background: "#0c0c0c",
  border: "1px solid rgba(197, 160, 89, 0.16)",
  borderRadius: "14px",
  padding: "clamp(18px, 3vw, 28px)",
  marginBottom: "18px",
};

const headingStyle: React.CSSProperties = {
  fontFamily: "'Playfair Display', serif",
  fontSize: "clamp(1.15rem, 2.5vw, 1.4rem)",
  color: "#c5a059",
  marginBottom: "10px",
  fontWeight: 700,
};

const bodyStyle: React.CSSProperties = {
  color: "#bbb",
  fontSize: "0.92rem",
  lineHeight: 1.75,
  margin: 0,
};

const listStyle: React.CSSProperties = {
  color: "#bbb",
  fontSize: "0.92rem",
  lineHeight: 1.75,
  paddingLeft: "20px",
  marginTop: "8px",
  marginBottom: 0,
};

const PrivacyPolicy: React.FC = () => {
  return (
    <div style={{ minHeight: "100vh", background: "#050505", paddingTop: "clamp(88px, 12vw, 124px)", paddingBottom: "70px" }}>
      <div style={{ maxWidth: "860px", margin: "0 auto", padding: "0 18px" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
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
            Privacy{" "}
            <span
              style={{
                fontStyle: "italic",
                background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Policy
            </span>
          </h1>
          <p style={{ color: "#888", fontSize: "0.88rem", margin: 0 }}>
            Effective Date: December 13, 2026 &nbsp;•&nbsp; CAD CUTZ Luxury Barber Salon
          </p>
        </div>

        {/* 1. Information We Collect */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>1. Information We Collect</h2>
          <p style={bodyStyle}>We only collect information needed to manage your appointments, accessory holds, inquiries, and purchases:</p>
          <ul style={listStyle}>
            <li>
              <strong style={{ color: "#fff" }}>Bookings &amp; Live Queue:</strong> Your name, phone or WhatsApp number,
              selected grooming package, extra services, preferred date and time slot, and optional style notes.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Phone Accessories &amp; Lock In Reservations:</strong> CAD CUTZ sells
              physical phone accessories, audio gear, power banks, chargers, watches, tablets, and lifestyle tech
              exclusively in salon (not paid directly online). When you lock in items until pickup, we collect your full
              name, WhatsApp or phone number, selected items and quantities, chosen pickup date and time, optional
              pickup notes, and your generated Hold Code. Cash is not accepted. Only card payments or bank transfers to
              our official Sterling Bank account are accepted, and any transfer receipt or payment reference shared on
              WhatsApp (07047016150) is kept confidential.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Contact Inquiries:</strong> Your name, email address, phone number,
              subject, and message when you contact us.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>App Storage:</strong> Minimal browser cache used only to keep the site
              fast and reliable on mobile and desktop.
            </li>
          </ul>
        </section>

        {/* 2. How We Use Your Information */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>2. How We Use Your Information</h2>
          <ul style={listStyle}>
            <li>Schedule and manage your bookings and live queue position.</li>
            <li>Reserve locked accessory items until pickup, track stock, and release uncollected holds after pickup time.</li>
            <li>Send booking confirmations, accessory hold details, and pickup reminders via WhatsApp, phone, or email.</li>
            <li>Verify bank transfer receipts or card payments and support physical accessory pickups.</li>
            <li>Respond to your inquiries and improve service quality.</li>
          </ul>
        </section>

        {/* 3. Data Security & Sharing */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>3. Data Security &amp; Sharing</h2>
          <p style={bodyStyle}>
            We protect your data using HTTPS encryption and restrict access to authorized CAD CUTZ staff only. We do{" "}
            <strong style={{ color: "#fff" }}>not</strong> sell, rent, or trade your personal information. Data is shared
            only with:
          </p>
          <ul style={listStyle}>
            <li>
              <strong style={{ color: "#fff" }}>Google Firebase:</strong> To store and sync bookings, queue status,
              accessory hold reservations, and contact messages securely.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>WhatsApp:</strong> When you send a booking inquiry, pickup message, hold
              code, or transfer receipt through WhatsApp (07047016150), or receive pickup reminders from us.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Legal Authorities:</strong> Only when required by applicable Nigerian
              law.
            </li>
          </ul>
        </section>

        {/* 4. Retention & Your Rights */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>4. Retention &amp; Your Rights</h2>
          <p style={bodyStyle}>
            We keep your appointment, accessory hold, and payment verification records only as long as needed to deliver
            our services and meet legal obligations. Under the Nigeria Data Protection Act (NDPA), you may request
            access to, correction of, or deletion of your personal data at any time.
          </p>
        </section>

        {/* 5. Contact */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>5. Contact Us</h2>
          <ul style={listStyle}>
            <li>
              <strong style={{ color: "#fff" }}>Salon Address:</strong> Cadcutz, Mgbaraja Junction, near Emmdav Frozen Food
              and Snooker hub and lounge, opposite Lifeway Christian Centre, RWXX+JP2 Rumu Oparala, Port Harcourt, Rivers
              State, Nigeria
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Email:</strong>{" "}
              <a href="mailto:cadcutz.info@gmail.com" style={{ color: "#c5a059", textDecoration: "none" }}>
                cadcutz.info@gmail.com
              </a>
            </li>
            <li>
              <strong style={{ color: "#fff" }}>WhatsApp &amp; Phone:</strong>{" "}
              <a href="https://wa.me/2347047016150" target="_blank" rel="noopener noreferrer" style={{ color: "#22c55e", textDecoration: "none" }}>
                07047016150
              </a>{" "}
              /{" "}
              <a href="tel:07047016150" style={{ color: "#c5a059", textDecoration: "none" }}>
                07047016150
              </a>
            </li>
          </ul>
        </section>

        <div style={{ textAlign: "center", marginTop: "28px", display: "flex", justifyContent: "center", gap: "16px", flexWrap: "wrap" }}>
          <Link
            to="/terms"
            style={{
              color: "#c5a059",
              textDecoration: "none",
              border: "1px solid rgba(197, 160, 89, 0.35)",
              padding: "10px 20px",
              borderRadius: "8px",
              fontSize: "0.82rem",
              fontWeight: 700,
              letterSpacing: "1px",
            }}
          >
            View Terms &amp; Conditions →
          </Link>
          <Link
            to="/booking"
            style={{
              background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
              color: "#000",
              textDecoration: "none",
              padding: "10px 22px",
              borderRadius: "8px",
              fontSize: "0.82rem",
              fontWeight: 800,
              letterSpacing: "1px",
            }}
          >
            Book a Cut
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
