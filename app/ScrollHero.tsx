"use client";

/**
 * ScrollHero.tsx
 * ══════════════
 * Scroll-scrubbed video hero using canvas + hidden <video>.
 *
 * WHY CANVAS (not <video> directly):
 *   Setting video.currentTime on a visible <video> forces H.264 decode
 *   on the main thread → jank. Instead:
 *     • <video> is hidden — acts only as a decode buffer
 *     • ctx.drawImage(video) blits the current decoded frame to canvas
 *     • requestVideoFrameCallback fires when a fresh frame is ready,
 *       so we never draw a torn or stale frame
 *
 * SMOOTHNESS:
 *   • Single RAF loop — never spawns extra loops
 *   • Two-stage lerp: rawP → smoothP (0.065) → displayP (0.15)
 *     Frame index uses smoothP (tighter), text uses displayP (floatier)
 *   • Dead-zone seek: only calls video.currentTime= if delta > 1 frame
 *   • All DOM updates use transform / opacity / clip-path (GPU composited)
 *   • Zero React re-renders during animation
 *
 * SCROLL TIMELINE (0 → 1):
 *   0.00 → video at t=0
 *   0.20 → video scrubs, slight parallax
 *   0.40 → name starts revealing (clip-path sweep up)
 *   0.70 → name fully visible
 *   0.80 → subtitle fades + rises in
 *   1.00 → section complete
 */

import { useEffect, useRef } from "react";
import { applyHeroAnimation } from "./hero/heroAnimation";
import { useScrollController } from "./hero/ScrollController";
import {
  ImageSequenceScrubber,
  ImageSequenceScrubberHandle,
} from "./hero/ImageSequenceScrubber";

const FRAME_COUNT = 215;

