import React, { useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import Skyline from './components/Skyline';
import DotMatrixHero from './components/DotMatrixHero';
import AboutMeSection from './components/AboutMeSection';
import CurlingShowcase from './components/CurlingShowcase';
import TechStackBlower from './components/TechStackBlower';
const ProjectsComicBook = React.lazy(() => import('./components/ProjectsComicBook'));
const LetterContactPage = React.lazy(() => import('./components/LetterContactModal'));
const TrophyShelfPage = React.lazy(() => import('./components/TrophyShelfPage'));
const AboutSphereTestPage = React.lazy(() => import('./components/AboutSphereTestPage'));
import Footer from './components/Footer';

gsap.registerPlugin(ScrollTrigger);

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
  const [view, setView] = useState(getViewFromHash);

  useEffect(() => {
    const onHashChange = () => {
      const next = getViewFromHash();
      setMenuOpen(false);
      setView(next);
      if (next !== 'home') window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.25,
      smoothWheel: true,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });

    lenis.on('scroll', ScrollTrigger.update);

    const tick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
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
    if (view !== 'home') {
      window.history.pushState(null, '', '#top');
      setView('home');
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (sectionId === 'top') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
          }
        });
      });
      return;
    }

    if (sectionId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const openProjectsView = () => {
    window.history.pushState(null, '', '#projects');
    setView('projects');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openTrophiesView = () => {
    window.history.pushState(null, '', '#trophies');
    setView('trophies');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openContactView = () => {
    window.history.pushState(null, '', '#contact');
    setView('contact');
    window.scrollTo({ top: 0, behavior: 'instant' });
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
          <a className="pill-btn pill-btn--ghost" aria-current={view === "about-test" ? "page" : undefined} href="#about-test">ABOUT</a>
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

          <AboutMeSection />

          <CurlingShowcase />

          <TechStackBlower />

          <Footer onOpenLetter={openContactView} />
        </>
      )}
      </React.Suspense>
    </div>
  );
}
