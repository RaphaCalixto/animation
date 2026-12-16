import { useEffect, useRef } from 'react';
import { rangeProgress, subscribeFrame } from '../../engine/scrollStore';

interface ShortcutSectionProps {
  active: boolean;
}

export function ShortcutSection({ active }: ShortcutSectionProps) {
  const rideRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return subscribeFrame((s) => {
      const el = rideRef.current;
      if (!el) return;
      const p = rangeProgress(s.storyProgress, 0.345, 0.398);
      const tx = 44 - p * 128;
      el.style.transform = `translate3d(${tx.toFixed(3)}vw, 0, 0)`;
    });
  }, [active]);

  if (!active) return null;

  return (
    <section className="blend-overlay shortcut is-on" aria-label="Pegue o atalho">
      <div className="shortcut__viewport">
        <div ref={rideRef} className="shortcut__ride t-h1">
          Pegue o atalho. Elimine o visual de <span className="shortcut__paren">(template)</span>
        </div>
      </div>
    </section>
  );
}
