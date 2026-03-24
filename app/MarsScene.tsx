"use client";

/**
 * MarsScene.tsx
 * ─────────────
 * Three.js Mars sphere. Progress is read from a ref (not prop/state)
 * so the RAF loop in ScrollHero can push values without triggering
 * any React re-renders — keeping the animation at a solid 60fps.
 *
 * Procedural texture: no external assets needed.
 */

import { useRef, useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface MarsSceneProps {
  scrollProgressRef: React.RefObject<number>;
}

/** Procedural Mars texture painted on a canvas */
function buildMarsTexture(size = 1024): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  // Base: dusty red-orange
  const base = ctx.createLinearGradient(0, 0, size, size);
  base.addColorStop(0,   "#bf420d");
  base.addColorStop(0.3, "#a33000");
  base.addColorStop(0.6, "#d25318");
  base.addColorStop(1,   "#892300");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Pseudo-random terrain blobs / craters
  const rng = (s: number) => { const x = Math.sin(s) * 43758.5453; return x - Math.floor(x); };
  for (let i = 0; i < 900; i++) {
    const cx = rng(i * 3.1) * size;
    const cy = rng(i * 7.3) * size;
    const r  = rng(i * 11.7) * size * 0.055 + 1;
    const a  = 0.04 + rng(i * 2.9) * 0.13;
    const g  = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0,   `rgba(70,15,0,${a * 1.6})`);
    g.addColorStop(0.6, `rgba(150,55,18,${a})`);
    g.addColorStop(1,   `rgba(175,75,28,0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Valles Marineris canyon streak
  ctx.strokeStyle = "rgba(55,8,0,0.38)";
  ctx.lineWidth   = size * 0.026;
  ctx.lineCap     = "round";
  ctx.beginPath();
  ctx.moveTo(size * 0.18, size * 0.45);
  ctx.bezierCurveTo(size * 0.38, size * 0.41, size * 0.62, size * 0.49, size * 0.82, size * 0.44);
  ctx.stroke();

  // Polar ice cap
  const ice = ctx.createRadialGradient(size / 2, 0, 0, size / 2, 0, size * 0.22);
  ice.addColorStop(0, "rgba(225,205,195,0.72)");
  ice.addColorStop(1, "rgba(225,205,195,0)");
  ctx.fillStyle = ice;
  ctx.fillRect(0, 0, size, size * 0.25);

  return new THREE.CanvasTexture(canvas);
}

export default function MarsScene({ scrollProgressRef }: MarsSceneProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const texture  = useMemo(() => buildMarsTexture(1024), []);
  useEffect(() => () => texture.dispose(), [texture]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const p = scrollProgressRef.current ?? 0;
    const t = state.clock.getElapsedTime();

    // Rotation: base + scroll boost
    meshRef.current.rotation.y += 0.0016 + p * 0.0018;
    // Gentle wobble on x-axis
    meshRef.current.rotation.x = Math.sin(t * 0.12) * 0.035;

    // Scale: 1.0 → 1.14 during first 30% scroll, then hold
    const scaleFactor = 1 + Math.min(p / 0.3, 1) * 0.14;
    meshRef.current.scale.setScalar(
      THREE.MathUtils.lerp(meshRef.current.scale.x, scaleFactor, 0.055)
    );

    // Y drift: planet lifts as name emerges (30% → 70%)
    const yTarget = p > 0.3 ? -((p - 0.3) / 0.4) * 1.9 : 0;
    meshRef.current.position.y = THREE.MathUtils.lerp(
      meshRef.current.position.y, yTarget, 0.048
    );
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[1.65, 80, 80]} />
      <meshStandardMaterial
        map={texture}
        roughness={0.87}
        metalness={0.04}
      />
    </mesh>
  );
}