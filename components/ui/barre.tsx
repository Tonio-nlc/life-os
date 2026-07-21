type Props = {
  pct: number;
  couleur: string;
  h?: number;
};

export function Barre({ pct, couleur, h = 4 }: Props) {
  const w = Math.min(Math.max(pct, 0), 1) * 100;
  return (
    <div
      className="overflow-hidden rounded-full bg-white/[0.07]"
      style={{ height: h, borderRadius: h }}
    >
      <div
        className="h-full transition-[width] duration-700 ease-[cubic-bezier(.2,.8,.2,1)]"
        style={{
          width: `${w}%`,
          background: couleur,
          borderRadius: h,
        }}
      />
    </div>
  );
}
