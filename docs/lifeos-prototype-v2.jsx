import React, { useState, useMemo } from "react";

/* ------------------------------------------------------------------
   PROTOTYPE VISUEL v2 — aucune persistance, aucun back-end.
   Règle structurante : une tâche appartient à un KPI,
   un KPI appartient à un objectif. Rien ne flotte.
------------------------------------------------------------------ */

const D = {
  sante:     { nom: "Santé",      c: "#3BD97F", faible: "rgba(59,217,127,.14)" },
  etudes:    { nom: "Études",     c: "#48A9F8", faible: "rgba(72,169,248,.14)" },
  rossiyani: { nom: "Rossiyani",  c: "#8B7BF7", faible: "rgba(139,123,247,.14)" },
  fond:      { nom: "Fondations", c: "#F0B23C", faible: "rgba(240,178,60,.14)" },
};

const VISION = "Vivre de revenus que je contrôle, hors de France, avant 30 ans.";

const PHASES = [
  { mois: "Juil.", titre: "Poser le socle",           etat: "cours",  detail: "Système en place, habitudes amorcées" },
  { mois: "Août",  titre: "Rossiyani en beta",        etat: "avenir", detail: "Audio + onboarding + 20 testeurs" },
  { mois: "Sept.", titre: "Rentrée L3 sécurisée",     etat: "avenir", detail: "Inscription, rythme SED tenu" },
  { mois: "Oct.",  titre: "Premiers payants",         etat: "avenir", detail: "Offre freemium activée" },
  { mois: "Nov.",  titre: "Bascule Business Analyst", etat: "avenir", detail: "SQL + portfolio démarré" },
];

const OBJECTIFS_INIT = [
  {
    id: "o1", dom: "rossiyani",
    titre: "20 beta-testeurs actifs sur Rossiyani",
    echeance: "31 août",
    jalons: [
      { t: "Audio TTS sur 30 textes", fait: true },
      { t: "Onboarding en 3 écrans", fait: true },
      { t: "8 profs / assos contactés", fait: false, encours: true },
      { t: "10 premiers testeurs", fait: false },
      { t: "Retours UX compilés", fait: false },
      { t: "20 testeurs actifs", fait: false },
    ],
    kr: [
      { t: "Textes avec audio", v: 30, cible: 30 },
      { t: "Contacts profs / assos", v: 3, cible: 8 },
      { t: "Testeurs inscrits", v: 4, cible: 20 },
    ],
  },
  {
    id: "o2", dom: "etudes",
    titre: "Semestre 5 validé sans rattrapage",
    echeance: "15 sept.",
    jalons: [
      { t: "Cours téléchargés et classés", fait: true },
      { t: "UE Russe à jour", fait: true },
      { t: "UE Chinois à jour", fait: false, encours: true },
      { t: "2 devoirs rendus", fait: false },
      { t: "Révisions bouclées", fait: false },
    ],
    kr: [
      { t: "UE à jour", v: 2, cible: 4 },
      { t: "Devoirs rendus", v: 1, cible: 2 },
    ],
  },
  {
    id: "o3", dom: "sante",
    titre: "3 séances/semaine tenues sur 8 semaines",
    echeance: "30 sept.",
    jalons: [
      { t: "Salle choisie et inscrite", fait: true },
      { t: "Semaines 1 à 3 tenues", fait: true },
      { t: "Semaines 4 à 6 tenues", fait: false, encours: true },
      { t: "Semaines 7 et 8 tenues", fait: false },
    ],
    kr: [
      { t: "Séances effectuées", v: 11, cible: 24 },
      { t: "Poids (kg)", v: 81.4, cible: 78, inverse: true, depart: 84 },
    ],
  },
];

const KPI_JOUR_INIT = [
  { id: "k1", obj: "o1", t: "Dev Rossiyani", v: 45, cible: 60, u: "min" },
  { id: "k2", obj: "o2", t: "Cours",         v: 45, cible: 45, u: "min" },
  { id: "k3", obj: "o3", t: "Pas",           v: 5200, cible: 8000, u: "" },
];

const KPI_SEMAINE_INIT = [
  { id: "s1", obj: "o3", t: "Séances de sport", v: 2, cible: 3, u: "" },
  { id: "s2", obj: "o1", t: "Contacts envoyés", v: 1, cible: 3, u: "" },
  { id: "s3", obj: "o2", t: "Heures de cours",  v: 3.5, cible: 6, u: "h" },
];

const HABITUDES_INIT = [
  { id: "h1", dom: "fond",   t: "Les 5 prières",      etat: 1, serie: 4 },
  { id: "h2", dom: "fond",   t: "Repas cuisiné",      etat: 2, serie: 11 },
  { id: "h3", dom: "fond",   t: "Couché avant 23 h",  etat: 0, serie: 0 },
  { id: "h4", dom: "etudes", t: "Lecture 10 min",     etat: 2, serie: 6 },
  { id: "h5", dom: "sante",  t: "Pas d'écran au lit", etat: 1, serie: 2 },
];

const TACHES_INIT = [
  { id: "t1", kpi: "k1", t: "Brancher le TTS sur les 6 derniers textes", fait: true },
  { id: "t2", kpi: "s2", t: "Écrire le mail à Mme Petrova", fait: false },
  { id: "t3", kpi: "k2", t: "Finir le chapitre 4 de chinois", fait: false },
  { id: "t4", kpi: "s1", t: "Séance jambes, 18 h", fait: false },
];

/* Deux fixes tous les soirs : elles ne bougent jamais, donc elles se comparent. */
const QUESTIONS_FIXES = [
  { id: "f1", q: "Quel résultat concret ai-je produit aujourd'hui ?",
    aide: "Une chose qui existe et qui n'existait pas ce matin. Pas « j'ai bossé sur »." },
  { id: "f2", q: "Qu'est-ce qui prouve que je deviens la personne que je veux être ?",
    aide: "Un acte, même minuscule. C'est ce qui alimente tes preuves." },
];

