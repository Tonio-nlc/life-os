"use client";

import { useEffect, useState } from "react";
import { CarteScore } from "@/components/score/carte-score";
import { ListeKpi } from "@/components/kpis/liste-kpi";
import { HabitudesJour } from "@/components/habitudes/habitudes-jour";
import type { HabitudeDuJour } from "@/lib/habitudes/queries";
import type { KpiMesureJour } from "@/lib/kpis/queries";

type Props = {
  jour: string;
  habitudes: HabitudeDuJour[];
  kpiJour: KpiMesureJour[];
  kpiSemaine: KpiMesureJour[];
  sparkline: { jour: string; score: number }[];
};

export function AujourdhuiShell({
  jour,
  habitudes: habInit,
  kpiJour: kjInit,
  kpiSemaine: ksInit,
  sparkline,
}: Props) {
  const [habitudes, setHabitudes] = useState(habInit);
  const [kpiJour, setKpiJour] = useState(kjInit);
  const [kpiSemaine, setKpiSemaine] = useState(ksInit);

  useEffect(() => {
    setHabitudes(habInit);
    setKpiJour(kjInit);
    setKpiSemaine(ksInit);
  }, [habInit, kjInit, ksInit]);

  return (
    <div className="grid gap-3.5">
      <CarteScore
        jour={jour}
        kpisJour={kpiJour}
        habitudes={habitudes}
        historique={sparkline}
      />

      <section className="rounded-[18px] border border-white/[0.07] bg-[#111822] p-[18px]">
        <ListeKpi
          titre="KPI du jour"
          liste={kpiJour}
          onChange={(id, valeur) =>
            setKpiJour((ks) =>
              ks.map((k) => (k.id === id ? { ...k, valeur } : k)),
            )
          }
        />
        <div className="my-4 h-px bg-white/[0.06]" />
        <ListeKpi
          titre="KPI de la semaine"
          liste={kpiSemaine}
          onChange={(id, valeur) =>
            setKpiSemaine((ks) =>
              ks.map((k) => (k.id === id ? { ...k, valeur } : k)),
            )
          }
        />
      </section>

      <HabitudesJour
        initial={habitudes}
        jour={jour}
        onItemsChange={setHabitudes}
      />
    </div>
  );
}
