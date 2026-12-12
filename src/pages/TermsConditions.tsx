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

const TermsConditions: React.FC = () => {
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
            Terms &amp;{" "}
            <span
              style={{
                fontStyle: "italic",
                background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Conditions
            </span>
          </h1>
          <p style={{ color: "#888", fontSize: "0.88rem", margin: 0 }}>
            Effective Date: December 1, 2026 &nbsp;•&nbsp; CAD CUTZ Luxury Barber Salon
          </p>
        </div>

        {/* 1. Acceptance */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>1. Acceptance of Terms</h2>
          <p style={bodyStyle}>
            By using this website, booking an appointment, joining the live queue, receiving grooming services, or
            purchasing phone accessories at CAD CUTZ, you agree to these Terms &amp; Conditions and our{" "}
            <Link to="/privacy" style={{ color: "#c5a059", textDecoration: "underline" }}>
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        {/* 2. Bookings, Live Queue & Hours */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>2. Bookings, Live Queue &amp; Hours</h2>
          <ul style={listStyle}>
            <li>
              <strong style={{ color: "#fff" }}>Opening Hours:</strong> Sunday to Thursday (9:00 AM to 10:00 PM), Friday
              (9:00 AM to 5:00 PM), and Saturday (5:00 PM to 10:00 PM).
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Punctuality:</strong> Please arrive on time for your booked slot. Late
              arrivals may be moved to the next available slot in the live queue.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Cancellations:</strong> Please notify us early via WhatsApp or phone at
              07047016150 if you need to cancel or reschedule.
            </li>
          </ul>
        </section>

        {/* 3. Pricing & Payments */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>3. Pricing &amp; Payment Terms</h2>
          <ul style={listStyle}>
            <li>All service prices on this site are stated in Nigerian Naira (₦).</li>
            <li>
              Final grooming charges reflect your selected package and any extra services requested during your visit,
              payable upon service completion.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Phone Accessories (Now Live, Strictly Physical, Card or Transfer Only):</strong>{" "}
              CAD CUTZ now sells physical phone accessories, audio gear, power banks, chargers, and smart tech
              exclusively in salon. Visitors may lock in selected items on the website so we hold them until their
              chosen pickup time, or inquire directly, while all purchases remain strictly physical.{" "}
              <strong style={{ color: "#fff" }}>Cash is not accepted</strong>. Only{" "}
              <strong style={{ color: "#fff" }}>card or bank transfer payments</strong> are accepted.
            </li>
          </ul>
        </section>

        {/* 4. Hygiene, Safety & Conduct */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>4. Hygiene, Safety &amp; Conduct</h2>
          <ul style={listStyle}>
            <li>
              We maintain strict sanitation and tool sterilization for every client. Please inform your barber of any
              scalp condition, skin sensitivity, or allergies before service begins.
            </li>
            <li>
              Respectful conduct is required at all times. CAD CUTZ reserves the right to refuse service in cases of
              abusive, harassing, or disruptive behavior.
            </li>
          </ul>
        </section>

        {/* 5. Intellectual Property & Governing Law */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>5. Intellectual Property &amp; Governing Law</h2>
          <p style={bodyStyle}>
            All CAD CUTZ trademarks, logos, photos, and site content belong to CAD CUTZ and may not be copied or used
            commercially without written permission. These terms are governed by the laws of the Federal Republic of
            Nigeria.
          </p>
        </section>

        {/* 6. Contact */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>6. Contact Us</h2>
          <p style={bodyStyle}>
            Visit us at Cadcutz, Mgbaraja Junction, near Emmdav Frozen Food and Snooker hub and lounge, opposite Lifeway
            Christian Centre, RWXX+JP2 Rumu Oparala, Port Harcourt, Rivers State, Nigeria, email{" "}
            <a href="mailto:cadcutz.info@gmail.com" style={{ color: "#c5a059", textDecoration: "none" }}>
              cadcutz.info@gmail.com
            </a>
            , or message{" "}
            <a href="https://wa.me/2347047016150" target="_blank" rel="noopener noreferrer" style={{ color: "#22c55e", textDecoration: "none" }}>
              WhatsApp (07047016150)
            </a>
            .
          </p>
        </section>

        <div style={{ textAlign: "center", marginTop: "28px", display: "flex", justifyContent: "center", gap: "16px", flexWrap: "wrap" }}>
          <Link
            to="/privacy"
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
            View Privacy Policy →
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

export default TermsConditions;
