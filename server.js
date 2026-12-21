import { exchange } from "./api/shop.mjs";
import { nickname, nameError, newNickname } from "./src/nickname.js";
import { checkEntry } from "./src/weekend.js";
import { cupSQL, weekendTable } from "./api/weekend.mjs";
import express from "express";
import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  randomInt,
  createHash,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { mkdirSync } from "node:fs";
import nodemailer from "nodemailer";
import { today, daily, modes, play } from "./src/game.js";
const env = process.env,
  preview = process.argv.includes("--preview") && env.NODE_ENV !== "production";
const folder = env.DATA_DIR || "data";
mkdirSync(folder, { recursive: true });
const db = new DatabaseSync(
  folder + (preview ? "/demo.sqlite" : "/dartly.sqlite"),
);
db.exec(`
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS config(id INTEGER PRIMARY KEY,epoch INTEGER);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT UNIQUE COLLATE NOCASE,salt TEXT,hash TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,uid INTEGER,expires INTEGER);
CREATE TABLE IF NOT EXISTS matches(uid INTEGER,id TEXT,day INTEGER,mode TEXT,result INTEGER,game TEXT,created INTEGER, PRIMARY KEY(uid,id),UNIQUE(uid,day));
CREATE INDEX IF NOT EXISTS by_day ON matches(day,result);
CREATE TABLE IF NOT EXISTS links(sender INTEGER,receiver INTEGER,accepted INTEGER,PRIMARY KEY(sender,receiver));
`);
const query = (sql) => db.prepare(sql);
if (
  !query("pragma table_info(matches)")
    .all()
    .some((col) => col.name === "weekend")
)
  db.exec("alter table matches add column weekend integer");
db.exec(`create index if not exists by_weekend on matches(weekend,uid,result desc) where weekend is not null;
create table if not exists weekend_results(weekend integer,viewer integer,player integer,result integer,place integer,participants integer, primary key(weekend,viewer,player));`);
if (!query("SELECT 1 FROM sqlite_schema WHERE name='wardrobe'").get()) {
  if (query("SELECT 1 FROM users LIMIT 1").get())
    query("VACUUM INTO ?").run(
      folder + "/before-shop-" + Date.now() + ".sqlite",
    );
  db.exec("CREATE TABLE wardrobe(uid INTEGER PRIMARY KEY, look TEXT NOT NULL)");
}
const readLook = (uid) =>
  JSON.parse(
    query("SELECT look FROM wardrobe WHERE uid=?").get(uid)?.look || "{}",
  );
const cup = cupSQL(true);
const cupQuery = (sql, params) =>
  query(sql).all(Object.fromEntries(params.map((v, i) => ["$" + (i + 1), v])));
const settleCup = () => cupQuery(cup.settle, [today() - 1]);
query("INSERT OR IGNORE INTO config VALUES(1,?)").run(today());
const { epoch } = query("SELECT epoch FROM config").get();
const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  res.set(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'",
  );
  next();
});
const fail = (msg, status = 400) => {
  throw Object.assign(Error(msg), { http: status });
};
const random = () => randomBytes(32).toString("hex");
const digest = (s) => createHash("sha256").update(s).digest("hex");
const derive = (password, salt) =>
  promisify(scrypt)(password, salt, 64, { N: 32768, maxmem: 64 * 1024 * 1024 });
const mail =
  !preview && env.SMTP_URL && env.MAIL_FROM
    ? nodemailer.createTransport(env.SMTP_URL)
    : null;
const codes = new Map(),
  limits = new Map();
