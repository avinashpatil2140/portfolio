"use client";

import { CSSProperties, forwardRef, useEffect, useImperativeHandle, useRef } from "react";

const FRAME_TIME = 1 / 30;
const SEEK_MIN_INTERVAL_MS = 24;
const DRIFT_CORRECTION = 0.045;
const VELOCITY_GAIN = 1.35;
const VELOCITY_DAMPING = 0.22;

export interface VideoScrubberHandle {
  drive: (progress: number, velocity: number) => void;
}

interface VideoScrubberProps {
  src: string;
  duration: number;
  canvasStyle?: CSSProperties;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export const VideoScrubber = forwardRef<VideoScrubberHandle, VideoScrubberProps>(
  function VideoScrubber({ src, duration, canvasStyle }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);

    const readyRef = useRef(false);
    const lastDrawnTimeRef = useRef(-1);
    const lastSeekMsRef = useRef(0);
    const usingRVFCRef = useRef(false);
    const playheadTimeRef = useRef(0);
    const lastDriveTsRef = useRef<number | null>(null);
    const velocityStateRef = useRef(0);

    const drawCurrentFrameRef = useRef<() => void>(() => {});

    useEffect(() => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas || !video) return;

      const context = canvas.getContext("2d", { alpha: false });
      if (!context) return;

      const drawCurrentFrame = () => {
        if (!readyRef.current || video.videoWidth === 0 || video.videoHeight === 0) return;

        const width = canvas.width;
        const height = canvas.height;
        const videoRatio = video.videoWidth / video.videoHeight;
        const canvasRatio = width / height;

        let drawWidth = width;
        let drawHeight = height;
        let offsetX = 0;
        let offsetY = 0;

        if (canvasRatio > videoRatio) {
          drawHeight = width / videoRatio;
          offsetY = (height - drawHeight) / 2;
        } else {
          drawWidth = height * videoRatio;
          offsetX = (width - drawWidth) / 2;
        }

        context.drawImage(video, offsetX, offsetY, drawWidth, drawHeight);
        lastDrawnTimeRef.current = video.currentTime;
      };

      drawCurrentFrameRef.current = drawCurrentFrame;

      const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        drawCurrentFrame();
      };

      const onCanPlay = () => {
        readyRef.current = true;
        playheadTimeRef.current = video.currentTime;
        drawCurrentFrame();
      };

      resize();
      window.addEventListener("resize", resize);
      video.addEventListener("canplay", onCanPlay);
      video.preload = "auto";
      video.load();

      if ("requestVideoFrameCallback" in video) {
        usingRVFCRef.current = true;
        const onVideoFrame = () => {
          drawCurrentFrame();
          (video as HTMLVideoElement & {
            requestVideoFrameCallback: (callback: () => void) => number;
          }).requestVideoFrameCallback(onVideoFrame);
        };

        (video as HTMLVideoElement & {
          requestVideoFrameCallback: (callback: () => void) => number;
        }).requestVideoFrameCallback(onVideoFrame);
      } else {
        usingRVFCRef.current = false;
      }

      return () => {
        window.removeEventListener("resize", resize);
        video.removeEventListener("canplay", onCanPlay);
      };
    }, []);

    useImperativeHandle(ref, () => ({
      drive(progress: number, velocity: number) {
        const video = videoRef.current;
        if (!video || !readyRef.current) return;

        const now = performance.now();
        const previousTs = lastDriveTsRef.current;
        const dt = previousTs
          ? Math.min(Math.max((now - previousTs) / 1000, 1 / 240), 1 / 30)
          : 1 / 60;
        lastDriveTsRef.current = now;

        const targetTime = clamp(progress, 0, 1) * duration;
        velocityStateRef.current += (velocity - velocityStateRef.current) * VELOCITY_DAMPING;
        const velocityTimePerSecond = velocityStateRef.current * duration * VELOCITY_GAIN;

        playheadTimeRef.current += velocityTimePerSecond * dt;
        playheadTimeRef.current += (targetTime - playheadTimeRef.current) * DRIFT_CORRECTION;
        playheadTimeRef.current = clamp(playheadTimeRef.current, 0, duration);

        const quantizedTime = Math.round(playheadTimeRef.current / FRAME_TIME) * FRAME_TIME;
        const nowMs = performance.now();

        if (
          Math.abs(video.currentTime - quantizedTime) > FRAME_TIME * 0.85 &&
          nowMs - lastSeekMsRef.current > SEEK_MIN_INTERVAL_MS
        ) {
          video.currentTime = quantizedTime;
          lastSeekMsRef.current = nowMs;
        }

        if (!usingRVFCRef.current && video.currentTime !== lastDrawnTimeRef.current) {
          drawCurrentFrameRef.current();
        }
      },
    }));

    return (
      <>
        <video
          ref={videoRef}
          src={src}
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          style={{ display: "none" }}
        />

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
      </>
    );
  }
);
