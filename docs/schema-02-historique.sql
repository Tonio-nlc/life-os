-- =====================================================================
--  SYSTÈME — migration 02 : durer des années
--
--  Principe : ce qui est vivant est modifiable, ce qui est clos est gelé.
--  Tant qu'un cycle est ouvert, objectifs / KR / KPI / jalons se
--  modifient librement. À la clôture, un instantané est écrit et plus
--  rien ne peut l'altérer — pas même une révision ultérieure.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Cycles : le mois est l'unité de pilotage, l'année l'unité de recul
-- ---------------------------------------------------------------------

create type type_cycle  as enum ('mois', 'annee');
create type etat_cycle  as enum ('ouvert', 'clos');

create table cycles (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null default auth.uid() references auth.users on delete cascade,
  type     type_cycle not null,
  debut    date not null,
  fin      date not null,
  etat     etat_cycle not null default 'ouvert',
  clos_le  timestamptz,
  bilan    text,
  unique (user_id, type, debut),
  constraint cycle_ordonne check (fin >= debut),
  constraint clos_date check ((etat = 'clos') = (clos_le is not null))
);

-- Un objectif appartient au cycle mensuel qui le porte.
alter table objectifs add column cycle_id uuid references cycles;

-- ---------------------------------------------------------------------
-- 2. Instantanés : la mémoire longue, en écriture seule
-- ---------------------------------------------------------------------

create table instantanes (
  id            uuid primary key default gen_random_uuid(),
  cycle_id      uuid not null references cycles on delete restrict,
  -- L'état complet au moment de la clôture, tel quel.
  contenu       jsonb not null,
  -- Agrégats extraits pour l'affichage, sans avoir à ouvrir le jsonb.
  score_moyen   numeric,
  jours_tenus   smallint,
  jours_total   smallint,
  jalons_franchis smallint,
  habitudes_taux  numeric,
  fige_le       timestamptz not null default now(),
  unique (cycle_id)
);

-- Un instantané ne se modifie ni ne se supprime. Jamais.
create or replace function instantane_immuable() returns trigger
language plpgsql as $$
begin
  raise exception
    'Un instantané est figé. Le passé ne se réécrit pas — corrige le cycle en cours.';
end $$;

create trigger trg_instantane_fige
  before update or delete on instantanes
  for each row execute function instantane_immuable();

-- Un cycle clos ne se rouvre pas non plus.
create or replace function cycle_clos_verrouille() returns trigger
language plpgsql as $$
begin
  if old.etat = 'clos' and new.etat = 'ouvert' then
    raise exception 'Le cycle du % est clos. On avance, on ne rejoue pas.', old.debut;
  end if;
  return new;
end $$;

create trigger trg_cycle_verrou
  before update on cycles
  for each row execute function cycle_clos_verrouille();

-- Rien ne se modifie dans un objectif rattaché à un cycle clos.
create or replace function objectif_cycle_ouvert() returns trigger
language plpgsql as $$
begin
  if exists (
    select 1 from cycles c
    where c.id = coalesce(new.cycle_id, old.cycle_id) and c.etat = 'clos'
  ) then
    raise exception 'Cet objectif appartient à un cycle clos : il est en lecture seule.';
  end if;
  return new;
end $$;

create trigger trg_objectif_cycle
  before update or delete on objectifs
  for each row execute function objectif_cycle_ouvert();

-- ---------------------------------------------------------------------
-- 3. Journal des révisions : les cibles bougent, on veut savoir comment
-- ---------------------------------------------------------------------

create table revisions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  table_nom  text not null,
  ligne_id   uuid not null,
  champ      text not null,
  avant      text,
  apres      text,
  motif      text,
  revise_le  timestamptz not null default now()
);

create index revisions_ligne on revisions (table_nom, ligne_id, revise_le desc);

create or replace function journalise_cible() returns trigger
language plpgsql as $$
begin
  if new.cible is distinct from old.cible then
    insert into revisions (table_nom, ligne_id, champ, avant, apres)
    values (tg_table_name, new.id, 'cible', old.cible::text, new.cible::text);
  end if;
  return new;
end $$;

create trigger trg_revision_kpi
  after update of cible on kpis
  for each row execute function journalise_cible();

create trigger trg_revision_kr
  after update of cible on resultats_cles
  for each row execute function journalise_cible();

-- ---------------------------------------------------------------------
-- 4. La vision ne se révise pas sur un coup de fatigue
-- ---------------------------------------------------------------------

alter table vision add column revisable_le date not null default (current_date + interval '6 months');

