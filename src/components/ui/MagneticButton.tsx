import { useRef, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react';

interface MagneticButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'glass' | 'ghost';
  arrow?: boolean;
  children: ReactNode;
}

export function MagneticButton({
  variant = 'primary',
  arrow = true,
  className = '',
  children,
  onMouseMove,
  onMouseLeave,
  ...rest
}: MagneticButtonProps) {
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      el.style.setProperty('--pull-start', `${nx < 0 ? Math.abs(nx) * 6 : 0}px`);
      el.style.setProperty('--pull-end', `${nx > 0 ? nx * 6 : 0}px`);
      el.style.setProperty('--pull-x', `${(nx * 3.5).toFixed(2)}px`);
      el.style.setProperty('--pull-y', `${(ny * 2).toFixed(2)}px`);
    }
    onMouseMove?.(e);
  };

  const handleLeave = (e: MouseEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    if (el) {
      el.style.setProperty('--pull-start', '0px');
      el.style.setProperty('--pull-end', '0px');
      el.style.setProperty('--pull-x', '0px');
      el.style.setProperty('--pull-y', '0px');
    }
    onMouseLeave?.(e);
  };

  return (
    <button
      ref={btnRef}
      type="button"
      className={`app-button app-button--${variant} ${className}`}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      {...rest}
    >
      <span className="app-button__skin" aria-hidden="true" />
      <span className="app-button__content">
        <span>{children}</span>
        {arrow && (
          <span className="app-button__arrow" aria-hidden="true">
            →
          </span>
        )}
      </span>
    </button>
  );
}
