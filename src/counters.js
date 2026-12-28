import { decode } from "./darts.js";
import { today, modes } from "./game.js";
import { matchesAim } from "./drills.js";

const hour = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Paris",
});
export function counters({ counts, inc, peak }) {
  const days = new Set(),
    races = new Map();
  return (game, state, format) => {
    const p = state.players[0],
      m = modes[game.mode];
    const won = state.winners.includes(p);
    const length = game.names.length;
    if (length === 2) {
      inc("duo");
      if (won && state.winners.length === 1) inc("duoWins");
    }
    if (length === 3) inc("trioGames");
    if (length > 1 && won && state.winners.length > 1) inc("shared");
    if (game.duel) inc("duels");
    if (game.day == null && game.weekend == null && !game.duel) inc("free");
    if (Number.isFinite(game.created)) {
      const date = new Date(game.created),
        d = today(date);
      days.add(d);
      counts.calendarDays = days.size;
      if (game.day != null) {
        const h = parseInt(hour.format(date), 10);
        if (h >= 5 && h < 7) inc("dawn");
        if (h === 0) inc("night");
        if (d > game.day) inc("caught");
        if (d - game.day === 2) inc("late");
      }
    }
    if (game.weekend != null) {
      inc("raceAttempts");
      const run = races.get(game.weekend) || { first: p.score, n: 0 };
      if (p.score > run.first) inc("improved");
      peak("weekTries", ++run.n);
      races.set(game.weekend, run);
      if (["race20", "raceTour"].includes(game.mode)) peak(game.mode, p.score);
    }
    if (game.mode === "focus") {
      inc("focus");
      if (game.drill.rounds === 20) inc("patient");
      if (p.score === p.darts && p.rounds >= 5) inc("perfectDrill");
    }
    if (game.mode === "timed" && state.elapsed <= game.drill.seconds) {
      inc("onTime");
      if (game.drill.seconds === 60) inc("minute");
    }
    if (game.mode === "triples") peak("tripleDrill", p.score);
    if (game.mode === "bull") peak("bullDrill", p.score);
    if (game.mode === "bob") peak("bobScore", p.score);
    let steady = 0,
      previous;
    for (const t of state.history) {
      if (t.player !== 0) continue;
      if (!t.shots) steady = 0;
      const shots = t.shots?.map((xy) => decode(xy, m)) || [];
      for (const h of shots) {
        steady = h.n ? steady + 1 : 0;
        peak("steady", steady);
        if (game.drill && matchesAim(h, game.drill)) inc("aimedHits");
        if (h.n === 25) {
          if (h.k === 1) inc("outer");
          continue;
        }
        if (h.k === 1 && h.n === 20) inc("simple20");
        if (h.k === 2) inc("doubleHits");
        if (h.k === 3) {
          inc("tripleHits");
          if (h.n === 18 || h.n === 19) inc("t" + h.n);
        }
      }
      if (shots.length === 3) {
        if (shots.every((h) => h.k === 1)) {
          const nums = shots.map((h) => h.n),
            order = nums.join(",");
          if (order === "1,2,3") inc("steps");
          if (order === "20,1,20") inc("mirror");
          if (order === "6,6,6") inc("sixes");
          if (order === "5,8,13") inc("fib");
          if (nums.sort((a, b) => a - b).join(",") === "1,5,20")
            inc("breakfast");
        }
        if (shots.map((h) => h.value).join(",") === "25,50,25") inc("eclipse");
      }
      if (m.double && !t.bust && t.remaining === 0) {
        if (previous?.bust) inc("bounce");
        if (t.darts === 1) inc("oneOut");
        const last = shots.at(-1);
        if (last?.k === 2 && [1, 8, 10, 12, 18].includes(last.n))
          inc("d" + last.n);
      }
      previous = t;
    }
    if (won && !m.precise && !m.rounds && p.score === 0) {
      if (format === "301") {
        inc("won301");
        if (p.darts <= 9) inc("quick301");
        if (p.darts <= 6) inc("flash301");
      }
      if (format === "501" && p.darts <= 12) inc("flash501");
      if (game.mode === "1001") inc("long");
    }
  };
}
