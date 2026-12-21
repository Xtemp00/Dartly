import { finalize, seasonChests } from "./seasons.mjs";
import { randomInt } from "node:crypto";
import { findItem, catalog, cosmetic, categories } from "../src/catalog.js";
import { income } from "../src/rewards.js";
import { breakdown, awards } from "../src/progress.js";
import { prizesFor } from "./weekend.mjs";

const reject = (message, http = 400) => {
  throw Object.assign(Error(message), { http });
};
const empty = () => ({ orders: {}, opened: {} });
export function wallet(games, info, vault = empty(), seasons = []) {
  const { coins, entries } = income(games, info);
  const receipts = Object.values(vault.opened);
  const extras = receipts.reduce((n, r) => n + r.bonus, 0);
  const spent = Object.values(vault.orders).reduce((a, b) => a + b, 0);
  const owned = [
    ...new Set([...Object.keys(vault.orders), ...receipts.map((r) => r.id)]),
  ];
  const gifts = [];
  function gift(tier, key) {
    const ref = tier + "-" + key;
    if (!vault.opened[ref]) gifts.push({ tier, ref });
  }
  for (const [tier, step] of [3, 7].entries())
    for (let n = step; n <= info.stats.days; n += step) gift(tier, n);
  for (const p of info.prizes) gift(2, p.weekend);
  for (const s of seasons) gift(3, s);
  for (const [i, a] of awards.entries())
    if (
      info.unlocked[i] &&
      (a.key === "nine" || (a.key === "threeBull" && a.goal === 3))
    )
      gift(4, a.key);
  return {
    balance: coins + extras - spent,
    entries,
    extras,
    spent,
    owned,
    gifts,
    opened: vault.opened,
  };
}

export function verifyStyle(style, info, owned) {
  const limits = {
    frame: [1, 2, 4],
    theme: [1, 1, 3, 6],
    party: [1, 2, 4],
    dart: info.prizes.length ? [1, 2, 4, 1] : [1, 2, 4],
    impact: [1],
    title: [1],
  };
  const clean = {};
  for (const kind of Object.keys(categories)) {
    const value = style?.[kind] ?? 0;
    const valid =
      kind === "avatar"
        ? value === 0 ||
          info.unlocked[value - 1] ||
          info.event?.items.includes(value)
        : info.level >= limits[kind][value];
    if (
      !Number.isInteger(value) ||
      (!valid && !owned.includes(cosmetic(kind, value)?.id))
    )
      reject("Objet verrouillé.");
    clean[kind] = value;
  }
  return clean;
}

// Persist only receipts, never a client-provided balance. A duplicate request
// receives the original result, including after a lost response.
export function transact(snapshot, body, draw = randomInt) {
  const { games, prizes, look = {}, seasons = [] } = snapshot;
  const { vault = empty(), prefs, ...worn } = look;
  const kept = prefs ? { prefs, vault } : { vault };
  const info = breakdown(games, prizes);
  const status = () => wallet(games, info, vault, seasons);
  const account = status();
  const { action, id } = body;
  const reply = (receipt, style = worn) => ({
    shop: status(),
    look: style,
    receipt,
  });
  if (action === "list") return { result: reply() };
  if (action === "style") {
    const style = verifyStyle(body.style, info, account.owned);
    return { next: { ...style, ...kept }, result: reply(undefined, style) };
  }
  if (typeof id !== "string" || id.length > 48) reject("Référence invalide.");
  if (action === "buy") {
    const item = findItem(id);
    if (!item) reject("Objet inconnu.");
    if (account.owned.includes(id)) return { result: reply() };
    if (account.balance < item.cost) reject("Solde insuffisant.", 409);
    vault.orders[id] = item.cost;
    return { next: { ...worn, ...kept }, result: reply() };
  }
  if (action !== "open") reject("Action inconnue.");
  if (Object.hasOwn(vault.opened, id))
    return { result: reply(vault.opened[id]) };
  const gift = account.gifts.find((g) => g.ref === id);
  if (!gift) reject("Coffre indisponible.", 409);
  const tier = gift.tier;
  const pool = catalog.filter((i) => i.rarity === tier);
  const item = pool[draw(pool.length)];
  const duplicate = account.owned.includes(item.id);
  const bonus =
    [30, 60, 120, 250, 450][tier] + (duplicate ? Math.floor(item.cost / 2) : 0);
  const receipt = { id: item.id, bonus, duplicate };
  vault.opened[id] = receipt;
  return { next: { ...worn, ...kept }, result: reply(receipt) };
}

// Optimistic compare-and-swap on the player's existing private loadout.
// A concurrent purchase or style edit forces a fresh balance calculation.
export async function exchange(read, write, body) {
  for (let i = 0; i < 5; i++) {
    const snapshot = await read();
    const before = JSON.stringify(snapshot.look);
    const { result, next } = transact(snapshot, body);
    if (!next || (await write(JSON.stringify(next), before))) return result;
  }
  reject("La boutique est occupée. Réessaie.", 409);
}
export async function shop(sql, uid, body) {
  await finalize(sql);
  return exchange(
    async () => {
      const [p] = await sql(
        "select coalesce(look,'{}'::jsonb) as look from dartly.players where id=$1",
        [uid],
      );
      if (!p) reject("Session expirée.", 401);
      const games = (
        await sql("select game from dartly.matches where player=$1", [uid])
      ).map((r) => r.game);
      return {
        games,
        look: p.look,
        seasons: seasonChests(p.look),
        prizes: await prizesFor(sql, uid),
      };
    },
    async (next, before) => {
      const rows = await sql(
        "update dartly.players set look=$1::jsonb where id=$2 and coalesce(look,'{}'::jsonb)=$3::jsonb returning id",
        [next, uid, before],
      );
      return rows.length > 0;
    },
    body,
  );
}
