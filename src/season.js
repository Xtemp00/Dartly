import { monthGrid } from "./calendar.js";
export const divisions = [
  "Bronze",
  "Argent",
  "Or",
  "Platine",
  "Diamant",
  "Légende",
];
export const floors = [0, 10, 20, 35, 60, 90];
export const division = (points) =>
  floors.findLastIndex((min) => points >= min);
export const epic = ({ place, total }) =>
  place > 0 && place <= Math.ceil(total / 10);
// Two extra calendar days allow every catch-up result to count.
export const closedBefore = (today) => monthGrid(today - 2).first;
export function previous(first) {
  return monthGrid(first - 1).first;
}
export function seasonTitle(first) {
  const { name, year } = monthGrid(first);
  return name + " " + year;
}
export const movement = (points, past) =>
  past == null
    ? "Première saison"
    : division(points) === division(past)
      ? "Maintien"
      : division(points) > division(past)
        ? "Promotion"
        : "Relégation";
export function rival(rows, uid) {
  const me = rows.find((r) => r.id === uid);
  if (!me) return null;
  const distance = (row) =>
    Math.abs(row.points - me.points) + Math.abs(row.played - me.played) * 2;
  return (
    rows
      .filter((r) => r.id !== uid)
      .sort((a, b) => distance(a) - distance(b) || a.id - b.id)[0] || null
  );
}
