import React, { useState, useEffect, startTransition } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "./Navbar.css";

const Navbar: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock scroll only when mobile drawer is open
  useEffect(() => {
    if (!isMenuOpen) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isMenuOpen]);

  // Close menu on route change
  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  const toggleMenu = () => {
    setIsMenuOpen((prev) => !prev);
  };

  // Non-blocking route navigation so a.nav-link event handler exits in <1ms (INP-safe)
  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (location.pathname === path && !isMenuOpen) return;
    setTimeout(() => {
      if (isMenuOpen) setIsMenuOpen(false);
      startTransition(() => {
        navigate(path);
      });
    }, 0);
  };

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "Gallery", path: "/styles" },
    { name: "Services", path: "/services" },
    { name: "Live Queue", path: "/queue", hasDot: true },
    { name: "Loyalty", path: "/loyalty" },
    { name: "Contact", path: "/contact" },
  ];

  return (
    <nav className={`navbar ${scrolled ? "scrolled" : ""}`}>
      {/* Brand Logo */}
      <Link to="/" onClick={(e) => handleNavClick(e, "/")} className="logo-container" aria-label="CAD CUTZ Home">
        <img
          src="/icons/logo.png"
          alt="CAD CUTZ"
          style={{ height: "42px", width: "auto", display: "block", objectFit: "contain" }}
        />
      </Link>

      {/* --- DESKTOP VIEW --- */}
      <div className="nav-links">
        {navLinks.map((link) => {
          const isActive = location.pathname === link.path;
          if (link.hasDot) {
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={(e) => handleNavClick(e, link.path)}
                className="nav-queue-pill"
              >
                <span className="queue-dot"></span>
                <span>{link.name}</span>
              </Link>
            );
          }
          return (
            <Link
              key={link.path}
              to={link.path}
              onClick={(e) => handleNavClick(e, link.path)}
              className={`nav-link ${isActive ? "active" : ""}`}
            >
              {link.name}
            </Link>
          );
        })}
        <Link
          to="/booking"
          onClick={(e) => handleNavClick(e, "/booking")}
          className="btn-book-nav"
        >
          BOOK A CUT
        </Link>
      </div>

      {/* --- MOBILE HAMBURGER --- */}
      <button
        className={`hamburger ${isMenuOpen ? "open" : ""}`}
        onClick={toggleMenu}
        aria-label="Toggle navigation menu"
        type="button"
      >
        <div className="line"></div>
        <div className="line"></div>
        <div className="line"></div>
      </button>

      {/* --- MOBILE OVERLAY DRAWER --- */}
      <div className={`mobile-menu ${isMenuOpen ? "open" : ""}`}>
        {navLinks.map((link) => (
          <Link
            key={link.path}
            to={link.path}
            onClick={(e) => handleNavClick(e, link.path)}
            className={`mobile-link ${location.pathname === link.path ? "active" : ""}`}
          >
            {link.name}
          </Link>
        ))}
        <Link
          to="/booking"
          onClick={(e) => handleNavClick(e, "/booking")}
          className="btn-gold"
          style={{ marginTop: "1.5rem" }}
        >
          BOOK A CUT
        </Link>
      </div>
    </nav>
  );
};

export default Navbar;
