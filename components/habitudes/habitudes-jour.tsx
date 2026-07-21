"use client";

import { useEffect, useState, useTransition } from "react";
import { DOMAINES } from "@/lib/domaines";
import { calculeSerie, type EtatHabitude } from "@/lib/serie";
import { saisirEtatHabitude } from "@/lib/habitudes/actions";
import type { HabitudeDuJour } from "@/lib/habitudes/queries";

type Props = {
  initial: HabitudeDuJour[];
  jour: string;
  onItemsChange?: (items: HabitudeDuJour[]) => void;
};

export function HabitudesJour({ initial, jour, onItemsChange }: Props) {
  const [items, setItems] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setItems(initial);
  }, [initial]);

  function apply(next: HabitudeDuJour[]) {
    setItems(next);
    onItemsChange?.(next);
  }

  function cycle(id: string) {
    const current = items.find((h) => h.id === id);
    if (!current) return;

    const affiche: EtatHabitude = current.etat ?? 0;
    const prochain = ((affiche + 1) % 3) as EtatHabitude;

    const journalSansAuj = current.journal.filter((e) => e.jour !== jour);
    const journal = [...journalSansAuj, { jour, etat: prochain }];
    const serie = calculeSerie(journal, jour);

    const next = items.map((h) =>
      h.id === id ? { ...h, etat: prochain, journal, serie } : h,
    );
    apply(next);
    setError(null);

    startTransition(async () => {
      const res = await saisirEtatHabitude(id, prochain);
      if (res.error) {
        setError(res.error);
        apply(initial);
      }
    });
  }

  if (!items.length) {
    return (
      <section className="rounded-[18px] border border-white/[0.07] bg-[#111822] p-[18px]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6C7A8C]">
          Habitudes
        </p>
        <p className="mt-3 text-sm text-[#8A97A8]">
          Aucune habitude. Ajoute-en depuis Modifier.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-[18px] border border-white/[0.07] bg-[#111822] p-[18px]">
      <div className="mb-3.5 flex items-baseline justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6C7A8C]">
          Habitudes
        </p>
        <span className="text-[11px] text-[#5A6675]">
          touche pour changer d&apos;état
        </span>
      </div>

      <div className="grid gap-2">
        {items.map((h) => {
          const etat: EtatHabitude = h.etat ?? 0;
          const dom = DOMAINES[h.domaine_id];
          const label = etat === 2 ? "✓" : etat === 1 ? "½" : "—";
          const serieColor =
            h.serie > 0
              ? etat === 2
                ? dom.c
                : etat === 1
                  ? "#F0B23C"
                  : "#5A6675"
              : "#4A5563";

          return (
            <button
              key={h.id}
              type="button"
              disabled={pending}
              onClick={() => cycle(h.id)}
              className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all duration-200 disabled:opacity-70 ${
                etat === 0
                  ? "border-white/[0.07] bg-white/[0.04]"
                  : etat === 1
                    ? "border-[rgba(240,178,60,0.35)] bg-[rgba(240,178,60,0.14)]"
                    : ""
              }`}
              style={
                etat === 2
                  ? {
                      background: dom.faible,
                      borderColor: `${dom.c}60`,
                    }
                  : undefined
              }
            >
              <span
                className={`grid h-[26px] w-[26px] shrink-0 place-items-center rounded-lg bg-black/25 text-sm font-bold ${
                  etat === 0
                    ? "text-[#5A6675]"
                    : etat === 1
                      ? "text-[#F0B23C]"
                      : ""
                }`}
                style={etat === 2 ? { color: dom.c } : undefined}
              >
                {label}
              </span>
              <span
                className={`flex-1 text-sm ${
                  etat ? "text-[#E6ECF3]" : "text-[#8A97A8]"
                }`}
              >
                {h.libelle}
              </span>
              <span
                className="font-display text-[13px] tracking-[0.04em]"
                style={{ color: serieColor }}
              >
                {h.serie > 0
                  ? `${h.serie} j`
                  : h.journal.length === 0
                    ? "—"
                    : "série cassée"}
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <p className="mt-3 text-sm text-[#F07178]" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
