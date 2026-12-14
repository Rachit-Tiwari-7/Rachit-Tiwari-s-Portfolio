import React, { useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import Skyline from './components/Skyline';
import DotMatrixHero from './components/DotMatrixHero';
import { reducedMotion, useNearby } from './utils/performance';
import { isSfxMuted, playSfx, setSfxMuted, subscribeSfx } from './utils/sfx';
import AboutSphereTestPage from './components/AboutSphereTestPage';
import Footer from './components/Footer';

const CurlingShowcase = React.lazy(() => import('./components/CurlingShowcase'));

const TechStackBlower = React.lazy(() => import('./components/TechStackBlower'));
const ProjectsComicBook = React.lazy(() => import('./components/ProjectsComicBook'));
const LetterContactPage = React.lazy(() => import('./components/LetterContactModal'));
const TrophyShelfPage = React.lazy(() => import('./components/TrophyShelfPage'));
const mobileProjects = matchMedia('(max-width: 900px)');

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

  React.useLayoutEffect(() => {
    if (window.location.hash === '#projects') {
      sectionRef.current.scrollIntoView({ behavior: 'instant' });
    }
  }, []);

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

function getViewFromHash() {
  if (window.location.hash === '#contact') return 'contact';
  if (window.location.hash === '#about-test') return 'about-test';
  return 'home';
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = React.useRef(null);
  const scroller = React.useRef(null);
  const [view, setView] = useState(getViewFromHash);
  const [heroReady, setHeroReady] = useState(false);
  const [sfxMuted, setSfxMutedState] = useState(isSfxMuted);
  const [contactPrefill, setContactPrefill] = useState(null);

  useEffect(() => subscribeSfx(setSfxMutedState), []);

  useEffect(() => {
    const onHashChange = () => {
      const next = getViewFromHash();
      setMenuOpen(false);
      setView(next);
      if (next !== 'home') scroller.current?.scrollTo(0, { immediate: true });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.115,
      smoothWheel: !reducedMotion.matches,
      syncTouch: false,
      anchors: true,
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

  const navigateHomeSection = (sectionId) => {
    const scroll = () => {
      scroller.current?.resize();
      let target = sectionId === 'top' ? 0 : '#' + sectionId;
      if (sectionId === 'stack') {
        const el = document.getElementById('stack');
        if (el) target = el.offsetTop + Math.max(0, el.offsetHeight - window.innerHeight);
      }
      scroller.current?.scrollTo(target, {
        immediate: reducedMotion.matches,
      });
    };
    if (view === 'home') return scroll();
    window.history.pushState(null, '', '#top');
    setView('home');
    requestAnimationFrame(() => requestAnimationFrame(scroll));
  };

  const openContactView = (prefill = null) => {
    setContactPrefill(typeof prefill === 'string' ? prefill : null);
    window.history.pushState(null, '', '#contact');
    setView('contact');
    scroller.current?.scrollTo(0, { immediate: true });
  };

  return (
    <div className="app-root" id="top">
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
          onClick={(e) => {
            e.preventDefault();
            navigateHomeSection('top');
          }}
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
          <button type="button" className="pill-btn pill-btn--ghost" onClick={() => navigateHomeSection('about')}>ABOUT</button>
          <button
            type="button"
            className="pill-btn pill-btn--ghost"
            onClick={() => navigateHomeSection('stack')}
          >
            STACK
          </button>
          <button
            type="button"
            className="pill-btn pill-btn--ghost"
            onClick={() => navigateHomeSection('projects')}
          >
            PROJECTS
          </button>
          <button
            type="button"
            className="pill-btn pill-btn--ghost"
            onClick={() => navigateHomeSection('trophies')}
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
          onBackToPortfolio={() => navigateHomeSection('top')}
        />
      ) : view === 'about-test' ? (
        <AboutSphereTestPage onBackToPortfolio={() => navigateHomeSection('top')} />
      ) : (
        <>
          <DotMatrixHero onReady={setHeroReady} />

          <AboutSphereTestPage embedded />

          <React.Suspense fallback={null}>
            <CurlingShowcase />
          </React.Suspense>

          <StackSection />

          <ProjectsSection
            onBackToPortfolio={() => navigateHomeSection('top')}
          />

          <TrophiesSection />

          <Footer onOpenLetter={(prefill) => openContactView(prefill)} />
        </>
      )}
      </React.Suspense>
    </div>
  );
}
