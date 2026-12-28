import { eventRewards } from "./events.js";
import { counters } from "./counters.js";
import { play, modes, today } from "./game.js";
import { decode, countsAsDouble } from "./darts.js";
export const titles = [
  "Bronze",
  "Argent",
  "Or",
  "Platine",
  "Diamant",
  "Maître",
  "Légende",
];
import { achievements } from "./achievements.js";
export { awards, picture } from "./achievements.js";
export function breakdown(games, prizes = []) {
  const numbers = new Set(),
    doubles = new Set(),
    triples = new Set(),
    formats = new Set(),
    races = new Set();
  const counts = { games: games.length, wins: prizes.length };
  const inc = (k) => (counts[k] = (counts[k] || 0) + 1);
  const peak = (k, v) => (counts[k] = Math.max(counts[k] || 0, v));
  const countExtras = counters({ counts, inc, peak });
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
    const format = g.day != null && m.classic ? m.classic : g.mode;
    countExtras(g, s, format);
    if (g.day != null) {
      dates.add(g.day);
      const day = today(new Date(g.created));
      byDay[day] = (byDay[day] || 0) + 1;
    }
    formats.add(m.base || g.mode);
    if (g.names.length === 3 && s.winners.length === 1 && s.winners[0] === p)
      inc("trio");
    if ((m.base || g.mode) === "weekend" && g.weekend != null) {
      races.add(g.weekend);
      if (g.mode === "weekend") peak("weekend", p.score);
    }
    if (["count", "sprint"].includes(g.mode)) peak(g.mode, p.score);
    if (g.mode === "around" && p.score === 20 && p.darts === 20) inc("clock");
    if (g.mode === "cricket" && s.winners.includes(p)) {
      inc("cricket");
      if (g.names.length === 1 && p.darts === 8) inc("swiftCricket");
    }
    if (g.mode === "killer" && s.winners.includes(p)) inc("killer");
    if (g.mode === "bob" && p.rounds === 20 && p.score >= 0) inc("bob");
    if (g.mode === "doubles") peak("drill", p.score);
    if (g.mode === "finish") peak("training", p.score);
    let remaining = m.start,
      chain = 0;
    for (const t of s.history) {
      if (t.player) continue;
      if (!m.precise) {
        visits.push(t.points);
        best = Math.max(best, t.points);
        if (t.points >= 100) inc("tons");
        if (t.points >= 140) inc("big");
        if (t.points === 180) inc("maxima");
        chain = t.points === 180 ? chain + 1 : 0;
        peak("chain", chain);
      }
      let centres = 0,
        bulls = 0;
      const shanghai = new Set();
      for (const coords of t.shots || []) {
        const hit = decode(coords, m);
        hits.push(hit);
        if (hit.n === 25) {
          centres++;
          if (hit.k === 2) {
            bulls++;
            inc("bull");
          }
        } else if (hit.n > 0) {
          numbers.add(hit.n);
          if (hit.k === 2) doubles.add(hit.n);
          if (hit.k === 3) triples.add(hit.n);
          if (hit.n === 20 && hit.k === 3) inc("t20");
          if (g.mode === "shanghai" && hit.n === t.round) shanghai.add(hit.k);
        }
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
          const ok = countsAsDouble(hit, m) && hit.n === target;
          if (ok) success++;
          if (target <= 20) {
            zones[target][0]++;
            if (ok) zones[target][1]++;
          }
        }
        remaining -= hit.value;
      }
      peak("centres", centres);
      peak("threeBull", bulls);
      if (shanghai.size === 3) inc("shanghai");
      remaining = t.remaining;
    }
    if (!m.precise) {
      darts += p.darts;
      points += p.points;
    }
    if (!m.rounds && !m.precise && p.score === 0) {
      const last = s.history.at(-1);
      finishes.push(last.points);
      if (format === "301" && p.darts <= 12) inc("express");
      if (format === "501") {
        inc("classic");
        if (p.darts <= 15) inc("fast");
        if (!s.history.some((t) => t.player === 0 && t.bust)) inc("clean");
      }
      if (format === "701") inc("endurance");
      if (m.double) {
        inc("outs");
        peak("doubleFinish", last.points);
        if (last.shots) {
          const hit = decode(last.shots.at(-1));
          if (hit.n === 16) inc("d16");
          if (hit.n === 20) inc("d20");
          if (hit.n === 25) inc("bullOut");
        }
      }
      if (format === "501" && p.darts === 9) nine = true;
    }
  }
  const maxFinish = Math.max(0, ...finishes);
  let run = 0,
    previous;
  for (const d of [...dates].sort((a, b) => a - b)) {
    run = d === previous + 1 ? run + 1 : 1;
    peak("run", run);
    previous = d;
  }
  const { values, unlocked } = achievements({
    ...counts,
    days: dates.size,
    best,
    nine: Number(nine),
    catchup: Math.max(0, ...Object.values(byDay)),
    finish: maxFinish,
    shots: hits.length,
    numbers: numbers.size,
    doubles: doubles.size,
    triples: triples.size,
    modes: formats.size,
    races: races.size,
  });
  const event = eventRewards(dates);
  const xp =
    event.bonus +
    prizes.length * 250 +
    games.length * 25 +
    dates.size * 50 +
    unlocked.filter(Boolean).length * 100;
  const level = 1 + Math.floor(xp / 150);
  const rank =
    [1, 10, 25, 40, 50, 75, 100].filter((n) => level >= n).length - 1;
  const train = zones
    .map(([n, w], i) => ({ n, w, i }))
    .filter((t) => t.n >= 3)
    .sort((a, b) => a.w / a.n - b.w / b.n || b.n - a.n)[0];
  return {
    xp,
    event,
    rank,
    level,
    unlocked,
    values,
    prizes,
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
