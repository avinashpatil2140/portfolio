"use client";

import { CSSProperties, forwardRef, useEffect, useImperativeHandle, useRef } from "react";

const FRAME_LERP = 0.14;
const PLACEHOLDER_STEP = 6;

export interface ImageSequenceScrubberHandle {
  drive: (progress: number) => void;
}

interface ImageSequenceScrubberProps {
  frameCount: number;
  frameBasePath?: string;
  canvasStyle?: CSSProperties;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function padFrame(index: number) {
  return String(index).padStart(6, "0");
}

function createFrameUrl(basePath: string, ext: string, index: number) {
  return `${basePath}/frame_${padFrame(index)}.${ext}`;
}

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    image.onload = () => resolve(image);
    image.onerror = reject;
  });
}

export const ImageSequenceScrubber = forwardRef<
  ImageSequenceScrubberHandle,
  ImageSequenceScrubberProps
>(function ImageSequenceScrubber(
  { frameCount, frameBasePath = "/frames", canvasStyle },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const readyRef = useRef(false);
  const framesRef = useRef<(HTMLImageElement | null)[]>([]);

  const targetProgressRef = useRef(0);
  const currentFrameRef = useRef(0);
  const lastDrawnFrameRef = useRef(-1);

  const rafIdRef = useRef(0);

  const drawFrameRef = useRef<(index: number) => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return;

    framesRef.current = Array.from({ length: frameCount }, () => null);

    const drawFrame = (index: number) => {
      const frame = framesRef.current[index];
      if (!frame) return;

      const width = canvas.width;
      const height = canvas.height;
      const imageRatio = frame.naturalWidth / frame.naturalHeight;
      const canvasRatio = width / height;

      let drawWidth = width;
      let drawHeight = height;
      let offsetX = 0;
      let offsetY = 0;

      if (canvasRatio > imageRatio) {
        drawHeight = width / imageRatio;
        offsetY = (height - drawHeight) / 2;
      } else {
        drawWidth = height * imageRatio;
        offsetX = (width - drawWidth) / 2;
      }

      context.drawImage(frame, offsetX, offsetY, drawWidth, drawHeight);
      lastDrawnFrameRef.current = index;
    };

    drawFrameRef.current = drawFrame;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      if (lastDrawnFrameRef.current >= 0) {
        drawFrame(lastDrawnFrameRef.current);
      }
    };

    resize();
    window.addEventListener("resize", resize);

    let cancelled = false;

    const preloadSequence = async () => {
      const exts = ["webp", "png", "jpg", "jpeg"] as const;
      let selectedExt: string | null = null;

      for (const ext of exts) {
        try {
          const first = await loadImage(createFrameUrl(frameBasePath, ext, 0));
          if (cancelled) return;
          selectedExt = ext;
          framesRef.current[0] = first;
          drawFrame(0);
          break;
        } catch {
          // try next extension
        }
      }

      if (!selectedExt) {
        console.error("ImageSequenceScrubber: No frame files found in /public/frames.");
        return;
      }

      const loadIndex = async (index: number) => {
        if (framesRef.current[index]) return;
        try {
          const image = await loadImage(createFrameUrl(frameBasePath, selectedExt!, index));
          if (cancelled) return;
          framesRef.current[index] = image;
        } catch {
          // keep null for missing frame
        }
      };

      for (let index = 0; index < frameCount; index += PLACEHOLDER_STEP) {
        await loadIndex(index);
      }

      readyRef.current = true;

      const loadRemaining = async () => {
        for (let index = 0; index < frameCount; index += 1) {
          if (cancelled) return;
          if (framesRef.current[index]) continue;
          await loadIndex(index);
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      };

      void loadRemaining();
    };

    void preloadSequence();

    const renderLoop = () => {
      if (readyRef.current) {
        const targetFrame = clamp(targetProgressRef.current, 0, 1) * (frameCount - 1);
        currentFrameRef.current += (targetFrame - currentFrameRef.current) * FRAME_LERP;

        const roundedFrame = Math.round(currentFrameRef.current);

        if (roundedFrame !== lastDrawnFrameRef.current && framesRef.current[roundedFrame]) {
          drawFrame(roundedFrame);
        }
      }

      rafIdRef.current = requestAnimationFrame(renderLoop);
    };

    rafIdRef.current = requestAnimationFrame(renderLoop);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafIdRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [frameBasePath, frameCount]);

  useImperativeHandle(ref, () => ({
    drive(progress: number) {
      targetProgressRef.current = clamp(progress, 0, 1);
    },
  }));

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        display: "block",
        transform: "translateZ(0)",
        willChange: "transform",
        ...canvasStyle,
      }}
    />
  );
});
