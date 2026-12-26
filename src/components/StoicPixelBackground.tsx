"use client";

import { useEffect, useRef } from "react";

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

interface Star {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export default function StoicPixelBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const PIXEL_SCALE = 3;
    let width = 0;
    let height = 0;
    let animId = 0;
    let isDark = document.documentElement.classList.contains("dark");

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let targetMouseX = 0;
    let targetMouseY = 0;
    let mouseX = 0;
    let mouseY = 0;
    let scrollY = window.scrollY;

    const stars: Star[] = Array.from({ length: 36 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00025,
      vy: -0.00015 - Math.random() * 0.00025,
      life: Math.random() * 400,
      maxLife: 300 + Math.random() * 300,
    }));

    const resize = () => {
      width = Math.max(160, Math.floor(window.innerWidth / PIXEL_SCALE));
      height = Math.max(120, Math.floor(window.innerHeight / PIXEL_SCALE));
      canvas.width = width;
      canvas.height = height;
    };

    resize();
    window.addEventListener("resize", resize);

    const onMouseMove = (e: MouseEvent) => {
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onScroll = () => {
      scrollY = window.scrollY;
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    const themeObserver = new MutationObserver(() => {
      isDark = document.documentElement.classList.contains("dark");
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const project3D = (
      x: number,
      y: number,
      z: number,
      cx: number,
      cy: number,
      fov: number
    ) => {
      const scale = fov / (fov + z);
      return {
        px: cx + x * scale,
        py: cy + y * scale,
        z,
      };
    };

    const rotateXYZ = (
      x: number,
      y: number,
      z: number,
      rx: number,
      ry: number,
      rz: number
    ) => {
      // Rotate X
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y1 = y * cosX - z * sinX;
      const z1 = y * sinX + z * cosX;

      // Rotate Y
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x2 = x * cosY + z1 * sinY;
      const z2 = -x * sinY + z1 * cosY;

      // Rotate Z
      const cosZ = Math.cos(rz);
      const sinZ = Math.sin(rz);
      const x3 = x2 * cosZ - y1 * sinZ;
      const y3 = x2 * sinZ + y1 * cosZ;

      return { x: x3, y: y3, z: z2 };
    };

    const render = (time: number) => {
      const t = prefersReducedMotion ? 0 : time * 0.00045;

      mouseX += (targetMouseX - mouseX) * 0.04;
      mouseY += (targetMouseY - mouseY) * 0.04;

      const buf = new Float32Array(width * height);
      const cx = width * 0.5 + mouseX * 8;
      const cy = height * 0.5 + mouseY * 6;
      const baseRadius = Math.min(width, height) * 0.34;
      const fov = baseRadius * 3.2;
      const scrollTilt = scrollY * 0.00035;

      const plot = (px: number, py: number, intensity: number) => {
        const ix = Math.round(px);
        const iy = Math.round(py);
        if (ix < 0 || ix >= width || iy < 0 || iy >= height) return;
        const idx = iy * width + ix;
        if (intensity > buf[idx]) {
          buf[idx] = Math.min(1, intensity);
        }
      };

      // 1. Central Stoic Core (dithered sphere)
      const coreRadius = baseRadius * 0.22;
      const coreR2 = coreRadius * coreRadius;
      const minCoreX = Math.max(0, Math.floor(cx - coreRadius));
      const maxCoreX = Math.min(width - 1, Math.ceil(cx + coreRadius));
      const minCoreY = Math.max(0, Math.floor(cy - coreRadius));
      const maxCoreY = Math.min(height - 1, Math.ceil(cy + coreRadius));

      const pulse = 0.88 + Math.sin(t * 2.5) * 0.12;
      for (let py = minCoreY; py <= maxCoreY; py++) {
        for (let px = minCoreX; px <= maxCoreX; px++) {
          const dx = px - cx;
          const dy = py - cy;
          const d2 = dx * dx + dy * dy;
          if (d2 <= coreR2) {
            const nz = Math.sqrt(coreR2 - d2) / coreRadius;
            // Top-left directional light
            const light = Math.max(
              0.08,
              (-dx * 0.45 - dy * 0.55 + nz * coreRadius * 0.7) / coreRadius
            );
            plot(px, py, light * 0.85 * pulse);
          }
        }
      }

      // 2. Three interlocking Armillary Rings
      const rings = [
        {
          r: baseRadius * 0.62,
          rx: 0.9 + t * 0.6 + scrollTilt,
          ry: t * 0.9 + mouseX * 0.25,
          rz: 0.4 - t * 0.3,
          steps: 220,
          ticks: 12,
        },
        {
          r: baseRadius * 0.84,
          rx: -0.55 - t * 0.45 + mouseY * 0.2,
          ry: 1.1 - t * 0.7 + scrollTilt * 0.8,
          rz: -0.3 + t * 0.4,
          steps: 280,
          ticks: 16,
        },
        {
          r: baseRadius * 1.04,
          rx: 0.25 + t * 0.3 + scrollTilt * 0.5,
          ry: -0.6 + t * 0.5 - mouseX * 0.15,
          rz: 0.85 - t * 0.25,
          steps: 340,
          ticks: 24,
        },
      ];

      for (const ring of rings) {
        for (let i = 0; i < ring.steps; i++) {
          const angle = (i / ring.steps) * Math.PI * 2;
          const x = Math.cos(angle) * ring.r;
          const y = Math.sin(angle) * ring.r;
          const p = rotateXYZ(x, y, 0, ring.rx, ring.ry, ring.rz);
          const proj = project3D(p.x, p.y, p.z, cx, cy, fov);

          // Depth-based intensity: closer = brighter
          const depthFactor = Math.max(
            0.25,
            Math.min(1, 0.72 - p.z / (baseRadius * 2.2))
          );
          plot(proj.px, proj.py, depthFactor);
          plot(proj.px + 1, proj.py, depthFactor * 0.7);
          plot(proj.px, proj.py + 1, depthFactor * 0.7);

          // Degree tick marks
          if (i % Math.floor(ring.steps / ring.ticks) === 0) {
            const tx = Math.cos(angle) * (ring.r * 1.05);
            const ty = Math.sin(angle) * (ring.r * 1.05);
            const tp = rotateXYZ(tx, ty, 0, ring.rx, ring.ry, ring.rz);
            const tProj = project3D(tp.x, tp.y, tp.z, cx, cy, fov);
            plot(tProj.px, tProj.py, depthFactor * 0.9);
          }
        }
      }

      // 3. Drifting Pixel Starlight
      for (const s of stars) {
        if (!prefersReducedMotion) {
          s.x += s.vx;
          s.y += s.vy;
          s.life += 1;
          if (s.life > s.maxLife || s.y < 0 || s.x < 0 || s.x > 1) {
            s.x = Math.random();
            s.y = 0.95 + Math.random() * 0.05;
            s.life = 0;
          }
        }
        const fade = Math.sin((s.life / s.maxLife) * Math.PI);
        plot(s.x * width, s.y * height, fade * 0.65);
      }

      // 4. Bayer 4x4 Dithered Pixel Output
      const img = ctx.createImageData(width, height);
      const data = img.data;
      const r = isDark ? 240 : 26;
      const g = isDark ? 240 : 28;
      const b = isDark ? 242 : 28;
      const maxAlpha = isDark ? 64 : 52; // Clear stoic presence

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
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("scroll", onScroll);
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
