-- =====================================================================
--  SYSTÈME — schéma Postgres / Supabase
--
--  Règle structurante, verrouillée par les contraintes et non par l'UI :
--      tâche  →  KPI  →  objectif  →  domaine
--  Chaque flèche est une clé étrangère NOT NULL. Une tâche orpheline
--  ne peut pas être insérée, même à la main dans la console.
--
--  Les habitudes sont volontairement hors de cette chaîne : elles
--  n'ont pas de fin, donc pas d'objectif parent.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. Domaines
-- ---------------------------------------------------------------------

create table domaines (
  id                text primary key,
  nom               text not null,
  couleur           text not null,
  -- Fondations ne contient que des habitudes : rien à atteindre, juste à tenir.
  accepte_objectifs boolean not null default true,
  ordre             smallint not null default 0
);

insert into domaines (id, nom, couleur, accepte_objectifs, ordre) values
  ('sante',     'Santé',      '#3BD97F', true,  1),
  ('etudes',    'Études',     '#48A9F8', true,  2),
  ('rossiyani', 'Rossiyani',  '#8B7BF7', true,  3),
  ('fond',      'Fondations', '#F0B23C', false, 4);

-- Table de référence partagée : lisible par tous, pas de user_id.
alter table domaines enable row level security;
create policy "lecture publique" on domaines for select using (true);

-- ---------------------------------------------------------------------
-- 2. Vision et roadmap globale
-- ---------------------------------------------------------------------

create table vision (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  enonce       text not null,
  revue_le     date,
  cree_le      timestamptz not null default now()
);

create table phases (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  titre        text not null,
  detail       text,
  debut        date not null,
  fin          date not null,
  constraint phase_ordonnee check (fin >= debut)
);

-- ---------------------------------------------------------------------
-- 3. Objectifs, jalons, résultats clés
-- ---------------------------------------------------------------------

create type statut_objectif as enum ('actif', 'atteint', 'abandonne');

create table objectifs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  domaine_id  text not null references domaines,
  titre       text not null,
  echeance    date not null,
  statut      statut_objectif not null default 'actif',
  cree_le     timestamptz not null default now(),
  clos_le     timestamptz
);

-- Un objectif ne peut pas être rattaché à un domaine d'habitudes.
create or replace function verifie_domaine_objectif() returns trigger
language plpgsql as $$
begin
  if not (select accepte_objectifs from domaines where id = new.domaine_id) then
    raise exception
      'Le domaine "%" ne porte que des habitudes : rien à y atteindre.', new.domaine_id;
  end if;
  return new;
end $$;

create trigger trg_domaine_objectif
  before insert or update of domaine_id on objectifs
  for each row execute function verifie_domaine_objectif();

-- Les jalons : ce qui fait monter la barre de progression de la roadmap.
create table jalons (
  id           uuid primary key default gen_random_uuid(),
  objectif_id  uuid not null references objectifs on delete cascade,
  titre        text not null,
  ordre        smallint not null,
  franchi_le   date,
  unique (objectif_id, ordre)
);

-- Les résultats clés (le KR des OKR) : le résultat, pas l'effort.
create table resultats_cles (
  id           uuid primary key default gen_random_uuid(),
  objectif_id  uuid not null references objectifs on delete cascade,
  libelle      text not null,
  depart       numeric not null default 0,
  valeur       numeric not null default 0,
  cible        numeric not null,
  unite        text,
  -- true quand la valeur doit descendre (poids, temps d'écran…)
  decroissant  boolean not null default false,
  constraint cible_atteignable check (cible <> depart)
);

-- ---------------------------------------------------------------------
-- 4. KPI — ce que tu contrôles, rattaché à un objectif
-- ---------------------------------------------------------------------

create type rythme_kpi as enum ('jour', 'semaine');

create table kpis (
  id           uuid primary key default gen_random_uuid(),
  -- NOT NULL : c'est ici que la chaîne se verrouille.
  objectif_id  uuid not null references objectifs on delete cascade,
  libelle      text not null,
  cible        numeric not null check (cible > 0),
  unite        text,
  rythme       rythme_kpi not null,
  actif        boolean not null default true,
  ordre        smallint not null default 0
);

-- Une mesure par KPI et par période. Pour un KPI hebdo, `periode`
-- porte le lundi de la semaine concernée.
create table kpi_mesures (
  id        uuid primary key default gen_random_uuid(),
  kpi_id    uuid not null references kpis on delete cascade,
  periode   date not null,
  valeur    numeric not null default 0,
  maj_le    timestamptz not null default now(),
  unique (kpi_id, periode)
);

-- ---------------------------------------------------------------------
-- 5. Tâches — le bout de la chaîne
-- ---------------------------------------------------------------------

create table taches (
  id           uuid primary key default gen_random_uuid(),
  -- NOT NULL, sans valeur par défaut : aucune tâche ne sort de nulle part.
  kpi_id       uuid not null references kpis on delete cascade,
  libelle      text not null,
  prevue_le    date not null,
  faite_le     timestamptz,
  cree_le      timestamptz not null default now()
);

create index taches_du_jour on taches (prevue_le) where faite_le is null;

-- ---------------------------------------------------------------------
-- 6. Habitudes — hors chaîne, par construction
-- ---------------------------------------------------------------------

create table habitudes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  domaine_id  text not null references domaines,
  libelle     text not null,
  actif       boolean not null default true,
  ordre       smallint not null default 0
);

