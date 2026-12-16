import { useState } from 'react';
import { DualSwitch } from '../ui/DualSwitch';
import { MagneticButton } from '../ui/MagneticButton';
import { PriceRoll } from '../ui/PriceRoll';

interface PricingSectionProps {
  onOpenEditor: () => void;
  onOpenAuthInfo: () => void;
}

export function PricingSection({ onOpenEditor, onOpenAuthInfo }: PricingSectionProps) {
  const [yearly, setYearly] = useState(true);

  return (
    <section id="precos" className="pricing" aria-label="Planos e preços">
      <div className="pricing__inner">
        <header className="pricing__header">
          <h2 className="pricing__title t-h2">
            Experimente o editor inteiro antes de pedirmos seu e-mail
          </h2>
          <p className="pricing__lead t-paragraph">
            Sem cartão. Crie algo primeiro. Decida o que precisa depois.
          </p>

          <div className="pricing__toggle">
            <DualSwitch
              options={[
                { label: 'Mensal' },
                { label: 'Anual', badge: '−33%' },
              ]}
              activeIndex={yearly ? 1 : 0}
              onSelect={(idx) => setYearly(idx === 1)}
              ariaLabel="Período de cobrança"
            />
          </div>
        </header>

        <div className="pricing__grid">
          {/* Guest */}
          <article className="pricing__card">
            <div className="pricing__card-top">
              <span className="pricing__tier t-label">Visitante</span>
              <div className="pricing__price t-h2">R$ 0</div>
              <p className="pricing__tagline t-paragraph">Apenas experimente</p>
            </div>

            <ul className="pricing__features t-label">
              <li>Sem criar conta</li>
              <li>Suas próprias mídias e capas</li>
              <li>Funciona direto no navegador</li>
              <li>Projetos salvos localmente</li>
              <li>Exportação até 720p MP4, 10 por mês</li>
            </ul>

            <div className="pricing__cta">
              <MagneticButton variant="glass" onClick={onOpenEditor}>
                Abrir premotio
              </MagneticButton>
            </div>
          </article>

          {/* Free */}
          <article className="pricing__card">
            <div className="pricing__card-top">
              <span className="pricing__tier t-label">Grátis</span>
              <div className="pricing__price t-h2">R$ 0</div>
              <p className="pricing__tagline t-paragraph">Salve seu progresso</p>
            </div>

            <ul className="pricing__features t-label">
              <li>Projetos na nuvem</li>
              <li>Acesso em qualquer dispositivo</li>
              <li>1 GB de armazenamento de mídia</li>
              <li>Exportação até 720p MP4, 10 por mês</li>
            </ul>

            <div className="pricing__cta">
              <MagneticButton variant="glass" onClick={onOpenAuthInfo}>
                Criar conta grátis
              </MagneticButton>
            </div>
          </article>

          {/* Pro */}
          <article className="pricing__card is-pro">
            <div className="pricing__card-top">
              <span className="pricing__tier t-label">Pro</span>
              <div className="pricing__price t-h2">
                <PriceRoll yearly={yearly} />
                <span className="pricing__per t-label"> / mês</span>
              </div>
              <p className="pricing__tagline t-paragraph">
                {yearly ? 'R$ 636 cobrados anualmente' : 'Cobrado mensalmente'}
              </p>
            </div>

            <ul className="pricing__features t-label">
              <li>Remova todos os limites</li>
              <li>50 GB de armazenamento de mídia</li>
              <li>Exportações ilimitadas</li>
              <li>Até 4K em 60 FPS, MP4 e WebM</li>
              <li>Apps de IA conectados (MCP)</li>
            </ul>

            <div className="pricing__cta">
              <MagneticButton variant="primary" onClick={onOpenEditor}>
                Assinar Pro
              </MagneticButton>
            </div>
          </article>
        </div>

        <p className="pricing__fineprint t-meta">
          Valores em BRL com conversão estimada. Reembolso integral em até 14 dias após o primeiro pagamento.
        </p>
      </div>
    </section>
  );
}
