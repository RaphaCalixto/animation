import type { CSSProperties } from 'react';

interface BrandMarkProps {
  variant?: 'dark' | 'light';
  showWordmark?: boolean;
  className?: string;
  markOnlyOnMobile?: boolean;
}

export function BrandMark({
  variant = 'dark',
  showWordmark = true,
  className = '',
  markOnlyOnMobile = false,
}: BrandMarkProps) {
  const isDark = variant === 'dark';
  const fillBg = isDark ? '#000000' : '#ffffff';
  const fillStroke = isDark ? '#ffffff' : '#000000';
  const textColor = isDark ? 'var(--fg)' : 'var(--inverse-fg)';

  return (
    <span
      className={`brand-lockup ${markOnlyOnMobile ? 'brand-lockup--mobile-mark' : ''} ${className}`}
      style={{ '--brand-ink': textColor } as CSSProperties}
    >
      <svg
        className="brand-lockup__mark"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill={fillBg} />
        {/* Radial fanned motion cards mark */}
        <g transform="translate(32 41)">
          <rect x="-4.5" y="-27" width="9" height="17" rx="2.5" fill={fillStroke} transform="rotate(-48)" opacity="0.45" />
          <rect x="-4.5" y="-27" width="9" height="17" rx="2.5" fill={fillStroke} transform="rotate(-24)" opacity="0.72" />
          <rect x="-4.5" y="-27" width="9" height="17" rx="2.5" fill={fillStroke} transform="rotate(0)" />
          <rect x="-4.5" y="-27" width="9" height="17" rx="2.5" fill={fillStroke} transform="rotate(24)" opacity="0.72" />
          <rect x="-4.5" y="-27" width="9" height="17" rx="2.5" fill={fillStroke} transform="rotate(48)" opacity="0.45" />
        </g>
      </svg>
      {showWordmark && <span className="brand-lockup__wordmark">premotio</span>}
    </span>
  );
}
