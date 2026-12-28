import { today, DAY, modes } from "../src/game.js";
import { monthGrid } from "../src/calendar.js";
import { epic, closedBefore, rival } from "../src/season.js";

const fail = (msg) => {
  throw Object.assign(Error(msg), { http: 400 });
};
const league = `daily_places as (
 select player, date_trunc('month',date '1970-01-01'+day)::date - date '1970-01-01' as season,
 rank() over(partition by day order by
 case when game->>'mode' in ('count','sprint') then -result else result end) as place
 from dartly.matches where day>=$1 and day<$2
), totals as (
 select player,season,count(*)::int as played,
 sum(case place when 1 then 5 when 2 then 3 when 3 then 2 else 1 end)::int as points
 from daily_places group by season,player
), results as (
 select player,season,points,played,
 (rank() over(partition by season order by points desc))::int as place,
 (count(*) over(partition by season))::int as total
 from totals
)`;
// Settle after the last catch-up window. Write exactly once, including before a player deletion.
// Look edits use compare-and-swap. Preferences and awards are omitted from public look data.
export async function finalize(sql, now = today()) {
  const cutoff = closedBefore(now);
  const [pending] = await sql(
    `select min(day) as first from dartly.matches join dartly.players on id=player where day<$1 and
 not (coalesce(look->'prefs'->'archive','{}') ? (date_trunc('month',date '1970-01-01'+day)::date-date '1970-01-01')::text)`,
    [cutoff],
  );
  if (pending?.first == null) return;
  await sql(
    `with ${league}, saved as (
 select player, jsonb_object_agg(season::text,to_jsonb(r)-'player') as data from results r group by player)
 update dartly.players p set look=jsonb_set(coalesce(p.look,'{}'),'{prefs}',
   coalesce(p.look->'prefs','{}') || jsonb_build_object('archive',s.data||coalesce(p.look->'prefs'->'archive','{}')))
 from saved s where p.id=s.player`,
    [monthGrid(pending.first).first, cutoff],
  );
}
export const seasonChests = (look) =>
  Object.values(look?.prefs?.archive || {})
    .filter(epic)
    .map((s) => s.season);
const friends = `select case when sender=$1 then receiver else sender end from dartly.friends where (sender=$1 or receiver=$1) and accepted`;
export async function seasonTable(
  sql,
  uid,
  { day, privateTable = false },
  now = today(),
) {
  if (
    !Number.isInteger(day) ||
    day < monthGrid(20805).first ||
    day > now ||
    monthGrid(day).first !== day
  )
    fail("Saison inconnue.");
  const { last } = monthGrid(day);
  await finalize(sql, now);
  const final = day < closedBefore(now);
  const [me] = await sql(
    "select look->'prefs'->'archive' as archive from dartly.players where id=$1",
    [uid],
  );
  const archive = Object.values(me.archive || {}).sort(
    (a, b) => b.season - a.season,
  );
  const pool = final
    ? await sql(
        `select id,nickname as name,(a->>'points')::int as points,(a->>'played')::int as played,(a->>'place')::int as place,(a->>'total')::int as total
   from dartly.players cross join lateral (select look->'prefs'->'archive'->($1::text) as a) x where a is not null order by place,id`,
        [String(day)],
      )
    : await sql(
        `with ${league} select id,nickname as name,played,points,place,total from results join dartly.players on id=player order by place,id`,
        [day, last + 1],
      );
  let rows = pool;
  if (privateTable) {
    const links = await sql(
      `select id from dartly.players where id in (${friends})`,
      [uid],
    );
    const allowed = new Set([uid, ...links.map((l) => l.id)]);
    rows = pool.filter((r) => allowed.has(r.id));
  }
  const opponent = rival(rows, uid);
  return {
    day,
    final,
    count: rows.length,
    archive,
    opponent,
    rows: rows.filter(
      (r, i) => i < 100 || r.id === uid || r.id === opponent?.id,
    ),
  };
}
export async function records(
  sql,
  uid,
  { mode, period, privateTable },
  now = today(),
) {
  if (
    ![
      "301",
      "501",
      "701",
      "count",
      "sprint",
      "weekend",
      "race20",
      "raceTour",
    ].includes(mode)
  )
    fail("Mode inconnu.");
  const since =
    period === "week"
      ? now - ((new Date(now * DAY).getUTCDay() + 6) % 7)
      : period === "month"
        ? monthGrid(now).first
        : 0;
  const order = modes[mode].rounds ? "desc" : "asc";
  const rows = await sql(
    `with attempts as (
   select player,result,coalesce(day,weekend) as day,
    row_number() over(partition by player order by result ${order},created_at) as n
    from dartly.matches where game->>'mode' in ($2, $2 || '-full') and coalesce(day,weekend)>=$3
    and (not $4::boolean or player=$1 or player in (${friends}))
 ), best as (
   select id,nickname as name,result,day,(rank() over(order by result ${order}))::int as place,
   row_number() over(order by result ${order},day,id) as pos from attempts join dartly.players on id=player where n=1
 ) select id,name,result,day,place from best where pos<=100 or id=$1 order by pos`,
    [uid, mode, since, !!privateTable],
  );
  return { rows };
}
