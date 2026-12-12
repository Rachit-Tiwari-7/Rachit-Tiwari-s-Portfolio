import portrait from '../assets/IRL-bg.webp';
import comic from '../assets/comic.webp';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import DotMatrixBackground from './DotMatrixBackground';

gsap.registerPlugin(ScrollTrigger);

const CANVAS_W = 720;
const CANVAS_H = 860;

function drawPortraitFrame(ctx, img, w, h) {
  const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight) * 0.98;
  const drawW = img.naturalWidth * scale;
  const drawH = img.naturalHeight * scale;
  const drawX = (w - drawW) * 0.5;
  const drawY = h - drawH;
  ctx.drawImage(img, drawX, drawY, drawW, drawH);
}

/**
 * Draws the IRL portrait uncropped onto an offscreen canvas,
 * then renders a crisp ink-on-paper halftone dot-matrix portrait.
 */
function renderDotMatrixPortrait(canvas, img) {
  if (!canvas || !img) return;
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');

  const off = document.createElement('canvas');
  off.width = CANVAS_W;
  off.height = CANVAS_H;
  const octx = off.getContext('2d');
  octx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawPortraitFrame(octx, img, CANVAS_W, CANVAS_H);

  const pixels = octx.getImageData(0, 0, CANVAS_W, CANVAS_H).data;

  // Keep canvas transparent so warm paper & ink dot-grid shine through
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  const cell = 7;
  for (let y = cell * 0.5; y < CANVAS_H; y += cell) {
    for (let x = cell * 0.5; x < CANVAS_W; x += cell) {
      const px = Math.floor(x);
      const py = Math.floor(y);
      const idx = (py * CANVAS_W + px) * 4;
      const r = pixels[idx];
      const g = pixels[idx + 1];
      const b = pixels[idx + 2];
      const a = pixels[idx + 3];

      if (a < 24) continue;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      // Ink-on-paper halftone: darker tones get larger, richer ink dots; highlights stay airy
      const inkDensity = Math.min(1, Math.max(0.18, 1.05 - lum * 0.78));
      const radius = cell * 0.44 * (0.3 + 0.7 * inkDensity);

      // Rich print ink blend: preserve warm skin/jacket hues while anchoring darks in deep charcoal ink
      const cr = Math.max(20, Math.round(r * 0.76 + 18));
      const cg = Math.max(22, Math.round(g * 0.72 + 16));
      const cb = Math.max(24, Math.round(b * 0.68 + 18));

      ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${0.42 + inkDensity * 0.54})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function renderCutoutCanvas(canvas, img) {
  if (!canvas || !img) return;
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawPortraitFrame(ctx, img, CANVAS_W, CANVAS_H);
}

export default function DotMatrixHero() {
  const sectionRef = useRef(null);
  const dotCanvasRef = useRef(null);
  const irlCanvasRef = useRef(null);
  const comicCanvasRef = useRef(null);
  const trackRef = useRef(null);
  const scrollProgressRef = useRef(0);

  // reveal: 0.0 = 100% Dot Matrix, 0.5 = 100% IRL Photo, 1.0 = 100% Comic Photo
  const [reveal, setReveal] = useState(0);
  const isDraggingRef = useRef(false);
  const manualLockRef = useRef(false);

  // Load transparent WebP cutouts and render all 3 layers with identical canvas framing
  useEffect(() => {
    const irlImg = new Image();
    irlImg.fetchPriority = 'high';
    irlImg.onload = () => {
      renderDotMatrixPortrait(dotCanvasRef.current, irlImg);
      renderCutoutCanvas(irlCanvasRef.current, irlImg);
    };

    const comicImg = new Image();
    comicImg.fetchPriority = 'low';
    comicImg.onload = () => {
      renderCutoutCanvas(comicCanvasRef.current, comicImg);
    };
    irlImg.src = portrait;
    comicImg.src = comic;
    return () => { irlImg.onload = comicImg.onload = null; };
  }, []);

  // Scroll-driven triple transition (Dot Matrix -> IRL -> Comic)
  useEffect(() => {
    const st = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        scrollProgressRef.current = self.progress;
        if (isDraggingRef.current) return;
        // Release manual drag lock once user scrolls meaningfully
        manualLockRef.current = false;
        const mapped = Math.max(0, Math.min(1, self.progress / 0.88));
        setReveal(mapped);
      },
    });

    return () => {
      st.kill();
    };
  }, []);

  const updateFromPointer = useCallback((clientX) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    setReveal(ratio);
  }, []);

  const handlePointerDown = (e) => {
    isDraggingRef.current = true;
    manualLockRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX);
  };

  const handlePointerMove = (e) => {
    if (!isDraggingRef.current) return;
    updateFromPointer(e.clientX);
  };

  const handlePointerUp = (e) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      setReveal((prev) => Math.min(1, prev + 0.05));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      setReveal((prev) => Math.max(0, prev - 0.05));
    }
  };

  // Compute layer wipe percentages:
  // 0.0 -> 0.5: IRL wipes in from left (0% -> 100%) over Dot Matrix
  // 0.5 -> 1.0: Comic wipes in from left (0% -> 100%) over IRL
  const irlWipe = Math.max(0, Math.min(100, (reveal / 0.5) * 100));
  const comicWipe = Math.max(0, Math.min(100, ((reveal - 0.5) / 0.5) * 100));

  const activeDividerPct = reveal <= 0.5 ? irlWipe : comicWipe;
  const showDivider = reveal > 0.01 && reveal < 0.99 && Math.abs(reveal - 0.5) > 0.015;

  return (
    <section ref={sectionRef} className="dot-hero-section" id="profile">
      <div className="dot-hero-sticky">
        {/* Inline SVG Filter: Comic-Book Dark Ink Outline + Offset Drop Shadow for Transparent Portrait */}
        <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
          <defs>
            <filter id="comic-ink-outline" x="-8%" y="-8%" width="120%" height="120%">
              <feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="DILATED" />
              <feFlood floodColor="#161311" floodOpacity="1" result="INK" />
              <feComposite in="INK" in2="DILATED" operator="in" result="OUTLINE" />
              <feOffset in="OUTLINE" dx="6" dy="6" result="SHADOW_RAW" />
              <feFlood floodColor="#161311" floodOpacity="0.88" result="SHADOW_INK" />
              <feComposite in="SHADOW_INK" in2="SHADOW_RAW" operator="in" result="HARD_SHADOW" />
              <feMerge>
                <feMergeNode in="HARD_SHADOW" />
                <feMergeNode in="OUTLINE" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
        </svg>

        <DotMatrixBackground dotRgb="22, 19, 17" />

        {/* Subtle paper-craft corner tape & stamp accents */}
        <div className="paper-hero-stamp" aria-hidden="true">
          <span className="paper-stamp-washi" />
          <span className="paper-stamp-ring">ISSUE · 2026</span>
          <span className="paper-stamp-sub">PORTFOLIO SPECIMEN</span>
        </div>

        {/* Subtle hand-drawn paper horizon sketch behind zipper */}
        <svg
          className="paper-hero-sketch"
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,96 Q180,58 340,86 T690,72 T1060,92 T1440,64"
            fill="none"
            stroke="rgba(28, 35, 41, 0.14)"
            strokeWidth="1.5"
            strokeDasharray="6 5"
          />
          <path
            d="M0,108 Q260,84 520,102 T980,88 T1440,98"
            fill="none"
            stroke="rgba(205, 33, 39, 0.16)"
            strokeWidth="1.2"
          />
        </svg>

        <div className="dot-hero-layout">
          {/* Left: Paper-Craft Profile Copy */}
          <div className="dot-hero-copy">
            <div className="paper-eyebrow">
              <span>creative developer &amp; AI systems</span>
            </div>

            <h1 className="dot-hero-name">
              RACHIT
              <br />
              <span className="paper-name-underline">
                TIWARI
                <svg viewBox="0 0 280 18" preserveAspectRatio="none" aria-hidden="true">
                  <path
                    d="M4,12 Q85,3 165,11 T276,7"
                    fill="none"
                    stroke="#cd2127"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            {/* Taped Ruled Index Note */}
            <div className="paper-bio-note">
              <span className="paper-bio-tape" aria-hidden="true" />
              <p className="dot-hero-bio">
                Building interactive web experiences, agentic AI workflows, and
                tactile interfaces where engineering meets craft.
              </p>
              <div className="paper-skill-stickers" aria-hidden="true">
                <span className="paper-sticker paper-sticker--lime">AI AGENTS</span>
                <span className="paper-sticker paper-sticker--sky">WEBGL · 3D</span>
                <span className="paper-sticker paper-sticker--rose">FULL STACK</span>
              </div>
            </div>

            <div className="paper-hero-actions">
              <a href="#work" className="paper-cta-primary">
                See what I&apos;ve built <span aria-hidden="true">→</span>
              </a>
              <a href="#stack" className="paper-cta-secondary">
                Tech stack <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          {/* Right: Free-Form Transparent Triple-Reveal Portrait + Ruler Drag Bar */}
          <div className="dot-hero-stage">
            <div className="dot-circle-frame">
              <div className="dot-portrait-ink-wrap">
                {/* Layer 1: Transparent Dot Matrix Canvas (clipped to complement of IRL wipe) */}
                <canvas
                  ref={dotCanvasRef}
                  className="dot-circle-layer dot-circle-canvas"
                  style={{ clipPath: `inset(0 0 0 ${irlWipe}%)` }}
                  aria-label="Dot matrix portrait"
                />

                {/* Layer 2: Transparent IRL Photo Canvas */}
                <canvas
                  ref={irlCanvasRef}
                  className="dot-circle-layer dot-circle-canvas dot-circle-wipe"
                  style={{ clipPath: `inset(0 ${100 - irlWipe}% 0 ${comicWipe}%)` }}
                  aria-label="Rachit Tiwari IRL portrait"
                />

                {/* Layer 3: Transparent Comic Photo Canvas */}
                <canvas
                  ref={comicCanvasRef}
                  className="dot-circle-layer dot-circle-canvas dot-circle-wipe"
                  style={{ clipPath: `inset(0 ${100 - comicWipe}% 0 0)` }}
                  aria-label="Rachit Tiwari comic portrait"
                />
              </div>

              {/* Crisp vertical split line */}
              {showDivider && (
                <div
                  className="dot-circle-divider"
                  style={{ left: `${activeDividerPct}%` }}
                  aria-hidden="true"
                >
                  <span className="dot-circle-divider-node" />
                </div>
              )}
            </div>

            {/* Clean Ruler-Styled Interactive Drag Bar Below Portrait */}
            <div className="dot-drag-wrap">
              <div
                ref={trackRef}
                className="dot-drag-track"
                role="slider"
                tabIndex={0}
                aria-label="Reveal portrait transition from dot matrix to IRL to comic"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(reveal * 100)}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onKeyDown={handleKeyDown}
              >
                <div className="paper-ruler-ticks" aria-hidden="true" />
                <div
                  className="dot-drag-fill"
                  style={{ width: `${reveal * 100}%` }}
                />
                <div
                  className="dot-drag-thumb"
                  style={{ left: `${reveal * 100}%` }}
                >
                  <span className="dot-drag-thumb-core" />
                </div>
              </div>
              <div className="paper-drag-handnote" aria-hidden="true">
                <svg width="26" height="16" viewBox="0 0 26 16" fill="none">
                  <path
                    d="M2,13 Q10,2 22,5 M18,2 L23,5 L19,9"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>drag ruler to peel layers · or scroll ↓</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tactile checkered zipper transition into Selected Work */}
      <div className="paper-zipper-divider" aria-hidden="true">
        <div className="paper-zipper-teeth" />
        <div className="paper-zipper-pull">
          <span className="paper-zipper-hole" />
        </div>
      </div>
    </section>
  );
}
