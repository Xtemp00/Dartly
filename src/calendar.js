import { DAY, today, play, modes } from "./game.js";

export function date(day, short = false) {
  const v = new Date(day * DAY).toLocaleDateString("fr-FR", {
    timeZone: "UTC",
    weekday: short ? undefined : "long",
    day: "numeric",
    month: short ? "short" : "long",
  });
  return v[0].toUpperCase() + v.slice(1);
}
export function remaining(day) {
  let low = Date.now(),
    high = low + DAY * 4;
  while (high - low > 1000) {
    const mid = (high + low) / 2;
    if (today(new Date(mid)) >= day + 3) high = mid;
    else low = mid;
  }
  const min = Math.max(0, Math.ceil((high - Date.now()) / 60000)),
    h = Math.floor(min / 60);
  return (
    "Encore " +
    (h >= 24
      ? Math.floor(h / 24) + " j " + (h % 24) + " h"
      : (h ? h + " h " : "") + (min % 60) + " min")
  );
}

// Challenge keys are Paris civil dates expressed as whole UTC days.
// Keep all month arithmetic in UTC, including weeks with a daylight-saving change.
export function monthGrid(selected) {
  const date = new Date(selected * DAY);
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth();
  const first = Date.UTC(year, month, 1) / DAY;
  const last = Date.UTC(year, month + 1, 0) / DAY;
  const offset = (new Date(first * DAY).getUTCDay() + 6) % 7;
  const size = Math.ceil((last - first + 1 + offset) / 7) * 7;
  return {
    year,
    name: date.toLocaleDateString("fr-FR", { month: "long", timeZone: "UTC" }),
    first,
    last,
    cells: Array.from({ length: size }, (_, i) => first - offset + i),
  };
}

export function challengeStatus(d, day, epoch, completed) {
  if (d < epoch - 2) return "before";
  if (d > day) return "future";
  if (completed.has(d)) return "done";
  if (d === day) return "today";
  return d >= day - 2 ? "catchup" : "closed";
}

export function monthStats(games, prizes, first, last) {
  const best = new Map(),
    days = new Set(),
    badges = new Set(),
    series = new Set();
  const challenges = games
    .filter((g) => g.day != null)
    .sort((a, b) => a.day - b.day);
  let length = 0,
    previous = null;
  for (const g of challenges) {
    if (days.has(g.day)) continue;
    days.add(g.day);
    length = previous === g.day - 1 ? length + 1 : 1;
    previous = g.day;
    if (length % 7 === 0) series.add(g.day);
    const result = play(g).result;
    const value = modes[g.mode].rounds ? result : -result;
    if (!best.has(g.mode) || value > best.get(g.mode)) {
      if (best.has(g.mode)) badges.add(g.day);
      best.set(g.mode, value);
    }
  }
  const inRange = (d) => d >= first && d <= last;
  const count = [...days].filter(inRange).length;
  const cups = new Set(prizes.map((p) => p.weekend));
  return {
    count,
    badges,
    series,
    cups,
    coins:
      count * 50 +
      [...cups].filter(inRange).length * 300 +
      [...series].filter(inRange).length * 500,
    records: [...badges].filter(inRange).length,
  };
}
