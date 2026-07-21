type Props = {
  pct: number;
  couleur: string;
  taille?: number;
  epaisseur?: number;
  children?: React.ReactNode;
};

export function Anneau({
  pct,
  couleur,
  taille = 54,
  epaisseur = 5,
  children,
}: Props) {
  const r = (taille - epaisseur) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.min(Math.max(pct, 0), 1));

  return (
    <div
      className="relative shrink-0"
      style={{ width: taille, height: taille }}
    >
      <svg
        width={taille}
        height={taille}
        className="-rotate-90"
        aria-hidden
      >
        <circle
          cx={taille / 2}
          cy={taille / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,.07)"
          strokeWidth={epaisseur}
        />
        <circle
          cx={taille / 2}
          cy={taille / 2}
          r={r}
          fill="none"
          stroke={couleur}
          strokeWidth={epaisseur}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-[cubic-bezier(.2,.8,.2,1)]"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  );
}
