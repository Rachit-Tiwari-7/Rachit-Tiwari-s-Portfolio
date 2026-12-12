import { useEffect, useState } from 'react';

// Network conditions decide which images to fetch, never how fast the GPU should draw.
const cores = navigator.hardwareConcurrency ?? 6;
const memory = navigator.deviceMemory ?? 6;
const level = cores <= 4 || memory <= 4 ? 0 : cores >= 8 && memory >= 8 ? 2 : 1;
export const quality = [
  { dpr: 1, fps: 24, texture: 640 },
  { dpr: 1.25, fps: 30, texture: 896 },
  { dpr: 1.75, fps: 60, texture: 1280 },
][level];
export const pixelRatio = () => Math.min(devicePixelRatio || 1, quality.dpr);
export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
export const saveData = navigator.connection?.saveData ||
  /(^|-)2g$|3g/.test(navigator.connection?.effectiveType || '');

export function useNearby(ref, distance = 900) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setReady(true);
    }, { rootMargin: distance + 'px 0px' });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, distance]);
  return ready;
}

// Cancel the frame loop entirely while offscreen. Keep foreground input at display rate.
export function visibleFrames(element, draw, ambient = false) {
  let frame, previous = -Infinity, visible = false;
  function tick(now) {
    if (!ambient || now - previous >= 1000 / quality.fps - 1) {
      draw(now);
      previous = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }, { rootMargin: '80px' });
  observer.observe(element);
  document.addEventListener('visibilitychange', refresh);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener('visibilitychange', refresh);
  };
}
