import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readdirSync, readFileSync } from "node:fs";
import { screen, watch } from "../api/tv.mjs";
import { parseVoice } from "../src/voice.js";
import { decode } from "../src/darts.js";
import { analyze } from "../src/coach.js";
const board = {
  mode: "501",
  active: 0,
  done: false,
  players: [{ name: "Ada", score: 501, darts: 0, rounds: 0, email: "private" }],
  shots: [],
  extra: "private",
};
test("TV code is single-use, cannot write from viewer and expires after 3 min. Screen ends in 2 hours", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  for (const n of readdirSync("netlify/database/migrations").sort())
    await db.exec(readFileSync("netlify/database/migrations/" + n, "utf8"));
  const sql = async (q, args) => (await db.query(q, args)).rows;
  await sql(
    "insert into dartly.players(nickname,salt,password_hash) values ('Ada','s','h'),('Bea','s','h')",
  );
  const create = () => screen(sql, 1, { action: "open", frame: board }, 0);
  const old = await create();
  await assert.rejects(
    watch(sql, { action: "join", code: old.code }, 180001),
    /indisponible/,
  );
  const room = await create();
  const join = () => watch(sql, { action: "join", code: room.code }, 1);
  const viewer = await join();
  await assert.rejects(join(), /indisponible/);
  assert(!JSON.stringify(viewer).includes("private"));
  const view = (now) => watch(sql, { action: "view", ...viewer }, now);
  const frame = { ...board, shots: ["S20", "D16"] };
  const record = { sequence: 3, action: "show", session: room.session, frame };
  await assert.rejects(screen(sql, 2, record, 3));
  await assert.rejects(
    screen(sql, 1, { ...record, session: viewer.viewer }, 3),
  );
  const status = await screen(sql, 1, record, 3);
  assert.equal(status.watching, true);
  await assert.rejects(screen(sql, 1, { ...record, sequence: 2 }, 4));
  assert.deepEqual((await view(5000)).frame.shots, frame.shots);
  await assert.rejects(view(7200000));
  await screen(sql, 1, { action: "off", session: room.session }, 10000);
  await assert.rejects(view(10001));
  const [who] = await sql("select look from dartly.players where id=1");
  assert.equal(who.look.prefs.tv, undefined);
});
test("French dictation refuses ambiguous or impossible scores. Reported zones never simulate dispersion", () => {
  for (const [text, expected] of [
    ["triple vingt", 60],
    ["Double 16", 32],
    ["raté", 0],
    ["bull", 50],
    ["vingt-cinq", 25],
    ["dix-sept", 17],
  ])
    assert.equal(decode(parseVoice(text)).value, expected);
  assert.equal(parseVoice("peut-être triple vingt"), null);
  assert.equal(parseVoice("triple 25"), null);
  assert.equal(parseVoice("cent quatre-vingts points", true), 180);
  assert.equal(parseVoice("179", true), null);
  assert.equal(parseVoice("cent soixante et onze", true), 171);
  const shots = Array(3).fill(parseVoice("triple vingt"));
  const g = {
    mode: "focus",
    names: ["Ada"],
    drill: { rounds: 3, n: 20, k: 3, seconds: 0 },
    turns: Array(3).fill({ value: 180, shots, declared: 7 }),
  };
  const stats = analyze([g]);
  assert.equal(stats.hits.length, 0);
  assert.equal(stats.precision, 100);
  assert.equal(stats.aimed[0].spread, null);
});
