import React from 'react';

export default function CurlingGuideSvg({ progress }) {
  // Subtle curling SVG arc paths that mirror the 3D spline and fade out on 4x3 settle
  const fadeOut = 1 - Math.max(0, Math.min(1, (progress - 0.66) / 0.16));
  const dashOffset1 = Math.max(0, 1600 * (1 - Math.min(1, progress * 1.5)));
  const dashOffset2 = Math.max(
    0,
    1100 * (1 - Math.min(1, Math.max(0, progress - 0.12) * 1.6))
  );

  return (
    <svg
      className="curling-svg-layer"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      style={{ opacity: fadeOut }}
    >
      {/* Complete sweeping helical S-curl matching the 3D spline */}
      <path
        d="M 1540 840 C 1220 740, 960 540, 720 460 C 460 370, 180 290, 190 170 C 200 70, 440 40, 680 30"
        stroke="rgba(28, 35, 41, 0.2)"
        strokeWidth="1.5"
        strokeDasharray="1600"
        strokeDashoffset={dashOffset1}
      />

      {/* Secondary harmonic curl in crimson ink */}
      <path
        d="M 1380 770 C 1060 610, 840 530, 620 440 C 410 355, 250 280, 310 170"
        stroke="rgba(205, 33, 39, 0.28)"
        strokeWidth="1.25"
        strokeDasharray="1100"
        strokeDashoffset={dashOffset2}
      />

      <circle
        cx="720"
        cy="450"
        r="3.5"
        fill="#cd2127"
        opacity={progress > 0.25 && progress < 0.68 ? 0.78 : 0}
      />
    </svg>
  );
}
