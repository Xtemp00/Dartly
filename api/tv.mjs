import { randomBytes, randomInt, createHash } from "node:crypto";
import { modes } from "../src/game.js";
const token = () => randomBytes(24).toString("base64url");
const hash = (v) => createHash("sha256").update(v).digest("hex");
const lost = () => {
  throw Object.assign(Error("Diffusion indisponible ou expirée."), {
    http: 404,
  });
};
const invalid = () => {
  throw Object.assign(Error("Affichage invalide."), { http: 400 });
};
const int = (n, max, min = 0) => Number.isInteger(n) && n >= min && n <= max;
export function cleanFrame(f) {
  if (
    !f ||
    typeof f.mode !== "string" ||
    !Object.hasOwn(modes, f.mode) ||
    !Array.isArray(f.players) ||
    !int(f.players.length, 3, 1) ||
    !int(f.active, f.players.length - 1)
  )
    invalid();
  const players = f.players.map((p) => {
    if (
      !p ||
      typeof p.name !== "string" ||
      p.name.length > 24 ||
      !int(p.score, 200000, -2000) ||
      !int(p.rounds, 1000) ||
      !int(p.darts, 3000)
    )
      invalid();
    return {
      name: p.name,
      score: p.score,
      rounds: p.rounds,
      darts: p.darts,
      won: p.won === true,
    };
  });
  if (
    !Array.isArray(f.shots) ||
    f.shots.length > 3 ||
    !f.shots.every((x) => typeof x === "string" && x.length <= 12)
  )
    invalid();
  return {
    mode: f.mode,
    players,
    shots: f.shots,
    done: f.done === true,
    active: f.active,
    last: int(f.last, 2000, -2000) ? f.last : null,
  };
}
// The TV gets a short-lived, read-only view. A single pairing consumes the code.
// Raw credentials never go into the database or the request URL.
export async function screen(sql, uid, body, now = Date.now()) {
  const { action, session, frame } = body;
  if (action === "open") {
    const code = String(randomInt(1000000000, 10000000000)),
      session = token();
    const tv = {
      pair: hash(code),
      owner: hash(session),
      ends: now + 2 * 3600000,
      until: now + 180000,
      frame: cleanFrame(frame),
      seq: 0,
    };
    await sql(
      "update dartly.players set look=jsonb_set(coalesce(look,'{}'),'{prefs}',coalesce(look->'prefs','{}') || jsonb_build_object('tv',$1::jsonb)) where id=$2",
      [JSON.stringify(tv), uid],
    );
    return { session, code: uid + "-" + code, until: tv.until };
  }
  if (typeof session !== "string" || !/^[-_a-zA-Z0-9]{32}$/.test(session))
    lost();
  if (action === "off") {
    await sql(
      "update dartly.players set look=look #- '{prefs,tv}' where id=$1 and look#>>'{prefs,tv,owner}'=$2",
      [uid, hash(session)],
    );
    return { ok: true };
  }
  if (action !== "show" || !int(body.sequence, Number.MAX_SAFE_INTEGER, 1))
    invalid();
  const patch = JSON.stringify({
    frame: cleanFrame(frame),
    seq: body.sequence,
  });
  const [entry] = await sql(
    `update dartly.players set look=jsonb_set(look,'{prefs,tv}',(look#>'{prefs,tv}')||$3::jsonb)
 where id=$1 and look#>>'{prefs,tv,owner}'=$2 and (look#>>'{prefs,tv,ends}')::bigint>$4
 and (look#>>'{prefs,tv,seq}')::bigint<$5 returning look#>>'{prefs,tv,viewer}' is not null as watching`,
    [uid, hash(session), patch, now, body.sequence],
  );
  if (!entry) lost();
  return entry;
}
export async function watch(
  sql,
  { action, code, viewer, host },
  now = Date.now(),
) {
  if (action === "join") {
    if (typeof code !== "string" || !/^[1-9]\d{0,9}-\d{10}$/.test(code)) lost();
    const [id, secret] = code.split("-");
    if (!int(+id, 2147483647, 1)) lost();
    const key = token();
    const [row] = await sql(
      `update dartly.players set look=jsonb_set(look,'{prefs,tv}',((look#>'{prefs,tv}')-'pair')||jsonb_build_object('viewer',$1::text))
   where id=$2 and look#>>'{prefs,tv,pair}'=$3 and (look#>>'{prefs,tv,until}')::bigint>$4
   returning look#>'{prefs,tv,frame}' as frame`,
      [hash(key), id, hash(secret), now],
    );
    if (!row) lost();
    return { host: +id, viewer: key, frame: row.frame };
  }
  if (
    action !== "view" ||
    !int(host, 2147483647, 1) ||
    typeof viewer !== "string" ||
    !/^[-_a-zA-Z0-9]{32}$/.test(viewer)
  )
    lost();
  const [row] = await sql(
    `select look#>'{prefs,tv,frame}' as frame from dartly.players where id=$1 and look#>>'{prefs,tv,viewer}'=$2 and (look#>>'{prefs,tv,ends}')::bigint>$3`,
    [host, hash(viewer), now],
  );
  if (!row) lost();
  return row;
}
