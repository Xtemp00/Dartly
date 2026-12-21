import { liveWeekend } from "../src/weekend.js";
import { generateVAPIDKeys, sendNotification } from "web-push";
import { today } from "../src/game.js";
import { fail } from "./scores.mjs";
export async function keypair(sql) {
  const [saved] = await sql(
    "select public_key,private_key from dartly.webkeys where id=1",
  );
  if (saved) return saved;
  const { publicKey, privateKey } = generateVAPIDKeys();
  const [pair] = await sql(
    "insert into dartly.webkeys values(1,$1,$2) on conflict(id) do update set id=1 returning public_key, private_key",
    [publicKey, privateKey],
  );
  return pair;
}
export async function mobile(
  sql,
  user,
  { action, subscription, hour, race = false },
) {
  if (action === "key") return { key: (await keypair(sql)).public_key };
  const endpoint = subscription?.endpoint;
  if (typeof endpoint !== "string" || endpoint.length > 1400)
    fail("Inscription invalide.");
  let url;
  try {
    url = new URL(endpoint);
  } catch {
    fail("Adresse de notification invalide.");
  }
  if (
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    !/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/.test(
      url.hostname,
    )
  )
    fail("Service de notifications non pris en charge.");
  if (action === "stop") {
    await sql("delete from dartly.reminders where endpoint=$1 and player=$2", [
      endpoint,
      user.id,
    ]);
    return { ok: true };
  }
  const { auth, p256dh } = subscription.keys || {};
  if (
    ![9, 13, 19].includes(hour) ||
    !/^[-_a-zA-Z0-9]{22}$/.test(auth) ||
    !/^[-_a-zA-Z0-9]{87}$/.test(p256dh)
  )
    fail("Inscription invalide.");
  await sql(
    "insert into dartly.reminders(endpoint,player,subscription,hour) values ($1,$2,$3::jsonb,$4) on conflict(endpoint) do update set hour=excluded.hour,subscription=excluded.subscription,player=excluded.player",
    [
      endpoint,
      user.id,
      JSON.stringify({ endpoint, keys: { auth, p256dh }, race: race === true }),
      hour,
    ],
  );
  return { ok: true };
}
export async function notify(sql, now = new Date(), send = sendNotification) {
  const hour = Number(
    now
      .toLocaleString("fr-FR", {
        hour: "numeric",
        hourCycle: "h23",
        timeZone: "Europe/Paris",
      })
      .match(/\d+/)?.[0],
  );
  if (![9, 13, 19].includes(hour)) return;
  await sql(
    "update dartly.players set look=look #- '{prefs,tv}' where (look#>>'{prefs,tv,ends}')::bigint<=$1",
    [now.getTime()],
  );
  const day = today(now);
  const weekend = liveWeekend(day);
  const jobs = await sql(
    `update dartly.reminders r set last_day=$2 where hour=$1 and last_day is distinct from $2
 and (not exists (select 1 from dartly.matches m where m.player=r.player and day=$2)
 or ($3::boolean and r.subscription->>'race'='true'))
 returning subscription,not exists(select 1 from dartly.matches m where m.player=r.player and day=$2) as daily`,
    [hour, day, weekend != null],
  );
  if (!jobs.length) return;
  const keys = await keypair(sql);
  const options = {
    TTL: 3600,
    timeout: 6000,
    vapidDetails: {
      subject: "https://dartly-spk9.netlify.app",
      publicKey: keys.public_key,
      privateKey: keys.private_key,
    },
  };
  for (let i = 0; i < jobs.length; i += 12)
    await Promise.all(
      jobs.slice(i, i + 12).map(async ({ subscription, daily }) => {
        const { race, ...destination } = subscription;
        const text = [
          daily ? "Ton défi du jour est disponible !" : "",
          race && weekend != null
            ? weekend === day
              ? "La course du week-end commence."
              : "Dernier jour pour améliorer ton score du week-end."
            : "",
        ]
          .filter(Boolean)
          .join(" ");
        try {
          await send(destination, text, options);
        } catch (e) {
          if ([404, 410].includes(e.statusCode))
            await sql("delete from dartly.reminders where endpoint=$1", [
              subscription.endpoint,
            ]);
        }
      }),
    );
}
