interface DevicesSectionProps {
  active: boolean;
}

export function DevicesSection({ active }: DevicesSectionProps) {
  return (
    <section className={`story__section devices ${active ? 'is-on' : ''}`} aria-label="Em qualquer dispositivo">
      <div className="devices__inner app-grid">
        <h2 className="devices__heading t-h2">Em qualquer → dispositivo</h2>

        <div className="devices__bottom">
          <div className="devices__copy">
            <p className="t-paragraph">
              Comece no desktop. Continue no tablet. Finalize no celular.
            </p>
            <p className="devices__copy-muted t-paragraph">
              Crie uma conta gratuita e seus projetos acompanham você, com 1 GB de armazenamento na nuvem.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
