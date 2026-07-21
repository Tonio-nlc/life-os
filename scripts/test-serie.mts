import assert from "node:assert/strict";
import { calculeSerie, type EntreeJournal } from "../lib/serie";
import { jourLogique, ajouterJours } from "../lib/jour";

function j(entries: [string, 0 | 1 | 2][]): EntreeJournal[] {
  return entries.map(([jour, etat]) => ({ jour, etat }));
}

// ✅✅✅ → 3
assert.equal(
  calculeSerie(
    j([
      ["2026-07-19", 2],
      ["2026-07-20", 2],
      ["2026-07-21", 2],
    ]),
    "2026-07-21",
  ),
  3,
);

// ❌ aujourd'hui → 0
assert.equal(
  calculeSerie(j([["2026-07-21", 0], ["2026-07-20", 2]]), "2026-07-21"),
  0,
);

// 🟡 isolé passe
assert.equal(
  calculeSerie(
    j([
      ["2026-07-19", 2],
      ["2026-07-20", 1],
      ["2026-07-21", 2],
    ]),
    "2026-07-21",
  ),
  3,
);

// 2ᵉ 🟡 sur 7 j casse
assert.equal(
  calculeSerie(
    j([
      ["2026-07-15", 2],
      ["2026-07-16", 1],
      ["2026-07-17", 2],
      ["2026-07-18", 2],
      ["2026-07-19", 2],
      ["2026-07-20", 2],
      ["2026-07-21", 1],
    ]),
    "2026-07-21",
  ),
  0,
);

// 2ᵉ 🟡 hors fenêtre 7 j : passe (jaune du 14 hors [15–21])
assert.equal(
  calculeSerie(
    j([
      ["2026-07-14", 1],
      ["2026-07-15", 2],
      ["2026-07-16", 2],
      ["2026-07-17", 2],
      ["2026-07-18", 2],
      ["2026-07-19", 2],
      ["2026-07-20", 2],
      ["2026-07-21", 1],
    ]),
    "2026-07-21",
  ),
  8,
);

// Jour courant non saisi : on compte depuis la veille
assert.equal(
  calculeSerie(
    j([
      ["2026-07-19", 2],
      ["2026-07-20", 2],
    ]),
    "2026-07-21",
  ),
  2,
);

// Trou (jour passé non renseigné) casse
assert.equal(
  calculeSerie(
    j([
      ["2026-07-18", 2],
      ["2026-07-20", 2],
      ["2026-07-21", 2],
    ]),
    "2026-07-21",
  ),
  2,
);

// Bascule 5 h : avant 5 h Paris → veille
{
  // 21 juil 2026 04:30 Paris = 02:30 UTC (CEST)
  const avant = new Date("2026-07-21T02:30:00Z");
  assert.equal(jourLogique(avant), "2026-07-20");
  // 21 juil 2026 05:00 Paris = 03:00 UTC
  const apres = new Date("2026-07-21T03:00:00Z");
  assert.equal(jourLogique(apres), "2026-07-21");
}

assert.equal(ajouterJours("2026-07-01", -1), "2026-06-30");

console.log("ok — série + jour logique");
