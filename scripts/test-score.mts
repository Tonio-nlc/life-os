import assert from "node:assert/strict";
import {
  calculeAnneaux,
  calculeScoreJour,
  tauxHabitude,
  tauxKpi,
} from "../lib/score";
import { lundiDe, ajouterJours } from "../lib/jour";

assert.equal(tauxKpi(30, 60), 0.5);
assert.equal(tauxKpi(100, 60), 1);
assert.equal(tauxHabitude(null), 0);
assert.equal(tauxHabitude(1), 0.5);
assert.equal(tauxHabitude(2), 1);

// 100% KPI + 100% hab → 100
assert.equal(
  calculeScoreJour(
    [{ domaine_id: "sante", valeur: 60, cible: 60 }],
    [{ domaine_id: "fond", etat: 2 }],
  ),
  100,
);

// KPI 50% only (no habits) → 30
assert.equal(
  calculeScoreJour(
    [{ domaine_id: "etudes", valeur: 30, cible: 60 }],
    [],
  ),
  30,
);

// Habits 🟡 only → 20
assert.equal(
  calculeScoreJour([], [{ domaine_id: "fond", etat: 1 }]),
  20,
);

// Mix: KPI 100% + hab 0 → 60
assert.equal(
  calculeScoreJour(
    [{ domaine_id: "rossiyani", valeur: 45, cible: 45 }],
    [{ domaine_id: "fond", etat: 0 }],
  ),
  60,
);

const anneaux = calculeAnneaux(
  [{ domaine_id: "sante", valeur: 8000, cible: 8000 }],
  [{ domaine_id: "sante", etat: 2 }],
);
assert.equal(anneaux.find((a) => a.domaine_id === "sante")!.pct, 1);

assert.equal(lundiDe("2026-07-21"), "2026-07-20"); // mardi → lundi 20
assert.equal(lundiDe("2026-07-20"), "2026-07-20");
assert.equal(lundiDe("2026-07-26"), "2026-07-20"); // dimanche
assert.equal(ajouterJours("2026-07-20", 6), "2026-07-26");

console.log("ok — score + lundi");
