import React, { useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import Skyline from './components/Skyline';
import DotMatrixHero from './components/DotMatrixHero';
import { reducedMotion, useNearby } from './utils/performance';
import CurlingShowcase from './components/CurlingShowcase';
const TechStackBlower = React.lazy(() => import('./components/TechStackBlower'));
const ProjectsComicBook = React.lazy(() => import('./components/ProjectsComicBook'));
const LetterContactPage = React.lazy(() => import('./components/LetterContactModal'));
const TrophyShelfPage = React.lazy(() => import('./components/TrophyShelfPage'));
import AboutSphereTestPage from './components/AboutSphereTestPage';
import Footer from './components/Footer';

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

function getViewFromHash() {
  if (window.location.hash === '#projects') return 'projects';
  if (window.location.hash === '#trophies') return 'trophies';
  if (window.location.hash === '#contact') return 'contact';
  if (window.location.hash === '#about-test') return 'about-test';
  return 'home';
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = React.useRef(null);
  const scroller = React.useRef(null);
  const [view, setView] = useState(getViewFromHash);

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
      scroller.current?.scrollTo(sectionId === 'top' ? 0 : '#' + sectionId, {
        immediate: reducedMotion.matches,
      });
    };
    if (view === 'home') return scroll();
    window.history.pushState(null, '', '#top');
    setView('home');
    requestAnimationFrame(() => requestAnimationFrame(scroll));
  };

  const openProjectsView = () => {
    window.history.pushState(null, '', '#projects');
    setView('projects');
    scroller.current?.scrollTo(0, { immediate: true });
  };

  const openTrophiesView = () => {
    window.history.pushState(null, '', '#trophies');
    setView('trophies');
    scroller.current?.scrollTo(0, { immediate: true });
  };

  const openContactView = () => {
    window.history.pushState(null, '', '#contact');
    setView('contact');
    scroller.current?.scrollTo(0, { immediate: true });
  };

  return (
    <div className="app-root" id="top">
      <Skyline home={view === "home"} />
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
            onClick={() => navigateHomeSection('work')}
          >
            WORK
          </button>
          <button
            type="button"
            className="pill-btn pill-btn--ghost"
            onClick={() => navigateHomeSection('stack')}
          >
            STACK
          </button>
          <button
            type="button"
            className={`pill-btn ${view === 'projects' ? '' : 'pill-btn--ghost'}`}
            onClick={openProjectsView}
          >
            PROJECTS
          </button>
          <button
            type="button"
            className={`pill-btn ${view === 'trophies' ? '' : 'pill-btn--ghost'}`}
            onClick={openTrophiesView}
          >
            TROPHIES
          </button>
          <button
            type="button"
            className={`pill-btn ${view === 'contact' ? '' : 'pill-btn--ghost'}`}
            onClick={openContactView}
          >
            LET&apos;S TALK
          </button>
        </nav>
      </header>
      <React.Suspense fallback={<div className="loading-scene" role="status">Loading…</div>}>

      {view === 'projects' ? (
        <ProjectsComicBook onBackToPortfolio={() => navigateHomeSection('top')} />
      ) : view === 'trophies' ? (
        <TrophyShelfPage onBackToPortfolio={() => navigateHomeSection('top')} />
      ) : view === 'contact' ? (
        <LetterContactPage onBackToPortfolio={() => navigateHomeSection('top')} />
      ) : view === 'about-test' ? (
        <AboutSphereTestPage onBackToPortfolio={() => navigateHomeSection('top')} />
      ) : (
        <>
          <DotMatrixHero />

          <AboutSphereTestPage embedded />

          <CurlingShowcase />

          <StackSection />

          <Footer onOpenLetter={openContactView} />
        </>
      )}
      </React.Suspense>
    </div>
  );
}
