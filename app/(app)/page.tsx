import { AujourdhuiShell } from "@/components/aujourdhui/shell";
import { jourLogique } from "@/lib/jour";
import { chargerHabitudesDuJour } from "@/lib/habitudes/queries";
import {
  chargerKpisDuJour,
  chargerSparkline,
} from "@/lib/kpis/queries";
import { createClient } from "@/lib/supabase/server";

export default async function AujourdhuiPage() {
  const jour = jourLogique();
  const supabase = await createClient();
  const habitudes = await chargerHabitudesDuJour(supabase, jour);
  const { jour: kpiJour, semaine: kpiSemaine } = await chargerKpisDuJour(
    supabase,
    jour,
  );
  const sparkline = await chargerSparkline(
    supabase,
    jour,
    habitudes,
    kpiJour,
  );

  return (
    <AujourdhuiShell
      jour={jour}
      habitudes={habitudes}
      kpiJour={kpiJour}
      kpiSemaine={kpiSemaine}
      sparkline={sparkline}
    />
  );
}
