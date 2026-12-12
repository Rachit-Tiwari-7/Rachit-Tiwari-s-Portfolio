import React, { useEffect, useRef } from 'react';
import { createNoise3D } from 'simplex-noise';

export default function DotMatrixBackground({ dotRgb = '255, 255, 255' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const noise3D = createNoise3D();

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const pointer = { x: -9999, y: -9999 };
    const spacing = 28;
    const influenceRadius = 165;

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handleMove);

    let rafId = 0;
    const startTime = performance.now();

    const render = (now) => {
      rafId = requestAnimationFrame(render);
      const t = (now - startTime) * 0.00035;
      ctx.clearRect(0, 0, width, height);

      for (let x = spacing * 0.5; x < width; x += spacing) {
        for (let y = spacing * 0.5; y < height; y += spacing) {
          const n = noise3D(x * 0.0032, y * 0.0032, t);
          const wave = (n + 1) * 0.5; // 0..1

          const dx = pointer.x - x;
          const dy = pointer.y - y;
          const dist = Math.hypot(dx, dy);

          let radius = 0.85 + wave * 0.7;
          let alpha = 0.08 + wave * 0.1;

          if (dist < influenceRadius) {
            const factor = 1 - dist / influenceRadius;
            radius += factor * 2.6;
            alpha += factor * 0.68;
          }

          ctx.fillStyle = `rgba(${dotRgb}, ${Math.min(0.95, alpha).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handleMove);
    };
  }, []);

  return <canvas ref={canvasRef} className="dot-matrix-canvas" />;
}
