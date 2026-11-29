import React, { useEffect, useState } from "react";
import { db } from "../firebase";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { Link } from "react-router-dom";
import { LuxuryIcon } from "../components/LuxuryIcon";

interface QueueEntry {
  id: string;
  customerName: string;
  package: string;
  packageId: string;
  price: number;
  time: string;
  date: string;
  status: "waiting" | "in-chair" | "done" | "cancelled";
  queuePosition: number;
  createdAt: { seconds: number } | null;
}

const Queue: React.FC = () => {
  const [waiting, setWaiting] = useState<QueueEntry[]>([]);
  const [inChair, setInChair] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const qWait = query(
      collection(db, "queue"),
      where("status", "==", "active")
    );

    const unsubWait = onSnapshot(qWait, (snap) => {
      const data = snap.docs
        .map((d) => ({ id: d.id, ...d.data() })) as QueueEntry[];
      const upcoming = data.filter((item) => !item.date || item.date >= today);
      setWaiting(
        upcoming.sort((a, b) => {
          const dateCmp = (a.date || "").localeCompare(b.date || "");
          if (dateCmp !== 0) return dateCmp;
          const timeCmp = (a.time || "").localeCompare(b.time || "");
          return timeCmp !== 0 ? timeCmp : (a.queuePosition || 0) - (b.queuePosition || 0);
        })
      );
      setLoading(false);
    });

    const qChair = query(
      collection(db, "queue"),
      where("status", "==", "in-chair")
    );

    const unsubChair = onSnapshot(qChair, (snap) => {
      setInChair(snap.docs.map((d) => ({ id: d.id, ...d.data() })) as QueueEntry[]);
    });

    return () => { unsubWait(); unsubChair(); };
  }, [today]);

  return (
    <div style={{ minHeight: "100vh", background: "#050505", paddingTop: "clamp(80px,12vw,120px)", paddingBottom: "60px" }}>
      <div style={{ maxWidth: "760px", margin: "0 auto", padding: "0 16px" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)", padding: "6px 16px", borderRadius: "20px", fontSize: "0.72rem", color: "#22c55e", fontWeight: 800, letterSpacing: "1.5px", marginBottom: "1rem" }}>
            <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "#22c55e", display: "inline-block", boxShadow: "0 0 8px #22c55e", animation: "pulse 2s infinite" }} />
            LIVE TODAY'S QUEUE
          </div>
          <h1 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(2.2rem, 6vw, 3.5rem)", fontWeight: 800, color: "#fff", margin: "0 0 0.8rem", lineHeight: 1.1 }}>
            Live <span style={{ fontStyle: "italic", background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Queue</span>
          </h1>
          <p style={{ color: "#888", fontSize: "0.9rem", maxWidth: "480px", margin: "0 auto", lineHeight: 1.65 }}>
            Real-time studio floor view. See who's in the chair and what position you're in.
          </p>
        </div>

        {/* IN CHAIR */}
        {inChair.length > 0 && (
          <div style={{ marginBottom: "2.5rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "1rem" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#22c55e", display: "inline-block", boxShadow: "0 0 10px #22c55e" }} />
              <h3 style={{ fontSize: "1.1rem", color: "#22c55e", margin: 0, fontWeight: 800, letterSpacing: "1px", textTransform: "uppercase" }}>
                In the Chair ({inChair.length})
              </h3>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {inChair.map((c) => (
                <div key={c.id} style={{ background: "radial-gradient(circle at top right, rgba(34,197,94,0.1), #0c0c0c 70%)", border: "1.5px solid #22c55e", borderRadius: "14px", padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", boxShadow: "0 8px 24px rgba(34,197,94,0.1)" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                      <span style={{ fontSize: "0.62rem", fontWeight: 800, color: "#22c55e", letterSpacing: "1.5px", background: "rgba(34,197,94,0.15)", border: "1px solid rgba(34,197,94,0.3)", padding: "2px 8px", borderRadius: "20px" }}>✂️ IN SESSION</span>
                    </div>
                    <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#fff" }}>{c.customerName}</div>
                    <div style={{ fontSize: "0.8rem", color: "#22c55e", fontWeight: 600, marginTop: "2px" }}>{c.package}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "0.68rem", color: "#666", marginBottom: "2px" }}>TIME SLOT</div>
                    <div style={{ fontSize: "1rem", fontWeight: 700, color: "#ddd" }}>{c.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* WAITING QUEUE */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.2rem", flexWrap: "wrap", gap: "10px" }}>
            <h3 style={{ fontSize: "1.1rem", color: "#c5a059", margin: 0, fontWeight: 800 }}>
              Waiting ({waiting.length})
            </h3>
            <Link to="/booking" style={{ display: "inline-flex", alignItems: "center", gap: "6px", background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)", color: "#000", padding: "10px 20px", borderRadius: "10px", textDecoration: "none", fontSize: "0.76rem", fontWeight: 800, letterSpacing: "1px" }}>
              <LuxuryIcon name="scissors" size={12} color="#000" />
              JOIN THE QUEUE
            </Link>
          </div>

          {loading ? (
            <div style={{ textAlign: "center", padding: "60px", color: "#555" }}>Syncing with studio floor...</div>
          ) : waiting.length === 0 ? (
            <div style={{ padding: "50px 20px", textAlign: "center", background: "#0c0c0c", border: "1px dashed rgba(197,160,89,0.2)", borderRadius: "16px" }}>
              <div style={{ marginBottom: "14px" }}><LuxuryIcon name="scissors" size={40} color="#c5a059" /></div>
              <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.5rem", color: "#fff", marginBottom: "8px" }}>Chairs Are Open!</h3>
              <p style={{ color: "#777", maxWidth: "380px", margin: "0 auto 1.5rem", fontSize: "0.88rem" }}>
                No one is in the queue right now. Book now for immediate service.
              </p>
              <Link to="/booking" style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)", color: "#000", padding: "14px 28px", borderRadius: "12px", textDecoration: "none", fontWeight: 800, fontSize: "0.82rem", letterSpacing: "1px" }}>
                BOOK YOUR SEAT
              </Link>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {waiting.map((person, idx) => (
                <div
                  key={person.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "16px 20px",
                    background: idx === 0 ? "rgba(197,160,89,0.07)" : "#0c0c0c",
                    border: idx === 0 ? "1.5px solid #c5a059" : "1px solid rgba(255,255,255,0.07)",
                    borderRadius: "14px",
                    flexWrap: "wrap",
                    gap: "12px",
                    transition: "all 0.25s ease",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                    <span style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.8rem", fontWeight: 900, color: idx === 0 ? "#c5a059" : "#444", width: "40px", lineHeight: 1 }}>
                      #{idx + 1}
                    </span>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "2px" }}>
                        <span style={{ fontSize: "1.05rem", fontWeight: 800, color: "#fff" }}>{person.customerName}</span>
                        {idx === 0 && <span style={{ fontSize: "0.58rem", fontWeight: 800, background: "#c5a059", color: "#000", padding: "2px 7px", borderRadius: "20px", letterSpacing: "1px" }}>UP NEXT</span>}
                      </div>
                      <span style={{ fontSize: "0.78rem", color: "#888" }}>{person.package}</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: "0.65rem", color: "#555", marginBottom: "2px", letterSpacing: "1px" }}>SLOT</div>
                      <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#ddd" }}>
                        {person.date ? `${person.date} • ` : ""}{person.time}
                      </div>
                    </div>
                    <div style={{
                      padding: "6px 14px",
                      borderRadius: "8px",
                      fontSize: "0.7rem",
                      fontWeight: 800,
                      letterSpacing: "1px",
                      background: idx === 0 ? "rgba(197,160,89,0.15)" : "#161616",
                      color: idx === 0 ? "#c5a059" : "#555",
                      border: `1px solid ${idx === 0 ? "#c5a059" : "#2a2a2a"}`,
                    }}>
                      {idx === 0 ? "CALLING SOON" : "WAITING"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default Queue;
