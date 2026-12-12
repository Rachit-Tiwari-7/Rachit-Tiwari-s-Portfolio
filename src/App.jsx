import React, { useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import DotMatrixHero from './components/DotMatrixHero';
import AboutMeSection from './components/AboutMeSection';
import CurlingShowcase from './components/CurlingShowcase';
import TechStackBlower from './components/TechStackBlower';
import ProjectsComicBook from './components/ProjectsComicBook';
import LetterContactPage from './components/LetterContactModal';
import TrophyShelfPage from './components/TrophyShelfPage';
import AboutSphereTestPage from './components/AboutSphereTestPage';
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
  const [view, setView] = useState(getViewFromHash);

  useEffect(() => {
    const onHashChange = () => {
      setView(getViewFromHash());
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
      window.history.replaceState(null, '', '#top');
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
    window.history.replaceState(null, '', '#projects');
    setView('projects');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openTrophiesView = () => {
    window.history.replaceState(null, '', '#trophies');
    setView('trophies');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const openContactView = () => {
    window.history.replaceState(null, '', '#contact');
    setView('contact');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <div className="app-root" id="top">
      <header className="top-nav">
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

        <div className="nav-actions">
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
        </div>
      </header>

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
    </div>
  );
}
