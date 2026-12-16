import type { MouseEvent } from 'react';

interface RollLinkProps {
  href?: string;
  label: string;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
  target?: string;
  rel?: string;
}

export function RollLink({ href = '#', label, onClick, className = '', target, rel }: RollLinkProps) {
  return (
    <a href={href} target={target} rel={rel} onClick={onClick} className={`app-link app-link--roll ${className}`}>
      <span className="app-link__track">
        <span className="app-link__line">{label}</span>
        <span className="app-link__line app-link__line--clone" aria-hidden="true">
          {label}
        </span>
      </span>
    </a>
  );
}
