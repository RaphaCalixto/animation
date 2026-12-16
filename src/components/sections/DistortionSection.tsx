import { DISTORTION_MODES, setManualDistortionMode } from '../../engine/scrollStore';
import { DualSwitch } from '../ui/DualSwitch';

interface DistortionSectionProps {
  active: boolean;
  distortionMode: number;
  distortionAmount: number;
}

export function DistortionSection({ active, distortionMode, distortionAmount }: DistortionSectionProps) {
  const fillPct = Math.min(100, (distortionAmount / 216) * 100);

  return (
    <section className={`story__section distortion ${active ? 'is-on' : ''}`} aria-label="Distorção WebGL">
      <div className="distortion__inner app-grid">
        <h2 className="distortion__heading t-h2">Distorça qualquer coisa</h2>

        <div className="distortion__dock">
          <DualSwitch
            size="l"
            options={[...DISTORTION_MODES]}
            activeIndex={distortionMode}
            onSelect={(idx) => setManualDistortionMode(idx)}
            ariaLabel="Modo de distorção"
          />

          <div className="distortion__amount" aria-hidden="true">
            <div className="distortion__amount-fill" style={{ width: `${fillPct.toFixed(1)}%` }} />
            <span className="distortion__amount-label t-label">Intensidade</span>
            <span className="distortion__amount-value">{distortionAmount}%</span>
          </div>
        </div>
      </div>
    </section>
  );
}
