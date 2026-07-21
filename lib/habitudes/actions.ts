"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { DomaineId } from "@/lib/domaines";
import type { EtatHabitude } from "@/lib/serie";
import { jourLogique } from "@/lib/jour";

function revalidateHabitudes() {
  revalidatePath("/");
  revalidatePath("/modifier");
}

export async function creerHabitude(input: {
  libelle: string;
  domaine_id: DomaineId;
}) {
  const libelle = input.libelle.trim();
  if (!libelle) return { error: "Libellé requis." };

  const supabase = await createClient();
  const { data: max } = await supabase
    .from("habitudes")
    .select("ordre")
    .order("ordre", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from("habitudes")
    .insert({
      libelle,
      domaine_id: input.domaine_id,
      ordre: (max?.ordre ?? -1) + 1,
      actif: true,
    })
    .select("id, libelle, domaine_id, actif, ordre")
    .single();

  if (error) return { error: error.message, habitude: null };
  revalidateHabitudes();
  return { error: null, habitude: data };
}

export async function majHabitude(input: {
  id: string;
  libelle: string;
  domaine_id: DomaineId;
  actif: boolean;
}) {
  const libelle = input.libelle.trim();
  if (!libelle) return { error: "Libellé requis." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("habitudes")
    .update({
      libelle,
      domaine_id: input.domaine_id,
      actif: input.actif,
    })
    .eq("id", input.id);

  if (error) return { error: error.message };
  revalidateHabitudes();
  return { error: null };
}

export async function supprimerHabitude(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("habitudes").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidateHabitudes();
  return { error: null };
}

/** Saisie du jour logique uniquement — pas de rétroactif. */
export async function saisirEtatHabitude(
  habitudeId: string,
  etat: EtatHabitude,
) {
  const jour = jourLogique();
  const supabase = await createClient();

  const { error } = await supabase.from("habitude_journal").upsert(
    { habitude_id: habitudeId, jour, etat },
    { onConflict: "habitude_id,jour" },
  );

  if (error) return { error: error.message, jour };
  revalidateHabitudes();
  return { error: null, jour };
}
