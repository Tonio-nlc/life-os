# SYSTÈME — Product Requirements Document

Version 1.0 · 20 juillet 2026
Utilisateur unique : Mario · Objectif : utilisable quotidiennement sous 3 semaines

---

## 1. Le problème

Les outils d'organisation existants échouent sur trois points pour ce cas d'usage :

- ils traitent les habitudes en binaire, alors qu'une tâche entamée sans être finie
  est une information capitale ;
- ils autorisent des tâches orphelines, déconnectées de tout objectif, ce qui
  produit de l'activité sans direction ;
- ils sont soit rigides, soit sans mémoire : réviser ses objectifs y détruit
  l'historique.

Contrainte utilisateur documentée : faible discipline, perte de vue rapide des
objectifs au profit du confort. **Toute fonctionnalité qui ajoute de la friction
quotidienne est une fonctionnalité qui tue le produit.**

---

## 2. Ce que le produit doit produire

Un unique chiffre chaque soir, et une roadmap qui se remplit visiblement.
Tout le reste est au service de ces deux choses.

---

## 3. Décisions figées

Ces points sont tranchés. Les rouvrir en cours de développement est interdit.

| Sujet | Décision |
|---|---|
| Chaînage | Tâche → KPI → Objectif → Domaine. Clés étrangères NOT NULL. Aucune tâche orpheline possible, même en base. |
| Domaines | Santé, Études, Rossiyani, Fondations. Fondations ne porte que des habitudes. |
| Objectif vs habitude | L'objectif se termine et alimente la roadmap. L'habitude ne se termine pas et alimente le score. |
| Journée logique | 05:00 → 04:59. Un bilan saisi à 1 h compte pour la veille. À 5 h, la veille se ferme définitivement. Aucune saisie rétroactive. |
| Score du jour | 60 % KPI quotidiens + 40 % habitudes. Un 🟡 vaut 0,5. Recalculé par vue SQL, jamais stocké. |
| Habitudes | 3 états : ✅ tenue · 🟡 entamée · ❌ rien. |
| Rupture de série | Un ❌ casse. Le **2ᵉ 🟡 sur 7 jours glissants** casse. Un 🟡 isolé passe. |
| Jour non renseigné | Score 0, toutes les séries cassées. |
| Jours gelés | 2 par mois, **déclarés la veille au soir uniquement**. Neutres : exclus de la moyenne, ne cassent rien, ne comptent pas comme jours tenus. Jamais déclarables après coup. |
| Modification | Tout est modifiable tant que le cycle est ouvert. |
| Clôture de cycle | Écrit un instantané immuable. Trigger SQL interdisant modification, suppression et réouverture. |
| Vision | Verrouillée 6 mois. Toute révision est journalisée. |
| Révision de cible | KPI et KR journalisés automatiquement (avant / après / date). |
| Hors ligne | Écriture locale immédiate, file d'attente, badge « en attente », synchro au retour du réseau. |
| Notifications | **Hors périmètre v1.** Substitut : alarme iOS récurrente à 21 h. |
| Auth | Compte unique. RLS écrit dès maintenant. |

---

## 4. Hors périmètre v1

À ne pas construire, quelle que soit la tentation :

- notifications push et abonnements
- historique annuel et vues de recul long terme — aucune donnée avant six mois
- multi-utilisateurs, facturation, partage
- import de données externes, montre connectée, santé Apple
- thèmes, mode clair
- toute forme de badge, niveau ou XP

Les tables `abonnements_push`, `rappels` et les vues annuelles existent déjà en
base. On les laisse dormir.

---

## 5. Stack

- Next.js (App Router), déployé sur Vercel
- Supabase : Postgres, auth, RLS
- PWA installée sur l'écran d'accueil iPhone et dans le Dock macOS
- File d'attente hors ligne en IndexedDB
- Schéma déjà écrit : `schema.sql` et `schema-02-historique.sql`

---

## 6. Écrans

1. **Aujourd'hui** — écran par défaut. Score, anneaux par domaine, sparkline 7 jours,
   plan du jour, KPI jour et semaine, habitudes, preuves accumulées.
2. **Roadmap** — vision, roadmap globale, un bloc par objectif avec colonne de
   progression et résultats clés.
3. **Ce soir** — deux étapes : bilan (2 questions fixes + 1 tournante), puis plan de demain.
4. **Revue** — une semaine plein écran, navigation par flèches et points.
5. **Modifier** — édition des objectifs, KPI, jalons, habitudes.
6. **Onboarding** — parcours de première ouverture, six étapes.

