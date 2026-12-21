import { DAY } from "./game.js";
// Paris calendar keys, Saturday through Sunday inclusive.
export function saturday(day) {
  return day - ((new Date(day * DAY).getUTCDay() + 1) % 7);
}
export function liveWeekend(day) {
  const start = saturday(day);
  return day <= start + 1 ? start : null;
}
// Do not change the format of historical Saturdays. Each new format has its own record.
export function raceMode(weekend) {
  if (weekend < 20813) return "weekend";
  return ["race20", "raceTour", "weekend"][
    Math.floor((weekend - 20813) / 7) % 3
  ];
}
export const predictionWindow = (weekend, day) =>
  weekend === saturday(weekend) && day <= weekend && day >= weekend - 5;
export function checkEntry({ weekend, mode, names, day, duel }, now) {
  if (weekend == null) return true;
  return (
    Number.isInteger(weekend) &&
    weekend === liveWeekend(now) &&
    mode === raceMode(weekend) &&
    day === null &&
    duel == null &&
    Array.isArray(names) &&
    names.length === 1
  );
}