export default function ScrollHero() {
  const sectionRef   = useRef<HTMLDivElement>(null);
  const scrubberRef  = useRef<ImageSequenceScrubberHandle>(null);
  const welcomeRef   = useRef<HTMLDivElement>(null);
  const nameClipRef  = useRef<HTMLDivElement>(null);
  const nameH1Ref    = useRef<HTMLHeadingElement>(null);
  const subtitleRef  = useRef<HTMLDivElement>(null);
  const lineRef      = useRef<HTMLDivElement>(null);
  const textGroupRef = useRef<HTMLDivElement>(null);
  const scrollIndRef = useRef<HTMLDivElement>(null);

  const { targetRef, smoothRef, displayRef, update } = useScrollController(sectionRef, {
    smoothLerp: 0.2,
    displayLerp: 0.12,
  });

  useEffect(() => {
    let rafId         = 0;

    // ── RAF loop ─────────────────────────────────────────────────────────
    function tick() {
      update();

      scrubberRef.current?.drive(smoothRef.current);

      applyHeroAnimation(displayRef.current, targetRef.current, {
        welcomeText: welcomeRef.current,
        nameClip: nameClipRef.current,
        nameTitle: nameH1Ref.current,
        subtitle: subtitleRef.current,
        line: lineRef.current,
        textGroup: textGroupRef.current,
        scrollIndicator: scrollIndRef.current,
      });

      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [displayRef, smoothRef, targetRef, update]);

  return (
    <div ref={sectionRef} style={{ position: "relative", height: "300vh" }}>
      <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden" }}>

        <style>{`
          @keyframes starsTwinkle {
            0% { opacity: 0.10; }
            50% { opacity: 0.18; }
            100% { opacity: 0.11; }
          }
          @keyframes starsBlink {
            0%, 18%, 100% { opacity: 0.04; }
            20%, 24% { opacity: 0.22; }
            52%, 56% { opacity: 0.18; }
            78%, 82% { opacity: 0.2; }
          }
          @keyframes glowDrift {
            0% { transform: translate3d(0, 0, 0) scale(1); opacity: 0.12; }
            50% { transform: translate3d(-10px, 8px, 0) scale(1.04); opacity: 0.18; }
            100% { transform: translate3d(0, 0, 0) scale(1); opacity: 0.13; }
          }
        `}</style>

        {/* Black base */}
        <div style={{ position: "absolute", inset: 0, background: "#000", zIndex: 0 }} />

        <ImageSequenceScrubber
          ref={scrubberRef}
          frameCount={FRAME_COUNT}
          frameBasePath="/frames"
          canvasStyle={{ zIndex: 1 }}
        />

        {/* Subtle star field */}
        <div style={{
          position: "absolute",
          inset: 0,
          zIndex: 2,
          pointerEvents: "none",
          mixBlendMode: "screen",
          backgroundImage:
            "radial-gradient(1px 1px at 8% 18%, rgba(255,255,255,0.95), rgba(255,255,255,0)) ," +
            "radial-gradient(1px 1px at 16% 62%, rgba(255,240,210,0.9), rgba(255,240,210,0)) ," +
            "radial-gradient(1px 1px at 26% 34%, rgba(255,255,255,0.92), rgba(255,255,255,0)) ," +
            "radial-gradient(1px 1px at 41% 22%, rgba(255,245,220,0.9), rgba(255,245,220,0)) ," +
            "radial-gradient(1px 1px at 58% 46%, rgba(255,255,255,0.88), rgba(255,255,255,0)) ," +
            "radial-gradient(1px 1px at 69% 28%, rgba(255,240,210,0.86), rgba(255,240,210,0)) ," +
            "radial-gradient(1px 1px at 78% 66%, rgba(255,255,255,0.9), rgba(255,255,255,0)) ," +
            "radial-gradient(1px 1px at 88% 32%, rgba(255,245,220,0.88), rgba(255,245,220,0))",
          animation: "starsTwinkle 9s ease-in-out infinite",
          transform: "translateZ(0)",
          willChange: "opacity",
        }} />

        {/* Sparse star blink layer */}
        <div style={{
          position: "absolute",
          inset: 0,
          zIndex: 2,
          pointerEvents: "none",
          mixBlendMode: "screen",
          backgroundImage:
            "radial-gradient(1.2px 1.2px at 12% 26%, rgba(255,255,255,0.95), rgba(255,255,255,0)) ," +
            "radial-gradient(1.2px 1.2px at 33% 58%, rgba(255,245,220,0.92), rgba(255,245,220,0)) ," +
            "radial-gradient(1.2px 1.2px at 52% 19%, rgba(255,255,255,0.9), rgba(255,255,255,0)) ," +
            "radial-gradient(1.2px 1.2px at 74% 48%, rgba(255,240,210,0.9), rgba(255,240,210,0)) ," +
            "radial-gradient(1.2px 1.2px at 91% 30%, rgba(255,255,255,0.9), rgba(255,255,255,0))",
          animation: "starsBlink 7s steps(1, end) infinite",
          transform: "translateZ(0)",
          willChange: "opacity",
        }} />

        {/* Soft star glow layer */}
        <div style={{
          position: "absolute",
          inset: 0,
          zIndex: 2,
          pointerEvents: "none",
          mixBlendMode: "screen",
          filter: "blur(1.2px)",
          opacity: 0.12,
          backgroundImage:
            "radial-gradient(2px 2px at 16% 62%, rgba(255,205,145,0.55), rgba(255,205,145,0)) ," +
            "radial-gradient(2px 2px at 41% 22%, rgba(255,215,160,0.5), rgba(255,215,160,0)) ," +
            "radial-gradient(2px 2px at 69% 28%, rgba(255,200,135,0.46), rgba(255,200,135,0)) ," +
            "radial-gradient(2px 2px at 78% 66%, rgba(255,220,170,0.5), rgba(255,220,170,0))",
          animation: "starsTwinkle 11s ease-in-out infinite reverse",
          transform: "translateZ(0)",
          willChange: "opacity",
        }} />

        {/* Ambient cinematic glow */}
        <div style={{
          position: "absolute",
          top: "8%",
          right: "10%",
          width: "40vmin",
          height: "40vmin",
          borderRadius: "999px",
          zIndex: 2,
          pointerEvents: "none",
          mixBlendMode: "screen",
          background:
            "radial-gradient(circle, rgba(255,220,165,0.42) 0%, rgba(255,165,90,0.2) 40%, rgba(255,135,70,0.08) 62%, rgba(255,135,70,0) 78%)",
          animation: "glowDrift 10s ease-in-out infinite",
          transform: "translateZ(0)",
          willChange: "transform, opacity",
        }} />

        {/* Vignette */}
        <div style={{
          position: "absolute", inset: 0, zIndex: 3, pointerEvents: "none",
          background: "radial-gradient(ellipse 85% 85% at 50% 50%, transparent 28%, rgba(0,0,0,0.78) 100%)",
        }} />

        {/* Bottom fade for text legibility */}
        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0,
          height: "40%", zIndex: 3, pointerEvents: "none",
          background: "linear-gradient(to top, rgba(0,0,0,0.55), transparent)",
        }} />

        {/* Text group */}
        <div ref={textGroupRef} style={{
          position: "absolute", inset: 0, zIndex: 4,
          display: "flex", flexDirection: "column",
          alignItems: "center", justifyContent: "center",
          pointerEvents: "none", willChange: "transform",
        }}>

          {/* Welcome intro */}
          <div
            ref={welcomeRef}
            style={{
              marginBottom: "2.4rem",
              opacity: 1,
              transform: "translate3d(0, 0, 0)",
              willChange: "transform, opacity",
            }}
          >
            <h2
              style={{
                margin: 0,
                fontFamily: "'Cormorant Garamond', 'Garamond', 'Big Caslon', Georgia, serif",
                fontWeight: 300,
                fontSize: "clamp(1.5rem, 4.6vw, 3.2rem)",
                letterSpacing: "0.18em",
                color: "rgba(255,255,255,0.95)",
                textAlign: "center",
                lineHeight: 1.1,
                textShadow: "0 2px 28px rgba(0,0,0,0.88)",
                userSelect: "none",
                textTransform: "uppercase",
              }}
            >
              Welcome to my space
            </h2>
          </div>

          {/* Name */}
          <div ref={nameClipRef} style={{
            overflow: "hidden",
            transform: "translate3d(0, 110%, 0)",
            opacity: 0,
            willChange: "transform, opacity",
          }}>
            <h1 ref={nameH1Ref} style={{
              margin: 0,
              fontFamily: "'Cormorant Garamond', 'Garamond', 'Big Caslon', Georgia, serif",
              fontWeight: 300,
              fontSize: "clamp(2.8rem, 10vw, 9rem)",
              letterSpacing: "0.24em",
              color: "#fff",
              textAlign: "center",
              lineHeight: 1.06,
              textShadow: "0 2px 32px rgba(0,0,0,0.95)",
              userSelect: "none",
              whiteSpace: "nowrap",
            }}>
              AVINASH
              <br />
              <span style={{
                display: "block", letterSpacing: "0.44em",
                fontSize: "0.66em", fontWeight: 200,
                opacity: 0.88, marginTop: "0.1em",
              }}>
                PATIL
              </span>
            </h1>
          </div>

          {/* Subtitle */}
          <div ref={subtitleRef} style={{
            marginTop: "2rem", opacity: 0,
            transform: "translateY(20px)",
            willChange: "opacity, transform",
            display: "flex", flexDirection: "column",
            alignItems: "center", gap: "0.85rem",
          }}>
            <p style={{
              margin: 0,
              fontFamily: "'DM Mono', 'Courier New', monospace",
              fontWeight: 400,
              fontSize: "clamp(0.62rem, 1.5vw, 0.9rem)",
              letterSpacing: "0.38em",
              color: "rgba(255,200,145,0.9)",
              textAlign: "center",
              textTransform: "uppercase",
            }}>
              Data Analyst &nbsp;/&nbsp; Full-Stack Developer
            </p>
            <div ref={lineRef} style={{
              width: "60px", height: "1px",
              transform: "scaleX(0)",
              transformOrigin: "50% 50%",
              willChange: "transform",
              background: "linear-gradient(90deg, transparent, rgba(255,155,70,0.65), transparent)",
            }} />
          </div>
        </div>

        {/* Scroll indicator */}
        <div ref={scrollIndRef} style={{
          position: "absolute", bottom: "2.2rem",
          left: "50%", transform: "translateX(-50%)",
          zIndex: 10, display: "flex", flexDirection: "column",
          alignItems: "center", gap: "0.5rem",
          pointerEvents: "none", willChange: "opacity",
        }}>
          <span style={{
            fontFamily: "'DM Mono', monospace",
            fontSize: "0.56rem", letterSpacing: "0.38em",
            color: "rgba(255,210,170,0.4)", textTransform: "uppercase",
          }}>
            Scroll
          </span>
          <svg width="14" height="24" viewBox="0 0 14 24" fill="none">
            <style>{`
              @keyframes chev{0%{opacity:0;transform:translateY(-3px)}50%{opacity:1}100%{opacity:0;transform:translateY(5px)}}
              .c1{animation:chev 2s ease-in-out infinite 0s}
              .c2{animation:chev 2s ease-in-out infinite .28s}
              .c3{animation:chev 2s ease-in-out infinite .56s}
            `}</style>
            <polyline className="c1" points="1,1 7,7 13,1"    stroke="rgba(255,160,75,0.8)"  strokeWidth="1.3" fill="none" strokeLinecap="round"/>
            <polyline className="c2" points="1,7 7,13 13,7"   stroke="rgba(255,160,75,0.5)"  strokeWidth="1.3" fill="none" strokeLinecap="round"/>
            <polyline className="c3" points="1,13 7,19 13,13" stroke="rgba(255,160,75,0.25)" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
          </svg>
        </div>

      </div>
    </div>
  );
}