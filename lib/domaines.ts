export const DOMAINES = {
  sante: {
    id: "sante",
    nom: "Santé",
    c: "#3BD97F",
    faible: "rgba(59,217,127,.14)",
  },
  etudes: {
    id: "etudes",
    nom: "Études",
    c: "#48A9F8",
    faible: "rgba(72,169,248,.14)",
  },
  rossiyani: {
    id: "rossiyani",
    nom: "Rossiyani",
    c: "#8B7BF7",
    faible: "rgba(139,123,247,.14)",
  },
  fond: {
    id: "fond",
    nom: "Fondations",
    c: "#F0B23C",
    faible: "rgba(240,178,60,.14)",
  },
} as const;

export type DomaineId = keyof typeof DOMAINES;

export const DOMAINES_LISTE = Object.values(DOMAINES);

/** Domaines qui acceptent des objectifs (pas Fondations). */
export const DOMAINES_OBJECTIFS = DOMAINES_LISTE.filter((d) => d.id !== "fond");
