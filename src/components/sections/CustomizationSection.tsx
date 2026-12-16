import { useEffect, useRef } from 'react';
import { COVERS } from '../../data/covers';
import {
  CUSTOM_BG_SWATCHES,
  scrollState,
  scrollToStoryProgress,
  setManualCustomBg,
  subscribeFrame,
} from '../../engine/scrollStore';
import { MiniRuler } from '../ui/MiniRuler';

interface CustomizationSectionProps {
  active: boolean;
  customStep: number;
  customBgIndex: number;
  customClosing: boolean;
}

const STEPS = [
  {
    num: '01',
    title: 'Troque a mídia',
    desc: 'Solte suas capas, séries, filmes, animes ou jogos. O movimento permanece intacto.',
  },
  {
    num: '02',
    title: 'Adicione tipografia',
    desc: 'Títulos ou um logo em mais de 1.900 fontes, animados na entrada e na saída.',
  },
  {
    num: '03',
    title: 'Mude o fundo',
    desc: 'Uma cor sólida, um gradiente ou sua própria textura atrás dos cartões.',
  },
  {
    num: '04',
    title: 'Empilhe cenas',
    desc: 'Encadeie presets em um único filme, conectados por dez tipos de transição.',
  },
];

export function CustomizationSection({
  active,
  customStep,
  customBgIndex,
  customClosing,
}: CustomizationSectionProps) {
  const previewRef = useRef<HTMLDivElement | null>(null);
  const currentSwatch = CUSTOM_BG_SWATCHES[customBgIndex] || CUSTOM_BG_SWATCHES[0];

  useEffect(() => {
    return subscribeFrame(() => {
      const el = previewRef.current;
      if (!el || !active) {
        scrollState.customPreviewRect.visible = false;
        return;
      }
      const rect = el.getBoundingClientRect();
      scrollState.customPreviewRect = {
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
        visible: rect.width > 10 && rect.height > 10,
      };
    });
  }, [active]);

  const handleStepClick = (idx: number) => {
    const start = 0.398;
    const end = 0.518;
    const span = (end - start) / 4;
    scrollToStoryProgress(start + (idx + 0.5) * span, 0.85);
  };

  return (
    <section
      id="como-funciona"
      className={`story__section customization ${active ? 'is-on' : ''}`}
      aria-label="Personalização"
    >
      <div className="customization__inner app-grid">
        {/* Left 7 columns: Rounded editor preview shell (fades out cleanly on closing 5x5 wall expansion) */}
        <div className={`customization__left ${customClosing ? 'is-closing' : ''}`}>
          <div className="customization__card">
            <div
              ref={previewRef}
              className="customization__preview"
              style={{
                color: currentSwatch.accent,
              }}
            >
              {/* WebGL showcase renders inside this rect */}
              {customStep === 1 && !customClosing && (
                <div className="customization__type-overlay" aria-hidden="true">
                  <span className="customization__type-kicker">EM EXIBIÇÃO</span>
                  <span className="customization__type-headline">Nova temporada</span>
                </div>
              )}

              <div className="customization__hud" aria-hidden="true">
                <span className="t-meta">{currentSwatch.label}</span>
                <span className="t-meta">9 capas autorais</span>
              </div>
            </div>

            {/* Step 04 expandable timeline strip */}
            <div className={`customization__timeline ${customStep >= 3 ? 'is-open' : ''}`} aria-hidden="true">
              <div className="customization__clip">
                <div className="customization__clip-thumbs">
                  {COVERS.slice(0, 4).map((c) => (
                    <img key={c.id} src={c.src} alt="" />
                  ))}
                </div>
                <span className="customization__clip-badge">Marquee 6.00s</span>
              </div>
              <div className="customization__clip">
                <div className="customization__clip-thumbs">
                  {COVERS.slice(3, 7).map((c) => (
                    <img key={c.id} src={c.src} alt="" />
                  ))}
                </div>
                <span className="customization__clip-badge">Bloom 5.20s</span>
              </div>
              <div className="customization__clip">
                <div className="customization__clip-thumbs">
                  {COVERS.slice(5, 9).map((c) => (
                    <img key={c.id} src={c.src} alt="" />
                  ))}
                </div>
                <span className="customization__clip-badge">Wall 8.00s</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right columns: Ruler + 4 steps OR closing headline */}
        <div className="customization__right">
          {!customClosing ? (
            <div className="customization__steps-wrap">
              <div className="customization__ruler">
                <MiniRuler ticks={25} activeRatio={customStep / 3} />
              </div>

              <div className="customization__view">
                {STEPS.map((st, idx) => {
                  const isCurrent = idx === customStep;
                  return (
                    <div
                      key={st.num}
                      className={`customization__step ${isCurrent ? 'is-active' : ''}`}
                    >
                      <button
                        type="button"
                        className="customization__step-btn"
                        onClick={() => handleStepClick(idx)}
                      >
                        <span className="customization__step-num t-meta">{st.num}</span>
                        <span className="customization__step-body">
                          <strong className="customization__step-title t-h3">{st.title}</strong>
                          <span className="customization__step-desc t-paragraph">{st.desc}</span>
                        </span>
                      </button>

                      {idx === 2 && (
                        <div className="customization__swatches" role="group" aria-label="Cores de fundo">
                          {CUSTOM_BG_SWATCHES.map((sw, swIdx) => (
                            <button
                              key={sw.id}
                              type="button"
                              className={`customization__swatch ${customBgIndex === swIdx ? 'is-selected' : ''}`}
                              style={{ backgroundColor: sw.color }}
                              aria-label={`Fundo ${sw.label}`}
                              aria-pressed={customBgIndex === swIdx}
                              onClick={() => setManualCustomBg(swIdx)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="customization__more">
              <h2 className="t-h2">
                Comece de
                <br />
                algo pronto
                <br />
                <span className="customization__arrow">→</span> e torne
                <br />
                inconfundivelmente
                <br />
                <span>(seu)</span>
              </h2>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
