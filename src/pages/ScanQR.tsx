import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { extractQrToken, LOYALTY_QR_TOKEN } from "../types/loyalty";
import { useToast } from "../context/ToastContext";
import { soundEffects } from "../utils/soundEffects";
import { LuxuryIcon } from "../components/LuxuryIcon";

const READER_ELEMENT_ID = "cadcutz-qr-reader";

const ScanQR: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const handledScanRef = useRef(false);

  const [status, setStatus] = useState<"starting" | "scanning" | "error">("starting");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    handledScanRef.current = false;
    setStatus("starting");
    setErrorMsg("");

    const qrScanner = new Html5Qrcode(READER_ELEMENT_ID);
    scannerRef.current = qrScanner;

    const startScanner = async () => {
      try {
        await qrScanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          async (decodedText) => {
            if (!active || handledScanRef.current) return;
            const token = extractQrToken(decodedText);
            if (token && token === LOYALTY_QR_TOKEN) {
              handledScanRef.current = true;
              soundEffects.playSuccessChime();
              try {
                await qrScanner.stop();
              } catch {
                // ignore stop error during navigation
              }
              navigate(`/loyalty?qr=${encodeURIComponent(token)}`);
            } else {
              toast.error("Not a valid CAD CUTZ counter QR code.");
            }
          },
          () => {
            // ignore per-frame decode misses
          }
        );
        if (active) setStatus("scanning");
      } catch (err) {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Unable to access camera.";
        setErrorMsg(
          msg.toLowerCase().includes("permission") || msg.toLowerCase().includes("notallowed")
            ? "Camera permission was denied. Please allow camera access in your browser settings or scan using your phone's default camera app."
            : "Could not start the camera on this device. You can also scan the counter QR with your phone's regular camera app."
        );
        setStatus("error");
      }
    };

    startScanner();

    return () => {
      active = false;
      if (scannerRef.current) {
        scannerRef.current
          .stop()
          .catch(() => {})
          .finally(() => {
            try {
              scannerRef.current?.clear();
            } catch {
              // ignore clear error
            }
          });
      }
    };
  }, [navigate, toast, retryKey]);

  return (
    <div style={{ minHeight: "100vh", background: "#050505", paddingTop: "clamp(88px, 12vw, 124px)", paddingBottom: "70px" }}>
      <div style={{ maxWidth: "540px", margin: "0 auto", padding: "0 18px", textAlign: "center" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            background: "rgba(197, 160, 89, 0.1)",
            border: "1px solid rgba(197, 160, 89, 0.3)",
            padding: "6px 14px",
            borderRadius: "20px",
            fontSize: "0.72rem",
            color: "#c5a059",
            fontWeight: 800,
            letterSpacing: "1.5px",
            textTransform: "uppercase",
            marginBottom: "14px",
          }}
        >
          <LuxuryIcon name="camera" size={13} color="#c5a059" />
          Counter QR Check-In
        </div>

        <h1
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: "clamp(1.9rem, 5vw, 2.8rem)",
            fontWeight: 800,
            color: "#fff",
            margin: "0 0 10px",
            lineHeight: 1.15,
          }}
        >
          Scan <span className="gold-text italic">Loyalty QR</span>
        </h1>
        <p style={{ color: "#888", fontSize: "0.88rem", lineHeight: 1.6, margin: "0 0 24px" }}>
          Point your camera at the CAD CUTZ counter QR after payment to log your visit toward your 10th cut free.
        </p>

        {/* Camera Viewfinder */}
        <div
          style={{
            background: "#0c0c0c",
            border: "1.5px solid rgba(197, 160, 89, 0.35)",
            borderRadius: "18px",
            padding: "16px",
            marginBottom: "22px",
            boxShadow: "0 12px 36px rgba(0,0,0,0.6)",
          }}
        >
          <div
            id={READER_ELEMENT_ID}
            style={{
              width: "100%",
              minHeight: status === "error" ? "0px" : "290px",
              borderRadius: "12px",
              overflow: "hidden",
              background: "#060606",
            }}
          />

          {status === "starting" && (
            <p style={{ color: "#c5a059", fontSize: "0.82rem", marginTop: "12px", marginBottom: 0 }}>
              Opening camera...
            </p>
          )}

          {status === "scanning" && (
            <p style={{ color: "#22c55e", fontSize: "0.82rem", fontWeight: 600, marginTop: "12px", marginBottom: 0 }}>
              Camera ready — align the counter QR inside the frame
            </p>
          )}

          {status === "error" && (
            <div style={{ padding: "22px 12px" }}>
              <p style={{ color: "#f87171", fontSize: "0.86rem", lineHeight: 1.6, marginBottom: "16px" }}>
                {errorMsg}
              </p>
              <button
                type="button"
                onClick={() => setRetryKey((k) => k + 1)}
                style={{
                  background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
                  color: "#000",
                  border: "none",
                  padding: "10px 22px",
                  borderRadius: "10px",
                  fontWeight: 800,
                  fontSize: "0.82rem",
                  cursor: "pointer",
                }}
              >
                Try Camera Again
              </button>
            </div>
          )}
        </div>

        <Link
          to="/loyalty"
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
          View My Loyalty Card →
        </Link>
      </div>
    </div>
  );
};

export default ScanQR;
