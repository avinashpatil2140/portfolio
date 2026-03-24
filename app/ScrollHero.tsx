"use client";

import { useEffect, useRef } from "react";

const TOTAL_FRAMES = 449;
const FRAMES_DIR   = "/frames";

const framePath = (i: number) =>
  `${FRAMES_DIR}/frame_${String(i).padStart(6, "0")}.png`;

function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
function clamp(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)); }
function map(v: number, i0: number, i1: number, o0: number, o1: number) {
  return o0 + (clamp(v, i0, i1) - i0) / (i1 - i0) * (o1 - o0);
}
function easeOutQuart(t: number) { return 1 - Math.pow(1 - t, 4); }
function easeOutCubic(t: number) { return 1 - Math.pow(1 - t, 3); }

export default function ScrollHero() {
  const sectionRef   = useRef<HTMLDivElement>(null);
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const overlayRef   = useRef<HTMLDivElement>(null);
  const nameClipRef  = useRef<HTMLDivElement>(null);
  const nameH1Ref    = useRef<HTMLHeadingElement>(null);
  const subtitleRef  = useRef<HTMLDivElement>(null);
  const lineRef      = useRef<HTMLDivElement>(null);
  const textGroupRef = useRef<HTMLDivElement>(null);
  const scrollIndRef = useRef<HTMLDivElement>(null);
  const progressRef  = useRef<HTMLDivElement>(null);
  const sunGlowRef   = useRef<HTMLDivElement>(null);
  const starsRef     = useRef<HTMLDivElement>(null);
  const starsGlowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx    = canvas.getContext("2d", { alpha: false })!;

    // ── Declare everything FIRST before any function references it ───────
    const frames: HTMLImageElement[] = [];
    let currentFrame  = 0;
    let loadedCount   = 0;
    let allLoaded     = false;
    let rawP          = 0;
    let smoothP       = 0;
    let displayP      = 0;
    let lastFrameDrawn = -1;
    let rafId         = 0;

    // ── Draw a frame to canvas ───────────────────────────────────────────
    function drawFrame(index: number) {
      const img = frames[index];
      if (!img?.complete || img.naturalWidth === 0) return;
      const w = canvas.width, h = canvas.height;
      const ir = img.naturalWidth / img.naturalHeight;
      const cr = w / h;
      let dw: number, dh: number, dx: number, dy: number;
      if (cr > ir) { dw = w; dh = w / ir; dx = 0; dy = (h - dh) / 2; }
      else          { dh = h; dw = h * ir; dy = 0; dx = (w - dw) / 2; }
      ctx.drawImage(img, dx, dy, dw, dh);
    }

    // ── Canvas resize — safe now because frames is declared above ────────
    function resize() {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
      if (frames[currentFrame]?.complete) drawFrame(currentFrame);
    }
    resize();
    window.addEventListener("resize", resize);

    // ── Preload all frames in parallel ───────────────────────────────────
    for (let i = 0; i < TOTAL_FRAMES; i++) {
      const img  = new Image();
      img.src    = framePath(i);
      img.onload = () => {
        loadedCount++;
        if (progressRef.current) {
          progressRef.current.style.width = `${(loadedCount / TOTAL_FRAMES) * 100}%`;
        }
        if (loadedCount === 1) drawFrame(0);
        if (loadedCount === TOTAL_FRAMES) {
          allLoaded = true;
          if (overlayRef.current) {
            overlayRef.current.style.opacity = "0";
            setTimeout(() => {
              if (overlayRef.current) overlayRef.current.style.display = "none";
            }, 500);
          }
        }
      };
      img.onerror = () => {
        loadedCount++;
        if (loadedCount === TOTAL_FRAMES) allLoaded = true;
      };
      frames.push(img);
    }

    // ── RAF loop ─────────────────────────────────────────────────────────
    function tick() {
      const section = sectionRef.current;
      if (section) {
        const rect    = section.getBoundingClientRect();
        const travelH = section.offsetHeight - window.innerHeight;
        rawP     = clamp(-rect.top / travelH, 0, 1);
        smoothP  = lerp(smoothP,  rawP,    0.065);
        displayP = lerp(displayP, smoothP, 0.15);
        const p  = displayP;

        // Frame index tracks smoothP (tighter to scroll)
        const frameIndex = Math.min(
          Math.round(smoothP * (TOTAL_FRAMES - 1)),
          TOTAL_FRAMES - 1
        );
        if (allLoaded && frameIndex !== lastFrameDrawn) {
          drawFrame(frameIndex);
          currentFrame    = frameIndex;
          lastFrameDrawn  = frameIndex;
        }

        // Name clip reveal: 0.40 → 0.70
        const nameReveal = easeOutQuart(map(p, 0.4, 0.7, 0, 1));
        if (nameClipRef.current) {
          nameClipRef.current.style.clipPath =
            `inset(${(1 - nameReveal) * 112}% 0% 0% 0%)`;
        }

        // Text parallax
        if (textGroupRef.current) {
          textGroupRef.current.style.transform =
            `translateY(${map(p, 0.3, 0.95, 0, -45)}px)`;
        }

        // Name glow
        if (nameH1Ref.current && nameReveal > 0.01) {
          const g = nameReveal;
          nameH1Ref.current.style.textShadow =
            `0 0 ${60 * g}px rgba(255,175,95,${0.4 * g}),` +
            `0 0 ${120 * g}px rgba(255,110,50,${0.18 * g}),` +
            `0 2px 32px rgba(0,0,0,0.95)`;
        }

        // Subtitle: 0.80 → 1.00
        const subReveal = easeOutCubic(map(p, 0.8, 1.0, 0, 1));
        if (subtitleRef.current) {
          subtitleRef.current.style.opacity   = String(subReveal);
          subtitleRef.current.style.transform = `translateY(${(1 - subReveal) * 20}px)`;
        }
        if (lineRef.current) {
          lineRef.current.style.width = `${subReveal * 60}px`;
        }

        // Scroll indicator
        if (scrollIndRef.current) {
          scrollIndRef.current.style.opacity = String(clamp(1 - rawP * 10, 0, 1));
        }

        // Subtle sunlight glow hitting Mars (warm top-right rim light)
        if (sunGlowRef.current) {
          const sunReveal = easeOutCubic(map(p, 0.08, 0.62, 0, 1));
          sunGlowRef.current.style.opacity = String(0.08 + sunReveal * 0.32);
          sunGlowRef.current.style.transform =
            `translate3d(${map(p, 0, 1, 0, -18)}px, ${map(p, 0, 1, 0, 14)}px, 0) scale(${1 + sunReveal * 0.08})`;
        }

        // Subtle glowing stars in background
        const twinkle = 0.5 + 0.5 * Math.sin(performance.now() * 0.0013);
        const starReveal = easeOutCubic(map(p, 0, 0.5, 0, 1));
        if (starsRef.current) {
          starsRef.current.style.opacity = String(0.07 + starReveal * 0.12 + twinkle * 0.03);
          starsRef.current.style.transform =
            `translate3d(${map(p, 0, 1, 0, -10)}px, ${map(p, 0, 1, 0, 6)}px, 0)`;
        }
        if (starsGlowRef.current) {
          starsGlowRef.current.style.opacity = String(0.04 + starReveal * 0.1 + twinkle * 0.04);
          starsGlowRef.current.style.transform =
            `translate3d(${map(p, 0, 1, 0, -14)}px, ${map(p, 0, 1, 0, 8)}px, 0) scale(${1 + twinkle * 0.015})`;
        }
      }

      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div ref={sectionRef} style={{ position: "relative", height: "300vh" }}>
      <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden" }}>

        <div style={{ position: "absolute", inset: 0, background: "#000", zIndex: 0 }} />

        <canvas
          ref={canvasRef}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", zIndex: 1, display: "block" }}
        />

        {/* Star field (sharp) */}
        <div
          ref={starsRef}
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 2,
            pointerEvents: "none",
            opacity: 0.08,
            transform: "translate3d(0, 0, 0)",
            willChange: "opacity, transform",
            mixBlendMode: "screen",
            backgroundImage:
              "radial-gradient(1px 1px at 12% 22%, rgba(255,255,255,0.95), rgba(255,255,255,0))," +
              "radial-gradient(1px 1px at 18% 68%, rgba(255,245,220,0.9), rgba(255,245,220,0))," +
              "radial-gradient(1.2px 1.2px at 28% 36%, rgba(255,240,210,0.92), rgba(255,240,210,0))," +
              "radial-gradient(1px 1px at 42% 18%, rgba(255,255,255,0.9), rgba(255,255,255,0))," +
              "radial-gradient(1.1px 1.1px at 56% 46%, rgba(255,235,205,0.88), rgba(255,235,205,0))," +
              "radial-gradient(1px 1px at 64% 24%, rgba(255,255,255,0.86), rgba(255,255,255,0))," +
              "radial-gradient(1.2px 1.2px at 73% 62%, rgba(255,245,220,0.9), rgba(255,245,220,0))," +
              "radial-gradient(1px 1px at 82% 34%, rgba(255,255,255,0.92), rgba(255,255,255,0))," +
              "radial-gradient(1px 1px at 88% 72%, rgba(255,240,210,0.88), rgba(255,240,210,0))," +
              "radial-gradient(1.1px 1.1px at 92% 20%, rgba(255,255,255,0.9), rgba(255,255,255,0))",
          }}
        />

        {/* Star field (soft glow bloom) */}
        <div
          ref={starsGlowRef}
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 2,
            pointerEvents: "none",
            opacity: 0.05,
            transform: "translate3d(0, 0, 0) scale(1)",
            willChange: "opacity, transform",
            mixBlendMode: "screen",
            filter: "blur(1.2px)",
            backgroundImage:
              "radial-gradient(2px 2px at 12% 22%, rgba(255,220,170,0.55), rgba(255,220,170,0))," +
              "radial-gradient(2px 2px at 28% 36%, rgba(255,210,150,0.48), rgba(255,210,150,0))," +
              "radial-gradient(2px 2px at 56% 46%, rgba(255,225,180,0.45), rgba(255,225,180,0))," +
              "radial-gradient(2px 2px at 73% 62%, rgba(255,205,140,0.42), rgba(255,205,140,0))," +
              "radial-gradient(2px 2px at 88% 72%, rgba(255,220,170,0.4), rgba(255,220,170,0))",
          }}
        />

        {/* Sunlight glow */}
        <div
          ref={sunGlowRef}
          style={{
            position: "absolute",
            top: "9%",
            right: "10%",
            width: "44vmin",
            height: "44vmin",
            borderRadius: "999px",
            zIndex: 3,
            pointerEvents: "none",
            opacity: 0.08,
            transform: "translate3d(0, 0, 0) scale(1)",
            willChange: "opacity, transform",
            mixBlendMode: "screen",
            background:
              "radial-gradient(circle, rgba(255,225,170,0.42) 0%, rgba(255,165,90,0.20) 34%, rgba(255,120,55,0.08) 58%, rgba(255,120,55,0) 76%)",
          }}
        />

        {/* Loading overlay */}
        <div
          ref={overlayRef}
          style={{
            position: "absolute", inset: 0, zIndex: 20, background: "#000",
            display: "flex", flexDirection: "column", alignItems: "center",
            justifyContent: "center", gap: "1.5rem",
            transition: "opacity 0.5s ease", willChange: "opacity",
          }}
        >
          <span style={{
            fontFamily: "'DM Mono', monospace", fontSize: "0.6rem",
            letterSpacing: "0.4em", color: "rgba(255,200,150,0.5)", textTransform: "uppercase",
          }}>
            Loading
          </span>
          <div style={{
            width: "160px", height: "1px", background: "rgba(255,255,255,0.1)", position: "relative", overflow: "hidden",
          }}>
            <div ref={progressRef} style={{
              position: "absolute", top: 0, left: 0, height: "100%", width: "0%",
              background: "linear-gradient(90deg, rgba(255,150,60,0.8), rgba(255,200,100,0.9))",
              transition: "width 0.15s ease",
            }} />
          </div>
        </div>

        {/* Vignette */}
        <div style={{
          position: "absolute", inset: 0, zIndex: 4, pointerEvents: "none",
          background: "radial-gradient(ellipse 85% 85% at 50% 50%, transparent 28%, rgba(0,0,0,0.75) 100%)",
        }} />

        {/* Bottom fade */}
        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0, height: "40%",
          zIndex: 4, pointerEvents: "none",
          background: "linear-gradient(to top, rgba(0,0,0,0.5), transparent)",
        }} />

        {/* Text group */}
        <div ref={textGroupRef} style={{
          position: "absolute", inset: 0, zIndex: 3,
          display: "flex", flexDirection: "column", alignItems: "center",
          justifyContent: "center", pointerEvents: "none", willChange: "transform",
        }}>
          <div ref={nameClipRef} style={{
            overflow: "hidden", clipPath: "inset(112% 0% 0% 0%)", willChange: "clip-path",
          }}>
            <h1 ref={nameH1Ref} style={{
              margin: 0,
              fontFamily: "'Cormorant Garamond', 'Garamond', 'Big Caslon', Georgia, serif",
              fontWeight: 300, fontSize: "clamp(2.8rem, 10vw, 9rem)",
              letterSpacing: "0.24em", color: "#fff", textAlign: "center",
              lineHeight: 1.06, textShadow: "0 2px 32px rgba(0,0,0,0.95)",
              userSelect: "none", whiteSpace: "nowrap",
            }}>
              AVINASH
              <br />
              <span style={{
                display: "block", letterSpacing: "0.44em", fontSize: "0.66em",
                fontWeight: 200, opacity: 0.88, marginTop: "0.1em",
              }}>
                PATIL
              </span>
            </h1>
          </div>

          <div ref={subtitleRef} style={{
            marginTop: "2rem", opacity: 0, transform: "translateY(20px)",
            willChange: "opacity, transform", display: "flex",
            flexDirection: "column", alignItems: "center", gap: "0.85rem",
          }}>
            <p style={{
              margin: 0, fontFamily: "'DM Mono', 'Courier New', monospace",
              fontWeight: 400, fontSize: "clamp(0.62rem, 1.5vw, 0.9rem)",
              letterSpacing: "0.38em", color: "rgba(255,200,145,0.9)",
              textAlign: "center", textTransform: "uppercase",
            }}>
              Data Analyst &nbsp;/&nbsp; Full-Stack Developer
            </p>
            <div ref={lineRef} style={{
              width: "0px", height: "1px", willChange: "width",
              background: "linear-gradient(90deg, transparent, rgba(255,155,70,0.65), transparent)",
            }} />
          </div>
        </div>

        {/* Scroll indicator */}
        <div ref={scrollIndRef} style={{
          position: "absolute", bottom: "2.2rem", left: "50%",
          transform: "translateX(-50%)", zIndex: 10,
          display: "flex", flexDirection: "column", alignItems: "center",
          gap: "0.5rem", pointerEvents: "none", willChange: "opacity",
        }}>
          <span style={{
            fontFamily: "'DM Mono', monospace", fontSize: "0.56rem",
            letterSpacing: "0.38em", color: "rgba(255,210,170,0.4)", textTransform: "uppercase",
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