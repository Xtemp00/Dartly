import { randomBytes } from "node:crypto";
import { today, DAY } from "../src/game.js";
import { prizesFor } from "./weekend.mjs";
import { breakdown, awards } from "../src/progress.js";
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
  { action, other, title, code, mode, emoji, day, period, style, visible },
) {
  const uid = user.id;
  if (
    other != null &&
    (!Number.isInteger(other) || (other === uid && action !== "profile"))
  )
    fail("Joueur invalide.");
  if (
    code != null &&
    (typeof code !== "string" || !/^[a-f0-9]{16}$/.test(code))
  )
    fail("Code invalide.");
  if (action === "visibility") {
    if (typeof visible !== "boolean") fail("Choix invalide.");
    await sql("update dartly.players set public_stats=$1 where id=$2", [
      visible,
      uid,
    ]);
  } else if (action === "style" || action === "profile") {
    const id = action === "style" ? uid : other || uid;
    const [p] = await sql(
      "select nickname as name,look,public_stats from dartly.players where id=$1",
      [id],
    );
    if (!p) fail("Profil introuvable.");
    const enabled = id === uid || p.public_stats;
    if (!enabled) return { name: p.name, hidden: true };
    const rows = await sql("select game from dartly.matches where player=$1", [
      id,
    ]);
    const prizes = await prizesFor(sql, id);
    const { stats, unlocked, rank, level } = breakdown(
      rows.map((r) => r.game),
      prizes,
    );
    if (action === "profile")
      return { name: p.name, look: p.look, stats, unlocked, rank, level };
    const clean = {};
    const limits = {
      avatar: Array(awards.length + 1).fill(1),
      frame: [1, 2, 4],
      theme: [1, 1, 3, 6],
      party: [1, 2, 4],
      dart: prizes.length ? [1, 2, 4, 1] : [1, 2, 4],
    };
    for (const [k, min] of Object.entries(limits)) {
      const n = style?.[k] ?? 0;
      if (
        !Number.isInteger(n) ||
        !(level >= min[n]) ||
        (k === "avatar" && n && !unlocked[n - 1])
      )
        fail("Objet verrouillé.");
      clean[k] = n;
    }
    await sql("update dartly.players set look=$1::jsonb where id=$2", [
      JSON.stringify(clean),
      uid,
    ]);
  } else if (action === "duel") {
    if (!["501", "301", "count", "sprint", "701"].includes(mode))
      fail("Mode invalide.");
    if (other != null && !(await friend(sql, uid, other)))
      fail("Ajoute ce joueur à tes amis.");
    const key = gen();
    await sql(
      "insert into dartly.duels(code,mode,creator,opponent) values ($1,$2,$3,$4)",
      [key, mode, uid, other || null],
    );
    return { code: key };
  } else if (action === "create") {
    if (typeof title !== "string" || !title.trim() || title.length > 40)
      fail("Nom de ligue invalide.");
    const key = gen();
    await sql(
      `with created as (insert into dartly.leagues(code,title,creator) values ($1,$2,$3) returning code,creator)
  insert into dartly.members select code,creator from created`,
      [key, title.trim(), uid],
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
  } else if (action === "react") {
    if (
      !["👏", "🔥", "🎯"].includes(emoji) ||
      !Number.isInteger(day) ||
      !(await friend(sql, uid, other))
    )
      fail("Réaction impossible.");
    await sql(
      "insert into dartly.reactions select $1,player,day,$4 from dartly.matches where player=$2 and day=$3 on conflict(player,recipient,day) do update set emoji=excluded.emoji",
      [uid, other, day, emoji],
    );
  } else if (action === "list") {
    const leagues = await sql(
      "select l.* from dartly.leagues l join dartly.members m using(code) where m.player=$1 order by title",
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
      `select player as id,nickname as name,day,result from dartly.matches join dartly.players on player=id where day is not null and player in (select case when sender=$1 then receiver else sender end from dartly.friends where (sender=$1 or receiver=$1) and accepted) order by created_at desc limit 15`,
      [uid],
    );
    const reactions = await sql(
      "select nickname as name,emoji,day from dartly.reactions join dartly.players on id=player where recipient=$1 order by day desc limit 12",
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
