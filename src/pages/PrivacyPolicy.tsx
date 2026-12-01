import React from "react";
import { Link } from "react-router-dom";
import { LuxuryIcon } from "../components/LuxuryIcon";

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
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              background: "rgba(197, 160, 89, 0.1)",
              border: "1px solid rgba(197, 160, 89, 0.3)",
              padding: "6px 16px",
              borderRadius: "20px",
              fontSize: "0.72rem",
              color: "#c5a059",
              fontWeight: 800,
              letterSpacing: "1.5px",
              textTransform: "uppercase",
              marginBottom: "14px",
            }}
          >
            <LuxuryIcon name="shield" size={13} color="#c5a059" />
            Data Protection &amp; Confidentiality
          </div>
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
            Effective Date: December 1, 2026 &nbsp;•&nbsp; CAD CUTZ Luxury Barber Atelier
          </p>
        </div>

        {/* 1. Overview */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>1. Our Commitment to Your Privacy</h2>
          <p style={bodyStyle}>
            CAD CUTZ (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;) is committed to protecting the confidentiality,
            integrity, and availability of your personal information. Whether you book an appointment online, join our live
            queue, or message our concierge team, we handle your data in accordance with our internal Data Security,
            Confidentiality, and Cybersecurity standards as well as the Nigeria Data Protection Act (NDPA).
          </p>
        </section>

        {/* 2. Information We Collect */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>2. Information We Collect</h2>
          <p style={bodyStyle}>We only collect information necessary to deliver and manage your grooming experience:</p>
          <ul style={listStyle}>
            <li>
              <strong style={{ color: "#fff" }}>Booking &amp; Queue Details:</strong> Your name, phone/WhatsApp number,
              selected grooming package or add-on services, preferred appointment date and time slot, and optional style
              notes.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Concierge &amp; Contact Inquiries:</strong> Your name, email address,
              phone number, inquiry subject, and message content when you submit the contact form.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Technical &amp; App Storage Data:</strong> Minimal browser storage and
              Progressive Web App (PWA) runtime cache data used solely to keep the site fast, reliable, and responsive
              on mobile and desktop devices.
            </li>
          </ul>
        </section>

        {/* 3. How We Use Your Information */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>3. How We Use Your Information</h2>
          <ul style={listStyle}>
            <li>Confirm, schedule, and manage your chair bookings and live queue position.</li>
            <li>Send booking confirmations, slot updates, or concierge replies via WhatsApp, phone, or email.</li>
            <li>Respond to customer service inquiries, feedback, or support requests promptly.</li>
            <li>Maintain studio security, prevent unauthorized booking abuse, and improve service quality.</li>
          </ul>
        </section>

        {/* 4. Data Security & Confidentiality */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>4. Data Security &amp; Confidentiality</h2>
          <p style={bodyStyle}>
            Client records are treated as strictly confidential. In line with our internal Data Security and Cybersecurity
            policies:
          </p>
          <ul style={listStyle}>
            <li>All data transmitted between your device and our platform is encrypted in transit using HTTPS/TLS.</li>
            <li>
              Booking, queue, and inquiry records are stored securely on Google Firebase (Cloud Firestore) with
              role-based access controls restricted to authorized CAD CUTZ personnel.
            </li>
            <li>
              We enforce strict access-control, password, and incident-response procedures to guard against unauthorized
              access, alteration, or disclosure.
            </li>
          </ul>
        </section>

        {/* 5. Data Sharing & Third Parties */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>5. Data Sharing &amp; Third-Party Services</h2>
          <p style={bodyStyle}>
            We do <strong style={{ color: "#fff" }}>not</strong> sell, rent, or trade your personal information. Data is
            shared only when strictly necessary to operate our booking and communication workflows:
          </p>
          <ul style={listStyle}>
            <li>
              <strong style={{ color: "#fff" }}>Cloud Infrastructure (Firebase):</strong> Used to store and sync live
              bookings, queue status, and contact messages securely.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>WhatsApp Communication:</strong> When you choose to confirm a booking or
              message us on WhatsApp, your chosen message details are transmitted through WhatsApp&rsquo;s platform.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Legal Compliance:</strong> Where required by applicable Nigerian law or
              lawful regulatory request.
            </li>
          </ul>
        </section>

        {/* 6. Retention & Your Rights */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>6. Data Retention &amp; Your Rights</h2>
          <p style={bodyStyle}>
            We retain your booking and inquiry details only for as long as needed to provide our services, resolve
            disputes, and meet legal or operational obligations. Under applicable data protection law, you have the right
            to request access to, correction of, or deletion of your personal data at any time.
          </p>
        </section>

        {/* 7. Contact */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>7. Contact Us About Privacy</h2>
          <p style={bodyStyle}>
            For privacy questions, data access requests, or deletion requests, please contact our studio management:
          </p>
          <ul style={listStyle}>
            <li>
              <strong style={{ color: "#fff" }}>Studio Address:</strong> Egbelu-ogbogoro road Opp. SDA Church
              Egbelu-Mgbaraja, Ogbogoro Town, Obio/Akpor LGA, Port Harcourt
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Email:</strong>{" "}
              <a href="mailto:cadcutz.ice@gmail.com" style={{ color: "#c5a059", textDecoration: "none" }}>
                cadcutz.ice@gmail.com
              </a>
            </li>
            <li>
              <strong style={{ color: "#fff" }}>WhatsApp / Phone:</strong>{" "}
              <a href="https://wa.me/2348116079309" target="_blank" rel="noopener noreferrer" style={{ color: "#22c55e", textDecoration: "none" }}>
                08116079309
              </a>{" "}
              /{" "}
              <a href="tel:08161237136" style={{ color: "#c5a059", textDecoration: "none" }}>
                08161237136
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