-- 0 = rien · 1 = entamée sans finir · 2 = tenue
create table habitude_journal (
  id           uuid primary key default gen_random_uuid(),
  habitude_id  uuid not null references habitudes on delete cascade,
  jour         date not null,
  etat         smallint not null check (etat between 0 and 2),
  unique (habitude_id, jour)
);

-- ---------------------------------------------------------------------
-- 7. Rituels : bilan du soir, revue de la semaine
-- ---------------------------------------------------------------------

create table journees (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  jour          date not null,
  a_avance      text,
  a_bloque      text,
  cloturee_le   timestamptz,
  unique (user_id, jour)
);

create table revues_semaine (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users on delete cascade,
  lundi         date not null,
  ajustement    text,
  cloturee_le   timestamptz,
  unique (user_id, lundi)
);

-- ---------------------------------------------------------------------
-- 8. Abonnements push (web push, iOS écran d'accueil + Mac)
-- ---------------------------------------------------------------------

create table abonnements_push (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users on delete cascade,
  endpoint     text not null unique,
  cle_p256dh   text not null,
  cle_auth     text not null,
  appareil     text,
  cree_le      timestamptz not null default now()
);

create table rappels (
  id        uuid primary key default gen_random_uuid(),
  user_id   uuid not null default auth.uid() references auth.users on delete cascade,
  libelle   text not null,
  heure     time not null,
  jours     smallint[] not null default '{1,2,3,4,5,6,7}',
  actif     boolean not null default true
);

-- ---------------------------------------------------------------------
-- 9. Vues de lecture — le score n'est jamais stocké, il se recalcule
-- ---------------------------------------------------------------------

-- Part KPI du jour : moyenne des taux d'atteinte, plafonnés à 1.
create view v_kpi_jour as
select
  k.id,
  k.libelle,
  o.domaine_id,
  m.periode as jour,
  coalesce(m.valeur, 0) as valeur,
  k.cible,
  least(coalesce(m.valeur, 0) / k.cible, 1) as taux
from kpis k
  join objectifs o on o.id = k.objectif_id
  left join kpi_mesures m on m.kpi_id = k.id
where k.actif and k.rythme = 'jour';

-- Score du jour : 60 % KPI, 40 % habitudes, l'état « entamée » vaut un demi.
create view v_score_jour as
with kpi as (
  select jour, avg(taux) as part from v_kpi_jour group by jour
),
hab as (
  select jour, avg(etat::numeric / 2) as part from habitude_journal group by jour
)
select
  coalesce(kpi.jour, hab.jour) as jour,
  round((coalesce(kpi.part, 0) * 0.6 + coalesce(hab.part, 0) * 0.4) * 100) as score
from kpi full outer join hab on kpi.jour = hab.jour;

-- Avancement d'un objectif = jalons franchis / jalons totaux.
create view v_avancement_objectif as
select
  o.id as objectif_id,
  o.titre,
  o.domaine_id,
  o.echeance,
  count(j.*) filter (where j.franchi_le is not null) as franchis,
  count(j.*) as total,
  case when count(j.*) = 0 then 0
       else round(count(j.*) filter (where j.franchi_le is not null)::numeric
                  / count(j.*) * 100)
  end as avancement
from objectifs o
  left join jalons j on j.objectif_id = o.id
where o.statut = 'actif'
group by o.id;

-- Preuves accumulées : jours au-dessus de 70, plus longue série en cours.
create view v_preuves as
select
  count(*) filter (where score >= 70) as jours_tenus,
  max(score) as meilleur_score,
  round(avg(score)) as moyenne
from v_score_jour;

-- ---------------------------------------------------------------------
-- 10. RLS — inutile aujourd'hui, indispensable le jour où ce n'est
--     plus seulement toi. Autant l'écrire tout de suite.
-- ---------------------------------------------------------------------

alter table vision            enable row level security;
alter table phases            enable row level security;
alter table objectifs         enable row level security;
alter table habitudes         enable row level security;
alter table journees          enable row level security;
alter table revues_semaine    enable row level security;
alter table abonnements_push  enable row level security;
alter table rappels           enable row level security;

do $$
declare t text;
begin
  foreach t in array array[
    'vision','phases','objectifs','habitudes','journees',
    'revues_semaine','abonnements_push','rappels'
  ] loop
    execute format(
      'create policy "proprietaire" on %I for all
         using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- Les tables enfants héritent via leur parent.
alter table jalons          enable row level security;
alter table resultats_cles  enable row level security;
alter table kpis            enable row level security;
alter table taches          enable row level security;
alter table kpi_mesures     enable row level security;
alter table habitude_journal enable row level security;

create policy "via objectif" on jalons for all using (
  exists (select 1 from objectifs o where o.id = objectif_id and o.user_id = auth.uid()));
create policy "via objectif" on resultats_cles for all using (
  exists (select 1 from objectifs o where o.id = objectif_id and o.user_id = auth.uid()));
create policy "via objectif" on kpis for all using (
  exists (select 1 from objectifs o where o.id = objectif_id and o.user_id = auth.uid()));
create policy "via kpi" on taches for all using (
  exists (select 1 from kpis k join objectifs o on o.id = k.objectif_id
          where k.id = kpi_id and o.user_id = auth.uid()));
create policy "via kpi" on kpi_mesures for all using (
  exists (select 1 from kpis k join objectifs o on o.id = k.objectif_id
          where k.id = kpi_id and o.user_id = auth.uid()));
create policy "via habitude" on habitude_journal for all using (
  exists (select 1 from habitudes h where h.id = habitude_id and h.user_id = auth.uid()));