/* Quatre en rotation, une par soir. Elles visent l'évitement, pas la performance. */
const QUESTIONS_TOURNANTES = [
  { id: "t1", q: "À quel moment me suis-je menti aujourd'hui ?",
    aide: "Nomme le fait, pas un verdict sur toi." },
  { id: "t2", q: "Quel problème ai-je évité d'affronter aujourd'hui ?",
    aide: "Celui que tu repousses depuis plusieurs jours compte double." },
  { id: "t3", q: "À quel moment ai-je perdu le contrôle de mon attention ? Pourquoi ?",
    aide: "L'heure et le déclencheur suffisent." },
  { id: "t4", q: "Quelle décision aurait rendu cette journée 20 % meilleure ?",
    aide: "Une seule décision, prise à un moment précis." },
];

const SEMAINE = [62, 71, 45, 80, 74, 38, 0];
const JOURS = ["L", "M", "M", "J", "V", "S", "D"];

const REVUES = [
  { n: 26, moy: 41, sup70: 0, hab: 44, jalons: 0, delta: null },
  { n: 27, moy: 52, sup70: 1, hab: 55, jalons: 1, delta: 11 },
  { n: 28, moy: 56, sup70: 1, hab: 61, jalons: 0, delta: 4 },
  { n: 29, moy: 62, sup70: 2, hab: 68, jalons: 1, delta: 6 },
];

/* --------------------------- primitives --------------------------- */

function Anneau({ pct, couleur, taille = 62, epaisseur = 6, children }) {
  const r = (taille - epaisseur) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div style={{ position: "relative", width: taille, height: taille, flexShrink: 0 }}>
      <svg width={taille} height={taille} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={taille / 2} cy={taille / 2} r={r} fill="none"
          stroke="rgba(255,255,255,.07)" strokeWidth={epaisseur} />
        <circle cx={taille / 2} cy={taille / 2} r={r} fill="none"
          stroke={couleur} strokeWidth={epaisseur} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(pct, 1))}
          style={{ transition: "stroke-dashoffset .7s cubic-bezier(.2,.8,.2,1)" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
        {children}
      </div>
    </div>
  );
}

function Barre({ pct, couleur, h = 4 }) {
  return (
    <div style={{ height: h, borderRadius: h, background: "rgba(255,255,255,.07)", overflow: "hidden" }}>
      <div style={{
        height: "100%", width: `${Math.min(Math.max(pct, 0), 1) * 100}%`, background: couleur,
        borderRadius: h, transition: "width .7s cubic-bezier(.2,.8,.2,1)",
      }} />
    </div>
  );
}

const Eyebrow = ({ children, style }) => (
  <div style={{
    fontFamily: "'Barlow Condensed', sans-serif", fontSize: 12, letterSpacing: ".16em",
    textTransform: "uppercase", color: "#6C7A8C", fontWeight: 600, ...style,
  }}>{children}</div>
);

const Carte = ({ children, style }) => (
  <div style={{
    background: "#131923", border: "1px solid rgba(255,255,255,.06)",
    borderRadius: 16, padding: 18, ...style,
  }}>{children}</div>
);

const champStyle = {
  width: "100%", background: "#0D1219", border: "1px solid rgba(255,255,255,.09)",
  borderRadius: 10, padding: "11px 12px", color: "#EEF3F8", fontSize: 14,
  outline: "none", fontFamily: "inherit", boxSizing: "border-box",
};

/* ------------------------ chaîne tâche → KPI → objectif ------------------------ */

function useChaine(objectifs, kpiJour, kpiSemaine) {
  return useMemo(() => {
    const kpis = [...kpiJour.map(k => ({ ...k, rythme: "jour" })),
                  ...kpiSemaine.map(k => ({ ...k, rythme: "semaine" }))];
    const parKpi = Object.fromEntries(kpis.map(k => [k.id, k]));
    const parObj = Object.fromEntries(objectifs.map(o => [o.id, o]));
    const domDeKpi = (id) => parObj[parKpi[id]?.obj]?.dom ?? "fond";
    return { kpis, parKpi, parObj, domDeKpi };
  }, [objectifs, kpiJour, kpiSemaine]);
}

/* ----------------------------- Aujourd'hui ----------------------------- */

