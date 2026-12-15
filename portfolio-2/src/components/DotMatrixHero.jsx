import portrait from '../assets/IRL-bg.webp';
import comic from '../assets/comic.webp';
import React, { useEffect, useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';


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

function extractDotSamples(img) {
  const off = document.createElement('canvas');
  off.width = CANVAS_W;
  off.height = CANVAS_H;
  const octx = off.getContext('2d');
  octx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawPortraitFrame(octx, img, CANVAS_W, CANVAS_H);

  const pixels = octx.getImageData(0, 0, CANVAS_W, CANVAS_H).data;
  const dots = [];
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
      const inkDensity = Math.min(1, Math.max(0.18, 1.05 - lum * 0.78));
      const radius = cell * 0.44 * (0.3 + 0.7 * inkDensity);
      const cr = Math.max(20, Math.round(r * 0.76 + 18));
      const cg = Math.max(22, Math.round(g * 0.72 + 16));
      const cb = Math.max(24, Math.round(b * 0.68 + 18));
      dots.push({
        x,
        y,
        radius,
        color: `rgba(${cr}, ${cg}, ${cb}, ${0.42 + inkDensity * 0.54})`,
      });
    }
  }
  return dots;
}

function drawDotsFrame(canvas, dots, pointer) {
  if (!canvas || !dots) return;
  if (canvas.width !== CANVAS_W) canvas.width = CANVAS_W;
  if (canvas.height !== CANVAS_H) canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

  const hasPointer = pointer && pointer.active;
  const px = hasPointer ? pointer.x : -9999;
  const py = hasPointer ? pointer.y : -9999;
  const repulseR = 92;
  const repulseR2 = repulseR * repulseR;

  for (let i = 0; i < dots.length; i++) {
    const d = dots[i];
    let dx = d.x;
    let dy = d.y;
    let rad = d.radius;
    let style = d.color;

    if (hasPointer) {
      const vx = d.x - px;
      const vy = d.y - py;
      const dist2 = vx * vx + vy * vy;
      if (dist2 < repulseR2 && dist2 > 0.01) {
        const dist = Math.sqrt(dist2);
        const force = (1 - dist / repulseR);
        const push = force * 18;
        dx += (vx / dist) * push;
        dy += (vy / dist) * push;
        rad *= 1 + force * 0.35;
        style = force > 0.45 ? 'rgba(56, 232, 225, 0.95)' : 'rgba(255, 209, 102, 0.9)';
      }
    }

    ctx.fillStyle = style;
    ctx.beginPath();
    ctx.arc(dx, dy, rad, 0, Math.PI * 2);
    ctx.fill();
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

export default function DotMatrixHero({ onReady }) {
  const sectionRef = useRef(null);
  const dotCanvasRef = useRef(null);
  const irlCanvasRef = useRef(null);
  const comicCanvasRef = useRef(null);
  const trackRef = useRef(null);
  const scrollProgressRef = useRef(0);

  // reveal: 0.0 = 100% Dot Matrix, 0.5 = 100% IRL Photo, 1.0 = 100% Comic Photo
  const [reveal, setReveal] = useState(1);
  const isDraggingRef = useRef(false);
  const manualLockRef = useRef(false);
  const dotsRef = useRef(null);
  const dotPointerRef = useRef({ active: false, x: 0, y: 0 });
  const dotRafRef = useRef(0);

  // Load transparent WebP cutouts and render all 3 layers with identical canvas framing
  useEffect(() => {
    const irlImg = new Image();
    irlImg.fetchPriority = 'low';
    irlImg.onload = () => {
      dotsRef.current = extractDotSamples(irlImg);
      drawDotsFrame(dotCanvasRef.current, dotsRef.current, dotPointerRef.current);
      renderCutoutCanvas(irlCanvasRef.current, irlImg);
    };

    const comicImg = new Image();
    comicImg.fetchPriority = 'high';
    comicImg.onload = () => {
      renderCutoutCanvas(comicCanvasRef.current, comicImg);
      onReady(true);
    };
    comicImg.onerror = () => onReady(true);
    irlImg.src = portrait;
    comicImg.src = comic;
    return () => { irlImg.onload = comicImg.onload = comicImg.onerror = null; };
  }, [onReady]);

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
        setReveal(1 - mapped);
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
              <feFlood floodColor="#121435" floodOpacity="1" result="INK" />
              <feComposite in="INK" in2="DILATED" operator="in" result="OUTLINE" />
              <feOffset in="OUTLINE" dx="6" dy="6" result="SHADOW_RAW" />
              <feFlood floodColor="#121435" floodOpacity="0.88" result="SHADOW_INK" />
              <feComposite in="SHADOW_INK" in2="SHADOW_RAW" operator="in" result="HARD_SHADOW" />
              <feMerge>
                <feMergeNode in="HARD_SHADOW" />
                <feMergeNode in="OUTLINE" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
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
                    stroke="#FF6B78"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            {/* Taped Ruled Index Note */}
            <div className="paper-bio-note">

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
              <a href="#projects" className="paper-cta-primary">
                See what I&apos;ve built <span aria-hidden="true">→</span>
              </a>
              <a
                href="#stack"
                className="paper-cta-secondary"
                onClick={(e) => {
                  const el = document.getElementById('stack');
                  if (!el) return;
                  e.preventDefault();
                  window.scrollTo({
                    top: el.offsetTop + Math.max(0, el.offsetHeight - window.innerHeight),
                    behavior: 'smooth',
                  });
                }}
              >
                Tech stack <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>

          {/* Right: Free-Form Transparent Triple-Reveal Portrait + Ruler Drag Bar */}
          <div className="dot-hero-stage">
            <div
              className="dot-circle-frame"
              onPointerMove={(e) => {
                if (!dotsRef.current) return;
                const rect = e.currentTarget.getBoundingClientRect();
                dotPointerRef.current = {
                  active: true,
                  x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
                  y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
                };
                if (!dotRafRef.current) {
                  dotRafRef.current = requestAnimationFrame(() => {
                    dotRafRef.current = 0;
                    drawDotsFrame(dotCanvasRef.current, dotsRef.current, dotPointerRef.current);
                  });
                }
              }}
              onPointerLeave={() => {
                dotPointerRef.current.active = false;
                if (dotsRef.current) {
                  drawDotsFrame(dotCanvasRef.current, dotsRef.current, dotPointerRef.current);
                }
              }}
            >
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
                <span>drag to switch styles · or scroll ↓</span>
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
