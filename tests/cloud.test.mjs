import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { handle } from "../api/handler.mjs";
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
  await db.exec(await readFile("netlify/database/migrations/20261220120000_club.sql","utf8"))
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
        mode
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
  await a("game", { ...game, turns: [{ value: 190 }] }, 400);
  await a("game", game);
  await a("game", game);
  await a("game", { ...game, id: "223456789" }, 409);
  assert.equal((await b("state")).games.length, 0);
  const route = "ranking/" + day;
  assert.equal((await guest(route)).rows[0].name, A.name);
  assert.equal((await b(route + "?friends=1")).count, 0);
  await a("friends", { owner: A.id, action: "add", name: B.name });
  await b("friends", { owner: B.id, action: "accept", name: A.name });
  assert.equal((await b(route + "?friends=1")).count, 1);
  const clubCall=(f,owner,action,data={},status=200)=>f("club",{owner,action,...data},status)
  const {code}=await clubCall(a,A.id,'create',{title:'Friday'})
  await clubCall(b,B.id,'table',{code},403)
  await clubCall(b,B.id,'join',{code})
  assert.equal((await clubCall(b,B.id,'table',{code})).rows[0].points,5)
  await clubCall(b,B.id,'react',{other:A.id,day,emoji:'🔥'})
  assert.equal((await clubCall(a,A.id,'list')).reactions.length,1)
  assert((await clubCall(b,B.id,'profile',{other:A.id})).hidden)
  await clubCall(a,A.id,'visibility',{visible:true})
  assert.equal((await clubCall(b,B.id,'profile',{other:A.id})).stats.total,1)
  const duel=(await clubCall(a,A.id,'duel',{mode,other:B.id})).code
  await b('game',{...game,owner:B.id,id:'987654321',day:null,duel})
  assert.equal((await clubCall(a,A.id,'list')).duels[0].theirs,(await guest(route)).rows[0].result)
  await a("friends", { owner: A.id, action: "remove", name: B.name });
  assert.equal((await b("state")).links.length, 0);
  await a("logout", {});
  assert.equal((await a("state")).user, null);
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
  await c("auth/verify", { email, ticket, code: "000000" }, 400);
  await c("auth/verify", { email, ticket, code: pin });
  await c("auth/verify", { email, ticket, code: pin }, 400);
  assert.equal((await c("state")).user.name, "TestC");
});
