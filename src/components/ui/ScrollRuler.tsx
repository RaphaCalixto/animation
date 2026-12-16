import { useEffect, useRef } from 'react';
import { clamp01, scrollState, scrollToTarget, subscribeFrame } from '../../engine/scrollStore';

export function ScrollRuler() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const isFineDesktop = window.matchMedia('(pointer: fine) and (min-width: 1025px)').matches;
    if (!isFineDesktop) return;

    document.documentElement.classList.add('has-ruler');
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(14, Math.floor(rect.width));
      const h = Math.max(100, Math.floor(rect.height));

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const padY = 24;
      const usableH = Math.max(1, h - padY * 2);
      const progress = scrollState.globalProgress;
      const activeY = padY + progress * usableH;

      const step = 6;
      for (let y = padY; y <= h - padY; y += step) {
        const idx = Math.round((y - padY) / step);
        const isMajor = idx % 10 === 0;
        const dist = Math.abs(y - activeY);
        const prox = Math.max(0, 1 - dist / 28);

        const tickW = (isMajor ? 7 : 3.5) + prox * 5;
        const alpha = 0.2 + prox * 0.72 + (isMajor ? 0.12 : 0);

        ctx.fillStyle = `rgba(29, 29, 31, ${Math.min(0.95, alpha).toFixed(3)})`;
        ctx.fillRect(w - tickW, y, tickW, isMajor || prox > 0.4 ? 1.3 : 1);
      }

      // Active crisp thumb indicator
      ctx.fillStyle = '#1d1d1f';
      ctx.fillRect(0, activeY - 1, w, 2);
      ctx.restore();
    };

    const unsub = subscribeFrame(draw);
    window.addEventListener('resize', draw);
    draw();

    let dragging = false;
    const scrubFromClientY = (clientY: number) => {
      const rect = container.getBoundingClientRect();
      const padY = 24;
      const p = clamp01((clientY - rect.top - padY) / Math.max(1, rect.height - padY * 2));
      scrollToTarget(p * scrollState.maxScroll, 0.25);
    };

    const onDown = (e: PointerEvent) => {
      dragging = true;
      container.setPointerCapture(e.pointerId);
      scrubFromClientY(e.clientY);
    };

    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      scrubFromClientY(e.clientY);
    };

    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      container.releasePointerCapture(e.pointerId);
    };

    container.addEventListener('pointerdown', onDown);
    container.addEventListener('pointermove', onMove);
    container.addEventListener('pointerup', onUp);
    container.addEventListener('pointercancel', onUp);

    return () => {
      unsub();
      window.removeEventListener('resize', draw);
      container.removeEventListener('pointerdown', onDown);
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerup', onUp);
      container.removeEventListener('pointercancel', onUp);
      document.documentElement.classList.remove('has-ruler');
    };
  }, []);

  return (
    <div ref={containerRef} className="scroll-ruler" aria-hidden="true" title="Arraste para navegar">
      <canvas ref={canvasRef} className="scroll-ruler__canvas" />
    </div>
  );
}
