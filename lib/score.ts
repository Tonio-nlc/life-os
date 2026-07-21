import { DOMAINES, type DomaineId } from "@/lib/domaines";

/** Taux d'un KPI, plafonné à 1. Mesure absente = 0. */
export function tauxKpi(valeur: number, cible: number): number {
  if (cible <= 0) return 0;
  return Math.min(valeur / cible, 1);
}

/** Part habitude : ❌ 0 · 🟡 0,5 · ✅ 1. Non saisi = 0. */
export function tauxHabitude(etat: number | null | undefined): number {
  if (etat == null) return 0;
  return etat / 2;
}

export type KpiPourScore = {
  domaine_id: DomaineId;
  valeur: number;
  cible: number;
};

export type HabitudePourScore = {
  domaine_id: DomaineId;
  etat: number | null;
};

/**
 * Score du jour : 60 % KPI quotidiens + 40 % habitudes.
 * Aligné sur v_score_jour — parties absentes = 0.
 */
export function calculeScoreJour(
  kpisJour: KpiPourScore[],
  habitudes: HabitudePourScore[],
): number {
  const partKpi =
    kpisJour.length === 0
      ? 0
      : kpisJour.reduce((a, k) => a + tauxKpi(k.valeur, k.cible), 0) /
        kpisJour.length;
  const partHab =
    habitudes.length === 0
      ? 0
      : habitudes.reduce((a, h) => a + tauxHabitude(h.etat), 0) /
        habitudes.length;
  return Math.round((partKpi * 0.6 + partHab * 0.4) * 100);
}

export type AnneauDomaine = {
  domaine_id: DomaineId;
  pct: number;
  couleur: string;
};

/** Anneaux : moyenne des taux KPI jour + habitudes du domaine. */
export function calculeAnneaux(
  kpisJour: KpiPourScore[],
  habitudes: HabitudePourScore[],
): AnneauDomaine[] {
  return (Object.keys(DOMAINES) as DomaineId[]).map((domaine_id) => {
    const kp = kpisJour.filter((k) => k.domaine_id === domaine_id);
    const hb = habitudes.filter((h) => h.domaine_id === domaine_id);
    const n = kp.length + hb.length;
    const couleur = DOMAINES[domaine_id].c;
    if (!n) return { domaine_id, pct: 0, couleur };
    const s =
      kp.reduce((a, k) => a + tauxKpi(k.valeur, k.cible), 0) +
      hb.reduce((a, h) => a + tauxHabitude(h.etat), 0);
    return { domaine_id, pct: s / n, couleur };
  });
}

export function couleurScore(score: number): string {
  if (score >= 70) return DOMAINES.sante.c;
  if (score >= 45) return DOMAINES.fond.c;
  return "#F0565B";
}
