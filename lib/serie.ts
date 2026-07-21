import { ajouterJours } from "./jour";

/** 0 = rien · 1 = entamée · 2 = tenue */
export type EtatHabitude = 0 | 1 | 2;

export type EntreeJournal = { jour: string; etat: EtatHabitude };

/**
 * Un jour tient la série s'il n'est pas ❌, et s'il n'est pas
 * le 2ᵉ 🟡 sur la fenêtre glissante de 7 jours se terminant ce jour-là.
 * Un 🟡 isolé passe.
 */
export function jourTientSerie(
  jour: string,
  etat: EtatHabitude,
  parJour: Map<string, EtatHabitude>,
): boolean {
  if (etat === 0) return false;
  if (etat === 2) return true;

  let jaunes = 0;
  for (let i = 0; i < 7; i++) {
    if (parJour.get(ajouterJours(jour, -i)) === 1) jaunes++;
  }
  return jaunes < 2;
}

/**
 * Série en cours.
 * - Si le jour courant a une saisie, on part de ce jour.
 * - Sinon on part de la veille (la journée ouverte n'a pas encore cassé).
 * - Un jour passé sans saisie casse (journée fermée à 5 h).
 */
export function calculeSerie(
  journal: EntreeJournal[],
  jourCourant: string,
): number {
  const parJour = new Map(journal.map((e) => [e.jour, e.etat]));
  let cursor = parJour.has(jourCourant)
    ? jourCourant
    : ajouterJours(jourCourant, -1);

  let serie = 0;
  for (let n = 0; n < 400; n++) {
    const etat = parJour.get(cursor);
    if (etat === undefined) break;
    if (!jourTientSerie(cursor, etat, parJour)) break;
    serie++;
    cursor = ajouterJours(cursor, -1);
  }
  return serie;
}
