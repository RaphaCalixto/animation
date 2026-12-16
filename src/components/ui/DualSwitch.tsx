import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export interface DualSwitchOption {
  label: string;
  badge?: string;
}

interface DualSwitchProps {
  options: Array<string | DualSwitchOption>;
  activeIndex: number;
  onSelect?: (index: number) => void;
  size?: 'm' | 'l' | 's';
  ariaLabel?: string;
  className?: string;
  inert?: boolean;
}

export function DualSwitch({
  options,
  activeIndex,
  onSelect,
  size = 'm',
  ariaLabel,
  className = '',
  inert = false,
}: DualSwitchProps) {
  const darkLayerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [pillMetrics, setPillMetrics] = useState({ left: 0, width: 0, layerWidth: 1 });

  const measure = useCallback(() => {
    const darkLayer = darkLayerRef.current;
    const activeEl = itemRefs.current[activeIndex];
    if (!darkLayer || !activeEl) return;
    setPillMetrics({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      layerWidth: Math.max(1, darkLayer.offsetWidth),
    });
  }, [activeIndex]);

  useLayoutEffect(() => {
    measure();
  }, [measure, options.length]);

  useEffect(() => {
    const darkLayer = darkLayerRef.current;
    if (!darkLayer || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(darkLayer);
    itemRefs.current.forEach((el) => {
      if (el) ro.observe(el);
    });
    document.fonts?.ready?.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  const clipRight = Math.max(0, pillMetrics.layerWidth - (pillMetrics.left + pillMetrics.width));
  const clipInset = `inset(0px ${clipRight}px 0px ${pillMetrics.left}px round 999px)`;

  return (
    <div
      className={`app-switch app-switch--${size} ${className}`}
      role={inert ? undefined : 'radiogroup'}
      aria-label={ariaLabel}
      aria-hidden={inert || undefined}
    >
      <div
        className="app-switch__pill"
        aria-hidden="true"
        style={{
          width: `${pillMetrics.width}px`,
          transform: `translate3d(${pillMetrics.left}px, 0, 0)`,
        }}
      />

      {/* Base dark-ink options */}
      <div ref={darkLayerRef} className="app-switch__layer app-switch__dark">
        {options.map((opt, idx) => {
          const item = typeof opt === 'string' ? { label: opt } : opt;
          return (
            <button
              key={item.label}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              type="button"
              tabIndex={inert ? -1 : 0}
              role={inert ? undefined : 'radio'}
              aria-checked={inert ? undefined : idx === activeIndex}
              className="app-switch__item"
              onClick={() => onSelect?.(idx)}
            >
              <span>{item.label}</span>
              {item.badge && <span className="app-switch__badge">{item.badge}</span>}
            </button>
          );
        })}
      </div>

      {/* Clipped white-ink duplicate layer synchronized with active pill */}
      <div
        className="app-switch__layer app-switch__light"
        aria-hidden="true"
        style={{ clipPath: clipInset }}
      >
        {options.map((opt) => {
          const item = typeof opt === 'string' ? { label: opt } : opt;
          return (
            <span key={item.label} className="app-switch__item">
              <span>{item.label}</span>
              {item.badge && <span className="app-switch__badge">{item.badge}</span>}
            </span>
          );
        })}
      </div>
    </div>
  );
}
