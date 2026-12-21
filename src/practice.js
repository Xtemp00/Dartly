import { instructed, isDrill, matchesAim, targetLabel } from "./drills.js";
import { decode, visit, checkout } from "./darts.js";
export const practices = {
  around: {
    title: "Around the Clock",
    badge: 3,
    desc: "Touche les numéros de 1 à 20 dans l’ordre.",
    help: "Un simple, double ou triple du numéro demandé fait avancer d’une case. Le premier à 20 gagne.",
  },
  cricket: {
    title: "Cricket",
    badge: 1,
    desc: "Ferme les secteurs de 15 à 20 et le Bull.",
    help: "Vise les zones violettes du 15 au 20 et le Bull. Trois marques ferment un secteur. Les doubles et triples valent 2 et 3 marques. Au centre, le cercle extérieur vaut une marque et le cœur en vaut deux. En vert, chaque marque en plus rapporte des points tant qu’un adversaire n’a pas fermé. Les zones grisées et hachurées sont fermées pour tous. Pour gagner, ferme tout avec au moins autant de points que chaque adversaire.",
  },
  shanghai: {
    title: "Shanghai",
    badge: 0,
    rounds: 7,
    desc: "Du 1 au 7, un secteur par volée.",
    help: "Seul le secteur de la volée rapporte des points. Un simple, un double et un triple du même numéro en une volée donnent la victoire immédiate.",
  },
  killer: {
    title: "Killer",
    badge: 1,
    min: 2,
    start: 3,
    desc: "Protège tes trois vies en duel ou en trio.",
    help: "Les numéros attribués sont 20, 6 et 11. Touche ton double pour devenir killer. Chaque touche sur le numéro adverse retire autant de vies que le multiplicateur. Attention, ton propre numéro te coûte aussi des vies une fois killer. Le dernier en vie gagne.",
  },
  bob: {
    title: "Bob’s 27",
    badge: 0,
    rounds: 20,
    start: 27,
    desc: "Pars de 27 et vise les doubles du 1 au 20.",
    help: "Tu ajoutes la valeur du double à chaque touche. Si tu rates les trois, sa valeur est soustraite une fois. Sous zéro, tu es éliminé.",
  },
  doubles: {
    title: "Tour des doubles",
    badge: 3,
    rounds: 20,
    desc: "Trois essais par double, du 1 au 20.",
    help: "Chaque double imposé réussi te rapporte un point. Le meilleur total après 20 tours gagne.",
  },
  finish: {
    title: "Finitions",
    badge: 1,
    rounds: 10,
    desc: "Réussis dix sorties sur un double.",
    help: "Tu as une volée par sortie, de 40 à 121. Un point par sortie, termine sur un double ou le centre à 50.",
  },
  triples: {
    title: "Tour des triples",
    badge: 0,
    rounds: 20,
    desc: "Vise les triples du 20 au 1.",
    help: "Trois fléchettes par secteur. Un point par triple demandé, jusqu’à 60 points.",
  },
  bull: {
    title: "Au centre",
    badge: 2,
    rounds: 10,
    desc: "Entraîne-toi au Bull en dix volées.",
    help: "Le cercle extérieur vaut un point et le double Bull deux points. Les autres impacts valent zéro.",
  },
  focus: {
    title: "Sur mesure",
    badge: 3,
    rounds: 5,
    desc: "Choisis ton secteur, ton anneau et ton nombre de volées.",
    help: "Chaque impact dans la zone annoncée rapporte un point. Le meilleur total gagne.",
  },
  timed: {
    title: "Contre la montre",
    badge: 1,
    rounds: 5,
    max: 1,
    desc: "Termine tes volées dans le temps choisi.",
    help: "Un point par touche dans la zone annoncée. Le chrono inclut la saisie et continue en pause. Termine à ton rythme même si le délai est dépassé.",
  },
  race20: {
    base: "weekend",
    title: "Défi du 20",
    badge: 1,
    rounds: 5,
    desc: "Vise uniquement le secteur 20 en cinq volées.",
    help: "Compte 20 pour un simple, 40 pour un double et 60 pour un triple 20. Les autres secteurs valent zéro.",
  },
  raceTour: {
    base: "weekend",
    title: "La descente",
    badge: 2,
    rounds: 5,
    desc: "Vise successivement le 20, le 19, le 18, le 17 et le 16.",
    help: "À chaque volée, seuls les points du secteur annoncé comptent. Les doubles et les triples s’appliquent.",
  },
  weekend: {
    title: "Défi du week-end",
    badge: 2,
    rounds: 5,
    desc: "Vise le centre en cinq volées de trois fléchettes.",
    help: "Le centre extérieur rapporte 25, le cœur 50. Les autres impacts valent zéro. En course, le meilleur essai en solo du samedi ou du dimanche est classé.",
  },
};
for (const v of Object.values(practices)) {
  v.precise = true;
  v.start ??= 0;
}
export const targets = [40, 32, 50, 60, 61, 72, 81, 90, 100, 121];
export const sectors = [20, 19, 18, 17, 16, 15, 25];

