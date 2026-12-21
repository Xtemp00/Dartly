import { eventAt } from "../src/events.js";
import { predictionWindow } from "../src/weekend.js";
import { seasonTable, records } from "./seasons.mjs";
import { replay } from "../src/ghost.js";
import { crests, defaultPrefs, duelModes, headToHead } from "../src/social.js";
import { randomBytes } from "node:crypto";
import { today, DAY } from "../src/game.js";
import { prizesFor } from "./weekend.mjs";
import { shop } from "./shop.mjs";
import { breakdown } from "../src/progress.js";
import { fail } from "./scores.mjs";
const gen = () => randomBytes(8).toString("hex");
const friend = async (sql, uid, id) =>
  (
    await sql(
      "select 1 from dartly.friends where accepted and ((sender=$1 and receiver=$2) or (sender=$2 and receiver=$1))",
      [uid, id],
    )
  ).length > 0;
export async function club(
  sql,
  user,
  {
    action,
    other,
    title,
    code,
    mode,
    emoji,
    day,
    period,
    privateTable,
    style,
    visible,
    setting,
    crest = 0,
  },
) {
  const uid = user.id;
  if (
    other != null &&
    (!Number.isInteger(other) ||
      (other === uid && action !== "profile" && action !== "predict"))
  )
    fail("Joueur invalide.");
  if (
    code != null &&
    (typeof code !== "string" || !/^[a-f0-9]{16}$/.test(code))
  )
    fail("Code invalide.");
  if (action === "event") {
    const current = today();
    if (!Number.isInteger(day) || day < current - 2 || day > current)
      fail("Événement indisponible.");
    const event = eventAt(day);
    const rows = await sql(
      `with ranked as (
      select id,nickname as name,count(*)::int as played,
      (rank() over(order by count(*) desc))::int as place,
      (sum(count(*)) over())::int as total,
      row_number() over(order by count(*) desc,id) as pos
      from dartly.matches join dartly.players on player=id where day between $1 and $2 group by id,nickname
    ) select id,name,played,place,total from ranked where pos<=10 or id=$3 order by pos`,
      [event.first, event.last, uid],
    );
    return { rows, total: rows[0]?.total || 0 };
  }
  if (action === "predict") {
    if (
      !Number.isInteger(day) ||
      !predictionWindow(day, today()) ||
      !Number.isInteger(other) ||
      (other !== uid && !(await friend(sql, uid, other)))
    )
      fail("Pronostic indisponible.");
    await sql(
      `update dartly.players set look=jsonb_set(coalesce(look,'{}'),'{prefs}',coalesce(look->'prefs','{}')||
       jsonb_build_object('picks',coalesce(look->'prefs'->'picks','{}') || jsonb_build_object($2::text,$3::int))) where id=$1`,
      [uid, String(day), other],
    );
    return { ok: true };
  }
  if (action === "season") return seasonTable(sql, uid, { day, privateTable });
  if (action === "records")
    return records(sql, uid, { mode, period, privateTable });
  if (action === "preference") {
    if (
      typeof setting !== "string" ||
      !Object.hasOwn(defaultPrefs, setting) ||
      typeof visible !== "boolean"
    )
      fail("Préférence invalide.");
    const patch = { [setting]: visible };
    if (setting === "online")
      patch.seen = visible ? Math.floor(Date.now() / 1000) : 0;
    await sql(
      `update dartly.players set look=jsonb_set(coalesce(look,'{}'),'{prefs}',coalesce(look->'prefs','{}') || $1::jsonb) where id=$2`,
      [JSON.stringify(patch), uid],
    );
  } else if (action === "presence") {
    await sql(
      `update dartly.players set look=jsonb_set(look,'{prefs,seen}',to_jsonb(floor(extract(epoch from now()))::bigint))
    where id=$1 and look->'prefs'->>'online'='true' and coalesce((look->'prefs'->>'seen')::bigint,0)<extract(epoch from now())-60`,
      [uid],
    );
  } else if (action === "visibility") {
    if (typeof visible !== "boolean") fail("Choix invalide.");
    await sql("update dartly.players set public_stats=$1 where id=$2", [
      visible,
      uid,
    ]);
  } else if (action === "style") {
    await shop(sql, uid, { action, style });
  } else if (action === "profile") {
    const id = other || uid;
    const [p] = await sql(
      "select nickname as name,look-'vault'-'prefs' as look,public_stats,look->'prefs'->>'friends'='true' as friends from dartly.players where id=$1",
      [id],
    );
    if (!p) fail("Profil introuvable.");
    const shared =
      id !== uid
        ? await sql(
            `select d.mode, m.result as mine,n.result as theirs from dartly.duels d
      join dartly.matches m on m.duel=d.code and m.player=$1
      join dartly.matches n on n.duel=d.code and n.player=$2
      where ((d.creator=$1 and d.opponent=$2) or (d.creator=$2 and d.opponent=$1)) order by d.expires desc`,
            [uid, id],
          )
        : [];
    const versus = shared.length ? headToHead(shared) : null;
    const enabled =
      id === uid ||
      p.public_stats ||
      (p.friends && (await friend(sql, uid, id)));
    if (!enabled) return { name: p.name, hidden: true, versus };
    const rows = await sql("select game from dartly.matches where player=$1", [
      id,
    ]);
    const prizes = await prizesFor(sql, id);
    const { stats, unlocked, rank, level } = breakdown(
      rows.map((r) => r.game),
      prizes,
    );
    return {
      name: p.name,
      look: p.look,
      stats,
      unlocked,
      rank,
      level,
      versus,
      cups: prizes.length,
    };
  } else if (action === "duel") {
    if (!duelModes.includes(mode)) fail("Mode invalide.");
    if (other != null && !(await friend(sql, uid, other)))
      fail("Ajoute ce joueur à tes amis.");
    const key = gen();
    await sql(
      "insert into dartly.duels(code,mode,creator,opponent) values ($1,$2,$3,$4)",
      [key, mode, uid, other || null],
    );
    return { code: key };
  } else if (action === "create") {
    if (!Number.isInteger(crest) || crest < 0 || crest >= crests.length)
      fail("Blason invalide.");
    if (typeof title !== "string" || !title.trim() || title.length > 40)
      fail("Nom de ligue invalide.");
    const key = gen();
    await sql(
      `with created as (insert into dartly.leagues(code,title,creator) values ($1,$2,$3) returning code,creator),
  added as (insert into dartly.members select code,creator from created)
  update dartly.players set look=jsonb_set(coalesce(look,'{}'),'{prefs}',coalesce(look->'prefs','{}') ||
    jsonb_build_object('crests',coalesce(look->'prefs'->'crests','{}') || jsonb_build_object($1::text,$4::int))) where id=$3`,
      [key, title.trim(), uid, crest],
    );
    return { code: key };
  } else if (action === "join") {
    const joined = await sql(
      "insert into dartly.members select code,$2 from dartly.leagues where code=$1 on conflict do nothing returning code",
      [code, uid],
    );
    if (!joined.length) {
      const duel = await sql(
        "update dartly.duels set opponent=$2 where code=$1 and opponent is null and creator<>$2 and expires>now() returning code",
        [code, uid],
      );
      if (!duel.length) fail("Invitation indisponible ou déjà utilisée.");
    }
    return { ok: true, league: joined[0]?.code };
  } else if (action === "leave") {
    await sql(
      "delete from dartly.members where player=$2 and code=$1 and code not in(select code from dartly.leagues where creator=$2)",
      [code, uid],
    );
  } else if (action === "ghost") {
    if (!Number.isInteger(day) || !other) fail("Défi indisponible.");
    const [row] = await sql(
      `select m.game,p.nickname from dartly.matches m join dartly.players p on m.player=p.id
    where m.player=$1 and m.day=$2 and p.look->'prefs'->>'ghost'='true' and coalesce(p.look->'prefs'->>'feed','true')='true'
    and exists(select 1 from dartly.friends where accepted and ((sender=$1 and receiver=$3) or (sender=$3 and receiver=$1)))`,
      [other, day, uid],
    );
    if (!row) fail("Fantôme indisponible.", 403);
    return replay(row.game, row.nickname);
  } else if (action === "react") {
    if (
      !["👏", "🔥", "🎯"].includes(emoji) ||
      !Number.isInteger(day) ||
      !(await friend(sql, uid, other))
    )
      fail("Réaction impossible.");
    const reacted = await sql(
      `insert into dartly.reactions select $1,player,day,$4 from dartly.matches join dartly.players on id=player where player=$2 and day=$3
      and coalesce(look->'prefs'->>'feed','true')='true' on conflict(player,recipient,day) do update set emoji=excluded.emoji returning player`,
      [uid, other, day, emoji],
    );
    if (!reacted.length) fail("Défi indisponible.", 403);
  } else if (action === "list") {
    const leagues = await sql(
      "select l.*,coalesce((p.look->'prefs'->'crests'->>l.code)::int,0) as crest,(select count(*)::int from dartly.members x where x.code=l.code) as size from dartly.leagues l join dartly.members m using(code) join dartly.players p on p.id=l.creator where m.player=$1 order by title",
      [uid],
    );
    const duels = await sql(
      `select d.code,d.mode,d.expires,d.creator,d.opponent,a.nickname as host,b.nickname as guest,m.result as mine,n.result as theirs from dartly.duels d
  join dartly.players a on a.id=d.creator left join dartly.players b on b.id=d.opponent
  left join dartly.matches m on m.duel=d.code and m.player=$1
  left join dartly.matches n on n.duel=d.code and n.player<>$1
  where d.creator=$1 or d.opponent=$1 order by expires desc limit 60`,
      [uid],
    );
    const feed = await sql(
      `with moments as (
       select m.player as id,p.nickname as name,m.day,m.result,m.created_at,
         m.game->>'mode' as mode,(p.look->>'avatar')::int as avatar,p.look->'prefs'->>'ghost'='true' as ghost,
         rank() over (partition by m.player,m.game->>'mode' order by case when m.game->>'mode' in ('sprint','count') then -m.result else m.result end) as personal,
         count(*) over (partition by m.player,m.game->>'mode') as attempts
       from dartly.matches m join dartly.players p on m.player=p.id
       where m.day is not null and coalesce(p.look->'prefs'->>'feed','true')='true'
       and m.player in (select case when sender=$1 then receiver else sender end from dartly.friends where (sender=$1 or receiver=$1) and accepted)
      ) select id,name,a.day,result,mode,avatar,ghost, personal=1 and attempts>1 as record, r.emoji
      from moments a left join dartly.reactions r on r.player=$1 and r.recipient=a.id and r.day=a.day
      order by created_at desc limit 25`,
      [uid],
    );
    const reactions = await sql(
      `select nickname as name,emoji,day from dartly.reactions join dartly.players on id=player where recipient=$1
      and player in (select case when sender=$1 then receiver else sender end from dartly.friends where (sender=$1 or receiver=$1) and accepted)
      order by day desc limit 12`,
      [uid],
    );
    return { leagues, duels, feed, reactions };
  } else if (action === "table") {
    if (
      code &&
      !(
        await sql("select 1 from dartly.members where code=$1 and player=$2", [
          code,
          uid,
        ])
      ).length
    )
      fail("Ligue privée.", 403);
    const d = today(),
      date = new Date(d * DAY),
      monday = d - ((date.getUTCDay() + 6) % 7);
    const from =
      period === "month"
        ? d - date.getUTCDate() + 1
        : period === "last"
          ? monday - 7
          : monday;
    const to = period === "last" ? monday - 1 : d;
    const rows = await sql(
      `with ranked as (
    select player,day,rank() over (partition by day order by
      case when game->>'mode' in ('count','sprint') then -result else result end) as place
    from dartly.matches where day between $1 and $2 and ($3::text is null or player in(select player from dartly.members where code=$3))
  ) select id,nickname as name,count(*)::int as played,sum(case place when 1 then 5 when 2 then 3 when 3 then 2 else 1 end)::int as points
    from ranked join dartly.players on id=player group by id,nickname order by points desc,played desc,name limit 100`,
      [from, to, code || null],
    );
    return { rows, from, to };
  } else fail("Action inconnue.");
  return { ok: true };
}
