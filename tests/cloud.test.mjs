import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { handle } from "../api/handler.mjs";
import { saturday } from "../src/weekend.js";
import { today, daily, modes } from "../src/game.js";
import { epoch } from "../api/scores.mjs";

test("Cloud accounts, cookies, score validation, private history and friends", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    await readFile(
      "netlify/database/migrations/20261220105000_dartly.sql",
      "utf8",
    ),
  );
  await db.exec(
    await readFile(
      "netlify/database/migrations/20261220120000_club.sql",
      "utf8",
    ),
  );
  await db.exec(
    await readFile(
      "netlify/database/migrations/20261220123000_mobile.sql",
      "utf8",
    ),
  );
  await db.exec(
    await readFile(
      "netlify/database/migrations/20261220153000_weekend.sql",
      "utf8",
    ),
  );
  const sql = async (q, p) => (await db.query(q, p)).rows;
  function client(sendCode) {
    let cookie = "";
    return async (route, body, status = 200) => {
      const request = new Request("https://localhost/api/" + route, {
        headers: {
          cookie,
          "Content-Type": "application/json",
          "X-Dartly": "1",
        },
        method: body ? "POST" : "GET",
        body: JSON.stringify(body),
      });
      const r = await handle(request, { sql, ip: "127.0.0.1", sendCode });
      const result = await r.json();
      assert.equal(r.status, status, route + " " + JSON.stringify(result));
      if (r.headers.has("set-cookie")) {
        const value = r.headers.get("set-cookie");
        assert.match(value, /HttpOnly; Secure; SameSite=Lax/);
        cookie = value.split(";")[0];
      }
      return result;
    };
  }
  const a = client(),
    b = client(),
    guest = client();
  assert.equal((await a("state")).usernameAuth, true);
  const credentials = { name: "TestA", password: "Fictional-123" };
  await a("auth/signup", credentials);
  await b("auth/signup", { ...credentials, name: "TestB" });
  await guest("auth/signup", { ...credentials, name: "testa" }, 400);
  await guest("auth/login", { ...credentials, password: "not-correct" }, 401);
  const A = (await a("state")).user,
    B = (await b("state")).user;
  assert.notEqual(A.id, B.id);
  const day = today(),
    mode = daily(day, epoch),
    m = modes[mode];
  const scores = m.rounds
    ? Array(m.rounds).fill(60)
    : { 501: [180, 180, 141], 301: [180, 121], 701: [180, 180, 180, 161] }[
        m.start
      ];
  const game = {
    owner: A.id,
    id: "123456789",
    names: [A.name],
    mode,
    day,
    turns: scores.map((value) => ({ value, darts: 3 })),
  };
  await guest("game", game, 401);
  await b("game", game, 409);
  if (m.fullBull) {
    await a("game", { ...game, mode: m.classic }, 400);
    await a("game", { ...game, mode: m.classic + "-alt-full" }, 400);
  }
  await a("game", { ...game, turns: [{ value: 190 }] }, 400);
  await a("game", game);
  await a("game", game);
  await a("game", { ...game, id: "223456789" }, 409);
  assert.equal((await b("state")).games.length, 0);
  const race = "weekend/" + saturday(day);
  assert.equal((await guest(race)).count, 0);
  await guest(race + "?friends=1", undefined, 401);
  assert.equal((await a(race + "?friends=1")).count, 0);
  await a("weekend/" + (saturday(day) + 7), undefined, 400);
  const route = "ranking/" + day;
  assert.equal((await guest(route)).rows[0].name, A.name);
  assert.equal((await b(route + "?friends=1")).count, 0);
  await a("friends", { owner: A.id, action: "add", name: B.name });
  await b("friends", { owner: B.id, action: "accept", name: A.name });
  assert.equal((await b(route + "?friends=1")).count, 1);
  const clubCall = (f, owner, action, data = {}, status = 200) =>
    f("club", { owner, action, ...data }, status);
  await clubCall(a, A.id, "create", { title: "Friday", crest: 8 }, 400);
  const { code } = await clubCall(a, A.id, "create", {
    title: "Friday",
    crest: 5,
  });
  await clubCall(b, B.id, "table", { code }, 403);
  assert.equal((await clubCall(b, B.id, "join", { code })).league, code);
  assert.equal((await clubCall(b, B.id, "table", { code })).rows[0].points, 5);
  await clubCall(b, B.id, "react", { other: A.id, day, emoji: "🔥" });
  assert.equal((await clubCall(a, A.id, "list")).reactions.length, 1);
  assert((await clubCall(b, B.id, "profile", { other: A.id })).hidden);
  const targetDay = saturday(day + 5);
  await clubCall(a, A.id, "predict", { other: B.id, day: targetDay - 7 }, 400);
  if (day <= targetDay && day >= targetDay - 5) {
    await clubCall(a, A.id, "predict", { other: B.id, day: targetDay });
    assert.equal((await a("state")).user.prefs.picks[targetDay], B.id);
  }
  const pref = (setting, visible, status) =>
    clubCall(a, A.id, "preference", { setting, visible }, status);
  assert.equal((await clubCall(b, B.id, "list")).leagues[0].crest, 5);
  assert.equal((await clubCall(b, B.id, "list")).feed[0].emoji, "🔥");
  const ghost = (status) =>
    clubCall(b, B.id, "ghost", { other: A.id, day }, status);
  await ghost(403);
  await pref("ghost", true);
  assert.equal((await clubCall(b, B.id, "list")).feed[0].ghost, true);
  const replay = await ghost(200);
  assert.deepEqual(Object.keys(replay).sort(), [
    "mode",
    "name",
    "result",
    "scores",
  ]);
  assert.equal(replay.scores.length, scores.length);
  assert.equal(replay.scores.at(-1), m.rounds ? m.rounds * 60 : 0);
  await pref("feed", false);
  await ghost(403);
  assert.equal((await clubCall(b, B.id, "list")).feed.length, 0);
  await clubCall(b, B.id, "react", { other: A.id, day, emoji: "👏" }, 403);
  await pref("seen", true, 400);
  await pref("online", true);
  await clubCall(a, A.id, "presence");
  assert.equal((await b("state")).links[0].online, true);
  await clubCall(a, A.id, "style", {
    style: { prefs: { feed: true }, vault: {} },
  });
  const me = (await a("state")).user;
  assert.equal(me.prefs.feed, false);
  assert.equal(me.prefs.crests, undefined);
  assert.equal(me.look.prefs, undefined);
  assert.equal((await clubCall(a, A.id, "list")).leagues[0].crest, 5);
  await pref("friends", true);
  const friendProfile = await clubCall(b, B.id, "profile", { other: A.id });
  assert.equal(friendProfile.stats.total, 1);
  assert.equal(friendProfile.look.prefs, undefined);
  assert.equal(friendProfile.look.vault, undefined);
  await pref("online", false);
  assert.equal((await b("state")).links[0].online, false);
  await clubCall(a, A.id, "visibility", { visible: true });
  assert.equal(
    (await clubCall(b, B.id, "profile", { other: A.id })).stats.total,
    1,
  );
  const duelMode = m.classic || mode;
  const duel = (
    await clubCall(a, A.id, "duel", { mode: duelMode, other: B.id })
  ).code;
  await b("game", {
    ...game,
    mode: duelMode,
    owner: B.id,
    id: "987654321",
    day: null,
    duel,
  });
  assert.equal(
    (await clubCall(a, A.id, "list")).duels[0].theirs,
    (await guest(route)).rows[0].result,
  );
  const rename = {
    action: "rename",
    owner: A.id,
    name: "Archer_42",
    password: credentials.password,
  };
  await guest("security", rename, 401);
  await b("security", rename, 409);
  await a("security", { ...rename, password: "wrong-pass" }, 400);
  await a("security", { ...rename, name: "a b" }, 400);
  await a("security", { ...rename, name: "testb" }, 409);
  assert.equal((await a("state")).user.name, A.name);
  await b("security", { ...rename, owner: B.id, name: "testb" });
  assert.equal((await b("state")).user.name, "testb");
  const history = (await a("state")).games;
  const renamed = await a("security", { ...rename, name: " Archer_42 " });
  assert.equal(renamed.name, rename.name);
  const updated = await a("state");
  assert.equal(updated.user.id, A.id);
  assert.equal(updated.user.name, rename.name);
  assert.deepEqual(updated.games, history);
  assert.equal((await b("state")).links[0].name, rename.name);
  assert.equal((await b(route + "?friends=1")).rows[0].name, rename.name);
  assert.equal((await guest(route)).rows[0].name, rename.name);
  assert.equal(
    (await clubCall(b, B.id, "profile", { other: A.id })).name,
    rename.name,
  );
  await clubCall(a, A.id, "visibility", { visible: false });
  await pref("feed", true);
  await a("friends", { owner: A.id, action: "remove", name: B.name });
  assert((await clubCall(b, B.id, "profile", { other: A.id })).hidden);
  assert.equal((await clubCall(a, A.id, "list")).reactions.length, 0);
  assert.equal((await b("state")).links.length, 0);
  await ghost(403);
  await a("logout", {});
  assert.equal((await a("state")).user, null);
  await a("auth/login", credentials, 401);
  credentials.name = rename.name;
  await a("auth/login", credentials);
  assert.equal((await a("state")).games.length, 1);
  let pin;
  const c = client(async (_, code) => {
    pin = code;
  });
  const email = "test@example.com";
  const { ticket, previewCode } = await c("auth/signup", {
    ...credentials,
    name: "TestC",
    email,
  });
  assert.equal(previewCode, undefined);
  await c(
    "auth/verify",
    { email, ticket, code: pin === "000000" ? "000001" : "000000" },
    400,
  );
  await c("auth/verify", { email, ticket, code: pin });
  await c("auth/verify", { email, ticket, code: pin }, 400);
  assert.equal((await c("state")).user.name, "TestC");
  const C = (await c("state")).user;
  const second = client();
  await second("auth/login", { email, password: credentials.password });
  const reset = {
    owner: C.id,
    password: credentials.password,
    action: "password",
    next: "Fictional-5678",
  };
  const old = await c("security", { ...reset, action: "backup" });
  await c("security", { ...reset, next: "short" }, 400);
  await c("security", { ...reset, password: "badpassword" }, 400);
  await c("security", reset);
  assert.equal((await c("state")).user.id, C.id);
  assert.equal((await second("state")).user, null);
  await second(
    "auth/recover",
    { name: C.name, password: credentials.password, backup: old.backup },
    400,
  );
  await second("auth/login", { email, password: credentials.password }, 401);
  await second("auth/login", { email, password: reset.next });
  const match = await clubCall(c, C.id, "duel", { mode: "301" });
  await clubCall(b, B.id, "join", { code: match.code });
  for (const [f, owner, turns] of [
    [c, C.id, [180, 121]],
    [b, B.id, [1, 180, 120]],
  ]) {
    await f("game", {
      ...game,
      owner,
      duel: match.code,
      mode: "301",
      day: null,
      id: "headtohead",
      turns: turns.map((value) => ({ value, darts: 3 })),
    });
  }
  const both = await clubCall(b, B.id, "profile", { other: C.id });
  assert.equal(both.hidden, true);
  assert.equal(both.versus.loss, 1);
  assert.equal(
    (await clubCall(c, C.id, "profile", { other: B.id })).versus.win,
    1,
  );
  assert.equal(
    (await clubCall(a, A.id, "profile", { other: B.id })).versus,
    null,
  );
  await clubCall(b, B.id, "duel", { mode: "301", other: C.id }, 400);
  const { key } = await a("mobile", { owner: A.id, action: "key" });
  assert.equal(key.length, 87);
  await a("mobile", {
    owner: A.id,
    action: "subscribe",
    hour: 9,
    subscription: {
      endpoint: "https://fcm.googleapis.com/fcm/send/test",
      keys: { auth: "a".repeat(22), p256dh: "a".repeat(87) },
    },
  });
  const { notify } = await import("../api/mobile.mjs");
  let sent = 0;
  const parisMorning = new Date(day * 86400000 + 8 * 3600000);
  if (
    new Date(parisMorning).toLocaleString("sv-SE", {
      timeZone: "Europe/Paris",
      hour: "2-digit",
    }) === "10"
  )
    parisMorning.setUTCHours(7);
  await notify(sql, parisMorning, async () => sent++);
  assert.equal(sent, 0);
  for (let i = 0; i < 2; i++)
    await notify(
      sql,
      new Date(day === 20821 ? "2027-01-04T08:00:00Z" : "2027-01-03T08:00:00Z"),
      async () => sent++,
    );
  assert.equal(sent, 1);
  await sql(
    "update dartly.reminders set subscription=subscription || '{\"race\":true}'::jsonb",
  );
  const messages = [];
  for (let n = 0; n < 2; n++)
    await notify(sql, new Date("2027-01-09T08:00:00Z"), async (_, msg) =>
      messages.push(msg),
    );
  assert.equal(messages.length, 1);
  assert.match(messages[0], /course du week-end/);
  const fullBull = {
    ...game,
    id: "full-bull-outer",
    mode: "301-alt-full",
    day: null,
    turns: [
      { value: 180 },
      { value: 71 },
      { value: 50, darts: 1, shots: [[0, -17]] },
    ],
  };
  await a("game", { ...fullBull, day }, 400);
  await a("game", { ...fullBull, mode: "301-alt" }, 400);
  await a("game", fullBull);
  const savedBull = (await a("state")).games.find((g) => g.id === fullBull.id);
  assert.equal(savedBull.mode, fullBull.mode);
  assert.deepEqual(savedBull.turns, fullBull.turns);
  const { backup } = await a("security", {
    owner: A.id,
    action: "backup",
    password: credentials.password,
  });
  await guest("auth/recover", {
    name: credentials.name,
    password: "changed-password",
    backup,
  });
  assert.equal((await a("state")).user, null);
  await a(
    "auth/recover",
    { name: credentials.name, password: "changed-again", backup },
    400,
  );
  await guest("security", {
    owner: A.id,
    action: "delete",
    password: "changed-password",
    confirm: credentials.name,
  });
  assert.equal((await guest("state")).user, null);
});
