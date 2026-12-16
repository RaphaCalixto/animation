import { CATEGORY_LABELS, scrollToStoryProgress } from '../../engine/scrollStore';
import { MiniRuler } from '../ui/MiniRuler';

interface CategoriesSectionProps {
  active: boolean;
  activeCategory: number;
}

export function CategoriesSection({ active, activeCategory }: CategoriesSectionProps) {
  const handleSelect = (idx: number) => {
    const start = 0.14;
    const end = 0.345;
    const span = (end - start) / CATEGORY_LABELS.length;
    scrollToStoryProgress(start + (idx + 0.5) * span, 0.85);
  };

  return (
    <section className={`story__section categories ${active ? 'is-on' : ''}`} aria-label="Categorias de movimento">
      <div className="categories__inner app-grid">
        <div className="categories__left">
          <div className="categories__ruler-wrap">
            <MiniRuler ticks={37} activeRatio={activeCategory / Math.max(1, CATEGORY_LABELS.length - 1)} />
          </div>

          <ul className="categories__list">
            {CATEGORY_LABELS.map((label, idx) => {
              const isSelected = idx === activeCategory;
              const dist = Math.abs(idx - activeCategory);
              const rowOpacity = isSelected ? 1 : dist === 1 ? 0.52 : dist === 2 ? 0.38 : 0.26;
              return (
                <li
                  key={label}
                  className={`categories__row ${isSelected ? 'is-active' : ''}`}
                  style={{ opacity: rowOpacity }}
                >
                  <span className="categories__arrow" aria-hidden="true">
                    →
                  </span>
                  <button
                    type="button"
                    className="categories__pick t-h2"
                    onClick={() => handleSelect(idx)}
                    aria-current={isSelected ? 'true' : undefined}
                  >
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="categories__field" aria-hidden="true" />
      </div>
    </section>
  );
}
