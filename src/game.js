import { validDrill } from "./drills.js";
import { playPractice, practices } from "./practice.js";
import { visit, finishBeds } from "./darts.js";
export const modes = {
  501: {
    title: "501 Classique",
    start: 501,
    double: true,
    badge: 3,
    desc: "Passe de 501 à 0 en terminant sur un double.",
  },
  count: {
    title: "Count Up",
    start: 0,
    rounds: 8,
    badge: 0,
    desc: "Marque un maximum de points en 8 volées.",
  },
  301: {
    title: "301 Express",
    start: 301,
    badge: 1,
    desc: "Passe de 301 à 0 avec le moins de fléchettes possible.",
  },
  sprint: {
    title: "Sprint",
    start: 0,
    rounds: 5,
    badge: 0,
    desc: "Cumule un maximum de points en 5 volées.",
  },
  701: {
    title: "701 Marathon",
    start: 701,
    double: true,
    badge: 3,
    desc: "Passe de 701 à 0 en terminant sur un double.",
  },
  1001: {
    title: "1001 Intégral",
    start: 1001,
    double: true,
    badge: 3,
    desc: "Pars de 1 001 et termine à zéro sur un double.",
  },
  ...practices,
};
// Each saved game keeps the rules it was played with.
for (const base of ["301", "501", "701", "1001"]) {
  const double = !modes[base].double;
  modes[base + "-alt"] = {
    ...modes[base],
    base,
    double,
    title: base + (double ? " · Double" : " · Libre"),
    desc:
      "Passe de " +
      base +
      " à 0 " +
      (double ? "en terminant sur un double." : "avec une finition libre."),
  };
  if (base !== "1001") {
    for (const classic of [base, base + "-alt"]) {
      const m = modes[classic];
      modes[classic + "-full"] = {
        ...m,
        base,
        classic,
        fullBull: true,
        challengeTitle: base + " MyBeer",
        title: base + (m.double ? " · Double" : " · Libre") + " · Bull 50",
      };
    }
  }
}
export const DAY = 86400000;
export function today(date = new Date()) {
  return (
    Date.parse(date.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" })) /
    DAY
  );
}
const cycle = ["501", "sprint", "701", "count", "301", "501", "301", "count"];
// 26 December 2026 was the oldest open challenge when MyBeer went live.
const firstMyBeerDay = 20813;
export function daily(day, epoch) {
  const mode =
    cycle[(((day - epoch) % cycle.length) + cycle.length) % cycle.length];
  return day >= firstMyBeerDay && modes[mode + "-full"] ? mode + "-full" : mode;
}

// Never rescore throws from an unfinished or unsynced classic challenge.
export function resumeChallenge(game, epoch) {
  if (game?.day == null) return game;
  const mode = daily(game.day, epoch);
  if (modes[mode]?.classic !== game.mode) return game;
  return game.turns.length ? { ...game, day: null } : { ...game, mode };
}
export function rules(mode) {
  const m = modes[mode];
  if (m.precise)
    return [
      m.desc,
      m.help,
      "Indique chaque impact sur la cible puis valide la volée.",
    ];
  return [
    m.desc,
    ...(m.fullBull
      ? [
          "Bull à 50 points sur toute la zone centrale, anneau extérieur compris. Les deux zones comptent comme un double.",
        ]
      : []),
    ...(!m.rounds
      ? [
          "Quand une fléchette suffit, les zones qui permettent de terminer s’allument en vert.",
        ]
      : []),
    "Touche la cible pour chaque fléchette. Maintiens et glisse pour viser avec la loupe. Tu peux aussi saisir le total au clavier.",
    m.rounds
      ? "Après " +
        m.rounds +
        " volées par joueur, le total le plus élevé gagne."
      : "Si tu dépasses le score restant" +
        (m.double ? ", laisses un point ou atteins zéro sans double" : "") +
        ", la volée vaut zéro. " +
        (m.double
          ? "Le centre à 50 compte comme un double."
          : "La finition est libre."),
    m.rounds
      ? "En cas d’égalité, la victoire est partagée."
      : "Le premier à zéro gagne. Pour le classement, chaque fléchette de la dernière volée compte.",
  ];
}
function visitTotals(fullBull) {
  const hits = [
    ...new Set([0, ...finishBeds({ fullBull }).map((b) => b.value)]),
  ];
  const totals = [new Set([0])];
  for (let i = 1; i <= 3; i++)
    totals.push(
      new Set([...totals[i - 1]].flatMap((n) => hits.map((v) => v + n))),
    );
  return totals;
}
const standardTotals = visitTotals(false);
const fullTotals = visitTotals(true);
const totalsFor = (rules) => (rules?.fullBull ? fullTotals : standardTotals);
export const possible = (n, rules) => totalsFor(rules)[3].has(n);
export function finishes(mode, n) {
  const rules = modes[mode],
    totals = totalsFor(rules);
  return [1, 2, 3].filter((d) =>
    finishBeds(rules).some((hit) => totals[d - 1].has(n - hit.value)),
  );
}
export function play({ mode, names, turns, drill }) {
  const m = modes[mode];
  if (
    typeof mode !== "string" ||
    !Object.hasOwn(modes, mode) ||
    !validDrill(mode, drill) ||
    !Array.isArray(names) ||
    names.length < 1 ||
    names.length > 3 ||
    names.some((n) => typeof n !== "string" || !n.trim() || n.length > 24) ||
    !Array.isArray(turns) ||
    turns.length > 1000
  )
    throw Error("Partie invalide");
  // Voice inputs identify a scoring bed only. The mask excludes these placeholders from positional statistics.
  for (const t of turns)
    if (
      t?.declared != null &&
      (!Number.isInteger(t.declared) ||
        t.declared < 0 ||
        !Array.isArray(t.shots) ||
        t.declared >= 2 ** t.shots.length)
    )
      throw Error("Zones déclarées invalides");
  if (m.precise) return playPractice(mode, names, turns, drill);
  const players = names.map((name) => ({
    name,
    score: m.start,
    darts: 0,
    points: 0,
    best: 0,
    rounds: 0,
  }));
  let active = 0,
    done = false;
  const history = turns.map((t) => {
    if (done || !t || typeof t !== "object" || !possible(t.value, m))
      throw Error("Volée impossible");
    const p = players[active];
    const input = t.shots === undefined ? null : visit(p.score, t.shots, m);
    if (
      input &&
      (!input.ready ||
        input.value !== t.value ||
        (input.finish && t.darts !== t.shots.length))
    )
      throw Error("Impacts incohérents");
    const left = p.score - t.value;
    const bust = input
      ? input.bust
      : !m.rounds &&
        (left < 0 ||
          (m.double && (left === 1 || (left === 0 && t.miss === true))));
    const finish = !m.rounds && left === 0 && !bust;
    if (finish && !finishes(mode, t.value).includes(t.darts))
      throw Error("Finition impossible");
    const points = bust ? 0 : t.value;
    p.score += m.rounds ? points : -points;
    p.points += points;
    p.best = Math.max(p.best, points);
    p.darts += finish ? t.darts : 3;
    p.rounds++;
    done =
      finish ||
      (!!m.rounds && p.rounds === m.rounds && active === players.length - 1);
    const row = {
      ...t,
      player: active,
      points,
      bust,
      remaining: p.score,
      round: p.rounds,
    };
    active = (active + 1) % players.length;
    return row;
  });
  const winningScore = m.rounds ? Math.max(...players.map((p) => p.score)) : 0;
  const winners = players.filter((p) => done && p.score === winningScore);
  const ranked = done && (m.rounds || players[0].score === 0);
  return {
    players,
    active,
    done,
    winners,
    history,
    result: ranked ? (m.rounds ? players[0].score : players[0].darts) : null,
  };
}
export function countDarts(mode, playerCount = 1) {
  return (
    mode === "around" ||
    (mode === "cricket" && playerCount === 1) ||
    (!modes[mode].rounds && !modes[mode].precise)
  );
}
export function metric(mode, n, playerCount = 1) {
  if (!countDarts(mode, playerCount)) return n + " pts";
  return n + " fléchette" + (n > 1 ? "s" : "");
}
export function streak(games, day) {
  const dates = new Set(games.map((g) => g.day));
  if (!dates.has(day)) day--;
  let n = 0;
  while (dates.has(day - n)) n++;
  return n;
}
