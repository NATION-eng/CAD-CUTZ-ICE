import React from "react";

export type IconName =
  | "scissors"
  | "crown"
  | "star"
  | "clock"
  | "calendar"
  | "whatsapp"
  | "location"
  | "phone"
  | "email"
  | "check"
  | "alert"
  | "sparkle"
  | "chair"
  | "download"
  | "lightning"
  | "search"
  | "shield"
  | "diamond"
  | "camera"
  | "send"
  | "nail-locs"
  | "dye-lining"
  | "accessories"
  | "texturising"
  | "pedicure-manicure"
  | "pedicure"
  | "manicure"
  | "nail-cut"
  | "beard-grooming"
  | "scalp-wash"
  | "hair-tinting"
  | "kids-cut"
  | "dreadlock-care"
  | "instagram"
  | "tiktok"
  | "x";

interface LuxuryIconProps {
  name: IconName;
  size?: number | string;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const LuxuryIcon: React.FC<LuxuryIconProps> = ({
  name,
  size = 18,
  color = "currentColor",
  className = "",
  style = {},
}) => {
  const iconStyle: React.CSSProperties = {
    display: "inline-block",
    verticalAlign: "middle",
    width: size,
    height: size,
    fill: "none",
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    ...style,
  };

  switch (name) {
    case "scissors":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <circle cx="6" cy="6" r="3" />
          <circle cx="6" cy="18" r="3" />
          <line x1="20" y1="4" x2="8.12" y2="15.88" />
          <line x1="14.47" y1="14.48" x2="20" y2="20" />
          <line x1="8.12" y1="8.12" x2="12" y2="12" />
        </svg>
      );

    case "crown":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7z" fill="rgba(197, 160, 89, 0.2)" />
          <path d="M3 20h18v2H3z" />
        </svg>
      );

    case "star":
      return (
        <svg viewBox="0 0 24 24" style={{ ...iconStyle, fill: color }} className={className}>
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
      );

