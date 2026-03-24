"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

// Heavy hero — client only (uses video + canvas APIs)
const ScrollHero = dynamic(() => import("./ScrollHero"), { ssr: false });

export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<"loading" | "fadeout" | "done">("loading");

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const handleEnded = () => setPhase("fadeout");
    const fallback = setTimeout(() => setPhase("fadeout"), 8000);
    video.addEventListener("ended", handleEnded);
    video.play().catch(() => setPhase("fadeout"));
    return () => {
      video.removeEventListener("ended", handleEnded);
      clearTimeout(fallback);
    };
  }, []);

  useEffect(() => {
    if (phase === "fadeout") {
      const t = setTimeout(() => setPhase("done"), 700);
      return () => clearTimeout(t);
    }
  }, [phase]);

  return (
    <>
      {/* ── LOADING SCREEN VIDEO ── */}
      {phase !== "done" && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "#000",
            opacity: phase === "fadeout" ? 0 : 1,
            transition: "opacity 0.7s ease",
            pointerEvents: phase === "fadeout" ? "none" : "all",
            willChange: "opacity",
          }}
        >
          <video
            ref={videoRef}
            src="/loading1.mp4"
            muted
            playsInline
            preload="auto"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        </div>
      )}

      {/* ── MAIN SITE ── */}
      <div
        style={{
          opacity: phase === "done" ? 1 : 0,
          transition: "opacity 0.6s ease",
          willChange: "opacity",
          background: "#000",
        }}
      >
        <ScrollHero />

        {/* ── YOUR NEXT SECTION — replace this ── */}
        <section
          style={{
            minHeight: "100vh",
            background: "#050505",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "rgba(255,255,255,0.25)",
            fontFamily: "'DM Mono', monospace",
            fontSize: "0.75rem",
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