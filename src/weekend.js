import { DAY } from "./game.js";
// Paris calendar keys, Saturday through Sunday inclusive.
export function saturday(day) {
  return day - ((new Date(day * DAY).getUTCDay() + 1) % 7);
}
export function liveWeekend(day) {
  const start = saturday(day);
  return day <= start + 1 ? start : null;
}
export function checkEntry({ weekend, mode, names, day, duel }, now) {
  if (weekend == null) return true;
  return (
    Number.isInteger(weekend) &&
    weekend === liveWeekend(now) &&
    mode === "weekend" &&
    day === null &&
    duel == null &&
    Array.isArray(names) &&
    names.length === 1
  );
}
