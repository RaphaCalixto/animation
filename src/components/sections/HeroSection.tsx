import { useEffect, useRef } from 'react';
import { rangeProgress, subscribeFrame } from '../../engine/scrollStore';

interface HeroSectionProps {
  active: boolean;
}

export function HeroSection({ active }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    return subscribeFrame((s) => {
      const el = sectionRef.current;
      if (!el) return;
      // Hero typography fades out cleanly between 0.0025 and 0.0145 of storyProgress
      const exit = rangeProgress(s.storyProgress, 0.0025, 0.0145);
      const opacity = 1 - exit;
      el.style.opacity = `${opacity.toFixed(3)}`;
      el.style.transform = `translate3d(0, ${(-exit * 28).toFixed(1)}px, 0)`;
    });
  }, [active]);

  if (!active) return null;

  return (
    <section ref={sectionRef} className="blend-overlay hero is-on" aria-label="Introdução">
      <div className="hero__inner">
        <div className="hero__top">
          <h1 className="hero__title hero__title--1 t-h1">
            Design
            <br />
            já pronto
          </h1>

          <h1 className="hero__title hero__title--2 t-h1">
            Agora faça
            <br />
            <span className="hero__line-2">
              <span>ele</span>
              <span className="hero__paren">
                (
                <span className="hero__marquee" aria-label="mover">
                  <span className="hero__marquee-track">
                    <span>mover&nbsp;&nbsp;&nbsp;</span>
                    <span aria-hidden="true">mover&nbsp;&nbsp;&nbsp;</span>
                  </span>
                </span>
                )
              </span>
            </span>
          </h1>
        </div>

        <div className="hero__bottom">
          <p className="hero__step hero__step--1 t-paragraph">
            O premotio transforma design pronto em motion refinado — sem mandar você para um editor de vídeo
          </p>
          <p className="hero__step hero__step--2 t-paragraph">
            Solte suas capas. Escolha um ponto de partida. Leve tão longe quanto quiser
          </p>
          <p className="hero__step hero__step--3 t-paragraph">Sem precisar criar conta</p>
        </div>
      </div>
    </section>
  );
}