function Aujourdhui({ habitudes, setHabitudes, taches, setTaches, ch, kpiJour, kpiSemaine }) {
  const scoreKpi = kpiJour.reduce((a, k) => a + Math.min(k.v / k.cible, 1), 0) / (kpiJour.length || 1);
  const scoreHab = habitudes.reduce((a, h) => a + h.etat / 2, 0) / (habitudes.length || 1);
  const score = Math.round((scoreKpi * 0.6 + scoreHab * 0.4) * 100);

  const parDomaine = Object.keys(D).map((k) => {
    const kp = kpiJour.filter((x) => ch.parObj[x.obj]?.dom === k);
    const hb = habitudes.filter((x) => x.dom === k);
    const n = kp.length + hb.length;
    if (!n) return { k, pct: 0 };
    const s = kp.reduce((a, x) => a + Math.min(x.v / x.cible, 1), 0)
            + hb.reduce((a, x) => a + x.etat / 2, 0);
    return { k, pct: s / n };
  });

  const cycle = (id) =>
    setHabitudes((hs) => hs.map((h) => (h.id === id ? { ...h, etat: (h.etat + 1) % 3 } : h)));
  const toggleTache = (id) =>
    setTaches((ts) => ts.map((t) => (t.id === id ? { ...t, fait: !t.fait } : t)));

  const moyenne = Math.round(SEMAINE.slice(0, 6).reduce((a, b) => a + b, 0) / 6);
  const faites = taches.filter(t => t.fait).length;

  /* preuves — remplace la heatmap */
  const joursTenus = 12, palier = 30, plusLongueSerie = 11, jalonsMois = 4;

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {/* score */}
      <Carte style={{ padding: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <Eyebrow>Lundi 20 juillet</Eyebrow>
            <div style={{
              fontFamily: "'Barlow Condensed', sans-serif", fontSize: 86, lineHeight: .88,
              fontWeight: 700, letterSpacing: "-.02em", marginTop: 8,
              color: score >= 70 ? D.sante.c : score >= 45 ? D.fond.c : "#F0565B",
            }}>{score}<span style={{ fontSize: 26, color: "#6C7A8C", marginLeft: 4 }}>/100</span></div>
            <div style={{ fontSize: 13, color: "#8A97A8", marginTop: 8 }}>Moyenne 7 jours · {moyenne}</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {parDomaine.map(({ k, pct }) => (
              <Anneau key={k} pct={pct} couleur={D[k].c} taille={54} epaisseur={5}>
                <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 600, color: D[k].c }}>
                  {Math.round(pct * 100)}
                </span>
              </Anneau>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 46, marginTop: 20 }}>
          {SEMAINE.map((v, i) => (
            <div key={i} style={{ flex: 1, display: "grid", gap: 5, justifyItems: "center" }}>
              <div style={{
                width: "100%", height: Math.max(v * 0.4, 2), borderRadius: 3,
                background: i === 6 ? "rgba(255,255,255,.09)"
                  : v >= 70 ? D.sante.c : v >= 45 ? D.fond.c : "#F0565B",
                opacity: i === 5 ? 1 : .55,
              }} />
              <span style={{ fontSize: 10, color: "#5A6675" }}>{JOURS[i]}</span>
            </div>
          ))}
        </div>
      </Carte>

      {/* plan du jour, écrit hier soir */}
      <Carte>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
          <Eyebrow>Le plan d'aujourd'hui</Eyebrow>
          <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 17, color: "#8A97A8" }}>
            {faites}/{taches.length}
          </span>
        </div>
        <div style={{ fontSize: 12, color: "#5A6675", marginBottom: 14 }}>Écrit hier soir. Rien à décider ce matin.</div>
        <div style={{ display: "grid", gap: 8 }}>
          {taches.map((t) => {
            const kpi = ch.parKpi[t.kpi];
            const obj = ch.parObj[kpi?.obj];
            const col = D[obj?.dom ?? "fond"].c;
            return (
              <button key={t.id} onClick={() => toggleTache(t.id)} style={{
                display: "flex", alignItems: "flex-start", gap: 11, width: "100%",
                background: t.fait ? "rgba(255,255,255,.03)" : "#0D1219",
                border: `1px solid ${t.fait ? "rgba(255,255,255,.05)" : "rgba(255,255,255,.09)"}`,
                borderRadius: 12, padding: "12px 13px", cursor: "pointer", textAlign: "left",
                color: "inherit", font: "inherit", transition: "all .2s ease",
              }}>
                <span style={{
                  width: 19, height: 19, borderRadius: 6, marginTop: 1, flexShrink: 0,
                  border: `2px solid ${t.fait ? col : "rgba(255,255,255,.2)"}`,
                  background: t.fait ? col : "transparent", display: "grid", placeItems: "center",
                  color: "#08121A", fontSize: 12, fontWeight: 800,
                }}>{t.fait ? "✓" : ""}</span>
                <span style={{ flex: 1 }}>
                  <span style={{
                    display: "block", fontSize: 14,
                    color: t.fait ? "#5A6675" : "#E6ECF3",
                    textDecoration: t.fait ? "line-through" : "none",
                  }}>{t.t}</span>
                  <span style={{
                    display: "inline-block", marginTop: 6, fontSize: 11, color: col,
                    background: D[obj?.dom ?? "fond"].faible, padding: "3px 7px", borderRadius: 5,
                  }}>{kpi?.t} → {obj?.titre.slice(0, 28)}…</span>
                </span>
              </button>
            );
          })}
        </div>
      </Carte>

      {/* KPI */}
      <Carte>
        <Eyebrow style={{ marginBottom: 14 }}>KPI du jour</Eyebrow>
        <ListeKpi liste={kpiJour} ch={ch} />
        <div style={{ height: 1, background: "rgba(255,255,255,.06)", margin: "18px 0 16px" }} />
        <Eyebrow style={{ marginBottom: 14 }}>KPI de la semaine</Eyebrow>
        <ListeKpi liste={kpiSemaine} ch={ch} />
      </Carte>

      {/* habitudes */}
      <Carte>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
          <Eyebrow>Habitudes</Eyebrow>
          <span style={{ fontSize: 11, color: "#5A6675" }}>touche pour changer d'état</span>
        </div>
        <div style={{ display: "grid", gap: 8 }}>
          {habitudes.map((h) => {
            const cfg = [
              { l: "—", bg: "rgba(255,255,255,.04)", fg: "#5A6675", bd: "rgba(255,255,255,.07)" },
              { l: "½", bg: D.fond.faible,           fg: D.fond.c,  bd: "rgba(240,178,60,.35)" },
              { l: "✓", bg: D[h.dom].faible,         fg: D[h.dom].c, bd: D[h.dom].c + "60" },
            ][h.etat];
            return (
              <button key={h.id} onClick={() => cycle(h.id)} style={{
                display: "flex", alignItems: "center", gap: 12, width: "100%",
                background: cfg.bg, border: `1px solid ${cfg.bd}`, borderRadius: 12,
                padding: "12px 14px", cursor: "pointer", textAlign: "left",
                transition: "all .25s ease", color: "inherit", font: "inherit",
              }}>
                <span style={{
                  width: 26, height: 26, borderRadius: 8, display: "grid", placeItems: "center",
                  background: "rgba(0,0,0,.25)", color: cfg.fg, fontSize: 14, fontWeight: 700, flexShrink: 0,
                }}>{cfg.l}</span>
                <span style={{ flex: 1, fontSize: 14, color: h.etat ? "#E6ECF3" : "#8A97A8" }}>{h.t}</span>
                <span style={{
                  fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13,
                  color: h.serie > 0 ? cfg.fg : "#4A5563", letterSpacing: ".04em",
                }}>{h.serie > 0 ? `${h.serie} j` : "série cassée"}</span>
              </button>
            );
          })}
        </div>
      </Carte>

      {/* preuves accumulées */}
      <Carte style={{ padding: 22 }}>
        <Eyebrow style={{ marginBottom: 4 }}>Preuves accumulées</Eyebrow>
        <div style={{ fontSize: 12, color: "#5A6675", marginBottom: 18 }}>
          La confiance, c'est l'historique des promesses tenues.
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Anneau pct={joursTenus / palier} couleur={D.fond.c} taille={96} epaisseur={9}>
            <div style={{ textAlign: "center" }}>
              <div style={{
                fontFamily: "'Barlow Condensed', sans-serif", fontSize: 34, fontWeight: 700,
                color: "#EEF3F8", lineHeight: 1,
              }}>{joursTenus}</div>
              <div style={{ fontSize: 10, color: "#6C7A8C", letterSpacing: ".08em" }}>JOURS</div>
            </div>
          </Anneau>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, color: "#E6ECF3", fontWeight: 600 }}>Palier : 30 jours tenus</div>
            <div style={{ fontSize: 12.5, color: "#8A97A8", marginTop: 4, marginBottom: 14 }}>
              Encore {palier - joursTenus} jours au-dessus de 70.
            </div>
            <div style={{ display: "grid", gap: 9 }}>
              {[
                { l: "Plus longue série", v: `${plusLongueSerie} j`, c: D.sante.c },
                { l: "Jalons franchis ce mois", v: jalonsMois, c: D.rossiyani.c },
              ].map((s, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <span style={{ fontSize: 12.5, color: "#8A97A8" }}>{s.l}</span>
                  <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 20, fontWeight: 700, color: s.c }}>
                    {s.v}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Carte>
    </div>
  );
}

