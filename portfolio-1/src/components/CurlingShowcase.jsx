import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useNearby } from '../utils/performance';
const CurvedRibbonCanvas = React.lazy(() => import('./CurvedRibbonCanvas'));
import DotMatrixBackground from './DotMatrixBackground';
import CurlingGuideSvg from './CurlingGuideSvg';

gsap.registerPlugin(ScrollTrigger);

/**
 * Self-contained 3D Curling Spline -> 4x3 Grid showcase section (12 cards)
 * with comic-paper dot-matrix background and curling SVG guide paths.
 */
export default function CurlingShowcase() {
  const sectionRef = useRef(null);
  const nearby = useNearby(sectionRef, 1250);
  const progressRef = useRef(0);
  const [progress, setProgress] = useState(0);
  const [selectedPreview, setSelectedPreview] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const closeTimerRef = useRef(null);

  const handleSelectCard = React.useCallback((payload) => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsExpanded(false);
    setSelectedPreview(payload);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsExpanded(true);
      });
    });
  }, []);

  const handleClosePreview = React.useCallback(() => {
    setIsExpanded(false);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setSelectedPreview(null);
      closeTimerRef.current = null;
    }, 320);
  }, []);

  useEffect(() => {
    if (!selectedPreview) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClosePreview();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPreview, handleClosePreview]);

  useEffect(() => () => {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  }, []);

  useEffect(() => {
    const st = ScrollTrigger.create({
      trigger: sectionRef.current,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.55,
      onUpdate: (self) => {
        progressRef.current = self.progress;
        setProgress(self.progress);
      },
    });

    return () => {
      st.kill();
    };
  }, []);

  // Kinetic split of "DESIGN IN" and "MOTION" synced with the 12-card spline
  const rawSplit = Math.max(0, Math.min(1, (progress - 0.04) / 0.44));
  const splitFactor =
    rawSplit < 0.5
      ? 4 * rawSplit * rawSplit * rawSplit
      : 1 - Math.pow(-2 * rawSplit + 2, 3) / 2;
  const textFade = 1 - Math.max(0, Math.min(1, (progress - 0.44) / 0.16));
  const designShift = splitFactor * 30;
  const motionShift = -splitFactor * 30;

  return (
    <>
      <section ref={sectionRef} className="motion-section" id="work">
        <div className="motion-sticky">
          <DotMatrixBackground dotRgb="58, 52, 42" />
          <CurlingGuideSvg progress={progress} />

          <div className="hero-typography" style={{ opacity: textFade }}>
            <div
              className="hero-word"
              style={{ transform: `translate3d(${designShift}vw, 0, 0)` }}
            >
              I LIKE TO
            </div>

            <div className="hero-sub">
              &#123;kinda hate DSA tho&#125;
            </div>

            <div
              className="hero-word"
              style={{ transform: `translate3d(${motionShift}vw, 0, 0)` }}
            >
              <span className="hero-word-build">BUILD</span> STUFF
            </div>
          </div>

          {nearby && <React.Suspense fallback={null}>
          <CurvedRibbonCanvas
            progressRef={progressRef}
            onSelectCard={handleSelectCard}
          />
          </React.Suspense>}

          <div className="corner-cta">
            <a
              href="#stack"
              className="corner-pill"
              onClick={(e) => {
                e.preventDefault();
                document
                  .getElementById('stack')
                  ?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              TECH STACK ↓
            </a>
          </div>
        </div>

        {/* Torn-paper edge transition into Tech Stack */}
        <div className="paper-torn-divider" aria-hidden="true">
          <svg
            viewBox="0 0 1440 54"
            preserveAspectRatio="none"
            className="paper-torn-svg"
          >
            <path
              d="M0,18 L48,34 L96,14 L152,38 L208,16 L264,32 L322,10 L380,36 L438,16 L496,40 L554,14 L612,34 L670,12 L728,38 L786,18 L844,34 L902,10 L960,36 L1018,16 L1076,38 L1134,14 L1192,34 L1250,16 L1308,36 L1366,14 L1440,28 L1440,54 L0,54 Z"
              fill="#161d1a"
            />
          </svg>
        </div>
      </section>

      {selectedPreview && (() => {
        const { card, originRect } = selectedPreview;
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
        const targetW = Math.min(880, vw * 0.9);
        const dx = (originRect?.left ?? vw * 0.5) + (originRect?.width ?? 240) * 0.5 - vw * 0.5;
        const dy = (originRect?.top ?? vh * 0.5) + (originRect?.height ?? 130) * 0.5 - vh * 0.5;
        const originScale = Math.max(0.18, Math.min(0.85, (originRect?.width ?? 240) / targetW));

        return (
          <div
            className={`project-modal-backdrop ${isExpanded ? 'is-open' : ''}`}
            onClick={handleClosePreview}
            role="dialog"
            aria-modal="true"
            aria-label={card.title}
          >
            <div
              className={`project-modal project-modal-photo ${isExpanded ? 'is-open' : ''}`}
              style={{
                '--origin-x': `${dx}px`,
                '--origin-y': `${dy}px`,
                '--origin-scale': originScale,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="project-modal-tape" aria-hidden="true" />
              <div className="project-modal-img-frame" style={{ background: "center / cover url(" + selectedPreview.preview + ")" }}>
                <img
                  src={card.imageUrl}
                  alt={card.title}
                  className="project-modal-img"
                />
              </div>
              <div className="project-modal-footer">
                <div>
                  <div className="project-modal-tag">{card.tag}</div>
                  <h3 className="project-modal-title">{card.title}</h3>
                </div>
                <button
                  type="button"
                  className="corner-pill"
                  onClick={handleClosePreview}
                >
                  Close ✕
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
