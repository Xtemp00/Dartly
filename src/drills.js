export const durations = [60, 180, 300];
export const drillLengths = [3, 5, 10, 20];
export const isDrill = (mode) => mode === "focus" || mode === "timed";
export const sectorsToAim = [
  20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 25,
];
export function validDrill(mode, d) {
  if (!isDrill(mode)) return d == null;
  if (!d || typeof d !== "object" || Array.isArray(d)) return false;
  const { n, k, rounds, seconds } = d;
  return (
    Object.keys(d).every((field) =>
      ["n", "k", "rounds", "seconds"].includes(field),
    ) &&
    sectorsToAim.includes(n) &&
    Number.isInteger(k) &&
    k >= 0 &&
    k <= (n === 25 ? 2 : 3) &&
    drillLengths.includes(rounds) &&
    (mode === "timed" ? durations.includes(seconds) : seconds === 0)
  );
}
export function targetLabel({ n, k = 0 }) {
  if (n === 25) return ["Centre", "25 extérieur", "Bull"][k];
  return ["Secteur ", "Simple ", "Double ", "Triple "][k] + n;
}
export function matchesAim(hit, aim) {
  return hit.n === aim.n && (!aim.k || hit.k === aim.k);
}
// A declared or instructed target is distinct from a suggested checkout.
export function instructed(mode, round, drill) {
  if (isDrill(mode)) return { n: drill.n, k: drill.k };
  if (["doubles", "bob"].includes(mode)) return { n: round, k: 2 };
  if (mode === "triples") return { n: 21 - round, k: 3 };
  if (mode === "bull" || mode === "weekend") return { n: 25, k: 0 };
  if (mode === "race20" || mode === "raceTour")
    return { n: mode === "race20" ? 20 : 21 - round, k: 0 };
  if (mode === "shanghai") return { n: round, k: 0 };
}
export function clockText(seconds) {
  return (
    Math.floor(seconds / 60) +
    " min " +
    String(seconds % 60).padStart(2, "0") +
    " s"
  );
}