function ListeKpi({ liste, ch }) {
  return (
    <div style={{ display: "grid", gap: 13 }}>
      {liste.map((k) => {
        const col = D[ch.parObj[k.obj]?.dom ?? "fond"].c;
        return (
          <div key={k.id}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 14, color: "#D6DEE8" }}>{k.t}</span>
              <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 16, fontWeight: 600, color: col }}>
                {k.v}<span style={{ color: "#5A6675" }}> / {k.cible} {k.u}</span>
              </span>
            </div>
            <Barre pct={k.v / k.cible} couleur={col} />
          </div>
        );
      })}
    </div>
  );
}

/* ----------------------------- Roadmap ----------------------------- */

function Roadmap({ objectifs }) {
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Carte style={{ padding: 22 }}>
        <Eyebrow>Vision</Eyebrow>
        <p style={{
          fontFamily: "'Barlow Condensed', sans-serif", fontSize: 27, lineHeight: 1.18,
          fontWeight: 500, color: "#EEF3F8", margin: "10px 0 0", letterSpacing: "-.01em",
        }}>{VISION}</p>
      </Carte>

      <Carte>
        <Eyebrow style={{ marginBottom: 18 }}>Roadmap globale</Eyebrow>
        <div style={{ position: "relative", paddingLeft: 22 }}>
          <div style={{ position: "absolute", left: 5, top: 6, bottom: 6, width: 2, background: "rgba(255,255,255,.08)" }} />
          <div style={{ position: "absolute", left: 5, top: 6, height: 30, width: 2, background: D.fond.c }} />
          <div style={{ display: "grid", gap: 20 }}>
            {PHASES.map((p, i) => (
              <div key={i} style={{ position: "relative" }}>
                <div style={{
                  position: "absolute", left: -21, top: 4, width: 12, height: 12, borderRadius: 6,
                  background: p.etat === "cours" ? D.fond.c : "#1D2531",
                  border: `2px solid ${p.etat === "cours" ? D.fond.c : "rgba(255,255,255,.14)"}`,
                }} />
                <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                  <span style={{
                    fontFamily: "'Barlow Condensed', sans-serif", fontSize: 13, color: "#5A6675",
                    letterSpacing: ".08em", textTransform: "uppercase", width: 42, flexShrink: 0,
                  }}>{p.mois}</span>
                  <span style={{ fontSize: 15, fontWeight: 600, color: p.etat === "cours" ? "#EEF3F8" : "#8A97A8" }}>
                    {p.titre}
                  </span>
                </div>
                <div style={{ fontSize: 12.5, color: "#6C7A8C", marginLeft: 52, marginTop: 3 }}>{p.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </Carte>

      {objectifs.map((o) => {
        const faits = o.jalons.filter((j) => j.fait).length;
        const pct = faits / o.jalons.length;
        const col = D[o.dom].c;
        return (
          <Carte key={o.id}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14 }}>
              <div style={{ flex: 1 }}>
                <Eyebrow style={{ color: col }}>{D[o.dom].nom} · {o.echeance}</Eyebrow>
                <div style={{ fontSize: 16, fontWeight: 600, color: "#EEF3F8", marginTop: 7, lineHeight: 1.3 }}>
                  {o.titre}
                </div>
              </div>
              <Anneau pct={pct} couleur={col} taille={52} epaisseur={5}>
                <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, fontWeight: 700, color: col }}>
                  {Math.round(pct * 100)}
                </span>
              </Anneau>
            </div>

            <div style={{ position: "relative", paddingLeft: 20, marginTop: 18 }}>
              <div style={{ position: "absolute", left: 4, top: 8, bottom: 8, width: 2, background: "rgba(255,255,255,.07)" }} />
              <div style={{
                position: "absolute", left: 4, top: 8, width: 2,
                height: `calc(${pct * 100}% - 8px)`, background: col,
                transition: "height .8s cubic-bezier(.2,.8,.2,1)",
              }} />
              <div style={{ display: "grid", gap: 11 }}>
                {o.jalons.map((j, i) => (
                  <div key={i} style={{ position: "relative", display: "flex", alignItems: "center", gap: 9 }}>
                    <div style={{
                      position: "absolute", left: -20, width: 10, height: 10, borderRadius: 5,
                      background: j.fait ? col : "#0C1017",
                      border: `2px solid ${j.fait || j.encours ? col : "rgba(255,255,255,.13)"}`,
                      boxShadow: j.encours ? `0 0 0 4px ${D[o.dom].faible}` : "none",
                    }} />
                    <span style={{
                      fontSize: 13.5,
                      color: j.fait ? "#7F8C9C" : j.encours ? "#EEF3F8" : "#6C7A8C",
                      textDecoration: j.fait ? "line-through" : "none",
                      fontWeight: j.encours ? 600 : 400,
                    }}>{j.t}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ height: 1, background: "rgba(255,255,255,.06)", margin: "18px 0 15px" }} />
            <Eyebrow style={{ marginBottom: 12, fontSize: 11 }}>Résultats clés</Eyebrow>
            <div style={{ display: "grid", gap: 12 }}>
              {o.kr.map((k, i) => {
                const p = k.inverse ? (k.depart - k.v) / (k.depart - k.cible) : k.v / k.cible;
                return (
                  <div key={i}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                      <span style={{ fontSize: 13, color: "#A8B4C2" }}>{k.t}</span>
                      <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontSize: 15, color: col }}>
                        {k.v}<span style={{ color: "#5A6675" }}> / {k.cible}</span>
                      </span>
                    </div>
                    <Barre pct={p} couleur={col} h={3} />
                  </div>
                );
              })}
            </div>
          </Carte>
        );
      })}
    </div>
  );
}

