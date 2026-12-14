import React, { useEffect, useRef } from "react";
import { useScrollReveal } from "../hooks/useScrollReveal";
import "./Stats.css";

const easeOutExpo = (t: number): number => {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
};

const CountUp: React.FC<{ end: number; duration: number; suffix?: string; isVisible: boolean }> = ({
  end,
  duration,
  suffix = "",
  isVisible,
}) => {
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!isVisible) return;

    let rafId = 0;
    let startTimestamp: number | null = null;
    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const elapsed = timestamp - startTimestamp;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = easeOutExpo(progress);
      if (spanRef.current) {
        spanRef.current.textContent = `${Math.floor(easedProgress * end).toLocaleString()}${suffix}`;
      }
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [end, duration, suffix, isVisible]);

  return <span ref={spanRef}>0{suffix}</span>;
};

const Stats: React.FC = () => {
  const { ref, isVisible } = useScrollReveal(0.2);

  return (
    <section className="stats-section" ref={ref}>
      <div className="container stats-grid">
        <div className={`stat-item ${isVisible ? "visible" : ""}`}>
          <h2 className="stat-value">
            <CountUp end={32} duration={2200} suffix="+" isVisible={isVisible} />
          </h2>
          <p className="stat-label">HEADS GROOMED</p>
        </div>

        <div className={`stat-item ${isVisible ? "visible" : ""}`}>
          <h2 className="stat-value">
            <CountUp end={6} duration={1800} isVisible={isVisible} />
          </h2>
          <p className="stat-label">MASTER BARBERS</p>
        </div>

        <div className={`stat-item ${isVisible ? "visible" : ""}`}>
          <h2 className="stat-value stat-value--text">COUNTLESS</h2>
          <p className="stat-label">STORYTELLERS</p>
        </div>
      </div>
    </section>
  );
};

export default Stats;
