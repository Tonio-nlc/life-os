import { GestionHabitudes } from "@/components/habitudes/gestion-habitudes";
import { GestionKpis } from "@/components/kpis/gestion-kpis";
import { GestionObjectifs } from "@/components/objectifs/gestion-objectifs";
import { chargerToutesHabitudes } from "@/lib/habitudes/queries";
import { chargerKpis } from "@/lib/kpis/queries";
import { chargerObjectifs } from "@/lib/objectifs/queries";
import { createClient } from "@/lib/supabase/server";

export default async function ModifierPage() {
  const supabase = await createClient();
  const [objectifs, kpis, habitudes] = await Promise.all([
    chargerObjectifs(supabase),
    chargerKpis(supabase),
    chargerToutesHabitudes(supabase),
  ]);

  const objectifsOpts = objectifs
    .filter((o) => o.statut === "actif")
    .map((o) => ({
      id: o.id,
      titre: o.titre,
      domaine_id: o.domaine_id,
    }));

  return (
    <div className="grid gap-3.5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-wide text-[#EEF3F8]">
          Modifier
        </h1>
        <p className="mt-1 text-sm text-[#8A97A8]">
          Objectifs, KPI et habitudes.
        </p>
      </div>
      <GestionObjectifs initial={objectifs} />
      <GestionKpis initial={kpis} objectifs={objectifsOpts} />
      <GestionHabitudes initial={habitudes} />
    </div>
  );
}