/* ----------------------------- Rituel du soir ----------------------------- */

function Soir({ ch, objectifs, tachesDemain, setTachesDemain }) {
  const [etape, setEtape] = useState(1);
  const [notes, setNotes] = useState({});
  // La tournante revient tous les 4 jours : assez espacée pour ne pas lasser,
  // assez fréquente pour comparer ses réponses.
  const iTournante = 2; // jour 20/07 → index calculé côté back-end
  const tournante = QUESTIONS_TOURNANTES[iTournante];
  const [objSel, setObjSel] = useState(null);
  const [kpiSel, setKpiSel] = useState(null);
  const [texte, setTexte] = useState("");

  const kpisDeObj = objSel ? ch.kpis.filter((k) => k.obj === objSel) : [];

  const ajouter = () => {
    if (!kpiSel || !texte.trim()) return;
    setTachesDemain((ts) => [...ts, { id: "n" + Date.now(), kpi: kpiSel, t: texte.trim(), fait: false }]);
    setTexte(""); setKpiSel(null); setObjSel(null);
  };

  const champ = (k, label, aide) => (
    <div key={k}>
      <div style={{ fontSize: 14, color: "#D6DEE8", marginBottom: 3, lineHeight: 1.35 }}>{label}</div>
      <div style={{ fontSize: 12, color: "#5A6675", marginBottom: 9 }}>{aide}</div>
      <textarea value={notes[k] ?? ""} onChange={(e) => setNotes({ ...notes, [k]: e.target.value })}
        rows={2} style={{ ...champStyle, resize: "none", borderRadius: 11 }} />
    </div>
  );

  return (
    <div style={{ display: "grid", gap: 14 }}>
      {/* segmented */}
      <div style={{ display: "flex", gap: 6, background: "#131923", padding: 5, borderRadius: 13, border: "1px solid rgba(255,255,255,.06)" }}>
        {[[1, "1 · Bilan du jour"], [2, "2 · Plan de demain"]].map(([n, l]) => (
          <button key={n} onClick={() => setEtape(n)} style={{
            flex: 1, padding: "10px 6px", borderRadius: 9, border: "none", cursor: "pointer",
            background: etape === n ? "rgba(255,255,255,.08)" : "transparent",
            color: etape === n ? "#EEF3F8" : "#5A6675", fontSize: 13, fontWeight: 600, fontFamily: "inherit",
          }}>{l}</button>
        ))}
      </div>

      {etape === 1 && (
        <Carte style={{ padding: 22 }}>
          <Eyebrow>Bilan · 21 h</Eyebrow>
          <div style={{
            fontFamily: "'Barlow Condensed', sans-serif", fontSize: 26, fontWeight: 600,
            color: "#EEF3F8", margin: "8px 0 20px",
          }}>90 secondes, pas plus.</div>
          <div style={{ display: "grid", gap: 20 }}>
            {QUESTIONS_FIXES.map((q) => champ(q.id, q.q, q.aide))}
            <div style={{
              paddingTop: 18, borderTop: "1px dashed rgba(255,255,255,.09)",
            }}>
              <Eyebrow style={{ fontSize: 10.5, marginBottom: 11, color: D.fond.c }}>
                Question tournante · revient dans 4 jours
              </Eyebrow>
              {champ(tournante.id, tournante.q, tournante.aide)}
            </div>
          </div>
          <div style={{
            marginTop: 22, padding: "13px 15px", borderRadius: 12,
            background: "rgba(240,178,60,.08)", border: "1px solid rgba(240,178,60,.2)",
            fontSize: 13, color: "#C9A25E", lineHeight: 1.5,
          }}>
            Jour raté ? Écris-le sans commentaire sur toi-même et passe à demain.
            La honte est le carburant du cycle, pas son frein.
          </div>
          <button onClick={() => setEtape(2)} style={{
            width: "100%", marginTop: 18, padding: 14, borderRadius: 12,
            background: D.sante.c, color: "#08121A", border: "none",
            fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
          }}>Passer au plan de demain</button>
        </Carte>
      )}

      {etape === 2 && (
        <>
          <Carte>
            <Eyebrow>Demain · mardi 21 juillet</Eyebrow>
            <div style={{ fontSize: 12, color: "#5A6675", margin: "8px 0 16px" }}>
              Chaque tâche remonte à un KPI, qui remonte à un objectif. Aucune tâche orpheline.
            </div>

            {/* étape a : objectif */}
            <div style={{ marginBottom: 14 }}>
              <Eyebrow style={{ fontSize: 11, marginBottom: 9 }}>1 · Objectif</Eyebrow>
              <div style={{ display: "grid", gap: 7 }}>
                {objectifs.map((o) => (
                  <button key={o.id} onClick={() => { setObjSel(o.id); setKpiSel(null); }} style={{
                    display: "flex", alignItems: "center", gap: 10, padding: "11px 13px",
                    borderRadius: 11, cursor: "pointer", textAlign: "left", fontFamily: "inherit",
                    background: objSel === o.id ? D[o.dom].faible : "#0D1219",
                    border: `1px solid ${objSel === o.id ? D[o.dom].c + "70" : "rgba(255,255,255,.08)"}`,
                    color: objSel === o.id ? "#EEF3F8" : "#8A97A8", fontSize: 13.5,
                  }}>
                    <span style={{ width: 7, height: 7, borderRadius: 4, background: D[o.dom].c, flexShrink: 0 }} />
                    {o.titre}
                  </button>
                ))}
              </div>
            </div>

            {/* étape b : kpi */}
            <div style={{ marginBottom: 14, opacity: objSel ? 1 : .35, pointerEvents: objSel ? "auto" : "none" }}>
              <Eyebrow style={{ fontSize: 11, marginBottom: 9 }}>2 · KPI rattaché</Eyebrow>
              {!objSel && <div style={{ fontSize: 12.5, color: "#5A6675" }}>Choisis d'abord un objectif.</div>}
              <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                {kpisDeObj.map((k) => (
                  <button key={k.id} onClick={() => setKpiSel(k.id)} style={{
                    padding: "8px 12px", borderRadius: 9, cursor: "pointer", fontFamily: "inherit", fontSize: 13,
                    background: kpiSel === k.id ? D[ch.parObj[objSel].dom].c : "#0D1219",
                    border: `1px solid ${kpiSel === k.id ? "transparent" : "rgba(255,255,255,.08)"}`,
                    color: kpiSel === k.id ? "#08121A" : "#A8B4C2", fontWeight: kpiSel === k.id ? 700 : 400,
                  }}>{k.t} <span style={{ opacity: .6, fontSize: 11 }}>/{k.rythme}</span></button>
                ))}
              </div>
            </div>

            {/* étape c : tâche */}
            <div style={{ opacity: kpiSel ? 1 : .35, pointerEvents: kpiSel ? "auto" : "none" }}>
              <Eyebrow style={{ fontSize: 11, marginBottom: 9 }}>3 · La tâche</Eyebrow>
              <div style={{ display: "flex", gap: 8 }}>
                <input value={texte} onChange={(e) => setTexte(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && ajouter()}
                  placeholder="Une action, pas une intention" style={champStyle} />
                <button onClick={ajouter} style={{
                  padding: "0 18px", borderRadius: 10, border: "none", cursor: "pointer",
                  background: "#EEF3F8", color: "#0A0E14", fontWeight: 700, fontSize: 14, fontFamily: "inherit",
                }}>+</button>
              </div>
            </div>
          </Carte>

          <Carte>
            <Eyebrow style={{ marginBottom: 13 }}>Demain · {tachesDemain.length} tâche{tachesDemain.length > 1 ? "s" : ""}</Eyebrow>
            {tachesDemain.length === 0 && (
              <div style={{ fontSize: 13.5, color: "#5A6675", padding: "8px 0" }}>
                Rien de planté. Demain matin, tu improviseras — et tu sais ce que ça donne.
              </div>
            )}
            <div style={{ display: "grid", gap: 8 }}>
              {tachesDemain.map((t) => {
                const kpi = ch.parKpi[t.kpi];
                const obj = ch.parObj[kpi?.obj];
                const col = D[obj?.dom ?? "fond"].c;
                return (
                  <div key={t.id} style={{
                    background: "#0D1219", border: "1px solid rgba(255,255,255,.08)",
                    borderRadius: 12, padding: "12px 13px", borderLeft: `3px solid ${col}`,
                  }}>
                    <div style={{ fontSize: 14, color: "#E6ECF3" }}>{t.t}</div>
                    <div style={{ fontSize: 11, color: col, marginTop: 5 }}>{kpi?.t} → {obj?.titre}</div>
                  </div>
                );
              })}
            </div>
          </Carte>
        </>
      )}
    </div>
  );
}

/* ----------------------------- Revue ----------------------------- */

function Revue() {
  const [i, setI] = useState(REVUES.length - 1);
  const r = REVUES[i];
  const prec = i > 0 ? REVUES[i - 1] : null;

  const lignes = [
    { t: "Score moyen", v: r.moy, d: prec ? `${r.delta > 0 ? "+" : ""}${r.delta} vs semaine ${prec.n}` : "première semaine", ok: r.delta === null || r.delta >= 0 },
    { t: "Jours au-dessus de 70", v: `${r.sup70} / 6`, d: "objectif : 4", ok: r.sup70 >= 4 },
    { t: "Habitudes tenues", v: `${r.hab} %`, d: "dont les entamées comptent pour moitié", ok: r.hab >= 60 },
    { t: "Jalons franchis", v: r.jalons, d: r.jalons ? "la roadmap a avancé" : "la roadmap n'a pas bougé", ok: r.jalons > 0 },
  ];

  const fleche = (dir) => (
    <button
      onClick={() => setI((x) => Math.min(Math.max(x + dir, 0), REVUES.length - 1))}
      disabled={dir < 0 ? i === 0 : i === REVUES.length - 1}
      aria-label={dir < 0 ? "Semaine précédente" : "Semaine suivante"}
      style={{
        width: 34, height: 34, borderRadius: 17, cursor: "pointer", fontFamily: "inherit",
        background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,.08)",
        color: (dir < 0 ? i === 0 : i === REVUES.length - 1) ? "#39434F" : "#A8B4C2",
        fontSize: 15, display: "grid", placeItems: "center",
      }}
    >{dir < 0 ? "‹" : "›"}</button>
  );

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Carte style={{ padding: 22 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {fleche(-1)}
          <div style={{ textAlign: "center" }}>
            <Eyebrow>Revue hebdomadaire</Eyebrow>
            <div style={{
              fontFamily: "'Barlow Condensed', sans-serif", fontSize: 24, fontWeight: 600,
              color: "#EEF3F8", marginTop: 4,
            }}>Semaine {r.n}</div>
          </div>
          {fleche(1)}
        </div>

        <div style={{ display: "grid", gap: 2, marginTop: 22 }}>
          {lignes.map((l, k) => (
            <div key={k} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "14px 0",
              borderBottom: k < lignes.length - 1 ? "1px solid rgba(255,255,255,.05)" : "none",
            }}>
              <div>
                <div style={{ fontSize: 14, color: "#D6DEE8" }}>{l.t}</div>
                <div style={{ fontSize: 12, color: "#5A6675", marginTop: 2 }}>{l.d}</div>
              </div>
              <div style={{
                fontFamily: "'Barlow Condensed', sans-serif", fontSize: 26, fontWeight: 700,
                color: l.ok ? D.sante.c : D.fond.c,
              }}>{l.v}</div>
            </div>
          ))}
        </div>

        {/* points du carrousel */}
        <div style={{ display: "flex", gap: 7, justifyContent: "center", marginTop: 22 }}>
          {REVUES.map((x, k) => (
            <button key={x.n} onClick={() => setI(k)} aria-label={`Semaine ${x.n}`} style={{
              width: k === i ? 20 : 7, height: 7, borderRadius: 4, border: "none", padding: 0,
              cursor: "pointer", transition: "all .3s cubic-bezier(.2,.8,.2,1)",
              background: k === i ? "#EEF3F8" : "rgba(255,255,255,.18)",
            }} />
          ))}
        </div>
      </Carte>

      <Carte>
        <Eyebrow style={{ marginBottom: 13 }}>Un seul ajustement pour la semaine</Eyebrow>
        <input placeholder="Ex : dev le matin avant le travail, plus le soir" style={champStyle} />
      </Carte>
    </div>
  );
}


