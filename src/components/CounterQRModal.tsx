import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { buildCounterQrUrl } from "../types/loyalty";
import { LuxuryIcon } from "./LuxuryIcon";

interface CounterQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCopied?: () => void;
}

export const CounterQRModal: React.FC<CounterQRModalProps> = ({ isOpen, onClose, onCopied }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const qrUrl = buildCounterQrUrl();

  useEffect(() => {
    if (!isOpen) return;
    QRCode.toDataURL(qrUrl, {
      width: 520,
      margin: 2,
      color: {
        dark: "#050505",
        light: "#ffffff",
      },
      errorCorrectionLevel: "H",
    })
      .then(setQrDataUrl)
      .catch((err) => console.error("QR generation failed:", err));
  }, [isOpen, qrUrl]);

  if (!isOpen) return null;

  const handlePrintPoster = () => {
    const printWin = window.open("", "_blank", "width=760,height=920");
    if (!printWin) return;
    printWin.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>CAD CUTZ — Counter Loyalty QR</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&family=Playfair+Display:wght@700;900&display=swap');
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              font-family: 'Montserrat', sans-serif;
              background: #fff;
              color: #111;
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              padding: 32px;
            }
            .poster {
              width: 100%;
              max-width: 520px;
              border: 4px solid #c5a059;
              border-radius: 24px;
              padding: 40px 32px;
              text-align: center;
              background: #080808;
              color: #fff;
            }
            .brand {
              font-family: 'Playfair Display', serif;
              font-size: 38px;
              font-weight: 900;
              letter-spacing: 2px;
              color: #c5a059;
              margin-bottom: 6px;
            }
            .sub {
              font-size: 12px;
              letter-spacing: 3px;
              text-transform: uppercase;
              color: #ccc;
              margin-bottom: 24px;
            }
            .headline {
              font-family: 'Playfair Display', serif;
              font-size: 26px;
              margin-bottom: 10px;
              color: #fff;
            }
            .desc {
              font-size: 14px;
              color: #bbb;
              line-height: 1.6;
              margin-bottom: 24px;
            }
            .qr-box {
              background: #fff;
              display: inline-block;
              padding: 18px;
              border-radius: 18px;
              border: 3px solid #c5a059;
              margin-bottom: 22px;
            }
            .qr-box img {
              width: 280px;
              height: 280px;
              display: block;
            }
            .footer {
              font-size: 12px;
              color: #c5a059;
              font-weight: 700;
              letter-spacing: 1px;
              text-transform: uppercase;
            }
          </style>
        </head>
        <body>
          <div class="poster">
            <div class="brand">CAD CUTZ</div>
            <div class="sub">Luxury Barber Salon</div>
            <div class="headline">10th Cut Is On Us</div>
            <div class="desc">
              Scan this code with your phone camera or visit <strong>/scan</strong> after payment to claim your loyalty visit.
            </div>
            <div class="qr-box">
              <img src="${qrDataUrl}" alt="CAD CUTZ Loyalty QR" />
            </div>
            <div class="footer">10 Visits = 1 Free Haircut</div>
          </div>
          <script>
            window.onload = function () { window.print(); };
          </script>
        </body>
      </html>
    `);
    printWin.document.close();
  };

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = "cad-cutz-counter-loyalty-qr.png";
    a.click();
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(qrUrl);
      onCopied?.();
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(0,0,0,0.82)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        style={{
          background: "#0c0c0c",
          border: "1px solid rgba(197, 160, 89, 0.4)",
          borderRadius: "18px",
          maxWidth: "440px",
          maxHeight: "90vh",
          overflowY: "auto",
          width: "100%",
          padding: "24px",
          textAlign: "center",
          position: "relative",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          style={{
            position: "absolute",
            top: "14px",
            right: "14px",
            background: "transparent",
            border: "none",
            color: "#888",
            fontSize: "1.4rem",
            cursor: "pointer",
            lineHeight: 1,
          }}
        >
          ×
        </button>

        <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", color: "#c5a059", fontSize: "0.72rem", fontWeight: 800, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "8px" }}>
          <LuxuryIcon name="crown" size={14} color="#c5a059" />
          Counter Check-In QR
        </div>

        <h3 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.5rem", color: "#fff", margin: "0 0 8px" }}>
          Print &amp; Keep Behind Counter
        </h3>
        <p style={{ color: "#888", fontSize: "0.82rem", lineHeight: 1.5, margin: "0 0 18px" }}>
          Present this QR after payment. Scanning unlocks +1 loyalty visit (with a 20-hour cooldown per phone).
        </p>

        {qrDataUrl && (
          <div
            style={{
              background: "#fff",
              display: "inline-block",
              padding: "14px",
              borderRadius: "14px",
              border: "2px solid #c5a059",
              marginBottom: "18px",
            }}
          >
            <img src={qrDataUrl} alt="CAD CUTZ Counter QR" style={{ width: "210px", height: "210px", display: "block" }} />
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <button
            type="button"
            onClick={handlePrintPoster}
            disabled={!qrDataUrl}
            style={{
              background: "linear-gradient(135deg,#c5a059,#f4e4bc,#9e7938)",
              color: "#000",
              border: "none",
              padding: "12px 18px",
              borderRadius: "10px",
              fontWeight: 800,
              fontSize: "0.84rem",
              cursor: "pointer",
            }}
          >
            Print Counter QR Poster
          </button>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!qrDataUrl}
              style={{
                background: "#151515",
                color: "#ddd",
                border: "1px solid rgba(197,160,89,0.28)",
                padding: "10px 12px",
                borderRadius: "10px",
                fontWeight: 700,
                fontSize: "0.78rem",
                cursor: "pointer",
              }}
            >
              Download PNG
            </button>
            <button
              type="button"
              onClick={handleCopy}
              style={{
                background: "#151515",
                color: "#c5a059",
                border: "1px solid rgba(197,160,89,0.28)",
                padding: "10px 12px",
                borderRadius: "10px",
                fontWeight: 700,
                fontSize: "0.78rem",
                cursor: "pointer",
              }}
            >
              Copy Check-In Link
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
