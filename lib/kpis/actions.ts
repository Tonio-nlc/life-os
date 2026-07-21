"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { RythmeKpi } from "@/lib/kpis/queries";
import { jourLogique, lundiDe } from "@/lib/jour";

function revalidate() {
  revalidatePath("/");
  revalidatePath("/modifier");
}

export async function creerKpi(input: {
  objectif_id: string;
  libelle: string;
  cible: number;
  unite?: string;
  rythme: RythmeKpi;
}) {
  const libelle = input.libelle.trim();
  if (!libelle) return { error: "Libellé requis.", kpi: null };
  if (!(input.cible > 0)) return { error: "Cible > 0 requise.", kpi: null };

  const supabase = await createClient();
  const { data: max } = await supabase
    .from("kpis")
    .select("ordre")
    .eq("objectif_id", input.objectif_id)
    .order("ordre", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from("kpis")
    .insert({
      objectif_id: input.objectif_id,
      libelle,
      cible: input.cible,
      unite: input.unite?.trim() || null,
      rythme: input.rythme,
      actif: true,
      ordre: (max?.ordre ?? -1) + 1,
    })
    .select("id, objectif_id, libelle, cible, unite, rythme, actif, ordre")
    .single();

  if (error) return { error: error.message, kpi: null };
  revalidate();
  return { error: null, kpi: data };
}

export async function majKpi(input: {
  id: string;
  objectif_id: string;
  libelle: string;
  cible: number;
  unite: string | null;
  rythme: RythmeKpi;
  actif: boolean;
}) {
  const libelle = input.libelle.trim();
  if (!libelle) return { error: "Libellé requis." };
  if (!(input.cible > 0)) return { error: "Cible > 0 requise." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("kpis")
    .update({
      objectif_id: input.objectif_id,
      libelle,
      cible: input.cible,
      unite: input.unite,
      rythme: input.rythme,
      actif: input.actif,
    })
    .eq("id", input.id);

  if (error) return { error: error.message };
  revalidate();
  return { error: null };
}

export async function supprimerKpi(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("kpis").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidate();
  return { error: null };
}

/** Saisie mesure : jour logique (KPI jour) ou lundi de la semaine (KPI semaine). */
export async function saisirMesureKpi(input: {
  kpi_id: string;
  valeur: number;
  rythme: RythmeKpi;
}) {
  if (input.valeur < 0) return { error: "Valeur ≥ 0." };

  const jour = jourLogique();
  const periode = input.rythme === "semaine" ? lundiDe(jour) : jour;
  const supabase = await createClient();

  const { error } = await supabase.from("kpi_mesures").upsert(
    {
      kpi_id: input.kpi_id,
      periode,
      valeur: input.valeur,
      maj_le: new Date().toISOString(),
    },
    { onConflict: "kpi_id,periode" },
  );

  if (error) return { error: error.message };
  revalidate();
  return { error: null, periode };
}
