import { useEffect, useRef } from 'react';
import { COVERS } from '../../data/covers';
import { scrollToStoryProgress, scrollToTarget, subscribeFrame } from '../../engine/scrollStore';
import { BrandMark } from '../ui/BrandMark';
import { RollLink } from '../ui/RollLink';

interface FooterSectionProps {
  onOpenEditor: () => void;
}

export function FooterSection({ onOpenEditor }: FooterSectionProps) {
  const handoffCardRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return subscribeFrame((s) => {
      const card = handoffCardRef.current;
      const bar = progressBarRef.current;
      if (!card || !bar) return;
      const p = s.handoffProgress;
      const scale = 0.68 + p * 0.32;
      card.style.transform = `scale(${scale.toFixed(4)})`;
      card.style.opacity = `${Math.min(1, p * 1.45).toFixed(3)}`;
      bar.style.width = `${(p * 100).toFixed(1)}%`;
    });
  }, []);

  return (
    <>
      <footer className="app-footer">
        <div className="app-footer__top">
          <div className="app-footer__brand-col">
            <p className="app-footer__statement t-h3">
              Motion pronto
              <br />
              antes de você
            </p>
            <a href="mailto:contato@premotio.com" className="app-footer__email t-label">
              contato@premotio.com
            </a>
          </div>

          <div className="app-footer__cols">
            <div className="app-footer__col">
              <span className="app-footer__col-title t-meta">Produto</span>
              <RollLink
                label="Biblioteca"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToStoryProgress(0.092);
                }}
              />
              <RollLink
                label="Como funciona"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToStoryProgress(0.435);
                }}
              />
              <RollLink
                label="MCP"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToStoryProgress(0.72);
                }}
              />
              <RollLink
                label="Preços"
                href="#precos"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToTarget('#precos');
                }}
              />
              <RollLink
                label="Contato"
                href="#contato"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToTarget('#contato');
                }}
              />
            </div>

            <div className="app-footer__col">
              <span className="app-footer__col-title t-meta">Redes</span>
              <RollLink label="X / Twitter" href="#top" onClick={(e) => e.preventDefault()} />
              <RollLink label="Instagram" href="#top" onClick={(e) => e.preventDefault()} />
            </div>

            <div className="app-footer__col app-footer__col--legal">
              <span className="app-footer__col-title t-meta">Legal</span>
              <RollLink label="Termos" href="#top" onClick={(e) => e.preventDefault()} />
              <RollLink label="Privacidade" href="#top" onClick={(e) => e.preventDefault()} />
              <RollLink label="Cookies" href="#top" onClick={(e) => e.preventDefault()} />
              <RollLink label="Reembolso" href="#top" onClick={(e) => e.preventDefault()} />
              <RollLink label="Licença de templates" href="#top" onClick={(e) => e.preventDefault()} />
              <RollLink label="Uso aceitável" href="#top" onClick={(e) => e.preventDefault()} />
            </div>
          </div>
        </div>

        <div className="app-footer__mega" aria-hidden="true">
          <BrandMark variant="light" showWordmark className="app-footer__lockup" />
        </div>

        <div className="app-footer__bottom t-meta">
          <span>© 2026 premotio</span>
          <span className="app-footer__scroll-hint">Continue rolando para abrir o premotio ↓</span>
          <span>acervo autoral · séries · filmes · livros · animes · jogos</span>
        </div>
      </footer>

      {/* Bottom Scroll Handoff Runway */}
      <section className="handoff-layer" aria-label="Abertura do estúdio">
        <div className="handoff-layer__sticky">
          <div ref={handoffCardRef} className="handoff-layer__card">
            <div className="handoff-layer__header">
              <span className="t-label">Estúdio interativo premotio</span>
              <button type="button" className="handoff-layer__launch" onClick={onOpenEditor}>
                Abrir editor agora →
              </button>
            </div>

            <div className="handoff-layer__covers">
              {COVERS.map((c) => (
                <div key={c.id} className="handoff-layer__thumb">
                  <img src={c.src} alt={`${c.title} (${c.medium})`} />
                </div>
              ))}
            </div>

            <div className="handoff-layer__progress">
              <div ref={progressBarRef} className="handoff-layer__progress-bar" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
