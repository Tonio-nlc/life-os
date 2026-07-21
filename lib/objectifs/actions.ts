"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { DomaineId } from "@/lib/domaines";
import type { StatutObjectif } from "@/lib/objectifs/queries";
import { jourLogique } from "@/lib/jour";

function revalidate() {
  revalidatePath("/");
  revalidatePath("/modifier");
}

export async function creerObjectif(input: {
  titre: string;
  domaine_id: DomaineId;
  echeance: string;
}) {
  const titre = input.titre.trim();
  if (!titre) return { error: "Titre requis.", objectif: null };
  if (input.domaine_id === "fond") {
    return { error: "Fondations ne porte que des habitudes.", objectif: null };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("objectifs")
    .insert({
      titre,
      domaine_id: input.domaine_id,
      echeance: input.echeance,
      statut: "actif",
    })
    .select("id, domaine_id, titre, echeance, statut")
    .single();

  if (error) return { error: error.message, objectif: null };
  revalidate();
  return { error: null, objectif: data };
}

export async function majObjectif(input: {
  id: string;
  titre: string;
  domaine_id: DomaineId;
  echeance: string;
  statut: StatutObjectif;
}) {
  const titre = input.titre.trim();
  if (!titre) return { error: "Titre requis." };
  if (input.domaine_id === "fond") {
    return { error: "Fondations ne porte que des habitudes." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("objectifs")
    .update({
      titre,
      domaine_id: input.domaine_id,
      echeance: input.echeance,
      statut: input.statut,
      clos_le:
        input.statut === "actif" ? null : new Date().toISOString(),
    })
    .eq("id", input.id);

  if (error) return { error: error.message };
  revalidate();
  return { error: null };
}

export async function supprimerObjectif(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("objectifs").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidate();
  return { error: null };
}

export async function creerJalon(input: {
  objectif_id: string;
  titre: string;
}) {
  const titre = input.titre.trim();
  if (!titre) return { error: "Titre requis.", jalon: null };

  const supabase = await createClient();
  const { data: max } = await supabase
    .from("jalons")
    .select("ordre")
    .eq("objectif_id", input.objectif_id)
    .order("ordre", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from("jalons")
    .insert({
      objectif_id: input.objectif_id,
      titre,
      ordre: (max?.ordre ?? 0) + 1,
    })
    .select("id, objectif_id, titre, ordre, franchi_le")
    .single();

  if (error) return { error: error.message, jalon: null };
  revalidate();
  return { error: null, jalon: data };
}

export async function majJalon(input: {
  id: string;
  titre: string;
  franchi: boolean;
}) {
  const titre = input.titre.trim();
  if (!titre) return { error: "Titre requis." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("jalons")
    .update({
      titre,
      franchi_le: input.franchi ? jourLogique() : null,
    })
    .eq("id", input.id);

  if (error) return { error: error.message };
  revalidate();
  return { error: null };
}

export async function supprimerJalon(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("jalons").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidate();
  return { error: null };
}

export async function creerResultatCle(input: {
  objectif_id: string;
  libelle: string;
  depart: number;
  cible: number;
  unite?: string;
  decroissant?: boolean;
}) {
  const libelle = input.libelle.trim();
  if (!libelle) return { error: "Libellé requis.", kr: null };
  if (input.cible === input.depart) {
    return { error: "La cible doit différer du départ.", kr: null };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("resultats_cles")
    .insert({
      objectif_id: input.objectif_id,
      libelle,
      depart: input.depart,
      valeur: input.depart,
      cible: input.cible,
      unite: input.unite?.trim() || null,
      decroissant: input.decroissant ?? false,
    })
    .select(
      "id, objectif_id, libelle, depart, valeur, cible, unite, decroissant",
    )
    .single();

  if (error) return { error: error.message, kr: null };
  revalidate();
  return { error: null, kr: data };
}

export async function majResultatCle(input: {
  id: string;
  libelle: string;
  depart: number;
  valeur: number;
  cible: number;
  unite: string | null;
  decroissant: boolean;
}) {
  const libelle = input.libelle.trim();
  if (!libelle) return { error: "Libellé requis." };
  if (input.cible === input.depart) {
    return { error: "La cible doit différer du départ." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("resultats_cles")
    .update({
      libelle,
      depart: input.depart,
      valeur: input.valeur,
      cible: input.cible,
      unite: input.unite,
      decroissant: input.decroissant,
    })
    .eq("id", input.id);

  if (error) return { error: error.message };
  revalidate();
  return { error: null };
}

export async function supprimerResultatCle(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("resultats_cles").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidate();
  return { error: null };
}
