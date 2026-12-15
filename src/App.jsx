import React, { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import Skyline from './components/Skyline';
import DotMatrixHero from './components/DotMatrixHero';
import { reducedMotion, useNearby } from './utils/performance';
import { isSfxMuted, playSfx, setSfxMuted, subscribeSfx } from './utils/sfx';
import AboutSphereTestPage from './components/AboutSphereTestPage';
import Footer from './components/Footer';

const loadDestination = {
  work: () => import('./components/CurlingShowcase'),
  stack: () => import('./components/TechStackBlower'),
  projects: () => import('./components/ProjectsComicBook'),
  contact: () => import('./components/LetterContactModal'),
  trophies: () => import('./components/TrophyShelfPage'),
};
const CurlingShowcase = React.lazy(loadDestination.work);
const TechStackBlower = React.lazy(loadDestination.stack);
const ProjectsComicBook = React.lazy(loadDestination.projects);
const LetterContactPage = React.lazy(loadDestination.contact);
const TrophyShelfPage = React.lazy(loadDestination.trophies);
const mobileProjects = matchMedia('(max-width: 900px)');
const destinations = new Set(['top', 'about', 'about-test', 'work', 'stack', 'projects', 'trophies', 'contact']);

gsap.registerPlugin(ScrollTrigger);

function StackSection() {
  const sectionRef = React.useRef(null);
  const nearby = useNearby(sectionRef);
  return <section id="stack" className="tech-blower-section" ref={sectionRef}>
    {nearby && <React.Suspense fallback={null}>
      <TechStackBlower sectionRef={sectionRef} />
    </React.Suspense>}
  </section>;
}

function TrophiesSection() {
  const sectionRef = React.useRef(null);
  const nearby = useNearby(sectionRef, 1200);
  return (
    <section id="trophies" className="trophy-embedded-section" ref={sectionRef}>
      {nearby && (
        <React.Suspense fallback={<div className="loading-scene" role="status">Loading…</div>}>
          <TrophyShelfPage embedded />
        </React.Suspense>
      )}
    </section>
  );
}

function ProjectsSection({ onBackToPortfolio }) {
  const sectionRef = React.useRef(null);
  const nearby = useNearby(sectionRef, 600);
  const [mobile, setMobile] = useState(mobileProjects.matches);

  useEffect(() => {
    const update = () => setMobile(mobileProjects.matches);
    mobileProjects.addEventListener('change', update);
    update();
    return () => mobileProjects.removeEventListener('change', update);
  }, []);

  return (
    <section id="projects" className="comic-projects-root" ref={sectionRef}>
      {(nearby || mobile) && (
        <React.Suspense fallback={null}>
          <ProjectsComicBook mobile={mobile} onBackToPortfolio={onBackToPortfolio} />
        </React.Suspense>
      )}
    </section>
  );
}

function viewFor(destination) {
  return destination === 'contact' || destination === 'about-test' ? destination : 'home';
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = React.useRef(null);
  const scroller = React.useRef(null);
  const veil = React.useRef(null);
  const transition = React.useRef(null);
  const lastHash = React.useRef(window.location.hash);
  const [view, setView] = useState(() => viewFor(window.location.hash.slice(1)));
  const [heroReady, setHeroReady] = useState(false);
  const [sfxMuted, setSfxMutedState] = useState(isSfxMuted);
  const [contactPrefill, setContactPrefill] = useState(null);

  useEffect(() => subscribeSfx(setSfxMutedState), []);

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.115,
      smoothWheel: !reducedMotion.matches,
      syncTouch: false,
    });
    scroller.current = lenis;
    const updateMotion = () => {
      lenis.options.smoothWheel = !reducedMotion.matches;
    };
    reducedMotion.addEventListener('change', updateMotion);
    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      reducedMotion.removeEventListener('change', updateMotion);
      scroller.current = null;
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(rafId);
  }, [view]);

  const jumpTo = useCallback((destination) => {
    const section = document.getElementById(destination);
    const resetToTop = destination === 'top' || viewFor(destination) !== 'home';
    if (!section && !resetToTop) return;

    const start = resetToTop ? 0 : window.scrollY + section.getBoundingClientRect().top;
    const offset = destination === 'stack' ? Math.max(0, section.offsetHeight - innerHeight) : 0;
    if (scroller.current) {
      scroller.current.resize();
      scroller.current.scrollTo(start + offset, { immediate: true, force: true });
    } else {
      window.scrollTo({ top: start + offset, behavior: 'instant' });
    }
    ScrollTrigger.update();
  }, []);

  const navigate = useCallback((destination, { fromHistory = false, prefill = null } = {}) => {
    transition.current?.kill();
    transition.current = null;
    setMenuOpen(false);

    const showDestination = () => {
      const hash = '#' + destination;
      if (!fromHistory && window.location.hash !== hash) window.history.pushState(null, '', hash);
      lastHash.current = window.location.hash;
      flushSync(() => {
        setView(viewFor(destination));
        setContactPrefill(prefill);
      });
      jumpTo(destination);
      const arrival = document.getElementById(destination);
      if (arrival) {
        arrival.tabIndex = -1;
        arrival.focus({ preventScroll: true });
      }
    };

    if (reducedMotion.matches) {
      gsap.set(veil.current, { autoAlpha: 0, pointerEvents: 'none' });
      showDestination();
      return;
    }

    const ready = loadDestination[destination]?.().catch(() => {});
    const animation = gsap.timeline()
      .set(veil.current, { pointerEvents: 'auto' })
      .to(veil.current, { autoAlpha: 1, duration: 0.2, ease: 'power2.inOut' })
      .addPause('switch', async () => {
        await ready;
        if (transition.current !== animation) return;
        showDestination();
        // Let the destination paint beneath the opaque veil before revealing it.
        requestAnimationFrame(() => requestAnimationFrame(() => {
          if (transition.current === animation) animation.resume();
        }));
      })
      .to(veil.current, { autoAlpha: 0, duration: 0.36, ease: 'power2.out' }, '+=0.05')
      .set(veil.current, { pointerEvents: 'none' });
    transition.current = animation;
  }, [jumpTo]);

  useEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    const frame = requestAnimationFrame(() => {
      const destination = window.location.hash.slice(1);
      if (destinations.has(destination)) jumpTo(destination);
    });

    const onHistoryChange = () => {
      const hash = window.location.hash;
      if (hash === lastHash.current) return;
      lastHash.current = hash;
      const destination = hash.slice(1) || 'top';
      if (destinations.has(destination)) navigate(destination, { fromHistory: true });
    };
    window.addEventListener('popstate', onHistoryChange);
    window.addEventListener('hashchange', onHistoryChange);
    return () => {
      cancelAnimationFrame(frame);
      transition.current?.kill();
      transition.current = null;
      window.history.scrollRestoration = previousRestoration;
      window.removeEventListener('popstate', onHistoryChange);
      window.removeEventListener('hashchange', onHistoryChange);
    };
  }, [jumpTo, navigate]);

  const handleAnchor = (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest('a[href^="#"]');
    const destination = anchor?.hash.slice(1);
    if (!destinations.has(destination)) return;
    event.preventDefault();
    navigate(destination);
  };

  const openContactView = (prefill = null) => {
    navigate('contact', { prefill: typeof prefill === 'string' ? prefill : null });
  };

  return (
    <div className="app-root" id="top" onClick={handleAnchor}>
      <div ref={veil} className="navigation-veil" aria-hidden="true" />
      <Skyline home={view === "home"} ready={heroReady || view !== "home"} />
      <header className="top-nav" onKeyDown={event => {
        if (event.key === "Escape" && menuOpen) {
          setMenuOpen(false);
          menuButton.current.focus();
        }
      }} onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
      }}>
        <a
          href="#top"
          className="brand-mark"
        >
          <span className="brand-dot-icon" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </span>
          RACHIT
        </a>

        <button ref={menuButton} className="menu-toggle pill-btn" type="button" aria-expanded={menuOpen} aria-controls="destinations" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? "CLOSE ×" : "MENU ☰"}
        </button>
        <nav id="destinations" className="nav-actions" data-open={menuOpen} onClick={() => setMenuOpen(false)}>
          <button type="button" className="pill-btn pill-btn--ghost" onClick={() => navigate('about')}>ABOUT</button>
          <button
            type="button"
            className="pill-btn pill-btn--ghost"
            onClick={() => navigate('stack')}
          >
            STACK
          </button>
          <button
            type="button"
            className="pill-btn pill-btn--ghost"
            onClick={() => navigate('projects')}
          >
            PROJECTS
          </button>
          <button
            type="button"
            className="pill-btn pill-btn--ghost"
            onClick={() => navigate('trophies')}
          >
            TROPHIES
          </button>
          <button
            type="button"
            className={`pill-btn pill-btn--ghost sfx-mute-icon-btn ${sfxMuted ? 'is-muted' : ''}`}
            aria-pressed={!sfxMuted}
            aria-label={sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            title={sfxMuted ? 'Sound OFF — click to enable SFX' : 'Sound ON — click to mute SFX'}
            onClick={(e) => {
              e.stopPropagation();
              setSfxMuted(!sfxMuted);
            }}
          >
            {sfxMuted ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
                <line x1="23" y1="9" x2="17" y2="15" />
                <line x1="17" y1="9" x2="23" y2="15" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
            )}
          </button>
          <button
            type="button"
            className={`pill-btn ${view === 'contact' ? '' : 'pill-btn--ghost'}`}
            onClick={() => {
              playSfx('click');
              openContactView(null);
            }}
          >
            LET&apos;S TALK
          </button>
        </nav>
      </header>
      <React.Suspense fallback={<div className="loading-scene" role="status">Loading…</div>}>

      {view === 'contact' ? (
        <LetterContactPage
          prefillMessage={contactPrefill}
          onBackToPortfolio={() => navigate('top')}
        />
      ) : view === 'about-test' ? (
        <AboutSphereTestPage onBackToPortfolio={() => navigate('top')} />
      ) : (
        <>
          <DotMatrixHero onReady={setHeroReady} />

          <AboutSphereTestPage embedded />

          <React.Suspense fallback={null}>
            <CurlingShowcase />
          </React.Suspense>

          <StackSection />

          <ProjectsSection
            onBackToPortfolio={() => navigate('top')}
          />

          <TrophiesSection />

          <Footer onOpenLetter={(prefill) => openContactView(prefill)} />
        </>
      )}
      </React.Suspense>
    </div>
  );
}
