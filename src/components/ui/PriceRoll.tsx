interface PriceRollProps {
  yearly: boolean;
}

export function PriceRoll({ yearly }: PriceRollProps) {
  return (
    <span className="price-roll" aria-label={yearly ? 'R$ 53' : 'R$ 79'}>
      <span className="price-roll__currency">R$&nbsp;</span>
      <span className="price-roll__mask">
        <span className={`price-roll__stack ${yearly ? 'is-yearly' : ''}`}>
          <span>79</span>
          <span>53</span>
        </span>
      </span>
    </span>
  );
}
