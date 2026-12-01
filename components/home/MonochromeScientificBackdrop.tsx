'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Renders an understated, pure-grayscale background composed of:
 * 1. A perspective 3D flowing particle mesh on <canvas>
 * 2. Architectural vector DNA double-helix strands fading cleanly at edges
 */
export default function MonochromeScientificBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let mouseX = 0;
    let mouseY = 0;

    const handleResize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 18;
      mouseY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 14;
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    const cols = 22;
    const rows = 14;

    const renderFrame = (timeMs: number) => {
      const t = timeMs * 0.00055;
      ctx.clearRect(0, 0, width, height);

      const projected: { x: number; y: number; depth: number }[][] = [];
      const fov = 560;
      const spacingX = 76;
      const spacingZ = 66;

      for (let r = 0; r < rows; r++) {
        const rowPts: { x: number; y: number; depth: number }[] = [];
        for (let c = 0; c < cols; c++) {
          const worldX = (c - cols / 2) * spacingX + mouseX * 1.4;
          const worldZ = r * spacingZ + 120;
          const wave =
            Math.sin(c * 0.42 + t * 1.35) * 26 +
            Math.cos(r * 0.48 + t * 1.05) * 22 +
            Math.sin((c + r) * 0.25 - t * 0.8) * 14;
          const worldY = 175 + wave + mouseY * 0.9;

          const scale = fov / (fov + worldZ);
          const screenX = width * 0.56 + worldX * scale;
          const screenY = height * 0.36 + worldY * scale;

          rowPts.push({ x: screenX, y: screenY, depth: scale });
        }
        projected.push(rowPts);
      }

      // Draw ultra-fine grayscale mesh edges
      ctx.lineWidth = 0.65;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = projected[r][c];
          const alpha = Math.max(0.03, Math.min(0.18, p.depth * 0.26));

          if (c < cols - 1) {
            const pRight = projected[r][c + 1];
            ctx.strokeStyle = `rgba(82, 82, 82, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(pRight.x, pRight.y);
            ctx.stroke();
          }
          if (r < rows - 1) {
            const pDown = projected[r + 1][c];
            ctx.strokeStyle = `rgba(115, 115, 115, ${(alpha * 0.85).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(pDown.x, pDown.y);
            ctx.stroke();
          }
        }
      }

      // Draw crisp monochrome nodes
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = projected[r][c];
          const radius = Math.max(0.7, p.depth * 1.85);
          const alpha = Math.max(0.08, Math.min(0.36, p.depth * 0.46));
          ctx.fillStyle = `rgba(23, 23, 23, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReducedMotion) {
        animId = window.requestAnimationFrame(renderFrame);
      }
    };

    if (prefersReducedMotion) {
      renderFrame(0);
    } else {
      animId = window.requestAnimationFrame(renderFrame);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, []);

  // Precompute subtle grayscale DNA helix rungs
  const helixSteps = Array.from({ length: 22 }, (_, i) => {
    const y = 36 + i * 28;
    const phase = i * 0.45;
    const x1 = 150 + Math.sin(phase) * 72;
    const x2 = 150 - Math.sin(phase) * 72;
    const depthOpacity = 0.25 + ((Math.cos(phase) + 1) / 2) * 0.55;
    return { y, x1, x2, depthOpacity, i };
  });

  const strand1Path = helixSteps
    .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${s.x1.toFixed(1)} ${s.y}`)
    .join(' ');
  const strand2Path = helixSteps
    .map((s, idx) => `${idx === 0 ? 'M' : 'L'} ${s.x2.toFixed(1)} ${s.y}`)
    .join(' ');

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Subtle architectural coordinate micro-grid */}
      <div
        className="absolute inset-0 opacity-65"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(10,10,10,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(10,10,10,0.03) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Flowing 3D Monochrome Particle Mesh */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full opacity-80"
      />

      {/* Subtle Grayscale DNA Double Helix */}
      <svg
        viewBox="0 0 300 680"
        fill="none"
        className="animate-rm-helix hidden md:block absolute -right-12 lg:right-4 -top-10 w-[290px] lg:w-[340px] h-[660px] opacity-35"
      >
        <defs>
          <linearGradient id="rm-helix-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="18%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="82%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <mask id="rm-helix-mask">
            <rect width="300" height="680" fill="url(#rm-helix-fade)" />
          </mask>
        </defs>

        <g mask="url(#rm-helix-mask)">
          {helixSteps.map((s) => (
            <g key={s.i} opacity={s.depthOpacity}>
              <line
                x1={s.x1}
                y1={s.y}
                x2={s.x2}
                y2={s.y}
                stroke="#737373"
                strokeWidth="1"
                strokeDasharray={s.i % 2 === 0 ? undefined : '2 3'}
              />
              <circle cx={s.x1} cy={s.y} r="2.6" fill="#262626" />
              <circle cx={s.x2} cy={s.y} r="2.6" fill="#737373" />
            </g>
          ))}
          <path d={strand1Path} stroke="#404040" strokeWidth="1.4" fill="none" />
          <path d={strand2Path} stroke="#A3A3A3" strokeWidth="1.2" fill="none" />
        </g>
      </svg>

      {/* Top/Bottom soft monochrome vignette fade into surface */}
      <div
        className="absolute inset-x-0 bottom-0 h-28"
        style={{
          background: 'linear-gradient(to bottom, rgba(250,250,250,0), rgba(250,250,250,0.95))',
        }}
      />
    </div>
  );
}
