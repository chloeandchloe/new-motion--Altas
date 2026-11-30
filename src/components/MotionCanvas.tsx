import { useEffect, useRef } from 'react';
import {
  DEFAULT_WIREFRAME_THEME,
  renderWireframeMotion,
  styleCardToRenderTheme,
  WireframeRenderTheme,
} from '../canvas/wireframeRenderer';
import { StyleCard } from '../types/atlas';

interface MotionCanvasProps {
  renderKey: string;
  styleCard?: StyleCard;
  customLabel?: string;
  playing?: boolean;
  className?: string;
  heightClass?: string;
  testId?: string;
}

export function MotionCanvas({
  renderKey,
  styleCard,
  customLabel,
  playing = true,
  className = '',
  heightClass = 'h-36',
  testId,
}: MotionCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const visibleRef = useRef<boolean>(true);
  const propsRef = useRef({ renderKey, styleCard, customLabel, playing });
  propsRef.current = { renderKey, styleCard, customLabel, playing };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let startTime = performance.now();
    let lastDrawTime = 0;

    const drawFrame = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const { renderKey: rk, styleCard: sc, customLabel: lbl } = propsRef.current;
      const theme: WireframeRenderTheme = sc
        ? styleCardToRenderTheme(sc)
        : DEFAULT_WIREFRAME_THEME;

      // Start at an expressive phase offset (+0.95s) so previews are immediately readable on mount
      const elapsedSec = prefersReduced || !propsRef.current.playing
        ? 1.05
        : (now - startTime) / 1000 + 0.95;

      renderWireframeMotion(ctx, rect.width, rect.height, rk, elapsedSec, theme, lbl);
    };

    const tick = (now: number) => {
      if (visibleRef.current) {
        // Cap to ~30fps on multi-card grid for buttery low-CPU rendering
        if (now - lastDrawTime >= 32) {
          lastDrawTime = now;
          drawFrame(now);
        }
      }
      if (!prefersReduced && propsRef.current.playing) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        visibleRef.current = entry ? entry.isIntersecting : true;
        if (visibleRef.current) {
          drawFrame(performance.now());
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);

    // Draw initial frame immediately
    drawFrame(startTime);

    if (!prefersReduced && playing) {
      rafId = window.requestAnimationFrame(tick);
    }

    const handleResize = () => drawFrame(performance.now());
    window.addEventListener('resize', handleResize);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [renderKey, styleCard, customLabel, playing]);

  return (
    <canvas
      ref={canvasRef}
      data-testid={testId}
      data-render-key={renderKey}
      aria-label={`白模动效实时预览 ${renderKey}`}
      className={`block w-full ${heightClass} ${className}`}
    />
  );
}
