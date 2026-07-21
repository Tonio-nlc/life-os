"use client";

import { FormEvent, useEffect, useState, useTransition } from "react";
import {
  DOMAINES,
  DOMAINES_OBJECTIFS,
  type DomaineId,
} from "@/lib/domaines";
import {
  creerJalon,
  creerObjectif,
  creerResultatCle,
  majJalon,
  majObjectif,
  majResultatCle,
  supprimerJalon,
  supprimerObjectif,
  supprimerResultatCle,
} from "@/lib/objectifs/actions";
import type {
  ObjectifRow,
  ResultatCleRow,
  StatutObjectif,
} from "@/lib/objectifs/queries";

const champ =
  "w-full rounded-[11px] border border-white/[0.08] bg-[#0D1219] px-3.5 py-2.5 text-sm text-[#EEF3F8] outline-none focus:border-[#48A9F8]";

type Props = { initial: ObjectifRow[] };

export function GestionObjectifs({ initial }: Props) {
  const [items, setItems] = useState(initial);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [titre, setTitre] = useState("");
  const [domaineId, setDomaineId] = useState<DomaineId>("rossiyani");
  const [echeance, setEcheance] = useState("");

  useEffect(() => setItems(initial), [initial]);

  function onCreate(e: FormEvent) {
    e.preventDefault();
    if (!titre.trim() || !echeance) return;
    startTransition(async () => {
      const res = await creerObjectif({
        titre: titre.trim(),
        domaine_id: domaineId,
        echeance,
      });
      if (res.error || !res.objectif) {
        setError(res.error ?? "Création impossible.");
        return;
      }
      setTitre("");
      setError(null);
      setItems((os) => [
        ...os,
        {
          id: res.objectif!.id,
          titre: res.objectif!.titre,
          domaine_id: res.objectif!.domaine_id as DomaineId,
          echeance: res.objectif!.echeance,
          statut: res.objectif!.statut as StatutObjectif,
          jalons: [],
          resultats_cles: [],
        },
      ]);
      setOuvert(res.objectif.id);
    });
  }

  function patchObj(id: string, patch: Partial<ObjectifRow>) {
    const cur = items.find((o) => o.id === id);
    if (!cur) return;
    const next = { ...cur, ...patch };
    setItems((os) => os.map((o) => (o.id === id ? next : o)));
    startTransition(async () => {
      const res = await majObjectif({
        id: next.id,
        titre: next.titre,
        domaine_id: next.domaine_id,
        echeance: next.echeance,
        statut: next.statut,
      });
      if (res.error) {
        setError(res.error);
        setItems(initial);
      }
    });
  }

  function onDeleteObj(id: string) {
    if (!confirm("Supprimer cet objectif, ses jalons, KR et KPI ?")) return;
    setItems((os) => os.filter((o) => o.id !== id));
    startTransition(async () => {
      const res = await supprimerObjectif(id);
      if (res.error) {
        setError(res.error);
        setItems(initial);
      }
    });
  }

  function addJalon(objectifId: string, titreJalon: string) {
    const t = titreJalon.trim();
    if (!t) return;
    startTransition(async () => {
      const res = await creerJalon({ objectif_id: objectifId, titre: t });
      if (res.error || !res.jalon) {
        setError(res.error ?? "Jalon impossible.");
        return;
      }
      setItems((os) =>
        os.map((o) =>
          o.id === objectifId
            ? {
                ...o,
                jalons: [
                  ...o.jalons,
                  {
                    id: res.jalon!.id,
                    objectif_id: res.jalon!.objectif_id,
                    titre: res.jalon!.titre,
                    ordre: res.jalon!.ordre,
                    franchi_le: res.jalon!.franchi_le,
                  },
                ],
              }
            : o,
        ),
      );
    });
  }

  function addKr(objectifId: string, form: {
    libelle: string;
    depart: number;
    cible: number;
    unite: string;
    decroissant: boolean;
  }) {
    startTransition(async () => {
      const res = await creerResultatCle({
        objectif_id: objectifId,
        ...form,
      });
      if (res.error || !res.kr) {
        setError(res.error ?? "KR impossible.");
        return;
      }
      const kr = res.kr;
      setItems((os) =>
        os.map((o) =>
          o.id === objectifId
            ? {
                ...o,
                resultats_cles: [
                  ...o.resultats_cles,
                  {
                    id: kr.id,
                    objectif_id: kr.objectif_id,
                    libelle: kr.libelle,
                    depart: Number(kr.depart),
                    valeur: Number(kr.valeur),
                    cible: Number(kr.cible),
                    unite: kr.unite,
                    decroissant: kr.decroissant,
                  },
                ],
              }
            : o,
        ),
      );
    });
  }

  return (
    <div className="grid gap-3.5">
      <section className="rounded-[18px] border border-white/[0.07] bg-[#111822] p-[18px]">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6C7A8C]">
          Objectifs
        </p>
        <p className="mb-3.5 text-xs text-[#5A6675]">
          Un objectif se termine. Jalons et résultats clés dessous.
        </p>

        <div className="grid gap-3">
          {items.map((o) => {
            const col = DOMAINES[o.domaine_id].c;
            const expand = ouvert === o.id;
            return (
              <div
                key={o.id}
                className="rounded-[12px] border border-white/[0.06] bg-[#0D1219] p-3"
                style={{ borderLeft: `3px solid ${col}` }}
              >
                <input
                  value={o.titre}
                  onChange={(e) =>
                    setItems((os) =>
                      os.map((x) =>
                        x.id === o.id ? { ...x, titre: e.target.value } : x,
                      ),
                    )
                  }
                  onBlur={(e) => patchObj(o.id, { titre: e.target.value })}
                  className="w-full border-none bg-transparent p-0 text-sm font-semibold text-[#EEF3F8] outline-none"
                />
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <select
                    value={o.domaine_id}
                    onChange={(e) =>
                      patchObj(o.id, {
                        domaine_id: e.target.value as DomaineId,
                      })
                    }
                    className={`${champ} flex-1 text-[12.5px]`}
                  >
                    {DOMAINES_OBJECTIFS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nom}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={o.echeance}
                    onChange={(e) =>
                      patchObj(o.id, { echeance: e.target.value })
                    }
                    className={`${champ} w-[130px] text-[12.5px]`}
                  />
                  <select
                    value={o.statut}
                    onChange={(e) =>
                      patchObj(o.id, {
                        statut: e.target.value as StatutObjectif,
                      })
                    }
                    className={`${champ} w-[120px] text-[12.5px]`}
                  >
                    <option value="actif">Actif</option>
                    <option value="atteint">Atteint</option>
                    <option value="abandonne">Abandonné</option>
                  </select>
                </div>
                <div className="mt-2.5 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setOuvert(expand ? null : o.id)}
                    className="text-[12.5px] text-[#48A9F8]"
                  >
                    {expand
                      ? "Masquer jalons / KR"
                      : `Jalons (${o.jalons.length}) · KR (${o.resultats_cles.length})`}
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => onDeleteObj(o.id)}
                    className="text-[12.5px] text-[#F07178]"
                  >
                    Supprimer
                  </button>
                </div>

                {expand && (
                  <div className="mt-3 grid gap-3 border-t border-white/[0.06] pt-3">
                    <BlocJalons
                      objectif={o}
                      onAdd={(t) => addJalon(o.id, t)}
                      onLocal={(id, titreJ, franchi) => {
                        setItems((os) =>
                          os.map((x) =>
                            x.id !== o.id
                              ? x
                              : {
                                  ...x,
                                  jalons: x.jalons.map((j) =>
                                    j.id === id
                                      ? {
                                          ...j,
                                          titre: titreJ,
                                          franchi_le: franchi
                                            ? (j.franchi_le ??
                                              new Date()
                                                .toISOString()
                                                .slice(0, 10))
                                            : null,
                                        }
                                      : j,
                                  ),
                                },
                          ),
                        );
                      }}
                      onSave={(id, titreJ, franchi) => {
                        startTransition(async () => {
                          const res = await majJalon({
                            id,
                            titre: titreJ,
                            franchi,
                          });
                          if (res.error) {
                            setError(res.error);
                            setItems(initial);
                          }
                        });
                      }}
                      onDel={(id) => {
                        if (!confirm("Supprimer ce jalon ?")) return;
                        setItems((os) =>
                          os.map((x) =>
                            x.id === o.id
                              ? {
                                  ...x,
                                  jalons: x.jalons.filter((j) => j.id !== id),
                                }
                              : x,
                          ),
                        );
                        startTransition(async () => {
                          const res = await supprimerJalon(id);
                          if (res.error) {
                            setError(res.error);
                            setItems(initial);
                          }
                        });
                      }}
                    />
                    <BlocKr
                      krs={o.resultats_cles}
                      onAdd={(form) => addKr(o.id, form)}
                      onLocal={(kr) => {
                        setItems((os) =>
                          os.map((x) =>
                            x.id !== o.id
                              ? x
                              : {
                                  ...x,
                                  resultats_cles: x.resultats_cles.map((r) =>
                                    r.id === kr.id ? kr : r,
                                  ),
                                },
                          ),
                        );
                      }}
                      onSave={(kr) => {
                        startTransition(async () => {
                          const res = await majResultatCle(kr);
                          if (res.error) {
                            setError(res.error);
                            setItems(initial);
                          }
                        });
                      }}
                      onDel={(id) => {
                        if (!confirm("Supprimer ce résultat clé ?")) return;
                        setItems((os) =>
                          os.map((x) =>
                            x.id === o.id
                              ? {
                                  ...x,
                                  resultats_cles: x.resultats_cles.filter(
                                    (r) => r.id !== id,
                                  ),
                                }
                              : x,
                          ),
                        );
                        startTransition(async () => {
                          const res = await supprimerResultatCle(id);
                          if (res.error) {
                            setError(res.error);
                            setItems(initial);
                          }
                        });
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}

          {!items.length && (
            <p className="text-sm text-[#8A97A8]">Aucun objectif.</p>
          )}
        </div>
      </section>

      <section className="rounded-[18px] border border-white/[0.07] bg-[#111822] p-[18px]">
        <p className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6C7A8C]">
          Nouvel objectif
        </p>
        <form onSubmit={onCreate} className="grid gap-2.5">
          <input
            value={titre}
            onChange={(e) => setTitre(e.target.value)}
            placeholder="Ex. 20 beta-testeurs actifs"
            className={champ}
            required
          />
          <div className="flex gap-2">
            <select
              value={domaineId}
              onChange={(e) => setDomaineId(e.target.value as DomaineId)}
              className={`${champ} flex-1`}
            >
              {DOMAINES_OBJECTIFS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.nom}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={echeance}
              onChange={(e) => setEcheance(e.target.value)}
              className={`${champ} w-[140px]`}
              required
            />
          </div>
          <button
            type="submit"
            disabled={pending || !titre.trim() || !echeance}
            className="rounded-[11px] bg-[#EEF3F8] px-4 py-2.5 text-sm font-semibold text-[#0A0E14] disabled:opacity-60"
          >
            Ajouter l&apos;objectif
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

function BlocJalons({
  objectif,
  onAdd,
  onLocal,
  onSave,
  onDel,
}: {
  objectif: ObjectifRow;
  onAdd: (titre: string) => void;
  onLocal: (id: string, titre: string, franchi: boolean) => void;
  onSave: (id: string, titre: string, franchi: boolean) => void;
  onDel: (id: string) => void;
}) {
  const [titre, setTitre] = useState("");
  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6C7A8C]">
        Jalons
      </p>
      <div className="grid gap-2">
        {objectif.jalons.map((j) => (
          <div key={j.id} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={!!j.franchi_le}
              onChange={(e) => {
                onLocal(j.id, j.titre, e.target.checked);
                onSave(j.id, j.titre, e.target.checked);
              }}
              className="accent-[#48A9F8]"
            />
            <input
              value={j.titre}
              onChange={(e) => onLocal(j.id, e.target.value, !!j.franchi_le)}
              onBlur={(e) => onSave(j.id, e.target.value, !!j.franchi_le)}
              className="flex-1 border-none bg-transparent text-sm text-[#E6ECF3] outline-none"
            />
            <button
              type="button"
              onClick={() => onDel(j.id)}
              className="text-xs text-[#F07178]"
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          onAdd(titre);
          setTitre("");
        }}
      >
        <input
          value={titre}
          onChange={(e) => setTitre(e.target.value)}
          placeholder="Nouveau jalon"
          className={`${champ} flex-1 text-[12.5px]`}
        />
        <button
          type="submit"
          className="rounded-lg border border-white/[0.08] px-3 text-xs text-[#8A97A8]"
        >
          +
        </button>
      </form>
    </div>
  );
}

function BlocKr({
  krs,
  onAdd,
  onLocal,
  onSave,
  onDel,
}: {
  krs: ResultatCleRow[];
  onAdd: (form: {
    libelle: string;
    depart: number;
    cible: number;
    unite: string;
    decroissant: boolean;
  }) => void;
  onLocal: (kr: ResultatCleRow) => void;
  onSave: (kr: ResultatCleRow) => void;
  onDel: (id: string) => void;
}) {
  const [libelle, setLibelle] = useState("");
  const [depart, setDepart] = useState(0);
  const [cible, setCible] = useState(1);
  const [unite, setUnite] = useState("");
  const [decroissant, setDecroissant] = useState(false);

  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6C7A8C]">
        Résultats clés
      </p>
      <div className="grid gap-2.5">
        {krs.map((r) => (
          <div
            key={r.id}
            className="rounded-lg border border-white/[0.05] bg-black/20 p-2.5"
          >
            <div className="flex gap-2">
              <input
                value={r.libelle}
                onChange={(e) => onLocal({ ...r, libelle: e.target.value })}
                onBlur={(e) => onSave({ ...r, libelle: e.target.value })}
                className="flex-1 border-none bg-transparent text-sm font-medium text-[#E6ECF3] outline-none"
              />
              <button
                type="button"
                onClick={() => onDel(r.id)}
                className="text-xs text-[#F07178]"
              >
                ×
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <label className="text-[11px] text-[#5A6675]">
                Départ
                <input
                  type="number"
                  value={r.depart}
                  onChange={(e) => {
                    const next = { ...r, depart: Number(e.target.value) };
                    onLocal(next);
                    onSave(next);
                  }}
                  className={`${champ} mt-0.5 w-[72px] py-1.5 text-[12.5px]`}
                />
              </label>
              <label className="text-[11px] text-[#5A6675]">
                Valeur
                <input
                  type="number"
                  value={r.valeur}
                  onChange={(e) => {
                    const next = { ...r, valeur: Number(e.target.value) };
                    onLocal(next);
                    onSave(next);
                  }}
                  className={`${champ} mt-0.5 w-[72px] py-1.5 text-[12.5px]`}
                />
              </label>
              <label className="text-[11px] text-[#5A6675]">
                Cible
                <input
                  type="number"
                  value={r.cible}
                  onChange={(e) => {
                    const next = { ...r, cible: Number(e.target.value) };
                    onLocal(next);
                    onSave(next);
                  }}
                  className={`${champ} mt-0.5 w-[72px] py-1.5 text-[12.5px]`}
                />
              </label>
              <label className="text-[11px] text-[#5A6675]">
                Unité
                <input
                  value={r.unite ?? ""}
                  onChange={(e) =>
                    onLocal({ ...r, unite: e.target.value || null })
                  }
                  onBlur={(e) =>
                    onSave({ ...r, unite: e.target.value || null })
                  }
                  className={`${champ} mt-0.5 w-[72px] py-1.5 text-[12.5px]`}
                />
              </label>
              <label className="flex items-end gap-1.5 pb-2 text-[12px] text-[#8A97A8]">
                <input
                  type="checkbox"
                  checked={r.decroissant}
                  onChange={(e) => {
                    const next = { ...r, decroissant: e.target.checked };
                    onLocal(next);
                    onSave(next);
                  }}
                  className="accent-[#48A9F8]"
                />
                ↓
              </label>
            </div>
          </div>
        ))}
      </div>
      <form
        className="mt-2 grid gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          onAdd({ libelle, depart, cible, unite, decroissant });
          setLibelle("");
          setDepart(0);
          setCible(1);
          setUnite("");
          setDecroissant(false);
        }}
      >
        <input
          value={libelle}
          onChange={(e) => setLibelle(e.target.value)}
          placeholder="Nouveau résultat clé"
          className={`${champ} text-[12.5px]`}
          required
        />
        <div className="flex flex-wrap gap-2">
          <input
            type="number"
            value={depart}
            onChange={(e) => setDepart(Number(e.target.value))}
            className={`${champ} w-[72px] text-[12.5px]`}
            placeholder="Départ"
          />
          <input
            type="number"
            value={cible}
            onChange={(e) => setCible(Number(e.target.value))}
            className={`${champ} w-[72px] text-[12.5px]`}
            placeholder="Cible"
            required
          />
          <input
            value={unite}
            onChange={(e) => setUnite(e.target.value)}
            className={`${champ} w-[72px] text-[12.5px]`}
            placeholder="Unité"
          />
          <label className="flex items-center gap-1.5 text-[12px] text-[#8A97A8]">
            <input
              type="checkbox"
              checked={decroissant}
              onChange={(e) => setDecroissant(e.target.checked)}
              className="accent-[#48A9F8]"
            />
            Décroissant
          </label>
          <button
            type="submit"
            className="rounded-lg border border-white/[0.08] px-3 text-xs text-[#8A97A8]"
          >
            Ajouter KR
          </button>
        </div>
      </form>
    </div>
  );
}
