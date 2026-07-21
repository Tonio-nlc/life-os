import type { EtatHabitude, EntreeJournal } from "@/lib/serie";
import { calculeSerie } from "@/lib/serie";
import type { DomaineId } from "@/lib/domaines";
import { ajouterJours } from "@/lib/jour";
import type { SupabaseClient } from "@supabase/supabase-js";

export type HabitudeRow = {
  id: string;
  libelle: string;
  domaine_id: DomaineId;
  actif: boolean;
  ordre: number;
};

export type HabitudeDuJour = HabitudeRow & {
  etat: EtatHabitude | null;
  serie: number;
  journal: EntreeJournal[];
};

const HISTORIQUE_JOURS = 120;

export async function chargerHabitudesDuJour(
  supabase: SupabaseClient,
  jour: string,
): Promise<HabitudeDuJour[]> {
  const { data: habitudes, error } = await supabase
    .from("habitudes")
    .select("id, libelle, domaine_id, actif, ordre")
    .eq("actif", true)
    .order("ordre")
    .order("libelle");

  if (error) throw error;
  if (!habitudes?.length) return [];

  const ids = habitudes.map((h) => h.id);
  const depuis = ajouterJours(jour, -(HISTORIQUE_JOURS - 1));

  const { data: journal, error: journalError } = await supabase
    .from("habitude_journal")
    .select("habitude_id, jour, etat")
    .in("habitude_id", ids)
    .gte("jour", depuis)
    .lte("jour", jour);

  if (journalError) throw journalError;

  const parHabitude = new Map<string, EntreeJournal[]>();
  for (const e of journal ?? []) {
    const liste = parHabitude.get(e.habitude_id) ?? [];
    liste.push({ jour: e.jour, etat: e.etat as EtatHabitude });
    parHabitude.set(e.habitude_id, liste);
  }

  return habitudes.map((h) => {
    const entries = parHabitude.get(h.id) ?? [];
    const today = entries.find((e) => e.jour === jour);
    return {
      id: h.id,
      libelle: h.libelle,
      domaine_id: h.domaine_id as DomaineId,
      actif: h.actif,
      ordre: h.ordre,
      etat: today ? (today.etat as EtatHabitude) : null,
      serie: calculeSerie(entries, jour),
      journal: entries,
    };
  });
}

export async function chargerToutesHabitudes(
  supabase: SupabaseClient,
): Promise<HabitudeRow[]> {
  const { data, error } = await supabase
    .from("habitudes")
    .select("id, libelle, domaine_id, actif, ordre")
    .order("ordre")
    .order("libelle");

  if (error) throw error;
  return (data ?? []).map((h) => ({
    ...h,
    domaine_id: h.domaine_id as DomaineId,
  }));
}
