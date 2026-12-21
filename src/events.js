import { DAY } from "./game.js";
import { monthGrid } from "./calendar.js";

// Leave past schedules in place. Daily challenges are keyed by Paris date, including catch-up days.
export const festivals = [
  {
    key: "clover",
    name: "Saint-Patrick",
    month: 3,
    from: 14,
    to: 20,
    goal: 70,
    art: 201,
    rewards: [
      [201, 1, "Trèfle"],
      [202, 5, "Chaudron d’or"],
    ],
  },
  {
    key: "spirits",
    name: "Halloween",
    month: 10,
    from: 25,
    to: 31,
    goal: 70,
    art: 203,
    rewards: [
      [203, 1, "Citrouille"],
      [204, 5, "Gardien de la nuit"],
    ],
  },
  {
    key: "advent",
    name: "Calendrier de l’Avent",
    month: 12,
    from: 1,
    to: 24,
    goal: 240,
    art: 205,
    rewards: [
      [205, 1, "Flocon"],
      [206, 5, "Sucre d’orge"],
      [207, 12, "Étoile polaire"],
      [208, 20, "Couronne de givre"],
    ],
  },
  {
    key: "winter",
    name: "Noël",
    month: 12,
    from: 25,
    to: 31,
    goal: 70,
    art: 209,
    rewards: [
      [209, 1, "Sapin"],
      [210, 5, "Cadeau givré"],
    ],
  },
];
const schedule = new Map();
export function eventAt(day) {
  const d = new Date(day * DAY);
  const month = d.getUTCMonth() + 1,
    year = d.getUTCFullYear(),
    date = d.getUTCDate();
  const item = festivals.find(
    (f) => f.month === month && f.from <= date && date <= f.to,
  );
  const id = year + "-" + month + "-" + (item?.key || "circuit");
  if (!schedule.has(id)) {
    const grid = monthGrid(day);
    const first = item ? grid.first + item.from - 1 : grid.first;
    const last = item ? grid.first + item.to - 1 : grid.last;
    schedule.set(id, {
      ...(item || {
        key: "circuit",
        name: "Coupe de " + grid.name,
        art: 211,
        rewards: [],
        goal: 300,
      }),
      first,
      last,
      id,
    });
  }
  return schedule.get(id);
}
export function doubleXp(day) {
  const d = new Date(day * DAY);
  const saturday = d.getUTCDate() - (d.getUTCDay() === 0 ? 1 : 0);
  return [6, 0].includes(d.getUTCDay()) && saturday > 0 && saturday <= 7;
}
export function eventRewards(days) {
  const totals = new Map(),
    items = new Set();
  let bonus = 0;
  for (const day of new Set(days)) {
    const e = eventAt(day),
      total = (totals.get(e.id) || 0) + 1;
    totals.set(e.id, total);
    for (const [id, n] of e.rewards) if (total >= n) items.add(id);
    // Double the standard game and daily bonus only.
    if (doubleXp(day)) bonus += 75;
  }
  return { items: [...items], bonus };
}
export function festivalTitle(id) {
  return festivals.flatMap((f) => f.rewards).find(([n]) => n === id)?.[2];
}
