"use client";

/**
 * page.tsx
 * ════════
 * Phase flow:
 *   1. "intro"    → Custom loading screen (text + animated progress bar)
 *                   Minimum 2.5s, then auto-advances when bar completes
 *   2. "telescope" → Telescope video plays once (loading1.mp4 autoplay)
 *                    Advances when video ends (or 20s fallback)
 *   3. "fadeout"  → 700ms CSS opacity fade
 *   4. "done"     → Main site (ScrollHero) visible
 */

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

const ScrollHero = dynamic(() => import("./ScrollHero"), { ssr: false });

type Phase = "intro" | "telescope" | "fadeout" | "done";

export default function Home() {
  const [phase, setPhase] = useState<Phase>("intro");
  const telescopeRef = useRef<HTMLVideoElement>(null);

  // ── Phase 1: Intro loading screen ───────────────────────────────────────
  // Animate bar over 2.5s then move to telescope
  useEffect(() => {
    if (phase !== "intro") return;
    const t = setTimeout(() => setPhase("telescope"), 2800);
    return () => clearTimeout(t);
  }, [phase]);

  // ── Phase 2: Telescope video ─────────────────────────────────────────────
  useEffect(() => {
    if (phase !== "telescope") return;
    const video = telescopeRef.current;
    if (!video) return;

    const advance = () => setPhase("fadeout");
    const fallback = setTimeout(advance, 20000);

    video.addEventListener("ended", advance);
    video.play().catch(advance);

    return () => {
      video.removeEventListener("ended", advance);
      clearTimeout(fallback);
    };
  }, [phase]);

  // ── Phase 3: Fadeout → done ───────────────────────────────────────────────
  useEffect(() => {
    if (phase !== "fadeout") return;
    const t = setTimeout(() => setPhase("done"), 750);
    return () => clearTimeout(t);
  }, [phase]);

  const overlayVisible = phase !== "done";
  const overlayFading  = phase === "fadeout";

  return (
    <>
      {/* ── OVERLAY (phases 1-3) ── */}
      {overlayVisible && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "#000",
            opacity: overlayFading ? 0 : 1,
            transition: "opacity 0.75s ease",
            willChange: "opacity",
            pointerEvents: overlayFading ? "none" : "all",
          }}
        >
          {/* ── PHASE 1: Custom loading screen ── */}
          {phase === "intro" && <IntroLoader />}

          {/* ── PHASE 2: Telescope video ── */}
          {phase === "telescope" && (
            <video
              ref={telescopeRef}
              src="/loading1.mp4"
              muted
              playsInline
              preload="auto"
              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
            />
          )}
        </div>
      )}

      {/* ── MAIN SITE ── */}
      <div
        style={{
          opacity: phase === "done" ? 1 : 0,
          transition: "opacity 0.65s ease",
          willChange: "opacity",
          background: "#000",
        }}
      >
        <ScrollHero />
        <section
          style={{
            minHeight: "100vh",
            background: "#050505",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "rgba(255,255,255,0.2)",
            fontFamily: "'DM Mono', monospace",
            fontSize: "0.72rem",
            letterSpacing: "0.3em",
            textTransform: "uppercase",
          }}
        >
          Add your next section here
        </section>
      </div>
    </>
  );
}

// ── Intro loader component ─────────────────────────────────────────────────
function IntroLoader() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    // Trigger CSS transition on next frame
    const raf = requestAnimationFrame(() => {
      bar.style.width = "100%";
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "1.4rem",
        background: "#000",
      }}
    >
      {/* LOADING text */}
      <span
        style={{
          fontFamily: "'DM Mono', 'Courier New', monospace",
          fontSize: "clamp(0.6rem, 1.2vw, 0.78rem)",
          fontWeight: 400,
          letterSpacing: "0.55em",
          color: "rgba(210,160,100,0.75)",
          textTransform: "uppercase",
        }}
      >
        Loading
      </span>

      {/* Progress bar track */}
      <div
        style={{
          width: "clamp(160px, 22vw, 280px)",
          height: "1px",
          background: "rgba(255,255,255,0.08)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Animated fill */}
        <div
          ref={barRef}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            height: "100%",
            width: "0%",
            // Gradient: warm orange left → lighter gold right (matches screenshot)
            background:
              "linear-gradient(90deg, rgba(180,90,30,0.9) 0%, rgba(220,150,60,1) 50%, rgba(240,200,120,0.9) 100%)",
            transition: "width 2.4s cubic-bezier(0.4, 0, 0.2, 1)",
            willChange: "width",
          }}
        />
      </div>
    </div>
  );
}