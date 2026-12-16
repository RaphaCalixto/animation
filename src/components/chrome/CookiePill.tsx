import { useState } from 'react';

export function CookiePill() {
  const [dismissed, setDismissed] = useState(false);
  const [managing, setManaging] = useState(false);

  if (dismissed) return null;

  return (
    <aside className="cookie-pill" aria-label="Preferências de cookies">
      {!managing ? (
        <>
          <span className="cookie-pill__text">Podemos usar cookies de análise?</span>
          <div className="cookie-pill__actions">
            <button type="button" className="cookie-pill__btn" onClick={() => setManaging(true)}>
              Gerenciar
            </button>
            <button type="button" className="cookie-pill__btn" onClick={() => setDismissed(true)}>
              Recusar
            </button>
            <button
              type="button"
              className="cookie-pill__btn cookie-pill__btn--accept"
              onClick={() => setDismissed(true)}
            >
              Aceitar
            </button>
          </div>
        </>
      ) : (
        <>
          <span className="cookie-pill__text">Essenciais ativos · Análise opcional</span>
          <div className="cookie-pill__actions">
            <button type="button" className="cookie-pill__btn" onClick={() => setManaging(false)}>
              Voltar
            </button>
            <button
              type="button"
              className="cookie-pill__btn cookie-pill__btn--accept"
              onClick={() => setDismissed(true)}
            >
              Salvar
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
