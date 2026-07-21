"use client";

import { FormEvent, useEffect, useState, useTransition } from "react";
import { DOMAINES } from "@/lib/domaines";
import { creerKpi, majKpi, supprimerKpi } from "@/lib/kpis/actions";
import type { KpiRow, RythmeKpi } from "@/lib/kpis/queries";

const champ =
  "w-full rounded-[11px] border border-white/[0.08] bg-[#0D1219] px-3.5 py-2.5 text-sm text-[#EEF3F8] outline-none focus:border-[#48A9F8]";

type ObjectifOpt = { id: string; titre: string; domaine_id: string };

type Props = {
  initial: KpiRow[];
  objectifs: ObjectifOpt[];
};

export function GestionKpis({ initial, objectifs }: Props) {
  const [items, setItems] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [libelle, setLibelle] = useState("");
  const [objectifId, setObjectifId] = useState(objectifs[0]?.id ?? "");
  const [cible, setCible] = useState(1);
  const [unite, setUnite] = useState("");
  const [rythme, setRythme] = useState<RythmeKpi>("jour");

  useEffect(() => setItems(initial), [initial]);
  useEffect(() => {
    if (!objectifId && objectifs[0]) setObjectifId(objectifs[0].id);
  }, [objectifs, objectifId]);

  function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!libelle.trim() || !objectifId) return;
    startTransition(async () => {
      const res = await creerKpi({
        objectif_id: objectifId,
        libelle: libelle.trim(),
        cible,
        unite,
        rythme,
      });
      if (res.error || !res.kpi) {
        setError(res.error ?? "Création impossible.");
        return;
      }
      const obj = objectifs.find((o) => o.id === objectifId);
      setLibelle("");
      setError(null);
      setItems((ks) => [
        ...ks,
        {
          id: res.kpi!.id,
          objectif_id: res.kpi!.objectif_id,
          libelle: res.kpi!.libelle,
          cible: Number(res.kpi!.cible),
          unite: res.kpi!.unite,
          rythme: res.kpi!.rythme as RythmeKpi,
          actif: res.kpi!.actif,
          ordre: res.kpi!.ordre,
          objectif_titre: obj?.titre,
          domaine_id: obj?.domaine_id as KpiRow["domaine_id"],
        },
      ]);
    });
  }

  function save(k: KpiRow) {
    startTransition(async () => {
      const res = await majKpi({
        id: k.id,
        objectif_id: k.objectif_id,
        libelle: k.libelle,
        cible: k.cible,
        unite: k.unite,
        rythme: k.rythme,
        actif: k.actif,
      });
      if (res.error) {
        setError(res.error);
        setItems(initial);
      }
    });
  }

  function patch(id: string, patch: Partial<KpiRow>, persist = true) {
    setItems((ks) => {
      const next = ks.map((k) => (k.id === id ? { ...k, ...patch } : k));
      if (persist) {
        const row = next.find((k) => k.id === id);
        if (row) save(row);
      }
      return next;
    });
  }

  function onDelete(id: string) {
    if (!confirm("Supprimer ce KPI et ses mesures ?")) return;
    setItems((ks) => ks.filter((k) => k.id !== id));
    startTransition(async () => {
      const res = await supprimerKpi(id);
      if (res.error) {
        setError(res.error);
        setItems(initial);
      }
    });
  }

  const actifs = objectifs.filter(Boolean);

  return (
    <div className="grid gap-3.5">
      <BlocListe
        titre="KPI quotidiens"
        items={items.filter((k) => k.rythme === "jour")}
        objectifs={actifs}
        pending={pending}
        onPatch={patch}
        onDelete={onDelete}
      />
      <BlocListe
        titre="KPI hebdomadaires"
        items={items.filter((k) => k.rythme === "semaine")}
        objectifs={actifs}
        pending={pending}
        onPatch={patch}
        onDelete={onDelete}
      />

      <section className="rounded-[18px] border border-white/[0.07] bg-[#111822] p-[18px]">
        <p className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6C7A8C]">
          Nouveau KPI
        </p>
        {!actifs.length ? (
          <p className="text-sm text-[#8A97A8]">
            Crée d&apos;abord un objectif — un KPI doit y être rattaché.
          </p>
        ) : (
          <form onSubmit={onCreate} className="grid gap-2.5">
            <input
              value={libelle}
              onChange={(e) => setLibelle(e.target.value)}
              placeholder="Ex. Dev Rossiyani"
              className={champ}
              required
            />
            <div className="flex flex-wrap gap-2">
              <select
                value={objectifId}
                onChange={(e) => setObjectifId(e.target.value)}
                className={`${champ} min-w-[140px] flex-1 text-[12.5px]`}
              >
                {actifs.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.titre}
                  </option>
                ))}
              </select>
              <select
                value={rythme}
                onChange={(e) => setRythme(e.target.value as RythmeKpi)}
                className={`${champ} w-[110px] text-[12.5px]`}
              >
                <option value="jour">Jour</option>
                <option value="semaine">Semaine</option>
              </select>
              <input
                type="number"
                min={0.1}
                step="any"
                value={cible}
                onChange={(e) => setCible(Number(e.target.value))}
                className={`${champ} w-[80px] text-[12.5px]`}
                placeholder="Cible"
                required
              />
              <input
                value={unite}
                onChange={(e) => setUnite(e.target.value)}
                className={`${champ} w-[72px] text-[12.5px]`}
                placeholder="Unité"
              />
            </div>
            <button
              type="submit"
              disabled={pending || !libelle.trim()}
              className="rounded-[11px] bg-[#EEF3F8] px-4 py-2.5 text-sm font-semibold text-[#0A0E14] disabled:opacity-60"
            >
              Ajouter le KPI
            </button>
          </form>
        )}
      </section>

      {error && (
        <p className="text-sm text-[#F07178]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function BlocListe({
  titre,
  items,
  objectifs,
  pending,
  onPatch,
  onDelete,
}: {
  titre: string;
  items: KpiRow[];
  objectifs: ObjectifOpt[];
  pending: boolean;
  onPatch: (id: string, patch: Partial<KpiRow>, persist?: boolean) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <section className="rounded-[18px] border border-white/[0.07] bg-[#111822] p-[18px]">
      <p className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6C7A8C]">
        {titre}
      </p>
      <div className="grid gap-3">
        {items.map((k) => {
          const dom =
            k.domaine_id ??
            objectifs.find((o) => o.id === k.objectif_id)?.domaine_id;
          const col = dom && dom in DOMAINES ? DOMAINES[dom as keyof typeof DOMAINES].c : "#8A97A8";
          return (
            <div
              key={k.id}
              className="rounded-[12px] border border-white/[0.06] bg-[#0D1219] p-3"
              style={{ borderLeft: `3px solid ${col}` }}
            >
              <input
                value={k.libelle}
                onChange={(e) =>
                  onPatch(k.id, { libelle: e.target.value }, false)
                }
                onBlur={(e) =>
                  onPatch(k.id, { libelle: e.target.value }, true)
                }
                className="w-full border-none bg-transparent p-0 text-sm font-semibold text-[#EEF3F8] outline-none"
              />
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <select
                  value={k.objectif_id}
                  onChange={(e) => {
                    const objectif_id = e.target.value;
                    const obj = objectifs.find((o) => o.id === objectif_id);
                    onPatch(k.id, {
                      objectif_id,
                      domaine_id: obj?.domaine_id as KpiRow["domaine_id"],
                      objectif_titre: obj?.titre,
                    });
                  }}
                  className={`${champ} min-w-[120px] flex-1 text-[12.5px]`}
                >
                  {objectifs.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.titre}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0.1}
                  step="any"
                  value={k.cible}
                  onChange={(e) =>
                    onPatch(k.id, { cible: Number(e.target.value) })
                  }
                  className={`${champ} w-[78px] text-[12.5px]`}
                />
                <input
                  value={k.unite ?? ""}
                  onChange={(e) =>
                    onPatch(k.id, { unite: e.target.value || null }, false)
                  }
                  onBlur={(e) =>
                    onPatch(k.id, { unite: e.target.value || null }, true)
                  }
                  className={`${champ} w-[64px] text-[12.5px]`}
                  placeholder="u"
                />
                <label className="flex items-center gap-1.5 text-[12.5px] text-[#8A97A8]">
                  <input
                    type="checkbox"
                    checked={k.actif}
                    onChange={(e) =>
                      onPatch(k.id, { actif: e.target.checked })
                    }
                    className="accent-[#48A9F8]"
                  />
                  Actif
                </label>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => onDelete(k.id)}
                  className="text-[12.5px] text-[#F07178]"
                >
                  Supprimer
                </button>
              </div>
            </div>
          );
        })}
        {!items.length && (
          <p className="text-sm text-[#8A97A8]">Aucun KPI dans cette liste.</p>
        )}
      </div>
    </section>
  );
}
