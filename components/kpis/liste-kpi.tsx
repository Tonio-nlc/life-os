"use client";

import { useTransition } from "react";
import { Barre } from "@/components/ui/barre";
import { DOMAINES } from "@/lib/domaines";
import { saisirMesureKpi } from "@/lib/kpis/actions";
import type { KpiMesureJour } from "@/lib/kpis/queries";

type Props = {
  titre: string;
  liste: KpiMesureJour[];
  onChange: (id: string, valeur: number) => void;
};

export function ListeKpi({ titre, liste, onChange }: Props) {
  const [pending, startTransition] = useTransition();

  function ajuster(k: KpiMesureJour, delta: number) {
    const prochaine = Math.max(0, Math.round((k.valeur + delta) * 10) / 10);
    onChange(k.id, prochaine);
    startTransition(async () => {
      await saisirMesureKpi({
        kpi_id: k.id,
        valeur: prochaine,
        rythme: k.rythme,
      });
    });
  }

  function saisir(k: KpiMesureJour, raw: string) {
    const n = Number(raw.replace(",", "."));
    if (Number.isNaN(n) || n < 0) return;
    const prochaine = Math.round(n * 10) / 10;
    onChange(k.id, prochaine);
    startTransition(async () => {
      await saisirMesureKpi({
        kpi_id: k.id,
        valeur: prochaine,
        rythme: k.rythme,
      });
    });
  }

  if (!liste.length) {
    return (
      <div>
        <p className="mb-3.5 font-display text-[12px] font-semibold uppercase tracking-[0.16em] text-[#6C7A8C]">
          {titre}
        </p>
        <p className="text-sm text-[#8A97A8]">Aucun KPI. Ajoute-en dans Modifier.</p>
      </div>
    );
  }

  return (
    <div>
      <p className="mb-3.5 font-display text-[12px] font-semibold uppercase tracking-[0.16em] text-[#6C7A8C]">
        {titre}
      </p>
      <div className="grid gap-3.5">
        {liste.map((k) => {
          const col = DOMAINES[k.domaine_id].c;
          return (
            <div key={k.id}>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-sm text-[#D6DEE8]">{k.libelle}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => ajuster(k, -1)}
                    className="grid h-7 w-7 place-items-center rounded-lg border border-white/[0.08] text-sm text-[#8A97A8] disabled:opacity-50"
                    aria-label="Diminuer"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={k.valeur}
                    disabled={pending}
                    onChange={(e) => saisir(k, e.target.value)}
                    className="w-14 rounded-lg border border-white/[0.08] bg-[#0D1219] px-1.5 py-1 text-center font-display text-base font-semibold outline-none focus:border-[#48A9F8]"
                    style={{ color: col }}
                  />
                  <span className="font-display text-base text-[#5A6675]">
                    / {k.cible}
                    {k.unite ? ` ${k.unite}` : ""}
                  </span>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => ajuster(k, 1)}
                    className="grid h-7 w-7 place-items-center rounded-lg border border-white/[0.08] text-sm text-[#8A97A8] disabled:opacity-50"
                    aria-label="Augmenter"
                  >
                    +
                  </button>
                </div>
              </div>
              <Barre pct={k.valeur / k.cible} couleur={col} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