/* ----------------------------- Édition ----------------------------- */

function Gerer({ objectifs, setObjectifs, kpiJour, setKpiJour, kpiSemaine, setKpiSemaine, habitudes, setHabitudes }) {
  const majObj = (id, champ, val) =>
    setObjectifs((os) => os.map((o) => (o.id === id ? { ...o, [champ]: val } : o)));
  const majKpi = (setter) => (id, champ, val) =>
    setter((ks) => ks.map((k) => (k.id === id ? { ...k, [champ]: val } : k)));
  const majHab = (id, val) =>
    setHabitudes((hs) => hs.map((h) => (h.id === id ? { ...h, t: val } : h)));

  const blocKpi = (titre, liste, setter) => (
    <Carte>
      <Eyebrow style={{ marginBottom: 14 }}>{titre}</Eyebrow>
      <div style={{ display: "grid", gap: 12 }}>
        {liste.map((k) => {
          const col = D[objectifs.find((o) => o.id === k.obj)?.dom ?? "fond"].c;
          return (
            <div key={k.id} style={{
              background: "#0D1219", borderRadius: 12, padding: 13, borderLeft: `3px solid ${col}`,
            }}>
              <input value={k.t} onChange={(e) => majKpi(setter)(k.id, "t", e.target.value)}
                style={{ ...champStyle, background: "transparent", border: "none", padding: 0, fontWeight: 600 }} />
              <div style={{ display: "flex", gap: 8, marginTop: 10, alignItems: "center" }}>
                <select value={k.obj} onChange={(e) => majKpi(setter)(k.id, "obj", e.target.value)}
                  style={{ ...champStyle, flex: 1, fontSize: 12.5, padding: "8px 10px" }}>
                  {objectifs.map((o) => <option key={o.id} value={o.id}>{o.titre}</option>)}
                </select>
                <input type="number" value={k.cible}
                  onChange={(e) => majKpi(setter)(k.id, "cible", Number(e.target.value))}
                  style={{ ...champStyle, width: 78, fontSize: 12.5, padding: "8px 10px" }} />
              </div>
            </div>
          );
        })}
      </div>
    </Carte>
  );

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Carte>
        <Eyebrow style={{ marginBottom: 4 }}>Objectifs</Eyebrow>
        <div style={{ fontSize: 12, color: "#5A6675", marginBottom: 14 }}>
          Un objectif se termine. Une habitude, non — elles se règlent plus bas.
        </div>
        <div style={{ display: "grid", gap: 12 }}>
          {objectifs.map((o) => (
            <div key={o.id} style={{
              background: "#0D1219", borderRadius: 12, padding: 13, borderLeft: `3px solid ${D[o.dom].c}`,
            }}>
              <input value={o.titre} onChange={(e) => majObj(o.id, "titre", e.target.value)}
                style={{ ...champStyle, background: "transparent", border: "none", padding: 0, fontWeight: 600 }} />
              <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                <select value={o.dom} onChange={(e) => majObj(o.id, "dom", e.target.value)}
                  style={{ ...champStyle, flex: 1, fontSize: 12.5, padding: "8px 10px" }}>
                  {Object.entries(D).filter(([k]) => k !== "fond").map(([k, v]) =>
                    <option key={k} value={k}>{v.nom}</option>)}
                </select>
                <input value={o.echeance} onChange={(e) => majObj(o.id, "echeance", e.target.value)}
                  style={{ ...champStyle, width: 110, fontSize: 12.5, padding: "8px 10px" }} />
              </div>
            </div>
          ))}
        </div>
      </Carte>

      {blocKpi("KPI quotidiens", kpiJour, setKpiJour)}
      {blocKpi("KPI hebdomadaires", kpiSemaine, setKpiSemaine)}

      <Carte>
        <Eyebrow style={{ marginBottom: 14 }}>Habitudes</Eyebrow>
        <div style={{ display: "grid", gap: 9 }}>
          {habitudes.map((h) => (
            <div key={h.id} style={{
              display: "flex", alignItems: "center", gap: 10,
              background: "#0D1219", borderRadius: 11, padding: "10px 13px",
              borderLeft: `3px solid ${D[h.dom].c}`,
            }}>
              <input value={h.t} onChange={(e) => majHab(h.id, e.target.value)}
                style={{ ...champStyle, background: "transparent", border: "none", padding: 0 }} />
            </div>
          ))}
        </div>
      </Carte>
    </div>
  );
}

