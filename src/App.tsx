import { Routes, Route, useLocation } from "react-router-dom";
import { useEffect, lazy, Suspense } from "react";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import PWAInstallPrompt from "./components/PWAInstallPrompt";
import { ToastProvider } from "./context/ToastContext";
import { ModalProvider } from "./context/ModalContext";

const Home = lazy(() => import("./pages/Home"));
const Services = lazy(() => import("./pages/Services"));
const Booking = lazy(() => import("./pages/Booking"));
const Queue = lazy(() => import("./pages/Queue"));
const Contact = lazy(() => import("./pages/Contact"));
const Styles = lazy(() => import("./pages/Styles"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsConditions = lazy(() => import("./pages/TermsConditions"));
const Loyalty = lazy(() => import("./pages/Loyalty"));
const ScanQR = lazy(() => import("./pages/ScanQR"));
const Accessories = lazy(() => import("./pages/Accessories"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "auto" });
    });
    return () => cancelAnimationFrame(id);
  }, [pathname]);
  return null;
}

const PageLoader = () => (
  <div style={{ minHeight: "60vh", display: "flex", alignItems: "center", justifyContent: "center", color: "#c5a059", fontSize: "0.8rem", letterSpacing: "2px" }}>
    LOADING...
  </div>
);

export default function App() {
  const location = useLocation();
  const isAdminPage = location.pathname === "/admin";

  return (
    <ToastProvider>
      <ModalProvider>
        <div className="app-container" style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
          <ScrollToTop />

          {/* Hide Navbar on Admin page for a focused operations dashboard view */}
          {!isAdminPage && <Navbar />}

          <main style={{ flex: 1 }}>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/services" element={<Services />} />
                <Route path="/booking" element={<Booking />} />
                <Route path="/queue" element={<Queue />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/styles" element={<Styles />} />
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsConditions />} />
                <Route path="/loyalty" element={<Loyalty />} />
                <Route path="/scan" element={<ScanQR />} />
                <Route path="/accessories" element={<Accessories />} />
              </Routes>
            </Suspense>
          </main>

          {/* Hide Footer on Admin page */}
          {!isAdminPage && <Footer />}
        </div>

        {/* PWA Install prompt — shown on first touch/click, hidden on admin */}
        {!isAdminPage && <PWAInstallPrompt />}
      </ModalProvider>
    </ToastProvider>
  );
}
