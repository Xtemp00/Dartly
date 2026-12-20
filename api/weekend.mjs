import { saturday } from "../src/weekend.js";
import { today } from "../src/game.js";

// Snapshot the standings before a later friendship change can affect a prize.
// The player's own row is also the immutable receipt for that Saturday.
export function cupSQL(sqlite = false) {
  const games = sqlite ? "matches" : "dartly.matches";
  const people = sqlite ? "users" : "dartly.players";
  const player = sqlite ? "uid" : "player";
  const nickname = sqlite ? "name" : "nickname";
  const links = sqlite ? "links" : "dartly.friends";
  const results = sqlite ? "weekend_results" : "dartly.weekend_results";
  const int = sqlite ? "" : "::int";
  const audience = `audience as (
  select weekend,player as viewer,player,result from best
  union all
  select b.weekend, case when f.sender=b.player then f.receiver else f.sender end,
   b.player,b.result from best b join ${links} f on (f.sender=b.player or f.receiver=b.player) and f.accepted
 )`;
  const settle = `with best as (
   select weekend,${player} as player,max(result) as result
   from ${games} m where weekend<$1 and not exists
    (select 1 from ${results} r where r.weekend=m.weekend)
   group by weekend,${player}
 ),${audience}
 insert into ${results}(weekend,viewer,player,result,place,participants)
 select weekend,viewer,player,result,
  rank() over(partition by weekend,viewer order by result desc),
  count(*) over(partition by weekend,viewer)
 from audience where 1=1 on conflict(weekend,viewer,player) do nothing`;
  const prizes = `select weekend,result,participants from ${results} where viewer=$1 and viewer=player and place=1 and participants>1 order by weekend desc`;
  function table(friends, final) {
    const best = `select weekend,${player} as player,max(result) as result from ${games} where weekend=$1 group by weekend,${player}`;
    const source =
      friends && final
        ? `select player,result,place as rank from ${results} where viewer=$2 and weekend=$1`
        : `select player,result,rank() over (order by result desc) as rank from ${friends ? "audience where viewer=$2" : "best"}`;
    return `with best as (${best}),${audience}, scores as (${source}), rows_with_rank as (
   select id,${nickname} as name,result,cast(rank as integer) as rank,
     (count(*) over())${int} as total,row_number() over(order by rank,id) as pos
   from scores join ${people} on player=id)
   select id,name,result,rank,total from rows_with_rank where pos<=100 or id=$2 order by pos`;
  }
  return { settle, prizes, table };
}
const queries = cupSQL();
export async function settle(sql, now = today()) {
  await sql(queries.settle, [now - 1]);
}
export async function prizesFor(sql, id, now = today()) {
  await settle(sql, now);
  return sql(queries.prizes, [id]);
}
export async function weekendTable(
  sql,
  user,
  weekend,
  friends,
  now = today(),
  queriesForDB = queries,
) {
  if (
    !Number.isInteger(weekend) ||
    weekend < 0 ||
    weekend > saturday(now) ||
    weekend !== saturday(weekend)
  )
    throw Object.assign(Error("Week-end indisponible."), { http: 400 });
  if (friends && !user)
    throw Object.assign(Error("Connecte-toi pour voir la course entre amis."), {
      http: 401,
    });
  const final = now > weekend + 1;
  if (friends && final) await sql(queriesForDB.settle, [now - 1]);
  const rows = await sql(queriesForDB.table(friends, final), [
    weekend,
    user?.id || 0,
  ]);
  return {
    weekend,
    final,
    count: rows[0]?.total || 0,
    rows: rows.map(({ total, ...r }) => r),
  };
}
