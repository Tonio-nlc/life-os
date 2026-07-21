import type { DomaineId } from "@/lib/domaines";
import type { SupabaseClient } from "@supabase/supabase-js";

export type StatutObjectif = "actif" | "atteint" | "abandonne";

export type JalonRow = {
  id: string;
  objectif_id: string;
  titre: string;
  ordre: number;
  franchi_le: string | null;
};

export type ResultatCleRow = {
  id: string;
  objectif_id: string;
  libelle: string;
  depart: number;
  valeur: number;
  cible: number;
  unite: string | null;
  decroissant: boolean;
};

export type ObjectifRow = {
  id: string;
  domaine_id: DomaineId;
  titre: string;
  echeance: string;
  statut: StatutObjectif;
  jalons: JalonRow[];
  resultats_cles: ResultatCleRow[];
};

export async function chargerObjectifs(
  supabase: SupabaseClient,
): Promise<ObjectifRow[]> {
  const { data, error } = await supabase
    .from("objectifs")
    .select(
      `
      id, domaine_id, titre, echeance, statut,
      jalons ( id, objectif_id, titre, ordre, franchi_le ),
      resultats_cles ( id, objectif_id, libelle, depart, valeur, cible, unite, decroissant )
    `,
    )
    .order("echeance");

  if (error) throw error;

  return (data ?? []).map((o) => ({
    id: o.id,
    domaine_id: o.domaine_id as DomaineId,
    titre: o.titre,
    echeance: o.echeance,
    statut: o.statut as StatutObjectif,
    jalons: ((o.jalons as JalonRow[]) ?? []).slice().sort((a, b) => a.ordre - b.ordre),
    resultats_cles: ((o.resultats_cles as ResultatCleRow[]) ?? []).map((r) => ({
      ...r,
      depart: Number(r.depart),
      valeur: Number(r.valeur),
      cible: Number(r.cible),
    })),
  }));
}

export async function chargerObjectifsActifsLegers(
  supabase: SupabaseClient,
): Promise<{ id: string; titre: string; domaine_id: DomaineId }[]> {
  const { data, error } = await supabase
    .from("objectifs")
    .select("id, titre, domaine_id")
    .eq("statut", "actif")
    .order("echeance");

  if (error) throw error;
  return (data ?? []).map((o) => ({
    id: o.id,
    titre: o.titre,
    domaine_id: o.domaine_id as DomaineId,
  }));
}
