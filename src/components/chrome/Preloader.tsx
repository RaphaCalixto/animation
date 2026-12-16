import { useEffect, useState } from 'react';
import { BrandMark } from '../ui/BrandMark';
import { scrollState, subscribeDiscrete } from '../../engine/scrollStore';

interface PreloaderProps {
  onReady: () => void;
}

export function Preloader({ onReady }: PreloaderProps) {
  const [pct, setPct] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let displayPct = 0;
    let finished = false;
    const startTime = performance.now();

    const triggerExit = () => {
      if (finished) return;
      finished = true;
      setPct(100);
      setTimeout(() => {
        setLeaving(true);
        onReady();
        setTimeout(() => setDone(true), 520);
      }, 180);
    };

    const unsub = subscribeDiscrete((s) => {
      if (s.isLoaded && performance.now() - startTime > 380) {
        triggerExit();
      }
    });

    const interval = window.setInterval(() => {
      const target = scrollState.isLoaded ? 100 : Math.max(scrollState.loadProgress, 25);
      displayPct = Math.min(100, Math.max(displayPct + 7, target));
      setPct(Math.round(displayPct));

      if (scrollState.isLoaded && displayPct >= 100) {
        window.clearInterval(interval);
        triggerExit();
      } else if (performance.now() - startTime > 2400) {
        window.clearInterval(interval);
        triggerExit();
      }
    }, 45);

    return () => {
      unsub();
      window.clearInterval(interval);
    };
  }, [onReady]);

  if (done) return null;

  return (
    <div className={`app-loader ${leaving ? 'is-leaving' : ''}`} aria-hidden={leaving}>
      <div className="app-loader__mark">
        <BrandMark variant="dark" showWordmark={false} />
      </div>
      <div className="app-loader__digits" aria-live="polite">
        {String(pct).padStart(2, '0')}
      </div>
    </div>
  );
}
