"use client";

import { useEffect, useRef } from "react";

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

interface Segment {
  x: number;
  y: number;
}

interface Koi {
  x: number;
  y: number;
  angle: number;
  baseSpeed: number;
  speed: number;
  turnSpeed: number;
  phase: number;
  scale: number;
  targetAngle: number;
  retargetTimer: number;
  spine: Segment[];
  segLen: number;
  // Deterministic Kohaku/Sanke spot pattern per segment
  spots: number[];
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  maxR: number;
  alpha: number;
}

const SPINE_COUNT = 20;

function createKoi(
  x: number,
  y: number,
  angle: number,
  baseSpeed: number,
  scale: number,
  phase: number,
  spots: number[]
): Koi {
  const segLen = 3.2 * scale;
  const spine: Segment[] = Array.from({ length: SPINE_COUNT }, (_, i) => ({
    x: x - Math.cos(angle) * i * segLen,
    y: y - Math.sin(angle) * i * segLen,
  }));

  return {
    x,
    y,
    angle,
    baseSpeed,
    speed: baseSpeed,
    turnSpeed: 0.014,
    phase,
    scale,
    targetAngle: angle,
    retargetTimer: 120,
    spine,
    segLen,
    spots,
  };
}

export default function StoicPixelBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const PIXEL_SCALE = 2;
    let width = 0;
    let height = 0;
    let animId = 0;
    let isDark = document.documentElement.classList.contains("dark");

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const resize = () => {
      width = Math.max(240, Math.floor(window.innerWidth / PIXEL_SCALE));
      height = Math.max(180, Math.floor(window.innerHeight / PIXEL_SCALE));
      canvas.width = width;
      canvas.height = height;
    };

    resize();
    window.addEventListener("resize", resize);

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const kois: Koi[] = [
      createKoi(
        width * 0.35,
        height * 0.45,
        0.4,
        0.52,
        1.05,
        0,
        [1, 1, 0.9, 0.5, 0.5, 0.95, 1, 0.95, 0.5, 0.5, 0.85, 0.9, 0.5, 0.5, 0.8, 0.5, 0.5, 0.5, 0.5, 0.5]
      ),
      createKoi(
        width * 0.68,
        height * 0.65,
        -2.4,
        0.42,
        0.82,
        Math.PI,
        [0.9, 1, 0.5, 0.5, 0.95, 1, 0.5, 0.5, 0.5, 0.9, 0.95, 0.5, 0.5, 0.85, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]
      ),
    ];

    const ripples: Ripple[] = [];
    let frameCount = 0;

    let pointerX: number | null = null;
    let pointerY: number | null = null;
    let pointerActiveUntil = 0;

    const onClick = (e: MouseEvent) => {
      const cx = e.clientX / PIXEL_SCALE;
      const cy = e.clientY / PIXEL_SCALE;
      pointerX = cx;
      pointerY = cy;
      pointerActiveUntil = performance.now() + 4500;
      ripples.push({
        x: cx,
        y: cy,
        r: 3,
        maxR: 42,
        alpha: 0.78,
      });
    };

    window.addEventListener("click", onClick, { passive: true });

    const render = () => {
      frameCount++;
      const buf = new Float32Array(width * height);

      const plot = (px: number, py: number, intensity: number) => {
        const ix = Math.round(px);
        const iy = Math.round(py);
        if (ix < 0 || ix >= width || iy < 0 || iy >= height) return;
        const idx = iy * width + ix;
        if (intensity > buf[idx]) {
          buf[idx] = Math.min(1, intensity);
        }
      };

      const drawDisc = (
        cx: number,
        cy: number,
        radius: number,
        intensity: number
      ) => {
        const r2 = radius * radius;
        const minX = Math.floor(cx - radius);
        const maxX = Math.ceil(cx + radius);
        const minY = Math.floor(cy - radius);
        const maxY = Math.ceil(cy + radius);
        for (let py = minY; py <= maxY; py++) {
          for (let px = minX; px <= maxX; px++) {
            const dx = px - cx;
            const dy = py - cy;
            const d2 = dx * dx + dy * dy;
            if (d2 <= r2) {
              const distNorm = Math.sqrt(d2) / (radius + 0.001);
              // 3-tone stepped shading for 3D volume
              const shade =
                distNorm < 0.45 ? 1.0 : distNorm < 0.78 ? 0.72 : 0.45;
              plot(px, py, intensity * shade);
            }
          }
        }
      };

      const now = performance.now();

      for (const koi of kois) {
        if (!prefersReducedMotion) {
          koi.retargetTimer--;

          const margin = 50;
          let isAttracted = false;

          if (
            koi.x < margin ||
            koi.x > width - margin ||
            koi.y < margin ||
            koi.y > height - margin
          ) {
            const toCenter = Math.atan2(
              height * 0.5 - koi.y,
              width * 0.5 - koi.x
            );
            koi.targetAngle = toCenter + (Math.random() - 0.5) * 0.4;
            koi.retargetTimer = 90;
          } else if (
            pointerX !== null &&
            pointerY !== null &&
            now < pointerActiveUntil
          ) {
            const dx = pointerX - koi.x;
            const dy = pointerY - koi.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 18 && dist < 240) {
              koi.targetAngle = Math.atan2(dy, dx);
              isAttracted = true;
            } else if (dist <= 18) {
              koi.targetAngle = Math.atan2(dy, dx) + 1.25;
            }
          } else if (koi.retargetTimer <= 0) {
            koi.targetAngle = koi.angle + (Math.random() - 0.5) * 1.3;
            koi.retargetTimer = 110 + Math.floor(Math.random() * 150);
          }

          let diff = koi.targetAngle - koi.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;

          const turnAmount = Math.abs(diff);
          koi.angle += diff * koi.turnSpeed;

          // Speed-responsive propulsion
          const targetSpeed = isAttracted
            ? koi.baseSpeed * 1.45
            : koi.baseSpeed * (1 + Math.min(0.35, turnAmount * 0.25));
          koi.speed += (targetSpeed - koi.speed) * 0.05;
          koi.phase += 0.075 + (koi.speed - koi.baseSpeed) * 0.14;

          koi.x += Math.cos(koi.angle) * koi.speed;
          koi.y += Math.sin(koi.angle) * koi.speed;

          // Update Verlet / follow-the-leader spine
          koi.spine[0].x = koi.x;
          koi.spine[0].y = koi.y;

          for (let i = 1; i < SPINE_COUNT; i++) {
            const prev = koi.spine[i - 1];
            const curr = koi.spine[i];
            const t = i / (SPINE_COUNT - 1);

            const dx = curr.x - prev.x;
            const dy = curr.y - prev.y;
            let segAngle = Math.atan2(dy, dx);

            // Subtle lateral swim undulation
            const wave =
              Math.sin(koi.phase - i * 0.36) * (0.015 + t * 0.055);
            segAngle += wave;

            curr.x = prev.x + Math.cos(segAngle) * koi.segLen;
            curr.y = prev.y + Math.sin(segAngle) * koi.segLen;
          }

          if (frameCount % 52 === 0 && Math.random() < 0.65) {
            const tail = koi.spine[SPINE_COUNT - 1];
            ripples.push({
              x: tail.x,
              y: tail.y,
              r: 3,
              maxR: 24 + Math.random() * 14,
              alpha: 0.5,
            });
          }
        }

        // 1. Pond-floor cast shadow (drawn first, offset down-right)
        for (let i = 0; i < SPINE_COUNT; i++) {
          const t = i / (SPINE_COUNT - 1);
          const radius =
            t < 0.22
              ? (4.2 + t * 11) * koi.scale
              : Math.max(1.2, (7.0 * (1 - t) + 0.8) * koi.scale);
          const seg = koi.spine[i];
          drawDisc(seg.x + 8 * koi.scale, seg.y + 10 * koi.scale, radius * 0.9, 0.1);
        }

        // 2. Draw Koi body & fins
        for (let i = 0; i < SPINE_COUNT; i++) {
          const t = i / (SPINE_COUNT - 1);
          const radius =
            t < 0.22
              ? (4.2 + t * 11) * koi.scale
              : Math.max(1.2, (7.0 * (1 - t) + 0.8) * koi.scale);

          const seg = koi.spine[i];
          const prev = i > 0 ? koi.spine[i - 1] : seg;
          const segAngle =
            i > 0 ? Math.atan2(prev.y - seg.y, prev.x - seg.x) : koi.angle;

          drawDisc(seg.x, seg.y, radius, koi.spots[i]);

          // Pectoral fins at segment 4
          if (i === 4) {
            const finSpread = 1.05 + Math.sin(koi.phase * 0.85) * 0.18;
            for (const side of [-1, 1]) {
              const finAngle = segAngle + Math.PI + side * finSpread;
              for (let f = 1; f <= 8; f++) {
                const fx = seg.x + Math.cos(finAngle) * f * 1.5 * koi.scale;
                const fy = seg.y + Math.sin(finAngle) * f * 1.5 * koi.scale;
                drawDisc(fx, fy, (2.8 - f * 0.26) * koi.scale, 0.52);
              }
            }
          }

          // Flowing tail fin at the last segment
          if (i === SPINE_COUNT - 1) {
            const tailWave = Math.sin(koi.phase - i * 0.36) * 0.32;
            for (const side of [-1, 1]) {
              const tailAngle = segAngle + Math.PI + side * 0.42 + tailWave;
              for (let f = 1; f <= 10; f++) {
                const tx = seg.x + Math.cos(tailAngle) * f * 1.6 * koi.scale;
                const ty = seg.y + Math.sin(tailAngle) * f * 1.6 * koi.scale;
                drawDisc(tx, ty, (2.4 - f * 0.16) * koi.scale, 0.58);
              }
            }
          }
        }
      }

      // Update & draw water ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        if (!prefersReducedMotion) {
          rp.r += 0.24;
          rp.alpha *= 0.985;
        }
        if (rp.r >= rp.maxR || rp.alpha < 0.05) {
          ripples.splice(i, 1);
          continue;
        }
        const steps = Math.floor(rp.r * 5);
        for (let s = 0; s < steps; s++) {
          const a = (s / steps) * Math.PI * 2;
          plot(rp.x + Math.cos(a) * rp.r, rp.y + Math.sin(a) * rp.r, rp.alpha);
        }
      }

      // Bayer 4x4 Dithered Pixel Output
      const img = ctx.createImageData(width, height);
      const data = img.data;
      const r = isDark ? 240 : 26;
      const g = isDark ? 240 : 28;
      const b = isDark ? 242 : 28;
      const maxAlpha = isDark ? 58 : 48;

      for (let y = 0; y < height; y++) {
        const bayerRow = BAYER_4X4[y & 3];
        for (let x = 0; x < width; x++) {
          const val = buf[y * width + x];
          if (val <= 0.02) continue;
          const threshold = (bayerRow[x & 3] + 0.5) / 16;
          if (val > threshold) {
            const idx = (y * width + x) * 4;
            data[idx] = r;
            data[idx + 1] = g;
            data[idx + 2] = b;
            data[idx + 3] = maxAlpha;
          }
        }
      }

      ctx.putImageData(img, 0, 0);

      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(render);
      }
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("click", onClick);
      themeObserver.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
      style={{ imageRendering: "pixelated" }}
    />
  );
}
