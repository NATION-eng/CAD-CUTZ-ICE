import React, { useState } from "react";
import { db } from "../firebase";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { useToast } from "../context/ToastContext";
import { soundEffects } from "../utils/soundEffects";
import { LuxuryIcon } from "../components/LuxuryIcon";

const Contact: React.FC = () => {
  const toast = useToast();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "General Concierge Inquiry",
    message: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.message.trim()) {
      toast.error("Please enter your name and message.");
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, "message"), {
        ...formData,
        status: "unread",
        createdAt: serverTimestamp(),
      });

      soundEffects.playSuccessChime();
      toast.success("Thank you! Our concierge team will reply shortly.", "Message Received");
      setFormData({
        name: "",
        email: "",
        phone: "",
        subject: "General Concierge Inquiry",
        message: "",
      });
    } catch (error: any) {
      console.error("Error sending message:", error);
      toast.error("Failed to transmit message: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    background: "#080808",
    border: "1px solid rgba(197, 160, 89, 0.25)",
    color: "#fff",
    padding: "12px 14px",
    fontSize: "16px",
    fontFamily: "inherit",
    width: "100%",
    borderRadius: "8px",
    outline: "none",
  };

  return (
    <div className="page-wrapper">
      <div className="container">
        <div className="contact-grid">
          {/* Left Column: Location & Contact Cards */}
          <div>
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
                marginBottom: "1rem",
              }}
            >
              <LuxuryIcon name="location" size={13} color="#c5a059" />
              <span>LOCATION &amp; CONTACT</span>
            </div>

            <h1 className="serif" style={{ margin: "0 0 1.2rem", fontSize: "clamp(2.2rem, 5vw, 3.8rem)" }}>
              Contact <span className="gold-text italic">Us</span>
            </h1>
            <p style={{ color: "#888", marginBottom: "2rem", lineHeight: 1.6, fontSize: "0.92rem" }}>
              Have a question or want to book a group or special session? Reach out to us anytime.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
              {/* Location Card */}
              <div
                style={{
                  background: "#0c0c0c",
                  border: "1px solid rgba(197, 160, 89, 0.2)",
                  borderRadius: "14px",
                  padding: "22px",
                  boxShadow: "0 10px 30px rgba(0, 0, 0, 0.5)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                  <LuxuryIcon name="location" size={18} color="#c5a059" />
                  <span style={{ color: "#c5a059", fontSize: "0.72rem", letterSpacing: "2px", fontWeight: 700 }}>
                    SHOP ADDRESS
                  </span>
                </div>
                <p style={{ color: "#ddd", fontSize: "0.88rem", lineHeight: 1.5, margin: "0 0 14px" }}>
                  Cadcutz, Mgbaraja Junction, near Emmdav Frozen Food and Snooker hub and lounge, opposite Lifeway Christian Centre, RWXX+JP2 Rumu-Oparala, Port Harcourt, Rivers State, Nigeria
                </p>
                <a
                  href="https://maps.google.com/?q=RWXX%2BJP2+Rumu-Oparala,+Port+Harcourt,+Rivers+State,+Nigeria"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline"
                  style={{ padding: "8px 16px", fontSize: "0.72rem", letterSpacing: "1px", width: "fit-content", gap: "6px" }}
                >
                  <LuxuryIcon name="location" size={14} color="#c5a059" />
                  GET DIRECTIONS
                </a>
              </div>

              {/* Concierge Communication */}
              <div
                style={{
                  background: "#0c0c0c",
                  border: "1px solid rgba(197, 160, 89, 0.2)",
                  borderRadius: "14px",
                  padding: "22px",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: "1.2rem",
                  boxShadow: "0 10px 30px rgba(0, 0, 0, 0.5)",
                }}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                    <LuxuryIcon name="email" size={14} color="#c5a059" />
                    <span style={{ color: "#c5a059", fontSize: "0.72rem", letterSpacing: "1.5px", fontWeight: 700 }}>
                      DIRECT EMAIL
                    </span>
                  </div>
                  <a
                    href="mailto:cadcutz.info@gmail.com"
                    style={{ color: "#ddd", fontSize: "0.85rem", margin: 0, textDecoration: "none", wordBreak: "break-word" }}
                  >
                    cadcutz.info@gmail.com
                  </a>
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                    <LuxuryIcon name="whatsapp" size={14} color="#22c55e" />
                    <span style={{ color: "#22c55e", fontSize: "0.72rem", letterSpacing: "1.5px", fontWeight: 700 }}>
                      WHATSAPP LINE
                    </span>
                  </div>
                  <a
                    href="https://wa.me/2347047016150"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#22c55e", fontSize: "0.88rem", margin: 0, fontWeight: 700, textDecoration: "none", display: "inline-block" }}
                  >
                    07047016150
                  </a>
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
                    <LuxuryIcon name="phone" size={14} color="#c5a059" />
                    <span style={{ color: "#c5a059", fontSize: "0.72rem", letterSpacing: "1.5px", fontWeight: 700 }}>
                      CALL LINE
                    </span>
                  </div>
                  <a
                    href="tel:07047016150"
                    style={{ color: "#fff", fontSize: "0.88rem", margin: 0, fontWeight: 700, textDecoration: "none", display: "inline-block" }}
                  >
                    07047016150
                  </a>
                </div>
                <div>
                  <div style={{ color: "#c5a059", fontSize: "0.72rem", letterSpacing: "1.5px", fontWeight: 700, marginBottom: "8px" }}>
                    OFFICIAL SOCIALS
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {(
                      [
                        {
                          label: "Instagram",
                          icon: "instagram",
                          href: "https://www.instagram.com/officialcadcutz?cnvx=Nm0zdmI0MjF4N3Z4&utm_source=qr",
                        },
                        {
                          label: "TikTok",
                          icon: "tiktok",
                          href: "https://www.tiktok.com/@officialcadcutz?_r=1&_t=ZS-9C3PD1Ub0Ra",
                        },
                        {
                          label: "X (Twitter)",
                          icon: "x",
                          href: "https://x.com/officialcadcutz?s=11",
                        },
                      ] as const
                    ).map((social) => (
                      <a
                        key={social.label}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "7px",
                          padding: "7px 12px",
                          borderRadius: "20px",
                          border: "1px solid rgba(197, 160, 89, 0.32)",
                          background: "rgba(197, 160, 89, 0.08)",
                          color: "#eee",
                          fontSize: "0.82rem",
                          fontWeight: 700,
                          textDecoration: "none",
                        }}
                      >
                        <LuxuryIcon name={social.icon} size={15} color="#c5a059" />
                        <span>{social.label}</span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Transmission Form */}
          <form
            onSubmit={handleSubmit}
            style={{
              background: "#0c0c0c",
              padding: "clamp(20px, 4vw, 36px)",
              borderRadius: "16px",
              border: "1px solid rgba(197, 160, 89, 0.3)",
              boxShadow: "0 25px 60px rgba(0, 0, 0, 0.7)",
            }}
          >
            <h3 className="serif" style={{ fontSize: "clamp(1.3rem, 3vw, 1.6rem)", marginBottom: "0.4rem" }}>
              Send a <span className="gold-text">Message</span>
            </h3>
            <p style={{ color: "#777", fontSize: "0.82rem", marginBottom: "1.5rem" }}>
              Send us a message and we will reply quickly.
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ display: "block", fontSize: "0.72rem", color: "#c5a059", letterSpacing: "1.5px", fontWeight: 700, marginBottom: "4px" }}>
                  YOUR NAME *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Alexander Vance"
                  style={inputStyle}
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.72rem", color: "#c5a059", letterSpacing: "1.5px", fontWeight: 700, marginBottom: "4px" }}>
                    EMAIL ADDRESS
                  </label>
                  <input
                    type="email"
                    placeholder="alex@example.com"
                    style={inputStyle}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "0.72rem", color: "#c5a059", letterSpacing: "1.5px", fontWeight: 700, marginBottom: "4px" }}>
                    PHONE NUMBER
                  </label>
                  <input
                    type="tel"
                    placeholder="07047016150"
                    style={inputStyle}
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.72rem", color: "#c5a059", letterSpacing: "1.5px", fontWeight: 700, marginBottom: "4px" }}>
                  INQUIRY SUBJECT
                </label>
                <select
                  style={inputStyle}
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                >
                  <option value="General Concierge Inquiry">General Concierge Inquiry</option>
                  <option value="Private VIP Booking / Groom Suite">Private VIP Booking / Groom Suite</option>
                  <option value="Dreadlock Artistry Consultation">Dreadlock Artistry Consultation</option>
                  <option value="Event / Group Grooming Package">Event / Group Grooming Package</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "0.72rem", color: "#c5a059", letterSpacing: "1.5px", fontWeight: 700, marginBottom: "4px" }}>
                  YOUR MESSAGE *
                </label>
                <textarea
                  placeholder="How may our concierge assist your grooming experience today?"
                  style={{ ...inputStyle, height: "120px", resize: "none" }}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn-gold"
                style={{ width: "100%", padding: "12px", marginTop: "6px", gap: "8px", justifyContent: "center" }}
                disabled={loading}
              >
                <LuxuryIcon name="send" size={16} color="#000" />
                {loading ? "SENDING..." : "SEND MESSAGE"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Contact;
