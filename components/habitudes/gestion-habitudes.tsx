"use client";

import { FormEvent, useEffect, useState, useTransition } from "react";
import { DOMAINES_LISTE, type DomaineId, DOMAINES } from "@/lib/domaines";
import {
  creerHabitude,
  majHabitude,
  supprimerHabitude,
} from "@/lib/habitudes/actions";
import type { HabitudeRow } from "@/lib/habitudes/queries";

const champ =
  "w-full rounded-[11px] border border-white/[0.08] bg-[#0D1219] px-3.5 py-2.5 text-sm text-[#EEF3F8] outline-none focus:border-[#48A9F8]";

type Props = {
  initial: HabitudeRow[];
};

export function GestionHabitudes({ initial }: Props) {
  const [items, setItems] = useState(initial);
  const [libelle, setLibelle] = useState("");
  const [domaineId, setDomaineId] = useState<DomaineId>("fond");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setItems(initial);
  }, [initial]);

  function onCreate(e: FormEvent) {
    e.preventDefault();
    const trim = libelle.trim();
    if (!trim) return;

    startTransition(async () => {
      const res = await creerHabitude({
        libelle: trim,
        domaine_id: domaineId,
      });
      if (res.error || !res.habitude) {
        setError(res.error ?? "Création impossible.");
        return;
      }
      setLibelle("");
      setError(null);
      setItems((hs) => [
        ...hs,
        {
          id: res.habitude!.id,
          libelle: res.habitude!.libelle,
          domaine_id: res.habitude!.domaine_id as DomaineId,
          actif: res.habitude!.actif,
          ordre: res.habitude!.ordre,
        },
      ]);
    });
  }

  function onMaj(h: HabitudeRow, patch: Partial<HabitudeRow>) {
    const next = { ...h, ...patch };
    setItems((hs) => hs.map((x) => (x.id === h.id ? next : x)));
    startTransition(async () => {
      const res = await majHabitude({
        id: next.id,
        libelle: next.libelle,
        domaine_id: next.domaine_id,
        actif: next.actif,
      });
      if (res.error) {
        setError(res.error);
        setItems(initial);
      }
    });
  }

  function onDelete(id: string) {
    if (!confirm("Supprimer cette habitude et son journal ?")) return;
    setItems((hs) => hs.filter((h) => h.id !== id));
    startTransition(async () => {
      const res = await supprimerHabitude(id);
      if (res.error) {
        setError(res.error);
        setItems(initial);
      }
    });
  }

  return (
    <div className="grid gap-3.5">
      <section className="rounded-[18px] border border-white/[0.07] bg-[#111822] p-[18px]">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6C7A8C]">
          Habitudes
        </p>
        <p className="mb-3.5 text-xs text-[#5A6675]">
          Une habitude n&apos;a pas de fin — elle alimente le score.
        </p>

        <div className="grid gap-2.5">
          {items.map((h) => {
            const col = DOMAINES[h.domaine_id].c;
            return (
              <div
                key={h.id}
                className="rounded-[11px] border border-white/[0.06] bg-[#0D1219] p-3"
                style={{ borderLeft: `3px solid ${col}` }}
              >
                <input
                  value={h.libelle}
                  onChange={(e) =>
                    setItems((hs) =>
                      hs.map((x) =>
                        x.id === h.id ? { ...x, libelle: e.target.value } : x,
                      ),
                    )
                  }
                  onBlur={(e) => onMaj(h, { libelle: e.target.value })}
                  className="w-full border-none bg-transparent p-0 text-sm font-semibold text-[#EEF3F8] outline-none"
                />
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <select
                    value={h.domaine_id}
                    onChange={(e) =>
                      onMaj(h, {
                        domaine_id: e.target.value as DomaineId,
                      })
                    }
                    className={`${champ} flex-1 text-[12.5px]`}
                  >
                    {DOMAINES_LISTE.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nom}
                      </option>
                    ))}
                  </select>
                  <label className="flex items-center gap-1.5 text-[12.5px] text-[#8A97A8]">
                    <input
                      type="checkbox"
                      checked={h.actif}
                      onChange={(e) => onMaj(h, { actif: e.target.checked })}
                      className="accent-[#48A9F8]"
                    />
                    Active
                  </label>
                  <button
                    type="button"
                    onClick={() => onDelete(h.id)}
                    disabled={pending}
                    className="text-[12.5px] text-[#F07178] underline-offset-2 hover:underline"
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            );
          })}

          {!items.length && (
            <p className="text-sm text-[#8A97A8]">
              Aucune habitude pour l&apos;instant.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-[18px] border border-white/[0.07] bg-[#111822] p-[18px]">
        <p className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6C7A8C]">
          Nouvelle habitude
        </p>
        <form onSubmit={onCreate} className="grid gap-2.5">
          <input
            value={libelle}
            onChange={(e) => setLibelle(e.target.value)}
            placeholder="Ex. Lecture 10 min"
            className={champ}
            required
          />
          <select
            value={domaineId}
            onChange={(e) => setDomaineId(e.target.value as DomaineId)}
            className={champ}
          >
            {DOMAINES_LISTE.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nom}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={pending || !libelle.trim()}
            className="rounded-[11px] bg-[#EEF3F8] px-4 py-2.5 text-sm font-semibold text-[#0A0E14] disabled:opacity-60"
          >
            Ajouter
          </button>
        </form>
      </section>

      {error && (
        <p className="text-sm text-[#F07178]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
