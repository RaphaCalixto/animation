import { MagneticButton } from '../ui/MagneticButton';

interface StartSectionProps {
  onOpenEditor: () => void;
}

export function StartSection({ onOpenEditor }: StartSectionProps) {
  return (
    <section id="contato" className="start" aria-label="Começar agora">
      <div className="start__inner">
        <h2 className="start__heading t-h1">
          Coloque seu trabalho.
          <br />
          Veja até onde ele{' '}
          <span className="start__paren">
            (
            <span className="start__marquee" aria-label="move">
              <span className="start__marquee-track">
                <span>move&nbsp;&nbsp;&nbsp;</span>
                <span aria-hidden="true">move&nbsp;&nbsp;&nbsp;</span>
              </span>
            </span>
            )
          </span>
        </h2>

        <p className="start__sub t-paragraph">
          Sem cadastro. Sem configuração. Nada para ajustar antes.
        </p>

        <div className="start__actions">
          <MagneticButton variant="primary" onClick={onOpenEditor}>
            Começar a criar
          </MagneticButton>
          <MagneticButton variant="glass" onClick={onOpenEditor}>
            Explorar presets
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
