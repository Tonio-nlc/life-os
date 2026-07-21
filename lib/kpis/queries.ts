import type { DomaineId } from "@/lib/domaines";
import { ajouterJours, lundiDe } from "@/lib/jour";
import { calculeScoreJour } from "@/lib/score";
import type { HabitudeDuJour } from "@/lib/habitudes/queries";
import type { SupabaseClient } from "@supabase/supabase-js";

export type RythmeKpi = "jour" | "semaine";

export type KpiRow = {
  id: string;
  objectif_id: string;
  libelle: string;
  cible: number;
  unite: string | null;
  rythme: RythmeKpi;
  actif: boolean;
  ordre: number;
  objectif_titre?: string;
  domaine_id?: DomaineId;
};

export type KpiMesureJour = KpiRow & {
  domaine_id: DomaineId;
  objectif_titre: string;
  periode: string;
  valeur: number;
};

export async function chargerKpis(
  supabase: SupabaseClient,
): Promise<KpiRow[]> {
  const { data, error } = await supabase
    .from("kpis")
    .select(
      `
      id, objectif_id, libelle, cible, unite, rythme, actif, ordre,
      objectifs ( titre, domaine_id )
    `,
    )
    .order("ordre")
    .order("libelle");

  if (error) throw error;

  return (data ?? []).map((k) => {
    const obj = k.objectifs as unknown as {
      titre: string;
      domaine_id: string;
    } | null;
    return {
      id: k.id,
      objectif_id: k.objectif_id,
      libelle: k.libelle,
      cible: Number(k.cible),
      unite: k.unite,
      rythme: k.rythme as RythmeKpi,
      actif: k.actif,
      ordre: k.ordre,
      objectif_titre: obj?.titre,
      domaine_id: obj?.domaine_id as DomaineId | undefined,
    };
  });
}

export async function chargerKpisDuJour(
  supabase: SupabaseClient,
  jour: string,
): Promise<{ jour: KpiMesureJour[]; semaine: KpiMesureJour[] }> {
  const { data: kpis, error } = await supabase
    .from("kpis")
    .select(
      `
      id, objectif_id, libelle, cible, unite, rythme, actif, ordre,
      objectifs!inner ( titre, domaine_id, statut )
    `,
    )
    .eq("actif", true)
    .eq("objectifs.statut", "actif")
    .order("ordre")
    .order("libelle");

  if (error) throw error;
  if (!kpis?.length) return { jour: [], semaine: [] };

  const ids = kpis.map((k) => k.id);
  const lundi = lundiDe(jour);
  const depuis = ajouterJours(jour, -6);

  const { data: mesures, error: mErr } = await supabase
    .from("kpi_mesures")
    .select("kpi_id, periode, valeur")
    .in("kpi_id", ids)
    .gte("periode", depuis)
    .lte("periode", jour);

  if (mErr) throw mErr;

  // Also fetch weekly measures keyed by Monday (may be before `depuis` if week starts earlier — lundi is within range for current week)
  const { data: mesuresSem, error: sErr } = await supabase
    .from("kpi_mesures")
    .select("kpi_id, periode, valeur")
    .in("kpi_id", ids)
    .eq("periode", lundi);

  if (sErr) throw sErr;

  const mesureAuj = new Map<string, number>();
  for (const m of mesures ?? []) {
    if (m.periode === jour) mesureAuj.set(m.kpi_id, Number(m.valeur));
  }
  const mesureLundi = new Map<string, number>();
  for (const m of mesuresSem ?? []) {
    mesureLundi.set(m.kpi_id, Number(m.valeur));
  }

  const mapOne = (
    k: (typeof kpis)[number],
    periode: string,
    valeur: number,
  ): KpiMesureJour => {
    const obj = k.objectifs as unknown as {
      titre: string;
      domaine_id: string;
    };
    return {
      id: k.id,
      objectif_id: k.objectif_id,
      libelle: k.libelle,
      cible: Number(k.cible),
      unite: k.unite,
      rythme: k.rythme as RythmeKpi,
      actif: k.actif,
      ordre: k.ordre,
      domaine_id: obj.domaine_id as DomaineId,
      objectif_titre: obj.titre,
      periode,
      valeur,
    };
  };

  const jourList = kpis
    .filter((k) => k.rythme === "jour")
    .map((k) => mapOne(k, jour, mesureAuj.get(k.id) ?? 0));
  const semaineList = kpis
    .filter((k) => k.rythme === "semaine")
    .map((k) => mapOne(k, lundi, mesureLundi.get(k.id) ?? 0));

  return { jour: jourList, semaine: semaineList };
}

/** Scores des 7 derniers jours logiques (du plus ancien au plus récent). */
export async function chargerSparkline(
  supabase: SupabaseClient,
  jour: string,
  habitudes: HabitudeDuJour[],
  kpisJour: KpiMesureJour[],
): Promise<{ jour: string; score: number }[]> {
  const jours: string[] = [];
  for (let i = 6; i >= 0; i--) jours.push(ajouterJours(jour, -i));

  const kpiIds = kpisJour.map((k) => k.id);
  const habIds = habitudes.map((h) => h.id);
  const depuis = jours[0]!;

  const mesuresParJour = new Map<string, Map<string, number>>();
  if (kpiIds.length) {
    const { data, error } = await supabase
      .from("kpi_mesures")
      .select("kpi_id, periode, valeur")
      .in("kpi_id", kpiIds)
      .gte("periode", depuis)
      .lte("periode", jour);
    if (error) throw error;
    for (const m of data ?? []) {
      let row = mesuresParJour.get(m.periode);
      if (!row) {
        row = new Map();
        mesuresParJour.set(m.periode, row);
      }
      row.set(m.kpi_id, Number(m.valeur));
    }
  }

  const habParJour = new Map<string, Map<string, number>>();
  if (habIds.length) {
    const { data, error } = await supabase
      .from("habitude_journal")
      .select("habitude_id, jour, etat")
      .in("habitude_id", habIds)
      .gte("jour", depuis)
      .lte("jour", jour);
    if (error) throw error;
    for (const e of data ?? []) {
      let row = habParJour.get(e.jour);
      if (!row) {
        row = new Map();
        habParJour.set(e.jour, row);
      }
      row.set(e.habitude_id, e.etat);
    }
  }

  return jours.map((j) => {
    const m = mesuresParJour.get(j);
    const h = habParJour.get(j);
    const score = calculeScoreJour(
      kpisJour.map((k) => ({
        domaine_id: k.domaine_id,
        valeur: m?.get(k.id) ?? 0,
        cible: k.cible,
      })),
      habitudes.map((hab) => ({
        domaine_id: hab.domaine_id,
        etat: h?.get(hab.id) ?? null,
      })),
    );
    return { jour: j, score };
  });
}
