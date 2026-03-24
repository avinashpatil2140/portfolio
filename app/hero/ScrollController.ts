"use client";

import { RefObject, useCallback, useEffect, useRef } from "react";

interface ScrollControllerOptions {
  smoothLerp?: number;
  displayLerp?: number;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function useScrollController(
  sectionRef: RefObject<HTMLElement | null>,
  { smoothLerp = 0.2, displayLerp = 0.12 }: ScrollControllerOptions = {}
) {
  const targetRef = useRef(0);
  const smoothRef = useRef(0);
  const displayRef = useRef(0);

  useEffect(() => {
    let cleanup = () => {};
    let isMounted = true;

    const setup = async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);

      if (!isMounted) return;

      gsap.registerPlugin(ScrollTrigger);

      const section = sectionRef.current;
      if (!section) return;

      const trigger = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.35,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          targetRef.current = self.progress;
        },
      });

      const onResize = () => ScrollTrigger.refresh();
      window.addEventListener("resize", onResize);

      cleanup = () => {
        window.removeEventListener("resize", onResize);
        trigger.kill();
      };
    };

    void setup();

    return () => {
      isMounted = false;
      cleanup();
    };
  }, [sectionRef]);

  const update = useCallback(() => {
    targetRef.current = clamp(targetRef.current, 0, 1);
    smoothRef.current += (targetRef.current - smoothRef.current) * smoothLerp;
    displayRef.current += (smoothRef.current - displayRef.current) * displayLerp;
  }, [smoothLerp, displayLerp]);

  return {
    targetRef,
    smoothRef,
    displayRef,
    update,
  };
}
