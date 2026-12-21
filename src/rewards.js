// Count complete, non-overlapping weeks. Filling an earlier day never
// withdraws a bonus and the same challenge cannot pay twice.
export function income(games, info) {
  const days = [
    ...new Set(games.flatMap((g) => (g.day == null ? [] : [g.day]))),
  ].sort((a, b) => a - b);
  let weeks = 0,
    run = 0;
  days.forEach((day, i) => {
    run = days[i - 1] === day - 1 ? run + 1 : 1;
    if (run % 7 === 0) weeks++;
  });
  const entries = [
    ["Défis quotidiens", days.length, 50],
    ["Succès", info.unlocked.filter(Boolean).length, 100],
    ["Victoires du week-end", info.prizes.length, 300],
    ["Séries de 7 jours", weeks, 500],
  ];
  return {
    entries,
    coins: entries.reduce((sum, [, count, value]) => sum + count * value, 0),
  };
}
