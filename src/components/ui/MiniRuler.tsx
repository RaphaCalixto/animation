interface MiniRulerProps {
  ticks?: number;
  activeRatio?: number;
  className?: string;
}

export function MiniRuler({ ticks = 25, activeRatio = 0, className = '' }: MiniRulerProps) {
  return (
    <div className={`app-ruler ${className}`} aria-hidden="true">
      {Array.from({ length: ticks }).map((_, i) => {
        const ratio = i / Math.max(1, ticks - 1);
        const dist = Math.abs(ratio - activeRatio);
        const isActive = dist < 0.08;
        const isMajor = i % 4 === 0;
        return (
          <span
            key={i}
            className={`app-ruler__tick ${isMajor ? 'is-major' : ''} ${isActive ? 'is-active' : ''}`}
          />
        );
      })}
    </div>
  );
}
