import { useEffect, useRef } from 'react';
import { rangeProgress, subscribeFrame } from '../../engine/scrollStore';
import { MagneticButton } from '../ui/MagneticButton';

interface LibrarySectionProps {
  active: boolean;
  onExplorePresets: () => void;
}

export function LibrarySection({ active, onExplorePresets }: LibrarySectionProps) {
  const contentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return subscribeFrame((s) => {
      const el = contentRef.current;
      if (!el) return;
      const exit = rangeProgress(s.storyProgress, 0.102, 0.118);
      el.style.opacity = `${(1 - exit).toFixed(3)}`;
      el.style.transform = `translate3d(0, ${(-exit * 22).toFixed(1)}px, 0)`;
    });
  }, [active]);

  return (
    <section className={`story__section library ${active ? 'is-on' : ''}`} aria-label="Biblioteca de presets">
      <div className="library__inner app-grid">
        <div className="library__spacer" aria-hidden="true" />
        <div ref={contentRef} className="library__content">
          <h2 className="library__heading t-h2">Comece pela melhor parte</h2>
          <div className="library__copy">
            <p className="library__step t-paragraph">
              Centenas de presets de motion feitos à mão, criados para designers.
            </p>
            <p className="library__step library__step--indent t-paragraph">
              Escolha o movimento. Solte suas obras. Pule a linha do tempo em branco
            </p>
          </div>
          <div className="library__cta">
            <MagneticButton variant="primary" onClick={onExplorePresets}>
              Explorar presets
            </MagneticButton>
          </div>
        </div>
      </div>
    </section>
  );
}