function limit(key, max) {
  const now = Date.now(),
    entry = limits.get(key);
  if (!entry || entry.until < now)
    limits.set(key, { n: 1, until: now + 600000 });
  else if (++entry.n > max)
    fail("Trop de tentatives. Réessaie dans 10 minutes.", 429);
}
setInterval(() => {
  for (const map of [codes, limits])
    for (const [k, v] of map) if (v.until < Date.now()) map.delete(k);
  query("DELETE FROM sessions WHERE expires<?").run(Date.now());
}, 600000).unref();
app.use("/api", express.json({ limit: "80kb" }), (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (
    req.method !== "GET" &&
    (!req.is("application/json") || req.get("X-Dartly") !== "1")
  )
    fail("Requête refusée", 403);
  req.token = digest(
    req.headers.cookie?.match(/(?:^|; *)dartly=([a-f0-9]{64})/)?.[1] || "",
  );
  req.user = query(
    "SELECT users.id,name FROM sessions JOIN users ON uid=users.id WHERE token=? AND expires>?",
  ).get(req.token, Date.now());
  next();
});
function open(req, res, uid) {
  const token = random(),
    maxAge = 30 * 86400000;
  query("DELETE FROM sessions WHERE token=?").run(req.token);
  query("INSERT INTO sessions VALUES(?,?,?)").run(
    digest(token),
    uid,
    Date.now() + maxAge,
  );
  res
    .cookie("dartly", token, {
      maxAge,
      httpOnly: true,
      sameSite: "lax",
      secure:
        env.NODE_ENV === "production" ||
        req.get("x-forwarded-proto") === "https",
    })
    .json({ ok: true });
}
app.post("/api/auth/:action", async (req, res) => {
  const { action } = req.params;
  const { password, name, code, ticket } = req.body;
  const email = String(req.body.email || "")
    .trim()
    .toLowerCase();
  if (
    !/^[^\s<>,;@]+@[^\s<>,;@]+\.[^\s<>,;@]+$/.test(email) ||
    email.length > 254
  )
    fail("Adresse e-mail invalide.");
  limit(req.ip, 100);
  limit("email:" + email, 20);
  if (action === "verify") {
    const v = codes.get(ticket);
    if (!v || v.email !== email || v.until < Date.now() || ++v.tries > 5)
      fail("Code expiré. Recommence ton inscription.");
    if (typeof code !== "string" || digest(code) !== v.code)
      fail("Code incorrect.");
    codes.delete(ticket);
    const result = query(
      "INSERT OR IGNORE INTO users(email,name,salt,hash) VALUES(?,?,?,?)",
    ).run(email, v.name, v.salt, v.hash);
    if (!result.changes) fail("Ce pseudo ou cette adresse est déjà utilisé.");
    return open(req, res, result.lastInsertRowid);
  }
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  )
    fail("Choisis un mot de passe de 8 à 128 caractères.");
  const user = query("SELECT * FROM users WHERE email=?").get(email);
  if (action === "login") {
    const key = await derive(password, user?.salt || random());
    if (!user || !timingSafeEqual(key, Buffer.from(user.hash, "hex")))
      fail("Adresse e-mail ou mot de passe incorrect.", 401);
    return open(req, res, user.id);
  }
  if (action !== "signup") fail("Action inconnue");
  if (!preview && !mail)
    fail("Envoi des e-mails non configuré. Tu peux jouer en invité.", 503);
  if (typeof name !== "string" || !nickname.test(name)) fail(nameError);
  if (user || query("SELECT id FROM users WHERE name=?").get(name))
    fail("Ce pseudo ou cette adresse est déjà utilisé.");
  limit("signup:" + email, 4);
  const pin = String(randomInt(100000, 1000000)),
    id = random(),
    salt = random(),
    hash = (await derive(password, salt)).toString("hex");
  if (mail)
    try {
      await mail.sendMail({
        from: env.MAIL_FROM,
        to: email,
        subject: "Ton code Dartly",
        text:
          "Ton code de confirmation Dartly est " +
          pin +
          ". Il expire dans 10 minutes.",
      });
    } catch {
      fail("Échec de l’envoi du code. Réessaie plus tard.", 503);
    }
  codes.set(id, {
    email,
    name,
    salt,
    hash,
    code: digest(pin),
    until: Date.now() + 600000,
    tries: 0,
  });
  res.json({ ticket: id, previewCode: preview ? pin : undefined });
});
app.post("/api/logout", (req, res) => {
  query("DELETE FROM sessions WHERE token=?").run(req.token);
  res.clearCookie("dartly").json({ ok: true });
});
function friends(id) {
  return query(
    "SELECT users.id,name,accepted,sender FROM links JOIN users ON users.id=CASE WHEN sender=? THEN receiver ELSE sender END WHERE sender=? OR receiver=?",
  ).all(id, id, id);
}
app.get("/api/state", (req, res) => {
  const user = req.user || null;
  if (user) settleCup();
  const games = user
    ? query("SELECT game FROM matches WHERE uid=? ORDER BY created DESC")
        .all(user.id)
        .map((r) => JSON.parse(r.game))
    : [];
  res.json({
    epoch,
    day: today(),
    preview,
    user,
    wardrobe: true,
    look: user
      ? (({ vault, ...style }) =>
          Object.keys(style).length ? style : undefined)(readLook(user.id))
      : undefined,
    games,
    prizes: user ? cupQuery(cup.prizes, [user.id]) : [],
    links: user ? friends(user.id) : [],
  });
});
app.get("/api/weekend/:weekend", async (req, res) => {
  res.json(
    await weekendTable(
      cupQuery,
      req.user,
      Number(req.params.weekend),
      req.query.friends === "1",
      today(),
      cup,
    ),
  );
});
app.get("/api/ranking/:day", (req, res) => {
  const day = Number(req.params.day);
  if (!Number.isInteger(day) || day < epoch - 2 || day > today())
    fail("Défi indisponible.");
  const friendsOnly = req.query.friends === "1";
  const filter = friendsOnly
    ? " AND (uid=? OR uid IN (SELECT CASE WHEN sender=? THEN receiver ELSE sender END FROM links WHERE (sender=? OR receiver=?) AND accepted=1))"
    : "";
  const order = modes[daily(day, epoch)].rounds ? "DESC" : "ASC";
  const uid = req.user?.id || 0;
  const rows = query(
    "SELECT users.id,name,result,RANK() OVER (ORDER BY result " +
      order +
      ") AS rank FROM matches JOIN users ON uid=users.id WHERE day=?" +
      filter +
      " ORDER BY rank,created",
  ).all(day, ...(friendsOnly ? Array(4).fill(uid) : []));
  const mine = rows.find((r) => r.id === uid);
  res.json({
    rows: rows
      .slice(0, 100)
      .concat(mine && rows.indexOf(mine) >= 100 ? [mine] : []),
    count: rows.length,
  });
});
app.use("/api", (req, res, next) => {
  if (!req.user) fail("Connecte-toi pour continuer.", 401);
  if (req.body?.owner !== req.user.id)
    fail("Session modifiée. Actualise la page.", 409);
  next();
});
app.post("/api/security", async (req, res) => {
  const { action, password } = req.body;
  if (action !== "rename") fail("Action inconnue.");
  const uid = req.user.id;
  limit("security:" + uid, 6);
  const row = query("SELECT salt,hash FROM users WHERE id=?").get(uid);
  if (
    typeof password !== "string" ||
    password.length > 128 ||
    !timingSafeEqual(
      await derive(password, row.salt),
      Buffer.from(row.hash, "hex"),
    )
  )
    fail("Mot de passe incorrect.");
  const name = newNickname(req.body.name);
  if (!name) fail(nameError);
  const result = query("UPDATE OR IGNORE users SET name=? WHERE id=?").run(
    name,
    uid,
  );
  if (!result.changes) fail("Ce pseudo est déjà utilisé.", 409);
  res.json({ name });
});
app.post("/api/shop", async (req, res) => {
  const uid = req.user.id;
  limit("shop:" + uid, 120);
  settleCup();
  const result = await exchange(
    () => ({
      games: query("SELECT game FROM matches WHERE uid=?")
        .all(uid)
        .map((r) => JSON.parse(r.game)),
      prizes: cupQuery(cup.prizes, [uid]),
      look: readLook(uid),
    }),
    (next, before) =>
      query(
        "INSERT INTO wardrobe(uid,look) VALUES(?,?) ON CONFLICT(uid) DO UPDATE SET look=excluded.look WHERE look=?",
      ).run(uid, next, before).changes > 0,
    req.body,
  );
  res.json(result);
});
app.post("/api/friends", (req, res) => {
  const uid = req.user.id,
    { name, action } = req.body;
  limit("friends:" + uid, 60);
  if (typeof name !== "string") fail("Pseudo manquant");
  const other = query("SELECT id FROM users WHERE name=?").get(name.trim())?.id;
  if (!other || other === uid)
    fail("Indique le pseudo exact d’un autre joueur.");
  settleCup();
  const link = friends(uid).find((f) => f.id === other);
  if (action === "remove" && link)
    query(
      "DELETE FROM links WHERE (sender=? AND receiver=?) OR (sender=? AND receiver=?)",
    ).run(uid, other, other, uid);
  else if (action === "accept" && link?.sender === other)
    query("UPDATE links SET accepted=1 WHERE sender=? AND receiver=?").run(
      other,
      uid,
    );
  else if (action === "add" && !link)
    query("INSERT INTO links VALUES(?,?,0)").run(uid, other);
  else fail("Cette demande existe déjà ou a été annulée.");
  res.json({ ok: true });
});
app.post("/api/game", (req, res) => {
  const uid = req.user.id,
    { mode, names, turns, id, day, weekend = null } = req.body;
  if (typeof id !== "string" || !/^[-a-z0-9]{8,50}$/.test(id))
    fail("Partie invalide");
  if (query("SELECT id FROM matches WHERE uid=? AND id=?").get(uid, id))
    return res.json({ ok: true });
  if (
    day !== null &&
    (!Number.isInteger(day) ||
      day > today() ||
      day < today() - 2 ||
      daily(day, epoch) !== mode)
  )
    fail("Ce défi a expiré. Enregistre-le en partie libre.");
  if (!checkEntry(req.body, today()))
    fail("Course terminée ou participation invalide.");
  const game = {
    id,
    day,
    mode,
    names,
    turns,
    weekend,
    drill: req.body.drill,
    created: Date.now(),
  };
  let state;
  try {
    state = play(game);
  } catch {
    fail("Scores invalides.");
  }
  if (!state.done || (day !== null && state.result === null))
    fail("Partie incomplète.");
  game.names[0] = req.user.name;
  const result = query(
    "INSERT OR IGNORE INTO matches VALUES(?,?,?,?,?,?,?,?)",
  ).run(
    uid,
    id,
    day,
    mode,
    state.result,
    JSON.stringify(game),
    game.created,
    weekend,
  );
  if (!result.changes)
    fail("Ce défi est déjà validé. Enregistre-le en partie libre.", 409);
  res.json({ ok: true });
});
app.use("/api", (req, res) => res.status(404).json({ error: "Introuvable" }));
app.use(express.static("dist"));
app.use((err, req, res, next) => {
  if (!err.http && !err.status) console.error(err.message);
  res.status(err.http || err.status || 500).json({
    error: err.http ? err.message : "Erreur de traitement. Réessaie.",
  });
});
app.listen(Number(env.PORT || 3000), "0.0.0.0", () =>
  console.log("Dartly prêt" + (preview ? " (démonstration)" : "")),
);
