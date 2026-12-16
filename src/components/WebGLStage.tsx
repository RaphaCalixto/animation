import { useEffect, useRef } from 'react';
import { StoryScene } from '../engine/StoryScene';
import { scrollState } from '../engine/scrollStore';

export function WebGLStage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = new StoryScene(canvas);
    let rafId = 0;
    let lastPxX = window.innerWidth * 0.5;
    let lastPxY = window.innerHeight * 0.5;
    let lastMoveTime = performance.now();

    const handleResize = () => {
      scene.resize(window.innerWidth, window.innerHeight);
    };

    const handlePointer = (e: PointerEvent) => {
      const now = performance.now();
      const dt = Math.max(0.008, (now - lastMoveTime) / 1000);
      const dx = e.clientX - lastPxX;
      const dy = e.clientY - lastPxY;
      lastPxX = e.clientX;
      lastPxY = e.clientY;
      lastMoveTime = now;

      scrollState.pointerPxX = e.clientX;
      scrollState.pointerPxY = e.clientY;
      scrollState.pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      scrollState.pointerY = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);

      // Clamp velocity like premotio (<= 1700 px/s)
      const vx = Math.max(-1700, Math.min(1700, dx / dt));
      const vy = Math.max(-1700, Math.min(1700, dy / dt));
      scrollState.pointerVelX = scrollState.pointerVelX * 0.35 + vx * 0.65;
      scrollState.pointerVelY = scrollState.pointerVelY * 0.35 + vy * 0.65;
      scrollState.pointerSpeed = Math.hypot(scrollState.pointerVelX, scrollState.pointerVelY);
      scrollState.pointerActive = true;
    };

    const handlePointerLeave = () => {
      scrollState.pointerActive = false;
    };

    const tick = () => {
      // Decay pointer velocity smoothly between move events
      scrollState.pointerVelX *= 0.88;
      scrollState.pointerVelY *= 0.88;
      scrollState.pointerSpeed = Math.hypot(scrollState.pointerVelX, scrollState.pointerVelY);
      scene.render();
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('pointermove', handlePointer, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointer);
      window.removeEventListener('pointerleave', handlePointerLeave);
      scene.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="story-scene" aria-hidden="true" />;
}