create or replace function vision_verrouillee() returns trigger
language plpgsql as $$
begin
  if new.enonce is distinct from old.enonce and current_date < old.revisable_le then
    raise exception
      'La vision est verrouillée jusqu''au %. Si elle te gêne aujourd''hui, c''est un objectif qu''il faut changer, pas la vision.',
      old.revisable_le;
  end if;
  if new.enonce is distinct from old.enonce then
    insert into revisions (table_nom, ligne_id, champ, avant, apres)
    values ('vision', old.id, 'enonce', old.enonce, new.enonce);
    new.revisable_le := current_date + interval '6 months';
  end if;
  return new;
end $$;

create trigger trg_vision_verrou
  before update on vision
  for each row execute function vision_verrouillee();

-- ---------------------------------------------------------------------
-- 5. Clôture d'un mois : une seule fonction, appelée depuis l'app
-- ---------------------------------------------------------------------

create or replace function cloturer_cycle(p_cycle uuid, p_bilan text default null)
returns uuid
language plpgsql security definer as $$
declare
  c        cycles%rowtype;
  v_id     uuid;
  v_scores numeric[];
begin
  select * into c from cycles where id = p_cycle;
  if c.etat = 'clos' then
    raise exception 'Cycle déjà clos le %.', c.clos_le;
  end if;

  select array_agg(score) into v_scores
  from v_score_jour where jour between c.debut and c.fin;

  insert into instantanes (
    cycle_id, contenu, score_moyen, jours_tenus, jours_total,
    jalons_franchis, habitudes_taux
  )
  select
    c.id,
    jsonb_build_object(
      'objectifs', (
        select coalesce(jsonb_agg(to_jsonb(o) || jsonb_build_object(
          'jalons', (select jsonb_agg(to_jsonb(j)) from jalons j where j.objectif_id = o.id),
          'kr',     (select jsonb_agg(to_jsonb(r)) from resultats_cles r where r.objectif_id = o.id),
          'kpis',   (select jsonb_agg(to_jsonb(k)) from kpis k where k.objectif_id = o.id)
        )), '[]'::jsonb)
        from objectifs o where o.cycle_id = c.id
      ),
      'habitudes', (
        select coalesce(jsonb_agg(to_jsonb(h)), '[]'::jsonb) from habitudes h where h.actif
      ),
      'scores', (
        select coalesce(jsonb_agg(jsonb_build_object('jour', jour, 'score', score) order by jour), '[]'::jsonb)
        from v_score_jour where jour between c.debut and c.fin
      )
    ),
    round(coalesce((select avg(x) from unnest(v_scores) x), 0)),
    coalesce((select count(*) from unnest(v_scores) x where x >= 70), 0),
    coalesce(array_length(v_scores, 1), 0),
    (select count(*) from jalons j join objectifs o on o.id = j.objectif_id
      where o.cycle_id = c.id and j.franchi_le between c.debut and c.fin),
    (select round(avg(etat::numeric / 2) * 100, 1)
      from habitude_journal where jour between c.debut and c.fin)
  returning id into v_id;

  update cycles set etat = 'clos', clos_le = now(), bilan = coalesce(p_bilan, bilan)
  where id = p_cycle;

  return v_id;
end $$;

-- ---------------------------------------------------------------------
-- 6. Vues de recul : le mois, l'année, la trajectoire
-- ---------------------------------------------------------------------

create view v_historique_mois as
select
  c.debut          as mois,
  i.score_moyen,
  i.jours_tenus,
  i.jours_total,
  i.jalons_franchis,
  i.habitudes_taux,
  c.bilan
from cycles c join instantanes i on i.cycle_id = c.id
where c.type = 'mois'
order by c.debut;

create view v_historique_annee as
select
  date_trunc('year', c.debut)::date as annee,
  round(avg(i.score_moyen))         as score_moyen,
  sum(i.jours_tenus)                as jours_tenus,
  sum(i.jours_total)                as jours_total,
  sum(i.jalons_franchis)            as jalons_franchis,
  round(avg(i.habitudes_taux), 1)   as habitudes_taux
from cycles c join instantanes i on i.cycle_id = c.id
where c.type = 'mois'
group by 1
order by 1;

-- Semaine par semaine, sur toute la durée de vie du système.
create view v_historique_semaine as
select
  date_trunc('week', jour)::date as lundi,
  round(avg(score))              as score_moyen,
  count(*) filter (where score >= 70) as jours_tenus,
  count(*)                       as jours_total
from v_score_jour
group by 1
order by 1;

alter table cycles      enable row level security;
alter table revisions   enable row level security;
alter table instantanes enable row level security;

create policy "proprietaire" on cycles for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "proprietaire" on revisions for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "via cycle" on instantanes for select
  using (exists (select 1 from cycles c where c.id = cycle_id and c.user_id = auth.uid()));