    case "clock":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      );

    case "calendar":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );

    case "whatsapp":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          <path d="M10 9a1.5 1.5 0 0 0-1.5 1.5c0 2.5 2 4.5 4.5 4.5a1.5 1.5 0 0 0 1.5-1.5" />
        </svg>
      );

    case "location":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <circle cx="12" cy="10" r="3" />
        </svg>
      );

    case "phone":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
        </svg>
      );

    case "email":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <polyline points="22,6 12,13 2,6" />
        </svg>
      );

    case "check":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );

    case "alert":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      );

    case "sparkle":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" fill="rgba(197, 160, 89, 0.3)" />
        </svg>
      );

    case "chair":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <path d="M6 19v3M18 19v3M6 4h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM4 15h16" />
        </svg>
      );

    case "download":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
      );

    case "lightning":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="rgba(197, 160, 89, 0.3)" />
        </svg>
      );

    case "search":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
      );

    case "shield":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="rgba(197, 160, 89, 0.2)" />
        </svg>
      );

    case "camera":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
          <circle cx="12" cy="13" r="4" />
        </svg>
      );

    case "send":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <line x1="22" y1="2" x2="11" y2="13" />
          <polygon points="22 2 15 22 11 13 2 9 22 2" />
        </svg>
      );

    case "nail-locs":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          {/* Manicured nail */}
          <path d="M4 21v-8a3.5 3.5 0 0 1 7 0v8" />
          <path d="M5.5 13v-2a2 2 0 0 1 4 0v2z" fill="rgba(197, 160, 89, 0.25)" />
          {/* Locs & grooming comb */}
          <rect x="15" y="4" width="5" height="17" rx="1.5" fill="rgba(197, 160, 89, 0.15)" />
          <line x1="15" y1="8" x2="18" y2="8" />
          <line x1="15" y1="12" x2="18" y2="12" />
          <line x1="15" y1="16" x2="18" y2="16" />
        </svg>
      );

    case "dye-lining":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          {/* Sharp edge-lining strokes */}
          <line x1="3" y1="5" x2="10" y2="5" />
          <line x1="3" y1="8.5" x2="7.5" y2="8.5" />
          {/* Precision dye brush */}
          <path d="M18 3l3 3-8.5 8.5-3-3L18 3z" fill="rgba(197, 160, 89, 0.2)" />
          <path d="M9.5 11.5L5.5 15.5a2.5 2.5 0 0 0 0 3.5 2.5 2.5 0 0 0 3.5 0l4-4" />
          {/* Dye droplet */}
          <path d="M18.5 14s2.5 3 2.5 4.7a2.5 2.5 0 0 1-5 0c0-1.7 2.5-4.7 2.5-4.7z" fill="rgba(197, 160, 89, 0.25)" />
        </svg>
      );

    case "accessories":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          {/* Smartphone */}
          <rect x="4" y="2.5" width="11" height="19" rx="2" fill="rgba(197, 160, 89, 0.18)" />
          <line x1="8.5" y1="18" x2="10.5" y2="18" />
          {/* Wireless earbud / audio wave */}
          <path d="M18 8.5a2.5 2.5 0 0 1 2.5 2.5v3a1.5 1.5 0 0 1-3 0v-3A2.5 2.5 0 0 1 18 8.5z" fill="rgba(197, 160, 89, 0.25)" />
          <line x1="19" y1="15.5" x2="19" y2="20" />
        </svg>
      );

    case "texturising":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          {/* Hair clipper */}
          <rect x="4" y="8" width="6" height="12" rx="1.8" fill="rgba(197, 160, 89, 0.2)" />
          <path d="M4.5 8V4.5M7 8V4M9.5 8V4.5" />
          {/* Defined textured curls/waves */}
          <path d="M14.5 5c2.2 1.2 2.2 3.2 0 4.4s2.2 3.2 0 4.4 2.2 3.2 0 4.4" />
          <path d="M18.5 7c2 1.1 2 2.9 0 4s2 2.9 0 4" />
        </svg>
      );

    case "pedicure-manicure":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          {/* Manicured hand finger */}
          <path d="M4 20v-7a3 3 0 0 1 6 0v7" />
          <path d="M5.5 12v-1.8a1.5 1.5 0 0 1 3 0V12z" fill="rgba(197, 160, 89, 0.28)" />
          {/* Foot silhouette & arch */}
          <path d="M13.5 20c0-3 1.4-6.5 4-6.5 2.2 0 3.2 2 3.2 5 0 1-.8 1.5-1.8 1.5h-5.4z" fill="rgba(197, 160, 89, 0.18)" />
          {/* Toe nails */}
          <circle cx="15" cy="9.8" r="1.2" />
          <circle cx="18.2" cy="8.8" r="1" />
          <circle cx="20.7" cy="10.2" r="0.9" />
        </svg>
      );

    case "pedicure":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          {/* Foot silhouette stepping into warm soak */}
          <path d="M9 4v7a3.5 3.5 0 0 0 3.5 3.5h4.5c1.2 0 2 1 2 2" />
          {/* Soak basin */}
          <path d="M4 14.5h16l-1.8 5.5H5.8L4 14.5z" fill="rgba(197, 160, 89, 0.22)" />
          {/* Water waves */}
          <path d="M6.5 17.5c1.5-.8 2.5-.8 4 0s2.5.8 4 0 2-.6 3 0" />
        </svg>
      );

    case "manicure":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          {/* Sculpted finger */}
          <path d="M7.5 21V9.5a4.5 4.5 0 0 1 9 0V21" />
          {/* Polished oval nail */}
          <rect x="9.5" y="7" width="5" height="6.5" rx="2.5" fill="rgba(197, 160, 89, 0.28)" />
          {/* Sheen sparkle */}
          <path d="M19 4v3M17.5 5.5h3" />
        </svg>
      );

    case "nail-cut":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          {/* Precision nail clipper body */}
          <path d="M4.5 17.5L16.5 5.5l2.5 2.5-11 11a2.2 2.2 0 0 1-3.5-1.5z" fill="rgba(197, 160, 89, 0.2)" />
          {/* Top lever arm */}
          <path d="M8.5 13.5L20 9.5l-2.5-4" />
          {/* Trimmed nail crescent */}
          <path d="M16 17a3 3 0 0 0 4-3" />
        </svg>
      );

    case "beard-grooming":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          {/* Sculpted full beard contour */}
          <path
            d="M4.5 9c0 6.5 3 12 7.5 12s7.5-5.5 7.5-12c-1.8 1.5-3.8 2-5.5 2h-4c-1.7 0-3.7-.5-5.5-2z"
            fill="rgba(197, 160, 89, 0.22)"
          />
          {/* Crisp moustache */}
          <path d="M7.5 11.5c1.5-1.5 3-1 4.5.2 1.5-1.2 3-1.7 4.5-.2" />
          {/* Sharp cheek lineup accents */}
          <path d="M4.5 5v4M19.5 5v4" />
        </svg>
      );

    case "scalp-wash":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          {/* Shampoo rinse droplets */}
          <path d="M7 4v2.5M12 3v3M17 4v2.5" />
          {/* Bubbles */}
          <circle cx="8" cy="11.5" r="2" fill="rgba(197, 160, 89, 0.25)" />
          <circle cx="15.5" cy="10.5" r="1.5" fill="rgba(197, 160, 89, 0.25)" />
          <circle cx="12" cy="9" r="1.3" />
          {/* Scalp dome */}
          <path d="M5 20a7 7 0 0 1 14 0" fill="rgba(197, 160, 89, 0.16)" />
        </svg>
      );

    case "hair-tinting":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          {/* Sweeping hair lock */}
          <path d="M3.5 15c1.5-5.5 6.5-8 11.5-5.5-2 2-3.5 4-4 6.5-2.8-1-5.2-1.2-7.5-1z" fill="rgba(197, 160, 89, 0.2)" />
          {/* Color brush */}
          <path d="M17.5 3.5l3 3-6.5 6.5-3-3 6.5-6.5z" fill="rgba(197, 160, 89, 0.25)" />
          {/* Color tint droplet */}
          <path d="M17.5 14.5s2.5 2.7 2.5 4.2a2.5 2.5 0 0 1-5 0c0-1.5 2.5-4.2 2.5-4.2z" fill="rgba(197, 160, 89, 0.3)" />
        </svg>
      );

    case "kids-cut":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          {/* Crisp young haircut top fade silhouette */}
          <path d="M7 10V7.5A4.5 4.5 0 0 1 11.5 3h2A3.5 3.5 0 0 1 17 6.5V10" fill="rgba(197, 160, 89, 0.24)" />
          {/* Youthful rounded face */}
          <path d="M7 10v3.5a5 5 0 0 0 10 0V10" />
          {/* Friendly smile */}
          <path d="M10 14.5a2.2 2.2 0 0 0 4 0" />
          {/* Mini collar */}
          <path d="M6.5 21a6 6 0 0 1 11 0" />
        </svg>
      );

    case "dreadlock-care":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          {/* Top crown parting */}
          <path d="M5 6c4.5-2.2 9.5-2.2 14 0" />
          {/* Three braided / twisted locs */}
          <rect x="5.5" y="7" width="3" height="13" rx="1.5" fill="rgba(197, 160, 89, 0.2)" />
          <rect x="10.5" y="6.5" width="3" height="14" rx="1.5" fill="rgba(197, 160, 89, 0.25)" />
          <rect x="15.5" y="7" width="3" height="13" rx="1.5" fill="rgba(197, 160, 89, 0.2)" />
          {/* Twist texture grooves */}
          <path d="M5.8 11l2.4 1.2M5.8 15l2.4 1.2M10.8 10.5l2.4 1.2M10.8 14.8l2.4 1.2M15.8 11l2.4 1.2M15.8 15l2.4 1.2" />
        </svg>
      );

    case "instagram":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );

    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      );

    case "x":
      return (
        <svg viewBox="0 0 24 24" style={{ ...iconStyle, fill: color, stroke: "none" }} className={className}>
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );

    case "diamond":
    default:
      return (
        <svg viewBox="0 0 24 24" style={iconStyle} className={className}>
          <polygon points="6 3 18 3 22 9 12 22 2 9" fill="rgba(197, 160, 89, 0.2)" />
        </svg>
      );
  }
};
