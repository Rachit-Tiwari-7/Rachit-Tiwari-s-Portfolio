import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { saveData, useNearby } from '../utils/performance';
import { PORTFOLIO_CARDS, previewUrl } from '../utils/cardPhotos';
import { playSfx } from '../utils/sfx';
const CurvedRibbonCanvas = React.lazy(() => import('./CurvedRibbonCanvas'));
gsap.registerPlugin(ScrollTrigger);

/**
 * Self-contained 3D Curling Spline -> 4x3 Grid showcase section (12 cards)
 * over the shared city backdrop.
 */
export default function CurlingShowcase() {
  const sectionRef = useRef(null);
  const nearby = useNearby(sectionRef, saveData ? 480 : 950);
  const progressRef = useRef(0);
  const requestFrameRef = useRef(null);
  const headingRef = useRef(null);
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
    playSfx('expand');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsExpanded(true);
      });
    });
  }, []);

  const handleClosePreview = React.useCallback(() => {
    playSfx('collapse');
    setIsExpanded(false);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setSelectedPreview(null);
      closeTimerRef.current = null;
    }, 320);
  }, []);

  const handleStepPreview = React.useCallback((dir) => {
    setSelectedPreview((prev) => {
      if (!prev) return prev;
      const currentIdx = PORTFOLIO_CARDS.findIndex((c) => c.id === prev.card.id);
      const nextIdx = (currentIdx + dir + PORTFOLIO_CARDS.length) % PORTFOLIO_CARDS.length;
      const nextCard = PORTFOLIO_CARDS[nextIdx];
      playSfx('flip');
      return {
        ...prev,
        card: nextCard,
        preview: previewUrl(nextCard),
      };
    });
  }, []);

  useEffect(() => {
    if (!selectedPreview) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleClosePreview();
      else if (e.key === 'ArrowRight') handleStepPreview(1);
      else if (e.key === 'ArrowLeft') handleStepPreview(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedPreview, handleClosePreview, handleStepPreview]);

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
        const progress = self.progress;
        progressRef.current = progress;
        requestFrameRef.current?.();

        const split = Math.max(0, Math.min(1, (progress - 0.04) / 0.44));
        const eased = split < 0.5 ? 4 * split ** 3 : 1 - (-2 * split + 2) ** 3 / 2;
        const fade = 1 - Math.max(0, Math.min(1, (progress - 0.44) / 0.16));
        const heading = headingRef.current;
        if (!heading) return;
        heading.style.opacity = fade;
        heading.style.setProperty('--ribbon-word-shift', `${eased * 30}vw`);
      },
    });

    return () => {
      st.kill();
    };
  }, []);

  return (
    <>
      <section ref={sectionRef} className="motion-section" id="work">
        <div className="motion-sticky">
          <div className="hero-typography" ref={headingRef}>
            <div
              className="hero-word"
              style={{ transform: 'translate3d(var(--ribbon-word-shift, 0px), 0, 0)' }}
            >
              I LIKE TO
            </div>

            <div className="hero-sub">
              &#123;kinda hate DSA tho&#125;
            </div>

            <div
              className="hero-word"
              style={{ transform: 'translate3d(calc(-1 * var(--ribbon-word-shift, 0px)), 0, 0)' }}
            >
              <span className="hero-word-build">BUILD</span> STUFF
            </div>
          </div>

          {nearby && <React.Suspense fallback={null}>
          <CurvedRibbonCanvas
            progressRef={progressRef}
            requestFrameRef={requestFrameRef}
            onSelectCard={handleSelectCard}
          />
          </React.Suspense>}

          <div className="corner-cta">
            <a
              href="#stack"
              className="corner-pill"
              onClick={(e) => {
                e.preventDefault();
                const el = document.getElementById('stack');
                if (!el) return;
                window.scrollTo({
                  top: el.offsetTop + Math.max(0, el.offsetHeight - window.innerHeight),
                  behavior: 'smooth',
                });
              }}
            >
              TECH STACK ↓
            </a>
          </div>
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
                  decoding="async"
                  className="project-modal-img"
                />
              </div>
              <div className="project-modal-footer" style={{ justifyContent: 'space-between', gap: '10px' }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    className="corner-pill"
                    onClick={() => handleStepPreview(-1)}
                    aria-label="Previous photo"
                  >
                    ‹ PREV
                  </button>
                  <button
                    type="button"
                    className="corner-pill"
                    onClick={() => handleStepPreview(1)}
                    aria-label="Next photo"
                  >
                    NEXT ›
                  </button>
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