/* ----------------------------- shell ----------------------------- */

export default function App() {
  const [onglet, setOnglet] = useState("dash");
  const [edition, setEdition] = useState(false);
  const [objectifs, setObjectifs] = useState(OBJECTIFS_INIT);
  const [kpiJour, setKpiJour] = useState(KPI_JOUR_INIT);
  const [kpiSemaine, setKpiSemaine] = useState(KPI_SEMAINE_INIT);
  const [habitudes, setHabitudes] = useState(HABITUDES_INIT);
  const [taches, setTaches] = useState(TACHES_INIT);
  const [tachesDemain, setTachesDemain] = useState([]);

  const ch = useChaine(objectifs, kpiJour, kpiSemaine);

  const onglets = [
    { id: "dash", l: "Aujourd'hui" },
    { id: "road", l: "Roadmap" },
    { id: "soir", l: "Ce soir" },
    { id: "revue", l: "Revue" },
  ];

  return (
    <div style={{
      minHeight: "100vh", background: "#0A0E14", color: "#EEF3F8",
      fontFamily: "'Inter', -apple-system, system-ui, sans-serif", padding: "0 0 90px",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap');
        * { -webkit-tap-highlight-color: transparent; }
        button:focus-visible, textarea:focus-visible, input:focus-visible, select:focus-visible {
          outline: 2px solid #48A9F8; outline-offset: 2px;
        }
        select { appearance: none; }
        ::-webkit-scrollbar { height: 6px; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,.12); border-radius: 3px; }
        @media (prefers-reduced-motion: reduce) { * { transition: none !important; } }
      `}</style>

      <div style={{ maxWidth: 460, margin: "0 auto", padding: "24px 16px 0" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 18 }}>
          <span style={{
            fontFamily: "'Barlow Condensed', sans-serif", fontSize: 21, fontWeight: 700,
            letterSpacing: ".12em", textTransform: "uppercase",
          }}>Système</span>
          <button onClick={() => setEdition((e) => !e)} style={{
            padding: "6px 13px", borderRadius: 8, cursor: "pointer", fontFamily: "inherit", fontSize: 12,
            background: edition ? "#EEF3F8" : "rgba(255,255,255,.06)",
            color: edition ? "#0A0E14" : "#8A97A8",
            border: "1px solid rgba(255,255,255,.08)", fontWeight: 600,
          }}>{edition ? "Terminé" : "Modifier"}</button>
        </div>

        {edition ? (
          <Gerer {...{ objectifs, setObjectifs, kpiJour, setKpiJour, kpiSemaine, setKpiSemaine, habitudes, setHabitudes }} />
        ) : (
          <>
            {onglet === "dash" && (
              <Aujourdhui {...{ habitudes, setHabitudes, taches, setTaches, ch, kpiJour, kpiSemaine }} />
            )}
            {onglet === "road" && <Roadmap objectifs={objectifs} />}
            {onglet === "soir" && <Soir {...{ ch, objectifs, tachesDemain, setTachesDemain }} />}
            {onglet === "revue" && <Revue />}
          </>
        )}
      </div>

      {!edition && (
        <nav style={{
          position: "fixed", bottom: 0, left: 0, right: 0,
          background: "rgba(10,14,20,.92)", backdropFilter: "blur(16px)",
          borderTop: "1px solid rgba(255,255,255,.07)", padding: "10px 12px 22px",
        }}>
          <div style={{ maxWidth: 460, margin: "0 auto", display: "flex", gap: 6 }}>
            {onglets.map((t) => (
              <button key={t.id} onClick={() => setOnglet(t.id)} style={{
                flex: 1, padding: "10px 4px", borderRadius: 10, border: "none", cursor: "pointer",
                background: onglet === t.id ? "rgba(255,255,255,.07)" : "transparent",
                color: onglet === t.id ? "#EEF3F8" : "#5A6675",
                fontSize: 12.5, fontWeight: 600, fontFamily: "inherit", transition: "all .2s ease",
              }}>{t.l}</button>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
