-- domaines est une table de référence (pas de user_id).
-- RLS était actif sans policy : lecture impossible pour l'app.
create policy "lecture publique" on domaines for select using (true);