---

## 7. Le bilan du soir

**Fixes, tous les soirs :**
1. Quel résultat concret ai-je produit aujourd'hui ?
   *Une chose qui existe et n'existait pas ce matin. Pas « j'ai bossé sur ».*
2. Qu'est-ce qui prouve que je deviens la personne que je veux être ?
   *Un acte, même minuscule.*

**Tournantes, une par soir, cycle de 4 jours :**
- À quel moment me suis-je menti aujourd'hui ?
- Quel problème ai-je évité d'affronter aujourd'hui ?
- À quel moment ai-je perdu le contrôle de mon attention ? Pourquoi ?
- Quelle décision aurait rendu cette journée 20 % meilleure ?

La tournante accepte une réponse vide sans invalider le check-in.

**Basculées à la revue du dimanche :**
- Quel problème s'est répété trois fois ou plus cette semaine ?
- Si je résumais tous mes blocages à une seule cause racine, laquelle ?
- Mes actions étaient-elles alignées avec mes objectifs long terme ?

---

## 8. Onboarding

Six étapes, environ 15 minutes, strictement séquentielles.

| # | Étape | Garde-fou |
|---|---|---|
| 1 | Vision, une phrase | Verrouillée 6 mois dès validation |
| 2 | Domaines | Préremplis, renommables |
| 3 | **Un seul** objectif + échéance | Un seul, pas trois |
| 4 | Jalons | Entre 4 et 6, refus hors bornes |
| 5 | KPI de l'objectif | 1 à 3, jour ou semaine |
| 6 | Habitudes | 3 à 5 maximum |

Écran final : « Ton système est vivant. Reviens ajouter un deuxième objectif
quand celui-ci tourne. »

Faire créer trois objectifs complets dès l'entrée garantit l'abandon.

---

## 9. Tranches verticales

Chaque tranche est livrée de bout en bout et utilisable le soir même.
Aucune tranche ne commence avant que la précédente soit en production.

### Tranche 0 — Socle (2 jours)
Next.js, Supabase, migrations appliquées, auth compte unique, PWA installable
sur iPhone et Mac, layout et navigation.
**Terminé quand** l'app s'ouvre depuis l'icône de l'écran d'accueil.

### Tranche 1 — Habitudes (2 jours)
CRUD habitudes, saisie des 3 états, calcul des séries avec la règle du 2ᵉ 🟡
sur 7 jours glissants, bascule de journée à 5 h.
**Terminé quand** tu coches tes habitudes tous les soirs pendant 3 jours d'affilée.

### Tranche 2 — Objectifs, KPI, score (3 jours)
CRUD objectifs, jalons, KR, KPI. Saisie des mesures. Score du jour, anneaux
par domaine, sparkline.
**Terminé quand** le score affiché correspond à ce que tu as réellement fait.

### Tranche 3 — Rituel du soir (2 jours)
Bilan 2 fixes + 1 tournante, plan de demain avec chaînage forcé, réapparition
du plan le lendemain matin, déclaration de jour gelé.
**Terminé quand** tu as fait le rituel 5 soirs de suite.

### Tranche 4 — Roadmap (2 jours)
Vision verrouillée, roadmap globale, colonne de progression par objectif,
franchissement des jalons.
**Terminé quand** franchir un jalon fait visiblement monter la barre.

### Tranche 5 — Revue hebdo (1 jour)
Carrousel par semaine, agrégats, question d'ajustement, 3 questions hebdo.

### Tranche 6 — Hors ligne (2 jours)
Écriture locale, file d'attente, badge, synchro et résolution des conflits.

### Tranche 7 — Finition visuelle (2 jours)
États vides, chargement, erreurs, premier jour sans historique, animations,
passage à l'esthétique finale.

**Total : environ 16 jours de travail effectif.**
À 1,5 h par jour, cela fait 5 à 6 semaines calendaires. Le prototype existant
couvre une grande partie du travail d'interface des tranches 1 à 5.

---

## 10. Le risque principal

Il n'est pas technique. Il est que ce projet devienne un substitut au travail
qu'il est censé organiser — construire le système au lieu de l'utiliser.

**Garde-fou :** à partir de la fin de la tranche 1, l'app est utilisée tous les
soirs, même incomplète. Si trois jours passent sans que tu l'ouvres alors qu'elle
fonctionne, le problème n'est pas dans le produit et aucune fonctionnalité
supplémentaire ne le réglera.
