import { useState } from 'react';
import { BrandMark } from '../ui/BrandMark';
import { MagneticButton } from '../ui/MagneticButton';
import { RollLink } from '../ui/RollLink';
import { scrollToStoryProgress, scrollToTarget } from '../../engine/scrollStore';

interface NavbarProps {
  visible: boolean;
  onOpenEditor: () => void;
  onOpenAuthInfo: () => void;
}

const NAV_ITEMS = [
  { label: 'Biblioteca', type: 'story' as const, target: 0.092 },
  { label: 'Como funciona', type: 'story' as const, target: 0.435 },
  { label: 'MCP', type: 'story' as const, target: 0.72 },
  { label: 'Preços', type: 'anchor' as const, target: '#precos' },
  { label: 'Contato', type: 'anchor' as const, target: '#contato' },
];

export function Navbar({ visible, onOpenEditor, onOpenAuthInfo }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNav = (item: (typeof NAV_ITEMS)[number]) => {
    setMenuOpen(false);
    if (item.type === 'story') {
      scrollToStoryProgress(item.target, 1.25);
    } else {
      scrollToTarget(item.target, 1.25);
    }
  };

  return (
    <>
      <header className={`app-nav ${visible ? 'is-visible' : ''}`}>
        <div className="app-nav__bar">
          <a
            href="#top"
            className="app-nav__brand"
            aria-label="premotio — início"
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
              scrollToTarget(0, 1.2);
            }}
          >
            <BrandMark variant="dark" showWordmark markOnlyOnMobile />
          </a>

          <nav className="app-nav__links" aria-label="Navegação principal">
            {NAV_ITEMS.map((item) => (
              <RollLink
                key={item.label}
                label={item.label}
                href={item.type === 'anchor' ? item.target : '#'}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item);
                }}
              />
            ))}
          </nav>

          <div className="app-nav__actions">
            <MagneticButton variant="ghost" arrow={false} className="app-nav__signin" onClick={onOpenAuthInfo}>
              Entrar
            </MagneticButton>
            <MagneticButton variant="primary" onClick={onOpenEditor}>
              Abrir premotio
            </MagneticButton>
            <button
              type="button"
              className={`app-nav__burger ${menuOpen ? 'is-open' : ''}`}
              aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
            >
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile glass drawer */}
      <div className={`app-menu__panel ${menuOpen ? 'is-open' : ''}`} aria-hidden={!menuOpen}>
        <nav className="app-menu__list" aria-label="Menu mobile">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.label}
              type="button"
              className="app-menu__item t-h3"
              onClick={() => handleNav(item)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="app-menu__footer">
          <MagneticButton
            variant="glass"
            arrow={false}
            onClick={() => {
              setMenuOpen(false);
              onOpenAuthInfo();
            }}
          >
            Entrar
          </MagneticButton>
          <MagneticButton
            variant="primary"
            onClick={() => {
              setMenuOpen(false);
              onOpenEditor();
            }}
          >
            Abrir premotio
          </MagneticButton>
        </div>
      </div>
    </>
  );
}
