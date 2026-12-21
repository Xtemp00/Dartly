import { play, modes } from "./game.js";
// Public replays contain only the first player's cumulative score after each visit.
export function replay(game, name) {
  const { result, history } = play(game);
  if (game.day == null || result == null || modes[game.mode].precise)
    throw Error("Défi indisponible.");
  return {
    name,
    mode: game.mode,
    result,
    scores: history.filter((t) => t.player === 0).map((t) => t.remaining),
  };
}
export function ghostMatch(ghost, user) {
  return {
    mode: ghost.mode,
    id: crypto.randomUUID(),
    day: null,
    names: [user?.name || "Moi"],
    ghost,
    turns: [],
  };
}
export function gapToGhost(ghost, player) {
  const m = modes[ghost.mode];
  const score = player.rounds
    ? ghost.scores[Math.min(player.rounds, ghost.scores.length) - 1]
    : m.start;
  const delta = (m.rounds ? 1 : -1) * (player.score - score);
  return { score, delta, ended: player.rounds >= ghost.scores.length };
}
