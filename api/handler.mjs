import { screen, watch } from "./tv.mjs";
import { finalize } from "./seasons.mjs";
import { shop } from "./shop.mjs";
import { nickname, nameError, newNickname } from "../src/nickname.js";
import { weekendTable, settle } from "./weekend.mjs";
import { mobile } from "./mobile.mjs";
import { club } from "./club.mjs";
import {
  randomBytes,
  randomInt,
  createHash,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import {
  fail,
  loadState,
  leaderboard,
  friendAction,
  saveGame,
} from "./scores.mjs";
const token = () => randomBytes(32).toString("hex");
const digest = (value) => createHash("sha256").update(value).digest("hex");
const derive = (secret, salt) =>
  promisify(scrypt)(secret, salt, 64, { N: 32768, maxmem: 64 * 1024 * 1024 });
const cookie = (key = "", lifetime = 0) =>
  "__Host-dartly=" +
  key +
  "; Path=/; Max-Age=" +
  lifetime +
  "; HttpOnly; Secure; SameSite=Lax";

async function limit(sql, key, max) {
  const [counter] = await sql(
    `insert into dartly.attempts as a (key_hash) values ($1)
 on conflict (key_hash) do update set
 attempts=case when a.expires<now() then 1 else a.attempts+1 end,
 expires=case when a.expires<now() then now()+interval '10 minutes' else a.expires end
 returning attempts`,
    [digest(key)],
  );
  if (counter.attempts > max)
    fail("Trop de tentatives. Réessaie dans 10 minutes.", 429);
  if (randomInt(32) === 0) {
    await sql("delete from dartly.attempts where expires<now()");
    await sql("delete from dartly.codes where expires<now()");
    await sql("delete from dartly.sessions where expires<now()");
  }
}
async function authenticate({ sql, body, action, ip, sendCode }) {
  await limit(sql, "ip:" + ip, 60);
  const { password, code, ticket } = body;
  const name = String(body.name || "").trim();
  const email = String(body.email || "")
    .trim()
    .toLowerCase();
  if (action === "verify") {
    if (
      !sendCode ||
      typeof ticket !== "string" ||
      !/^[a-f0-9]{64}$/.test(ticket) ||
      typeof code !== "string" ||
      !/^\d{6}$/.test(code)
    )
      fail("Code invalide.");
    const [pending] = await sql(
      `update dartly.codes set attempts=attempts+1 where ticket=$1 and email=$2 and expires>now() and attempts<5 returning code_hash`,
      [digest(ticket), email],
    );
    if (!pending || pending.code_hash !== digest(ticket + code))
      fail("Code incorrect ou expiré.");
    const [account] = await sql(
      `with valid as (delete from dartly.codes where ticket=$1 and expires>now() returning *)
   insert into dartly.players(email,nickname,salt,password_hash) select email,nickname,salt,password_hash from valid on conflict do nothing returning id`,
      [digest(ticket)],
    );
    if (!account) fail("Pseudo ou adresse déjà utilisé.");
    return account.id;
  }
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  )
    fail("Utilise un mot de passe de 8 à 128 caractères.");
  if (action === "recover") {
    if (typeof body.backup !== "string" || body.backup.length !== 32)
      fail("Code de secours incorrect.");
    await limit(sql, "recovery:" + name.toLowerCase(), 5);
    const salt = token(),
      hash = (await derive(password, salt)).toString("hex");
    const [account] = await sql(
      "with changed as (update dartly.players set salt=$1,password_hash=$2,recovery_hash=null,look=look #- '{prefs,tv}' where lower(nickname)=lower($3) and recovery_hash=$4 returning id), revoked as (delete from dartly.sessions where player in(select id from changed)) select id from changed",
      [salt, hash, name, digest(body.backup)],
    );
    if (!account) fail("Pseudo ou code de secours incorrect.");
    return account.id;
  }
  if (action === "login") {
    const identity = email || name.toLowerCase();
    if (!identity || identity.length > 254) fail("Identifiant manquant.");
    await limit(sql, "login:" + identity, 15);
    const [user] = await sql(
      "select id,salt,password_hash from dartly.players where email=$1 or lower(nickname)=$1",
      [identity],
    );
    const derived = await derive(password, user?.salt || token());
    if (
      !user ||
      !timingSafeEqual(derived, Buffer.from(user.password_hash, "hex"))
    )
      fail("Identifiant ou mot de passe incorrect.", 401);
    return user.id;
  }
  if (action !== "signup") fail("Action inconnue.");
  if (!nickname.test(name)) fail(nameError);
  await limit(sql, "signup:" + ip, 10);
  const salt = token(),
    hash = (await derive(password, salt)).toString("hex");
  if (!sendCode) {
    const [account] = await sql(
      "insert into dartly.players(nickname,salt,password_hash) values ($1,$2,$3) on conflict do nothing returning id",
      [name, salt, hash],
    );
    if (!account) fail("Ce pseudo est déjà utilisé.");
    return account.id;
  }
  if (
    !/^[^\s<>,;@]+@[^\s<>,;@]+\.[^\s<>,;@]+$/.test(email) ||
    email.length > 254
  )
    fail("Adresse e-mail invalide.");
  await limit(sql, "verify:" + email, 4);
  const pin = String(randomInt(100000, 1000000)),
    id = token();
  await sql(
    "insert into dartly.codes(ticket,email,nickname,salt,password_hash,code_hash) values ($1,$2,$3,$4,$5,$6)",
    [digest(id), email, name, salt, hash, digest(id + pin)],
  );
  await sendCode(email, pin);
  return { ticket: id };
}
export async function handle(request, { sql, ip, sendCode }) {
  const url = new URL(request.url);
  const route = url.pathname.replace(/^\/api\//, "");
  const json = (data, status = 200, session) =>
    Response.json(data, {
      status,
      headers: {
        "Cache-Control": "private, no-store",
        ...(session ? { "Set-Cookie": session } : {}),
      },
    });
  try {
    const auth = request.headers
      .get("cookie")
      ?.match(/(?:^|; *)__Host-dartly=([a-f0-9]{64})/)?.[1];
    const session = auth ? digest(auth) : null;
    let body = {};
    if (request.method !== "GET") {
      if (
        request.method !== "POST" ||
        request.headers.get("X-Dartly") !== "1" ||
        !request.headers.get("Content-Type")?.startsWith("application/json")
      )
        fail("Requête refusée.", 403);
      const raw = await request.text();
      if (raw.length > 81920) fail("Requête trop volumineuse.", 413);
      try {
        body = JSON.parse(raw);
      } catch {
        fail("Requête invalide.");
      }
      if (!body || typeof body !== "object" || Array.isArray(body))
        fail("Requête invalide.");
      if (route === "tv/watch") {
        if (body.action !== "view") await limit(sql, "tv:" + ip, 12);
        return json(await watch(sql, body));
      }
      if (route === "logout") {
        if (session)
          await sql("delete from dartly.sessions where token_hash=$1", [
            session,
          ]);
        return json({ ok: true }, 200, cookie());
      }
      if (route.startsWith("auth/")) {
        const result = await authenticate({
          sql,
          action: route.slice(5),
          ip,
          sendCode,
          body,
        });
        if (typeof result !== "number") return json(result);
        const key = token();
        await sql(
          "insert into dartly.sessions(token_hash,player) values ($1,$2)",
          [digest(key), result],
        );
        if (session)
          await sql("delete from dartly.sessions where token_hash=$1", [
            session,
          ]);
        return json({ ok: true }, 200, cookie(key, 2592000));
      }
    }
    const user = session
      ? (
          await sql(
            "select id,nickname as name,look-'vault'-'prefs' as look,(look->'prefs')-'crests'-'archive'-'tv' as prefs,public_stats from dartly.sessions join dartly.players on player=id where token_hash=$1 and expires>now()",
            [session],
          )
        )[0] || null
      : null;
    if (request.method === "GET") {
      if (/^weekend\/\d+$/.test(route))
        return json(
          await weekendTable(
            sql,
            user,
            Number(route.slice(8)),
            url.searchParams.get("friends") === "1",
          ),
        );
      if (route === "state")
        return json(await loadState(sql, user, !!sendCode));
      if (/^ranking\/\d+$/.test(route))
        return json(
          await leaderboard(
            sql,
            user,
            Number(route.slice(8)),
            url.searchParams.get("friends") === "1",
          ),
        );
    } else {
      if (!user) fail("Connecte-toi pour continuer.", 401);
      if (body.owner !== user.id)
        fail("Session modifiée. Actualise la page.", 409);
      if (route === "tv") {
        if (body.action === "open") await limit(sql, "display:" + user.id, 30);
        return json(await screen(sql, user.id, body));
      }
      if (route === "mobile") {
        await limit(sql, "mobile:" + user.id, 30);
        return json(await mobile(sql, user, body));
      }
      if (route === "security") {
        await limit(sql, "security:" + user.id, 6);
        const [row] = await sql(
          "select salt,password_hash from dartly.players where id=$1",
          [user.id],
        );
        if (
          typeof body.password !== "string" ||
          body.password.length > 128 ||
          !timingSafeEqual(
            await derive(body.password, row.salt),
            Buffer.from(row.password_hash, "hex"),
          )
        )
          fail("Mot de passe incorrect.");
        if (body.action === "password") {
          const next = body.next;
          if (
            typeof next !== "string" ||
            next.length < 8 ||
            next.length > 128 ||
            next === body.password
          )
            fail("Choisis un nouveau mot de passe de 8 à 128 caractères.");
          const salt = token(),
            hash = (await derive(next, salt)).toString("hex");
          const key = token();
          // Rotate the current cookie and revoke all sessions and the old recovery key atomically.
          const [changed] = await sql(
            `with changed as (
            update dartly.players set salt=$1,password_hash=$2,recovery_hash=null,look=look #- '{prefs,tv}'
            where id=$3 and password_hash=$4 returning id
          ), revoked as (delete from dartly.sessions where player in(select id from changed))
          insert into dartly.sessions(token_hash,player) select $5,id from changed returning player`,
            [salt, hash, user.id, row.password_hash, digest(key)],
          );
          if (!changed) fail("Session modifiée. Actualise la page.", 409);
          return json({ ok: true }, 200, cookie(key, 2592000));
        }
        if (body.action === "rename") {
          const name = newNickname(body.name);
          if (!name) fail(nameError);
          try {
            const [updated] = await sql(
              "update dartly.players set nickname=$1 where id=$2 and password_hash=$3 returning nickname as name",
              [name, user.id, row.password_hash],
            );
            if (!updated) fail("Session modifiée. Actualise la page.", 409);
            return json(updated);
          } catch (error) {
            // The unique index on lower(nickname) also handles concurrent edits.
            if (error.code === "23505")
              fail("Ce pseudo est déjà utilisé.", 409);
            throw error;
          }
        }
        if (body.action === "backup") {
          const backup = randomBytes(16).toString("hex");
          await sql("update dartly.players set recovery_hash=$1 where id=$2", [
            digest(backup),
            user.id,
          ]);
          return json({ backup });
        }
        if (body.action === "delete" && body.confirm === user.name) {
          await settle(sql);
          await finalize(sql);
          await sql("delete from dartly.players where id=$1", [user.id]);
          return json({ ok: true }, 200, cookie());
        }
        fail("Confirmation incorrecte.");
      }
      if (route === "shop") {
        await limit(sql, "shop:" + user.id, 120);
        return json(await shop(sql, user.id, body));
      }
      if (route === "club") {
        await limit(sql, "club:" + user.id, 180);
        return json(await club(sql, user, body));
      }
      if (route === "friends") {
        await limit(sql, "friends:" + user.id, 60);
        return json(await friendAction(sql, user.id, body));
      }
      if (route === "game") {
        await limit(sql, "games:" + user.id, 120);
        return json(await saveGame(sql, user, body));
      }
    }
    fail("Introuvable.", 404);
  } catch (e) {
    if (!e.http) console.error("Dartly API", e.name, e.code);
    return json(
      {
        error: e.http
          ? e.message
          : "Service indisponible. Réessaie dans un instant.",
      },
      e.http || 500,
    );
  }
}
