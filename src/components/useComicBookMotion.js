import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { reducedMotion } from '../utils/performance';
import { COMIC_SPREAD_COUNT } from '../utils/projectsComicData';
import { playSfx } from '../utils/sfx';

const leafStep = 0.77 / (COMIC_SPREAD_COUNT - 1);
const LEAF_WINDOWS = Array.from({ length: COMIC_SPREAD_COUNT }, (_, index) => {
  if (index === 0) return [0.02, 0.13];
  const start = 0.16 + (index - 1) * leafStep;
  return [start, start + leafStep * 0.73];
});
const SPREADS = LEAF_WINDOWS.map(([, end], index) => (
  LEAF_WINDOWS[index + 1] ? (end + LEAF_WINDOWS[index + 1][0]) / 2 : 0.925
));
const clamp = gsap.utils.clamp(0, 1);
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const paperStep = 2.7;

export function useComicBookMotion() {
  const stageRef = useRef(null);
  const bookRef = useRef(null);
  const stackRefs = useRef([]);
  const leafRefs = useRef([]);
  const handRef = useRef(null);
  const drawRef = useRef(null);
  const tweenRef = useRef(null);
  const progress = useRef({ value: 0 });
  const destination = useRef(-1);
  const [activeSpread, setActiveSpread] = useState(-1);
  const [phase, setPhase] = useState('closed');

  const goTo = useCallback((index, duration, onComplete) => {
    tweenRef.current?.kill();
    destination.current = index;
    const value = SPREADS[index] ?? 0;
    if (reducedMotion.matches) {
      progress.current.value = value;
      drawRef.current?.(value);
      onComplete?.();
      return;
    }
    tweenRef.current = gsap.to(progress.current, {
      value,
      duration,
      ease: 'power2.inOut',
      onUpdate: () => drawRef.current?.(progress.current.value),
      onComplete,
    });
  }, []);

  const close = useCallback(() => {
    setPhase('closing');
    const duration = mix(1.2, 1.8, progress.current.value / SPREADS.at(-1));
    goTo(-1, duration, () => setPhase('closed'));
  }, [goTo]);

  useLayoutEffect(() => {
    const book = bookRef.current;
    const hand = handRef.current;
    const [leftStack, rightStack] = stackRefs.current;
    const previousTurns = [];
    const previousVisibility = [];
    let previousSpread = -1;
    let previousOpen = -1;
    let handVisible = false;

    function draw(value) {
      let spread = -1;
      let turned = 0;
      let turning = null;
      const opening = ease(clamp(value / LEAF_WINDOWS[0][1]));
      const openingChanged = opening !== previousOpen;

      if (openingChanged) {
        book.style.transform = `translate(${mix(-24, 0, opening)}%, ${mix(40, 0, opening)}px) rotateX(${mix(36, 0, opening)}deg) rotateY(${mix(-12, 0, opening)}deg) rotateZ(${mix(-22, 0, opening)}deg) scale(${mix(0.89, 0.95, opening)})`;
        leftStack.style.visibility = opening > 0.42 ? 'visible' : 'hidden';
        leftStack.style.setProperty('--left-stack-width', Math.max(0.02, ease(clamp((opening - 0.42) / 0.58))));
        previousOpen = opening;
      }

      LEAF_WINDOWS.forEach(([start, end], index) => {
        const turn = ease(clamp((value - start) / (end - start)));
        turned += turn;
        if (turn >= 0.5) spread = index;
        if (turn > 0 && turn < 1) turning = turn;
        if (previousTurns[index] === turn) return;
        previousTurns[index] = turn;

        const leaf = leafRefs.current[index];
        const lift = Math.sin(turn * Math.PI);
        const fromDepth = 4 + (LEAF_WINDOWS.length - index) * paperStep;
        const toDepth = 4 + (index + 1) * paperStep;
        const depth = mix(fromDepth, toDepth, turn) + lift * 13;
        leaf.style.transform = `translateZ(${depth}px) rotateY(${-180 * turn}deg) rotateX(${lift * 4}deg) rotateZ(${-lift * 2}deg)`;
        leaf.style.setProperty('--paper-bend', `${lift * (index === 0 ? 3 : 30)}deg`);
        leaf.style.setProperty('--paper-shade', lift.toFixed(3));
      });

      // The physical stacks cover the other leaves, so only paint the exposed faces.
      const firstVisible = Math.floor(turned) - 1;
      const lastVisible = Math.ceil(turned);
      leafRefs.current.forEach((leaf, index) => {
        const visible = index >= firstVisible && index <= lastVisible;
        if (previousVisibility[index] !== visible) {
          leaf.style.visibility = visible ? 'visible' : 'hidden';
          previousVisibility[index] = visible;
        }
      });

      leftStack.style.setProperty('--paper-depth-scale', (2 + turned * paperStep) / 24);
      rightStack.style.setProperty('--paper-depth-scale', (2 + (LEAF_WINDOWS.length - turned) * paperStep) / 24);

      if (turning !== null) {
        const lift = Math.sin(Math.PI * turning);
        hand.style.opacity = String(clamp(lift * 1.5));
        hand.style.transform = `translate(${Math.cos(turning * Math.PI) * 250}px, ${-36 - lift * 48}px) rotate(${12 - turning * 27}deg)`;
        handVisible = true;
      } else if (handVisible) {
        hand.style.opacity = '0';
        handVisible = false;
      }

      if (spread !== previousSpread) {
        setActiveSpread(spread);
        previousSpread = spread;
      }
    }

    drawRef.current = draw;
    draw(progress.current.value);

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio >= 0.22 || destination.current === -1) return;
      close();
    }, { threshold: 0.22 });
    observer.observe(stageRef.current);

    return () => {
      observer.disconnect();
      tweenRef.current?.kill();
      drawRef.current = null;
    };
  }, [close]);

  function open() {
    if (phase !== 'closed') return;
    playSfx('flip');
    setPhase('opening');
    goTo(0, 1.3, () => setPhase('open'));
  }

  function step(direction) {
    if (phase !== 'open') return;
    const next = destination.current + direction;
    playSfx('flip');
    if (next < 0 || next >= SPREADS.length) {
      close();
      return true;
    }
    goTo(next, 0.96);
  }

  return {
    stageRef, bookRef, stackRefs, leafRefs, handRef, phase, activeSpread,
    leafCount: SPREADS.length, open, step,
  };
}
