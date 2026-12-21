import { prizesFor, settle } from "./weekend.mjs";
import { checkEntry } from "../src/weekend.js";
import { daily, modes, play, today } from "../src/game.js";

// Paris, 20 December 2026. All deployments must use the same challenge rotation.
export const epoch = 20807;
export function fail(message, status = 400) {
  throw Object.assign(new Error(message), { http: status });
}
export async function loadState(sql, user, mail) {
  let games = [],
    links = [];
  if (user) {
    const rows = await sql(
      "select game from dartly.matches where player=$1 order by created_at desc",
      [user.id],
    );
    games = rows.map((r) => r.game);
    links = await sql(
      `select id,nickname as name,sender,accepted,
      coalesce(accepted and look->'prefs'->>'online'='true' and
        (look->'prefs'->>'seen')::bigint >= extract(epoch from now())-180,false) as online
      from dartly.friends
    join dartly.players on id=case when sender=$1 then receiver else sender end
    where sender=$1 or receiver=$1 order by nickname`,
      [user.id],
    );
  }
  return {
    epoch,
    day: today(),
    user,
    games,
    links,
    prizes: user ? await prizesFor(sql, user.id) : [],
    cloud: true,
    look: user?.look,
    preview: false,
    allowNickname: true,
    usernameAuth: !mail,
  };
}
export async function leaderboard(sql, user, day, friends) {
  if (!Number.isInteger(day) || day < epoch - 2 || day > today())
    fail("Défi indisponible.");
  if (friends && !user) return { count: 0, rows: [] };
  const dir = modes[daily(day, epoch)].rounds ? "desc" : "asc";
  const ranked = await sql(
    `with standings as (
  select id,nickname as name,result,created_at,
    (rank() over (order by result ${dir}))::int as rank,
    (row_number() over (order by result ${dir},created_at, id))::int as position,
    (count(*) over ())::int as total
  from dartly.matches join dartly.players on player=id
  where day=$1 and (not $2::boolean or player=$3 or player in (
    select case when sender=$3 then receiver else sender end from dartly.friends
    where accepted and (sender=$3 or receiver=$3)
  )))
  select id,name,result,rank,total from standings where position<=100 or id=$3 order by position`,
    [day, friends, user?.id || 0],
  );
  return {
    count: ranked[0]?.total || 0,
    rows: ranked.map(({ total, ...r }) => r),
  };
}
export async function friendAction(sql, uid, { name, action }) {
  if (typeof name !== "string") fail("Pseudo manquant.");
  const [other] = await sql(
    "select id from dartly.players where lower(nickname)=lower($1) and id<>$2",
    [name.trim(), uid],
  );
  if (!other) fail("Indique le pseudo exact d’un autre joueur.");
  const statements = {
    add: "insert into dartly.friends(sender,receiver) values ($1,$2) on conflict do nothing returning sender",
    remove:
      "delete from dartly.friends where (sender=$1 and receiver=$2) or (sender=$2 and receiver=$1) returning sender",
    accept:
      "update dartly.friends set accepted=true where sender=$2 and receiver=$1 and not accepted returning sender",
  };
  if (!Object.hasOwn(statements, action)) fail("Action inconnue.");
  await settle(sql);
  const rows = await sql(statements[action], [uid, other.id]);
  if (!rows.length) fail("Cette demande existe déjà ou a été annulée.");
  return { ok: true };
}
export async function saveGame(
  sql,
  user,
  { mode, names, turns, id, day, drill, duel = null, weekend = null },
  now = today(),
) {
  if (
    typeof id !== "string" ||
    !/^[-a-z0-9]{8,50}$/.test(id) ||
    typeof mode !== "string"
  )
    fail("Partie invalide.");
  if (
    day !== null &&
    (!Number.isInteger(day) ||
      day > today() ||
      day < today() - 2 ||
      day < epoch - 2 ||
      daily(day, epoch) !== mode)
  )
    fail("Ce défi a expiré. Enregistre-le en partie libre.");
  if (duel !== null) {
    if (typeof duel !== "string" || day !== null || names?.length !== 1)
      fail("Duel invalide.");
    const valid = await sql(
      "select 1 from dartly.duels where code=$1 and mode=$2 and (creator=$3 or opponent=$3) and expires>now()",
      [duel, mode, user.id],
    );
    if (!valid.length) fail("Duel terminé ou indisponible.");
  }
  if (!checkEntry({ mode, names, day, duel, weekend }, now))
    fail(
      "Course terminée ou participation invalide. Enregistre cette partie en jeu libre.",
    );
  const game = {
    mode,
    names,
    turns,
    id,
    day,
    duel,
    weekend,
    created: Date.now(),
    ...(drill != null ? { drill } : {}),
  };
  let state;
  try {
    state = play(game);
  } catch {
    fail("Scores invalides.");
  }
  if (!state.done || (day !== null && state.result === null))
    fail("Partie incomplète.");
  game.names[0] = user.name;
  game.turns = turns.map(
    ({ value, darts, miss, shots, elapsed, declared }) => ({
      value,
      ...(Number.isInteger(darts) ? { darts } : {}),
      ...(miss === true ? { miss: true } : {}),
      ...(shots ? { shots } : {}),
      ...(declared ? { declared } : {}),
      ...(mode === "timed" ? { elapsed } : {}),
    }),
  );
  const rows = await sql(
    "insert into dartly.matches(player,uuid,day,result,game,duel,weekend) values ($1,$2,$3,$4,$5::jsonb,$6,$7) on conflict do nothing returning uuid",
    [user.id, id, day, state.result, JSON.stringify(game), duel, weekend],
  );
  if (
    !rows.length &&
    !(
      await sql("select uuid from dartly.matches where player=$1 and uuid=$2", [
        user.id,
        id,
      ])
    ).length
  )
    fail("Ce défi est déjà validé. Enregistre-le en partie libre.", 409);
  return { ok: true };
}
