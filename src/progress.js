import { play, modes, streak, today } from "./game.js";
import { decode } from "./darts.js";
export const titles = [
  "Bronze",
  "Argent",
  "Or",
  "Platine",
  "Diamant",
  "Maître",
  "Légende",
];
export const awards = [
  ["Premier sang", "Valider un défi"],
  ["Maximum", "Marquer 180 en une volée"],
  ["Dans le mille", "Toucher le double bull"],
  ["Inarrêtable", "Valider 7 jours consécutifs"],
  ["Légendaire", "Finir un 501 en 9 fléchettes"],
  ["Remontada", "Valider 3 défis le même jour"],
  ["Sniper", "Réussir une finition supérieure à 100"],
  ["Marathonien", "Terminer 100 parties"],
  ["Collectionneur", "Obtenir les 8 autres succès"],
];
export const picture = (n) =>
  n ? "/medal" + (n - 1) + ".webp" : "/avatar.webp";
export function breakdown(games) {
  let hits = [],
    best = 0,
    darts = 0,
    points = 0,
    finishes = [],
    tries = 0,
    success = 0,
    nine = false;
  const visits = [],
    byDay = {},
    dates = new Set(),
    zones = Array.from({ length: 21 }, () => [0, 0]);
  for (const g of [...games].sort((a, b) => a.created - b.created)) {
    const s = play(g),
      p = s.players[0],
      m = modes[g.mode];
    if (g.day != null) {
      dates.add(g.day);
      const day = today(new Date(g.created));
      byDay[day] = (byDay[day] || 0) + 1;
    }
    let remaining = m.start;
    for (const t of s.history) {
      if (t.player) continue;
      if (!m.precise) {
        visits.push(t.points);
        best = Math.max(best, t.points);
      }
      for (const coords of t.shots || []) {
        const hit = decode(coords);
        hits.push(hit);
        const target =
          m.double &&
          (remaining === 50 ||
            (remaining <= 40 && remaining > 0 && remaining % 2 === 0))
            ? remaining / 2
            : g.mode === "doubles" || g.mode === "bob"
              ? t.round
              : 0;
        if (target) {
          tries++;
          const ok = hit.k === 2 && hit.n === target;
          if (ok) success++;
          if (target <= 20) {
            zones[target][0]++;
            if (ok) zones[target][1]++;
          }
        }
        remaining -= hit.value;
      }
      remaining = t.remaining;
    }
    if (!m.precise) {
      darts += p.darts;
      points += p.points;
    }
    if (!m.rounds && !m.precise && p.score === 0) {
      finishes.push(s.history.at(-1).points);
      if (g.mode === "501" && p.darts === 9) nine = true;
    }
  }
  const maxFinish = Math.max(0, ...finishes);
  const unlocked = [
    dates.size > 0,
    best === 180,
    hits.some((h) => h.value === 50),
    [...dates].some((d) =>
      Array.from({ length: 6 }, (_, i) => d - i - 1).every((n) => dates.has(n)),
    ),
    nine,
    Object.values(byDay).some((n) => n >= 3),
    maxFinish > 100,
    games.length >= 100,
  ];
  unlocked.push(unlocked.every(Boolean));
  const xp =
    games.length * 25 + dates.size * 50 + unlocked.filter(Boolean).length * 100;
  const level = 1 + Math.floor(xp / 150);
  const rank =
    [1, 10, 25, 40, 50, 75, 100].filter((n) => level >= n).length - 1;
  const train = zones
    .map(([n, w], i) => ({ n, w, i }))
    .filter((t) => t.n >= 3)
    .sort((a, b) => a.w / a.n - b.w / b.n || b.n - a.n)[0];
  return {
    xp,
    rank,
    level,
    unlocked,
    hits,
    visits,
    tries,
    success,
    train,
    stats: {
      total: games.length,
      days: dates.size,
      average: darts ? +((3 * points) / darts).toFixed(1) : null,
      best,
      maxFinish,
    },
  };
}
