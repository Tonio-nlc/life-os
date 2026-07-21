import { Anneau } from "@/components/ui/anneau";
import { formaterJour, initialeJour } from "@/lib/jour";
import {
  calculeAnneaux,
  calculeScoreJour,
  couleurScore,
  type HabitudePourScore,
  type KpiPourScore,
} from "@/lib/score";
import { DOMAINES } from "@/lib/domaines";

type Point = { jour: string; score: number };

type Props = {
  jour: string;
  kpisJour: KpiPourScore[];
  habitudes: HabitudePourScore[];
  /** 7 points, du plus ancien au plus récent ; le dernier est recalculé. */
  historique: Point[];
};

export function CarteScore({
  jour,
  kpisJour,
  habitudes,
  historique,
}: Props) {
  const score = calculeScoreJour(kpisJour, habitudes);
  const anneaux = calculeAnneaux(kpisJour, habitudes);
  const points = [
    ...historique.slice(0, -1),
    { jour, score },
  ];
  const horsAuj = points.slice(0, -1);
  const moyenne =
    horsAuj.length === 0
      ? score
      : Math.round(horsAuj.reduce((a, p) => a + p.score, 0) / horsAuj.length);

  return (
    <section className="rounded-2xl border border-white/[0.06] bg-[#131923] p-[22px]">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-display text-[12px] font-semibold uppercase tracking-[0.16em] text-[#6C7A8C]">
            {formaterJour(jour)}
          </p>
          <div
            className="mt-2 font-display text-[86px] font-bold leading-[0.88] tracking-[-0.02em]"
            style={{ color: couleurScore(score) }}
          >
            {score}
            <span className="ml-1 text-[26px] text-[#6C7A8C]">/100</span>
          </div>
          <p className="mt-2 text-[13px] text-[#8A97A8]">
            Moyenne 7 jours · {moyenne}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {anneaux.map((a) => (
            <Anneau key={a.domaine_id} pct={a.pct} couleur={a.couleur}>
              <span
                className="font-display text-[15px] font-semibold"
                style={{ color: DOMAINES[a.domaine_id].c }}
              >
                {Math.round(a.pct * 100)}
              </span>
            </Anneau>
          ))}
        </div>
      </div>

      <div className="mt-5 flex h-[46px] items-end gap-1.5">
        {points.map((p, i) => {
          const dernier = i === points.length - 1;
          const avantDernier = i === points.length - 2;
          return (
            <div
              key={p.jour}
              className="grid flex-1 justify-items-center gap-1.5"
            >
              <div
                className="w-full rounded-[3px]"
                style={{
                  height: Math.max(p.score * 0.4, 2),
                  background: dernier
                    ? "rgba(255,255,255,.09)"
                    : p.score >= 70
                      ? DOMAINES.sante.c
                      : p.score >= 45
                        ? DOMAINES.fond.c
                        : "#F0565B",
                  opacity: avantDernier ? 1 : 0.55,
                }}
              />
              <span className="text-[10px] text-[#5A6675]">
                {initialeJour(p.jour)}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
