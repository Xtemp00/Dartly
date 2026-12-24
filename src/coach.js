import { decode } from "./darts.js";
import { modes, play, finishes, today } from "./game.js";
import { instructed, matchesAim, targetLabel } from "./drills.js";

export function periods(all, day, length, mode = "") {
  const now = [],
    previous = [];
  for (const g of all) {
    if (mode && g.mode !== mode) continue;
    if (!length) {
      now.push(g);
      continue;
    }
    const age = day - today(new Date(g.created));
    if (age >= 0 && age < length) now.push(g);
    if (age >= length && age < length * 2) previous.push(g);
  }
  return { now, previous };
}
export function percentage(hits, total) {
  return total ? Math.round((1000 * hits) / total) / 10 : null;
}
export function analyze(games) {
  const targets = new Map();
  let darts = 0,
    points = 0,
    opportunities = 0,
    outs = 0,
    visits = 0;
  const hits = [];
  for (const g of games) {
    const game = play(g),
      m = modes[g.mode],
      player = game.players[0];
    if (!m.precise) {
      darts += player.darts;
      points += player.points;
      visits += player.rounds;
    }
    let remaining = m.start;
    for (const t of game.history) {
      if (t.player !== 0) continue;
      if (
        !m.precise &&
        !m.rounds &&
        remaining <= 180 &&
        finishes(g.mode, remaining).length
      ) {
        opportunities++;
        if (t.remaining === 0) outs++;
      }
      remaining = t.remaining;
      const aim = instructed(g.mode, t.round, g.drill);
      for (const [index, coord] of (t.shots || []).entries()) {
        const h = decode(coord, m);
        const located = !(t.declared & (1 << index));
        if (located) hits.push(h);
        if (!aim) continue;
        const key = aim.n + "-" + aim.k;
        if (!targets.has(key))
          targets.set(key, {
            ...aim,
            total: 0,
            made: 0,
            locations: [],
            others: {},
          });
        const group = targets.get(key);
        group.total++;
        if (matchesAim(h, aim)) group.made++;
        if (h.n) {
          if (located) group.locations.push(h);
          if (h.n !== aim.n) group.others[h.n] = (group.others[h.n] || 0) + 1;
        }
      }
    }
  }
  const count = (fn) => hits.filter(fn).length;
  const aimed = [...targets.values()]
    .map(({ locations, others, ...row }) => {
      const n = locations.length;
      let spread = null;
      if (n >= 3) {
        const x = locations.reduce((s, h) => s + h.x, 0) / n;
        const y = locations.reduce((s, h) => s + h.y, 0) / n;
        // RMS distance from the cluster centre as a percentage of playable radius.
        spread = Math.round(
          (100 *
            Math.sqrt(
              locations.reduce(
                (s, h) => s + (h.x - x) ** 2 + (h.y - y) ** 2,
                0,
              ) / n,
            )) /
            202,
        );
      }
      return {
        ...row,
        spread,
        ratio: percentage(row.made, row.total),
        drift: Object.entries(others).sort((a, b) => b[1] - a[1])[0],
      };
    })
    .sort((a, b) => a.ratio - b.ratio || b.total - a.total);
  const aimedMade = aimed.reduce((n, a) => n + a.made, 0),
    aimedTotal = aimed.reduce((n, a) => n + a.total, 0);
  return {
    hits,
    aimed,
    opportunities,
    outs,
    visits,
    aimedMade,
    aimedTotal,
    average: darts ? Math.round((points * 100) / darts) / 100 : null,
    perTurn: visits ? Math.round((10 * points) / visits) / 10 : null,
    finish: percentage(outs, opportunities),
    precision: percentage(aimedMade, aimedTotal),
    doubles: percentage(
      count((h) => h.n <= 20 && h.k === 2),
      hits.length,
    ),
    triples: percentage(
      count((h) => h.k === 3),
      hits.length,
    ),
    bull: percentage(
      count((h) => h.n === 25),
      hits.length,
    ),
    missed: percentage(
      count((h) => !h.n),
      hits.length,
    ),
  };
}
export function prescription(data) {
  const weak = data.aimed.find((row) => row.total >= 6);
  if (!weak)
    return {
      label: "Premier repère",
      drill: { n: 20, k: 0 },
      text: "Vise le secteur 20 pendant cinq volées. Le coach s’appuie sur les exercices à cible connue, avec au moins six essais sur une même zone.",
    };
  const { n, k, made, total, drift } = weak;
  const label = targetLabel(weak);
  const note = label + " · " + made + " touches sur " + total + " essais. ";
  if (weak.ratio >= 80 && !k) {
    const next = { n, k: n === 25 ? 2 : 3 };
    return {
      label: targetLabel(next),
      drill: next,
      text: note + "Ta régularité permet de viser une zone plus étroite.",
    };
  }
  return {
    label,
    drill: { n, k },
    text:
      note +
      (drift && drift[1] >= total / 4
        ? drift[1] +
          " fléchettes ont touché " +
          (drift[0] === "25" ? "le centre" : "le " + drift[0]) +
          ". Vérifie ton alignement avant chaque volée."
        : "Garde les mêmes appuis pendant cinq volées et compare ton taux de réussite."),
  };
}
