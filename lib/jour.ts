/** Journée logique : 05:00 → 04:59 (fuseau Europe/Paris). */

const TZ = "Europe/Paris";

function partsZoned(date: Date) {
  const dtf = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  });
  const bag = Object.fromEntries(
    dtf
      .formatToParts(date)
      .filter((p) => p.type !== "literal")
      .map((p) => [p.type, p.value]),
  );
  return {
    year: Number(bag.year),
    month: Number(bag.month),
    day: Number(bag.day),
    hour: Number(bag.hour),
  };
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** YYYY-MM-DD de la journée logique courante. */
export function jourLogique(now = new Date()): string {
  const { year, month, day, hour } = partsZoned(now);
  const utc = Date.UTC(year, month - 1, day);
  const adjusted = hour < 5 ? utc - 86_400_000 : utc;
  const d = new Date(adjusted);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function ajouterJours(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d) + n * 86_400_000;
  const x = new Date(utc);
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`;
}

/** Lundi de la semaine ISO (lun–dim) contenant `iso`. */
export function lundiDe(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d);
  const day = new Date(utc).getUTCDay(); // 0 = dimanche
  const delta = day === 0 ? -6 : 1 - day;
  return ajouterJours(iso, delta);
}

/** Libellé français : « mardi 21 juillet ». */
export function formaterJour(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  const s = new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(date);
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Initiale du jour : L M M J V S D */
export function initialeJour(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12));
  const w = date.getUTCDay();
  return ["D", "L", "M", "M", "J", "V", "S"][w]!;
}
