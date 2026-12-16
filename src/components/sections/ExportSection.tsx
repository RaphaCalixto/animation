import { useEffect, useRef } from 'react';
import {
  EXPORT_ASPECTS,
  EXPORT_FPS,
  EXPORT_RESOLUTIONS,
  rangeProgress,
  scrollState,
  setManualExportAspect,
  setManualExportFps,
  setManualExportRes,
  subscribeFrame,
} from '../../engine/scrollStore';
import { DualSwitch } from '../ui/DualSwitch';

interface ExportSectionProps {
  active: boolean;
  aspectIndex: number;
  resIndex: number;
  fpsIndex: number;
}

const ASPECT_RATIOS = ['3 / 4', '4 / 5', '9 / 16', '1 / 1', '4 / 3', '16 / 9'];

export function ExportSection({ active, aspectIndex, resIndex, fpsIndex }: ExportSectionProps) {
  const frameRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return subscribeFrame((s) => {
      const el = frameRef.current;
      if (!el || !active) {
        scrollState.exportFrameRect.visible = false;
        return;
      }
      const expP = rangeProgress(s.storyProgress, 0.893, 1.0);
      const enterT = Math.min(1, expP / 0.14);
      const rotY = -90 * (1 - enterT);
      const exitFade = expP > 0.86 ? 1 - Math.min(1, (expP - 0.86) / 0.14) : 1;
      el.style.transform = `perspective(900px) rotateY(${rotY.toFixed(2)}deg)`;
      el.style.opacity = `${(enterT * exitFade).toFixed(3)}`;

      const rect = el.getBoundingClientRect();
      scrollState.exportFrameRect = {
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
        visible: rect.width > 10 && rect.height > 10 && exitFade > 0.05,
      };
    });
  }, [active]);

  const currentRatio = ASPECT_RATIOS[aspectIndex] || '3 / 4';

  return (
    <section className={`story__section export ${active ? 'is-on' : ''}`} aria-label="Exportação">
      <div className="export__inner app-grid">
        <div className="export__left">
          <h2 className="export__heading t-h2">Crie uma vez. → Publique em todo lugar</h2>

          <div className="export__controls">
            <DualSwitch
              size="s"
              options={[...EXPORT_ASPECTS]}
              activeIndex={aspectIndex}
              onSelect={setManualExportAspect}
              ariaLabel="Proporção de exportação"
            />
            <DualSwitch
              size="s"
              options={[...EXPORT_RESOLUTIONS]}
              activeIndex={resIndex}
              onSelect={setManualExportRes}
              ariaLabel="Resolução de exportação"
            />
            <div className="export__fps-row">
              <DualSwitch
                size="s"
                options={[...EXPORT_FPS]}
                activeIndex={fpsIndex}
                onSelect={setManualExportFps}
                ariaLabel="Quadros por segundo"
              />
              <span className="export__codec t-label">MP4 ou WebM</span>
            </div>
          </div>

          <p className="export__copy t-paragraph">
            Feito para os lugares onde o design ganha visibilidade — feeds, portfólios, estudos de caso e lançamentos.
            Exporte pronto para redes, até 4K a 60 FPS no plano Pro.
          </p>
        </div>

        <div className="export__right">
          <div className="export__stage">
            <div className="export__shape export__shape--square" aria-hidden="true" />
            <div className="export__shape export__shape--wide" aria-hidden="true" />
            <div
              ref={frameRef}
              className="export__frame"
              style={{ aspectRatio: currentRatio }}
            >
              <span className="export__frame-meta t-meta">
                {EXPORT_ASPECTS[aspectIndex]} · {EXPORT_RESOLUTIONS[resIndex]} · {EXPORT_FPS[fpsIndex]} FPS
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
