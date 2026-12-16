import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { COVERS, type MediaMedium } from '../../data/covers';
import {
  CATEGORY_LABELS,
  CUSTOM_BG_SWATCHES,
  DISTORTION_MODES,
  scrollToStoryProgress,
  setManualCustomBg,
  setManualDistortionMode,
} from '../../engine/scrollStore';
import { DualSwitch } from '../ui/DualSwitch';
import { MagneticButton } from '../ui/MagneticButton';

interface InteractiveEditorModalProps {
  open: boolean;
  mode: 'studio' | 'auth';
  onClose: () => void;
}

const FILTERS: Array<'Todos' | MediaMedium> = ['Todos', 'Série', 'Filme', 'Anime', 'Jogo', 'Livro'];

export function InteractiveEditorModal({ open, mode, onClose }: InteractiveEditorModalProps) {
  const [filter, setFilter] = useState<'Todos' | MediaMedium>('Todos');
  const [selectedCoverId, setSelectedCoverId] = useState(1);
  const [formation, setFormation] = useState(1);
  const [bgIdx, setBgIdx] = useState(0);
  const [distIdx, setDistIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const visibleCovers = filter === 'Todos' ? COVERS : COVERS.filter((c) => c.medium === filter);
  const activeCover = COVERS.find((c) => c.id === selectedCoverId) || COVERS[0];
  const swatch = CUSTOM_BG_SWATCHES[bgIdx] || CUSTOM_BG_SWATCHES[0];

  return (
    <div className="studio-modal" role="dialog" aria-modal="true" aria-label="Estúdio Interativo premotio">
      <div className="studio-modal__backdrop" onClick={onClose} />
      <div className="studio-modal__dialog">
        <header className="studio-modal__header">
          <div>
            <span className="t-meta studio-modal__kicker">
              {mode === 'auth' ? 'CONTA GRATUITA · NUVEM 1 GB' : 'ESTÚDIO PREMOTIO · ACERVO AUTORAL'}
            </span>
            <h3 className="t-h3">
              {mode === 'auth'
                ? 'Salve seus loops e sincronize em todos os dispositivos'
                : 'Explore as 9 capas autorais e presets em movimento'}
            </h3>
          </div>
          <button type="button" className="studio-modal__close" onClick={onClose} aria-label="Fechar modal">
            <X size={18} />
          </button>
        </header>

        {mode === 'auth' ? (
          <div className="studio-modal__auth-body">
            <p className="t-paragraph">
              Esta demonstração front-end funciona 100% no navegador sem exigir login ou backend. Você pode testar
              todas as formações 3D, fundos e distorções agora mesmo no estúdio ou rolar a página para experimentar os
              shaders em tempo real.
            </p>
            <div className="studio-modal__auth-actions">
              <MagneticButton
                variant="primary"
                onClick={() => {
                  onClose();
                  scrollToStoryProgress(0.24);
                }}
              >
                Ir para Categorias 3D
              </MagneticButton>
              <MagneticButton variant="glass" arrow={false} onClick={onClose}>
                Voltar à página
              </MagneticButton>
            </div>
          </div>
        ) : (
          <div className="studio-modal__grid">
            {/* Preview Stage */}
            <div
              className="studio-modal__stage"
              style={{ backgroundColor: swatch.color, color: swatch.accent }}
            >
              <div
                className={`studio-modal__cover-hero studio-modal__cover-hero--dist-${distIdx}`}
              >
                <img src={activeCover.src} alt={activeCover.title} />
              </div>
              <div className="studio-modal__stage-meta">
                <div>
                  <span className="t-meta">{activeCover.medium} · {activeCover.year}</span>
                  <div className="studio-modal__cover-title">{activeCover.title}</div>
                  <span className="t-meta">{activeCover.subtitle}</span>
                </div>
                <span className="studio-modal__chip t-meta">
                  {CATEGORY_LABELS[formation]} · {DISTORTION_MODES[distIdx]}
                </span>
              </div>
            </div>

            {/* Controls & 9 Covers */}
            <div className="studio-modal__panel">
              <div className="studio-modal__filters">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={`studio-modal__filter ${filter === f ? 'is-active' : ''}`}
                    onClick={() => setFilter(f)}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <div className="studio-modal__covers">
                {visibleCovers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`studio-modal__cover-btn ${selectedCoverId === c.id ? 'is-selected' : ''}`}
                    onClick={() => setSelectedCoverId(c.id)}
                  >
                    <img src={c.src} alt={`${c.title} (${c.medium})`} />
                    <span className="studio-modal__cover-caption">
                      <strong>{c.title}</strong>
                      <small>{c.medium}</small>
                    </span>
                  </button>
                ))}
              </div>

              <div className="studio-modal__controls">
                <div className="studio-modal__control-row">
                  <span className="t-meta">Formação 3D</span>
                  <div className="studio-modal__pills">
                    {CATEGORY_LABELS.map((cat, idx) => (
                      <button
                        key={cat}
                        type="button"
                        className={`studio-modal__pill ${formation === idx ? 'is-active' : ''}`}
                        onClick={() => setFormation(idx)}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="studio-modal__control-row">
                  <span className="t-meta">Fundo & Shader</span>
                  <div className="studio-modal__row-inline">
                    <div className="studio-modal__swatches">
                      {CUSTOM_BG_SWATCHES.map((sw, idx) => (
                        <button
                          key={sw.id}
                          type="button"
                          className={`customization__swatch ${bgIdx === idx ? 'is-selected' : ''}`}
                          style={{ backgroundColor: sw.color }}
                          aria-label={sw.label}
                          onClick={() => {
                            setBgIdx(idx);
                            setManualCustomBg(idx);
                          }}
                        />
                      ))}
                    </div>
                    <DualSwitch
                      size="s"
                      options={[...DISTORTION_MODES]}
                      activeIndex={distIdx}
                      onSelect={(idx) => {
                        setDistIdx(idx);
                        setManualDistortionMode(idx);
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="studio-modal__footer-cta">
                <MagneticButton
                  variant="primary"
                  onClick={() => {
                    onClose();
                    scrollToStoryProgress(0.175 + (formation + 0.5) * (0.2 / 7));
                  }}
                >
                  Ver formação “{CATEGORY_LABELS[formation]}” em 3D
                </MagneticButton>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
