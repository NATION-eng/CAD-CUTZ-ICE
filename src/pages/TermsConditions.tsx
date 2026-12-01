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

const TermsConditions: React.FC = () => {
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
            Service &amp; Studio Terms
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
            Effective Date: December 1, 2026 &nbsp;•&nbsp; CAD CUTZ Luxury Barber Atelier
          </p>
        </div>

        {/* 1. Acceptance */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>1. Acceptance of Terms</h2>
          <p style={bodyStyle}>
            By accessing this website, booking an appointment, joining the live queue, or receiving grooming services at
            CAD CUTZ, you agree to be bound by these Terms &amp; Conditions and our{" "}
            <Link to="/privacy" style={{ color: "#c5a059", textDecoration: "underline" }}>
              Privacy Policy
            </Link>
            . If you do not agree with any part of these terms, please refrain from using our booking platform.
          </p>
        </section>

        {/* 2. Bookings, Live Queue & Hours */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>2. Bookings, Live Queue &amp; Studio Hours</h2>
          <ul style={listStyle}>
            <li>
              <strong style={{ color: "#fff" }}>Operating Hours:</strong> Sun – Thu (9:00 AM – 10:00 PM), Friday (9:00 AM
              – 5:00 PM), and Saturday (5:00 PM – 10:00 PM).
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Punctuality:</strong> Please arrive promptly for your booked time slot.
              Late arrivals may be moved to the next available slot in the live queue to respect other clients&rsquo;
              scheduled appointments.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Cancellations &amp; Rescheduling:</strong> If you need to cancel or
              reschedule, please notify us as early as possible via WhatsApp (08116079309) or phone (08161237136) so
              your slot can be released to another guest.
            </li>
          </ul>
        </section>

        {/* 3. Pricing & Payments */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>3. Pricing &amp; Payment Terms</h2>
          <ul style={listStyle}>
            <li>All service prices displayed on this site are stated in Nigerian Naira (₦).</li>
            <li>
              Final charges reflect the selected grooming package and any additional add-on services requested during
              your visit.
            </li>
            <li>
              Payment is due upon completion of service (or as otherwise agreed for special/VIP bookings) using accepted
              in-studio payment methods.
            </li>
          </ul>
        </section>

        {/* 4. Quality, Hygiene & Safety */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>4. Service Quality, Hygiene &amp; Client Safety</h2>
          <p style={bodyStyle}>
            In accordance with our internal Product Quality &amp; Safety and Customer Service standards, CAD CUTZ
            maintains strict sanitation and tool-sterilization protocols for every client. Please inform your barber
            before service begins if you have any scalp condition, skin sensitivity, or allergies so we can tailor your
            care safely.
          </p>
        </section>

        {/* 5. Client Conduct */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>5. Studio Conduct &amp; Zero-Harassment Policy</h2>
          <p style={bodyStyle}>
            We are committed to a respectful, welcoming, and safe studio environment for both guests and staff.
            Harassment, discrimination, verbal abuse, or disruptive behavior will not be tolerated, and CAD CUTZ reserves
            the right to refuse or terminate service if these standards are breached.
          </p>
        </section>

        {/* 6. Intellectual Property */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>6. Intellectual Property Rights</h2>
          <p style={bodyStyle}>
            All trademarks, logos, brand assets, website design, lookbook imagery, and written content displayed on this
            site are the intellectual property of CAD CUTZ (or used with authorization). You may not copy, modify,
            distribute, or commercially exploit any site materials without our prior written consent.
          </p>
        </section>

        {/* 7. Feedback, Liability & Governing Law */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>7. Feedback, Liability &amp; Governing Law</h2>
          <ul style={listStyle}>
            <li>
              <strong style={{ color: "#fff" }}>Service Feedback:</strong> If you are dissatisfied with any aspect of
              your service, please let our team know before leaving the studio or contact us promptly so we can address
              it.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Limitation of Liability:</strong> To the fullest extent permitted by
              applicable law, CAD CUTZ is not liable for indirect or consequential losses arising from temporary website
              unavailability or scheduling delays beyond our reasonable control.
            </li>
            <li>
              <strong style={{ color: "#fff" }}>Governing Law:</strong> These Terms &amp; Conditions are governed by and
              construed in accordance with the laws of the Federal Republic of Nigeria.
            </li>
          </ul>
        </section>

        {/* 8. Contact */}
        <section style={sectionStyle}>
          <h2 style={headingStyle}>8. Contact Information</h2>
          <p style={bodyStyle}>
            Questions regarding these Terms &amp; Conditions may be directed to CAD CUTZ at Egbelu-ogbogoro road Opp.
            SDA Church Egbelu-Mgbaraja, Ogbogoro Town, Obio/Akpor LGA, Port Harcourt, via email at{" "}
            <a href="mailto:cadcutz.ice@gmail.com" style={{ color: "#c5a059", textDecoration: "none" }}>
              cadcutz.ice@gmail.com
            </a>
            , or on{" "}
            <a href="https://wa.me/2348116079309" target="_blank" rel="noopener noreferrer" style={{ color: "#22c55e", textDecoration: "none" }}>
              WhatsApp (08116079309)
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