function opponentOpen(players, player, n) {
  return players.some((other) => other !== player && other.marks[n] < 3);
}

export function cricketZones(players, active) {
  const player = players[active];
  return Object.fromEntries(
    sectors.map((n) => [
      n,
      player.marks[n] < 3
        ? "open"
        : opponentOpen(players, player, n)
          ? "score"
          : "closed",
    ]),
  );
}

function evaluate(mode, players, i, shots, drill) {
  if (!Array.isArray(shots) || shots.length > 3) throw Error("Impacts requis");
  const p = players[i],
    r = p.rounds + 1,
    hits = shots.map(decode);
  const start = p.score;
  const cricketHits = mode === "cricket" ? [] : null;
  let finish = false,
    bust = false,
    hint,
    aim,
    value = hits.reduce((s, h) => s + h.value, 0);
  const count = hits.filter((h) => h.n === r && h.k === 2).length;
  if (isDrill(mode) || mode === "triples" || mode === "bull") {
    aim = instructed(mode, r, drill);
    hint =
      targetLabel(aim) +
      (mode === "bull" ? " · 1 ou 2 pts" : " · 1 pt par touche");
    for (const h of hits)
      if (matchesAim(h, aim)) p.score += mode === "bull" ? h.k : 1;
  } else if (mode === "finish") {
    const v = visit(targets[r - 1], shots, { double: true });
    const path = checkout(v.remaining, 3 - hits.length, true);
    hint = v.finish
      ? "Sortie réussie !"
      : v.bust
        ? "Sortie ratée"
        : "Reste " +
          v.remaining +
          " · " +
          (path.join(" → ") || "Double obligatoire");
    finish = v.finish;
    bust = v.bust;
    if (finish) p.score++;
  } else if (mode === "bob" || mode === "doubles") {
    aim = { n: r, double: true };
    hint = "Vise le double " + r;
    p.score +=
      mode === "bob"
        ? 2 * r * (count === 0 && hits.length === 3 ? -1 : count)
        : count;
  } else if (mode === "race20" || mode === "raceTour") {
    aim = instructed(mode, r);
    hint = "Vise le " + aim.n + " · Doubles et triples inclus";
    p.score += hits
      .filter((h) => h.n === aim.n)
      .reduce((sum, h) => sum + h.value, 0);
  } else if (mode === "weekend") {
    aim = { n: 25 };
    hint = "Vise le centre · 25 ou 50";
    p.score += hits.filter((h) => h.n === 25).reduce((s, h) => s + h.value, 0);
  } else if (mode === "shanghai") {
    const valid = hits.filter((h) => h.n === r);
    p.score += valid.reduce((s, h) => s + h.value, 0);
    aim = { n: r };
    finish = new Set(valid.map((h) => h.k)).size === 3;
    hint = finish ? "Shanghai !" : "Secteur " + r + " · Simple, double, triple";
  } else
    for (const h of hits) {
      if (finish) throw Error("Tour terminé");
      if (mode === "around") {
        if (h.n === p.score + 1) p.score++;
        finish = p.score === 20;
      } else if (mode === "killer") {
        if (!p.killer) {
          if (h.n === p.number && h.k === 2) p.killer = true;
        } else {
          const victim = players.find((o) => o.number === h.n);
          if (victim) victim.score = Math.max(0, victim.score - h.k);
        }
        finish = players.filter((o) => o.score > 0).length === 1 || !p.score;
      } else if (mode === "cricket") {
        const valid = sectors.includes(h.n);
        const marks = valid ? Math.min(h.k, 3 - p.marks[h.n]) : 0;
        const points =
          valid && opponentOpen(players, p, h.n) ? (h.k - marks) * h.n : 0;
        cricketHits.push({ marks, points });
        if (!valid) continue;
        p.marks[h.n] += marks;
        p.score += points;
        finish =
          sectors.every((n) => p.marks[n] === 3) &&
          players.every((o) => p.score >= o.score);
      }
    }
  if (mode === "around") {
    hint = finish ? "Terminé !" : "Vise le " + (p.score + 1);
    aim = { n: p.score + 1 };
  }
  if (mode === "cricket") hint = "Ferme les sept secteurs · 3 marques chacun";
  if (mode === "killer") {
    hint = p.killer
      ? "Killer · vise un adversaire"
      : "Active ton double " + p.number;
    if (!p.killer) aim = { n: p.number, double: true };
  }
  return {
    value,
    ready: finish || bust || hits.length === 3,
    finish,
    bust,
    remaining: p.score,
    points: p.score - start,
    ...(cricketHits && {
      cricketHits,
      marks: cricketHits.reduce((sum, hit) => sum + hit.marks, 0),
    }),
    hint,
    aim,
  };
}
export function preview(mode, state, shots) {
  const players = structuredClone(state.players);
  return {
    ...evaluate(mode, players, state.active, shots, state.drill),
    players,
  };
}
export function playPractice(mode, names, turns, drill) {
  const m = practices[mode];
  const rounds = drill?.rounds ?? m.rounds;
  if (names.length < (m.min || 1) || names.length > (m.max || 3))
    throw Error("Nombre de joueurs invalide");
  const players = names.map((name, i) => ({
    name,
    score: m.start,
    points: 0,
    rounds: 0,
    best: 0,
    darts: 0,
    marks: Object.fromEntries(sectors.map((n) => [n, 0])),
    number: [20, 6, 11][i],
  }));
  let active = 0,
    done = false,
    winners = [];
  let elapsed = 0;
  const history = turns.map((t) => {
    if (mode === "timed") {
      if (
        !Number.isSafeInteger(t.elapsed) ||
        t.elapsed < elapsed ||
        t.elapsed < 0
      )
        throw Error("Durée invalide");
      elapsed = t.elapsed;
    }
    if (done) throw Error("Partie terminée");
    const player = active,
      p = players[player],
      v = evaluate(mode, players, active, t.shots, drill);
    if (!v.ready || t.value !== v.value) throw Error("Volée invalide");
    p.rounds++;
    p.darts += t.shots.length;
    p.points = p.score;
    p.best = Math.max(p.best, v.points);
    if (v.finish && ["around", "cricket", "shanghai"].includes(mode)) {
      winners = [p];
      done = true;
    } else if (
      mode === "killer" &&
      players.filter((o) => o.score > 0).length === 1
    ) {
      winners = players.filter((o) => o.score > 0);
      done = true;
    } else {
      const eligible = (o) =>
        !(mode === "killer" && o.score === 0) &&
        !(mode === "bob" && o.score < 0) &&
        (!rounds || o.rounds < rounds);
      if (!players.some(eligible)) {
        done = true;
        const best = Math.max(...players.map((o) => o.score));
        winners = players.filter((o) => o.score === best);
      } else
        do {
          active = (active + 1) % players.length;
        } while (!eligible(players[active]));
    }
    return {
      player,
      round: p.rounds,
      points: v.points,
      ...(mode === "cricket" && { marks: v.marks }),
      remaining: p.score,
      shots: t.shots,
      ...(t.declared ? { declared: t.declared } : {}),
      bust: v.bust,
    };
  });
  const result = done
    ? mode === "around" || (mode === "cricket" && names.length === 1)
      ? winners.includes(players[0])
        ? players[0].darts
        : null
      : players[0].score
    : null;
  return { players, active, done, winners, history, result, drill, elapsed };
}
