import { ghostMatch } from "./ghost.js";
import { Ghost } from "lucide-react";
import {
  crests,
  defaultPrefs,
  options,
  duelModes,
  resultNames,
  outcome,
} from "./social.js";
import "./social.css";
import { badgeTitle, frameStyle } from "./catalog.js";
import React, { useEffect, useRef, useState } from "react";
import { Crown, Copy, Swords, RefreshCw } from "lucide-react";
import { api, date } from "./ui.jsx";
import { Medals } from "./Progress.jsx";
import { picture, titles, awards } from "./progress.js";
import { metric, modes } from "./game.js";

export const inviteCode = () =>
  location.hash.match(/^#join=([a-f0-9]{16})$/)?.[1] || "";
export function call(user, action, options = {}) {
  return api("club", { action, owner: user.id, ...options });
}
export function Invite({ code }) {
  const ref = useRef(),
    [copied, set] = useState(false);
  const url = location.origin + "/#join=" + code;
  useEffect(() => {
    import("qrcode").then(
      ({ default: q }) =>
        ref.current && q.toCanvas(ref.current, url, { width: 215, margin: 2 }),
    );
  }, [url]);
  return (
    <div className="qr">
      <h2>Invitation privée</h2>
      <p>
        Ton ami peut scanner le code ou suivre le lien avec son compte Dartly.
      </p>
      <canvas ref={ref} />
      <p>{code}</p>
      <button
        className="primary wide"
        onClick={() =>
          navigator.clipboard
            .writeText(url)
            .then(() => set(true))
            .catch(() => prompt("Copie ce lien", url))
        }
      >
        <Copy size={17} />
        {copied ? "Copié" : "Copier le lien"}
      </button>
    </div>
  );
}
export function Compare({ user, other, info }) {
  const [p, set] = useState(null);
  useEffect(() => {
    call(user, "profile", { other })
      .then(set)
      .catch((e) => set({ error: e.message }));
  }, [other]);
  if (!p || p.error) return <p>{p?.error || "Chargement…"}</p>;
  return (
    <>
      <h2>{p.name}</h2>
      {p.versus && (
        <div className="rivalry">
          <h3>Vos duels</h3>
          <div className="duelScore">
            {["win", "draw", "loss"].map((key) => (
              <div key={key}>
                <b>{p.versus[key]}</b>
                {resultNames[key]}
                {p.versus[key] > 1 ? "s" : ""}
              </div>
            ))}
          </div>
          <details>
            <summary>Dernières confrontations</summary>
            {p.versus.recent.map((d, i) => (
              <div className="listItem" key={i}>
                <div>
                  {modes[d.mode].title}
                  <small>{resultNames[outcome(d)]}</small>
                </div>
                <b>
                  {d.mine} · {d.theirs}
                </b>
              </div>
            ))}
          </details>
        </div>
      )}
      {p.hidden ? (
        <p>Ce joueur garde ses statistiques privées.</p>
      ) : (
        <>
          <div className="featureRow summaryProfile">
            <img
              width={65}
              style={frameStyle(p.look?.frame)}
              src={picture(p.look?.avatar)}
              alt=""
            />
            <strong>
              {titles[p.rank]} · Niv. {p.level}
              <small>
                {badgeTitle(p.look) || awards[p.look?.avatar - 1]?.name}
              </small>
            </strong>
          </div>
          <div className="listItem">
            <div /> <b>{p.name}</b> <b>Toi</b>
          </div>
          {Object.entries({
            total: "Parties",
            average: "Moyenne",
            days: "Défis",
            best: "Meilleure volée",
            maxFinish: "Finition",
          }).map(([k, label]) => (
            <div key={k} className="listItem">
              <div>{label}</div>
              <b>{p.stats[k] ?? "—"}</b>
              <b>{info.stats[k] ?? "—"}</b>
            </div>
          ))}
          <div className="listItem">
            <div>Week-ends gagnés</div>
            <b>{p.cups}</b>
            <b>{info.prizes.length}</b>
          </div>
          <div className="listItem">
            <div>Succès</div>
            <b>{p.unlocked.filter(Boolean).length}</b>
            <b>{info.unlocked.filter(Boolean).length}</b>
          </div>
          <Medals unlocked={p.unlocked} />
        </>
      )}
    </>
  );
}
export function usePresence(state) {
  const id = state?.user?.id,
    enabled = state?.cloud && state.user?.prefs?.online && !state.offline;
  useEffect(() => {
    if (!enabled) return;
    const ping = () => {
      if (!document.hidden && navigator.onLine)
        call({ id }, "presence").catch(() => {});
    };
    ping();
    const timer = setInterval(ping, 120000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
    };
  }, [id, enabled]);
}
export function Visibility({ state, load }) {
  const [message, set] = useState(""),
    [busy, wait] = useState(false);
  const items = {
    public: [
      "Profil public",
      "Les joueurs connectés pourront comparer tes statistiques et tes succès aux leurs.",
    ],
    ...options,
  };
  const prefs = {
    ...defaultPrefs,
    ...state.user.prefs,
    public: state.user.public_stats,
  };
  return (
    <details className="privacy">
      <summary>Confidentialité et activité</summary>
      {Object.entries(items).map(([setting, [title, help]]) => (
        <label key={setting} className="visibility">
          <input
            type="checkbox"
            disabled={busy || (setting === "friends" && prefs.public)}
            checked={
              !!prefs[setting] || (setting === "friends" && prefs.public)
            }
            onChange={async (e) => {
              wait(true);
              set("");
              try {
                await call(
                  state.user,
                  setting === "public" ? "visibility" : "preference",
                  { setting, visible: e.target.checked },
                );
                await load();
              } catch (e) {
                set(e.message);
              } finally {
                wait(false);
              }
            }}
          />
          <span>
            {title}
            <small>{help}</small>
          </span>
        </label>
      ))}
      {message && <p role="alert">{message}</p>}
    </details>
  );
}
export function Standings({ user, modal, code }) {
  const [period, choose] = useState("week"),
    [data, set] = useState(null);
  useEffect(() => {
    let stale = false;
    set(null);
    call(user, "table", { period, code })
      .then((v) => !stale && set(v))
      .catch((e) => !stale && set({ error: e.message }));
    return () => {
      stale = true;
    };
  }, [period, code, user.id, user.name]);
  return (
    <div className="standings">
      <div className="picker">
        {Object.entries({
          week: "Semaine",
          last: "Précédente",
          month: "Mois",
        }).map(([k, s]) => (
          <button
            key={k}
            className={period === k ? "selected" : ""}
            onClick={() => choose(k)}
          >
            {s}
          </button>
        ))}
      </div>
      {data?.rows ? (
        <>
          <small>
            {date(data.from, true)} — {date(data.to, true)} · 5, 3 et 2 points
            pour le podium de chaque défi. 1 point pour les autres.
          </small>
          {data.rows.length === 0 ? (
            <p>Pas encore de résultats.</p>
          ) : (
            data.rows.map((r, i) => (
              <button
                key={r.id}
                className="listItem"
                onClick={() => modal({ type: "compare", other: r.id })}
              >
                {r.points === data.rows[0].points ? (
                  <Crown color="gold" size={18} />
                ) : (
                  i + 1
                )}
                <div>
                  {r.name}
                  <small>{r.played} défi(s)</small>
                </div>
                <b>{r.points} pts</b>
              </button>
            ))
          )}
        </>
      ) : (
        <p>{data?.error || "Chargement…"}</p>
      )}
    </div>
  );
}
export function Club({ state, modal, start }) {
  const { user, links } = state;
  const [data, set] = useState(null),
    [tab, pick] = useState(inviteCode() ? 1 : 0),
    [code, change] = useState(inviteCode),
    [title, name] = useState(""),
    [crest, emblem] = useState(0),
    [mode, choose] = useState("count"),
    [opponent, target] = useState(""),
    [notice, warn] = useState(""),
    [busy, wait] = useState(false),
    [league, show] = useState("");
  async function act(action, options = {}) {
    if (busy) return;
    wait(true);
    warn("");
    try {
      const r = await call(user, action, options);
      if (action === "ghost") return start(ghostMatch(r, user));
      set(action === "list" ? r : await call(user, "list"));
      if (action === "join") {
        history.replaceState(null, "", location.pathname);
        change("");
        warn("Invitation acceptée.");
        pick(r.league ? 1 : 0);
        if (r.league) show(r.league);
      }
      if (action === "create") {
        name("");
        show(r.code);
      }
      if (action === "duel" && options.other)
        warn("Duel envoyé. Vous avez 24 h pour jouer.");
      if ((action === "duel" && !options.other) || action === "create")
        modal({ type: "invite", code: r.code });
      if (action === "react") warn("Réaction envoyée !");
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    act("list");
  }, [user.id]);
  const current =
    data?.leagues.find((l) => l.code === league) || data?.leagues[0];
  return (
    <section className="panel padded club">
      <div className="featureRow">
        <h2>Mon club</h2>
        <button
          className="circle"
          aria-label="Actualiser le club"
          disabled={busy}
          onClick={() => act("list")}
        >
          <RefreshCw size={17} />
        </button>
      </div>
      <div className="tabs">
        {["Duels", "Ligues", "Activité"].map((t, i) => (
          <button
            key={t}
            className={i === tab ? "on" : ""}
            onClick={() => {
              pick(i);
              warn("");
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <details open={!!inviteCode()}>
        <summary>Rejoindre par code</summary>
        <form
          className="featureRow"
          onSubmit={(e) => {
            e.preventDefault();
            act("join", { code: code.trim() });
          }}
        >
          <input
            value={code}
            onChange={(e) => change(e.target.value)}
            placeholder="Code privé"
            required
          />
          <button className="primary" disabled={busy}>
            Rejoindre
          </button>
        </form>
      </details>
      {notice && <p role="status">{notice}</p>}
      {tab === 0 ? (
        <>
          <p>
            Chacun joue une partie solo avant la fin des 24 h. Le premier score
            de chacun compte.
          </p>
          <div className="featureRow">
            <select
              aria-label="Mode du duel"
              value={mode}
              onChange={(e) => choose(e.target.value)}
            >
              {duelModes.map((m) => (
                <option key={m} value={m}>
                  {modes[m].title}
                </option>
              ))}
            </select>
            <select
              aria-label="Adversaire"
              value={opponent}
              onChange={(e) => target(e.target.value)}
            >
              <option value="">Par QR code</option>
              {links
                .filter((l) => l.accepted)
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
            </select>
          </div>
          <button
            disabled={busy}
            className="primary wide"
            onClick={() =>
              act("duel", { mode, other: Number(opponent) || null })
            }
          >
            <Swords size={19} />
            Lancer un duel
          </button>
          {data?.duels.map((d) => {
            const end = new Date(d.expires),
              expired = end <= new Date(),
              ready = d.mine != null && d.theirs != null;
            const other = d.creator === user.id ? d.opponent : d.creator;
            const canReplay =
              ready && links.some((l) => l.accepted && l.id === other);
            const result = ready
              ? resultNames[outcome(d)]
              : expired
                ? "Expiré"
                : "Fin le " +
                  end.toLocaleString("fr-FR", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });
            return (
              <div className="listItem" key={d.code}>
                <div>
                  {other ? (
                    <button
                      className="playerLink"
                      onClick={() => modal({ type: "compare", other })}
                    >
                      {d.creator === user.id ? d.guest : d.host}
                    </button>
                  ) : (
                    "En attente"
                  )}{" "}
                  · {modes[d.mode].title}
                  <small>{result}</small>
                  <small>
                    Toi {d.mine ?? "—"} · Adversaire {d.theirs ?? "—"}
                  </small>
                </div>
                {canReplay && (
                  <button
                    className="chip selected"
                    disabled={busy}
                    onClick={() => act("duel", { mode: d.mode, other })}
                  >
                    Revanche
                  </button>
                )}
                {!expired && !d.opponent && (
                  <button
                    className="link"
                    onClick={() => modal({ type: "invite", code: d.code })}
                  >
                    QR
                  </button>
                )}
                {!expired && d.mine == null && (
                  <button
                    className="chip selected"
                    onClick={() =>
                      start({
                        duel: d.code,
                        mode: d.mode,
                        id: crypto.randomUUID(),
                        names: [user.name],
                        turns: [],
                        day: null,
                      })
                    }
                  >
                    Jouer
                  </button>
                )}
              </div>
            );
          })}
        </>
      ) : tab === 1 ? (
        <>
          <p>
            Une ligue privée rassemble les scores des défis quotidiens. Donne le
            code uniquement aux joueurs invités.
          </p>
          <div role="group" aria-label="Blason de la ligue" className="crests">
            {crests.map((c, i) => (
              <button
                key={c}
                aria-pressed={i === crest}
                onClick={() => emblem(i)}
              >
                <img alt={c} src={"/club/" + i + ".svg"} />
              </button>
            ))}
          </div>
          <form
            className="featureRow"
            onSubmit={(e) => {
              e.preventDefault();
              act("create", { title, crest });
            }}
          >
            <input
              value={title}
              onChange={(e) => name(e.target.value)}
              placeholder="Nom de ligue"
              required
              maxLength={40}
            />
            <button className="primary" disabled={busy}>
              Créer
            </button>
          </form>
          {current && (
            <>
              <div className="featureRow">
                <select
                  value={current.code}
                  aria-label="Ligue"
                  onChange={(e) => show(e.target.value)}
                >
                  {data.leagues.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.title}
                    </option>
                  ))}
                </select>
                {current.creator === user.id ? (
                  <button
                    className="link"
                    onClick={() =>
                      modal({ type: "invite", code: current.code })
                    }
                  >
                    Inviter
                  </button>
                ) : (
                  <button
                    className="link"
                    onClick={() =>
                      confirm("Quitter la ligue ?") &&
                      act("leave", { code: current.code })
                    }
                  >
                    Quitter
                  </button>
                )}
              </div>
              <div className="leagueTitle">
                <img
                  src={"/club/" + current.crest + ".svg"}
                  alt={crests[current.crest]}
                />
                <div>
                  <small>
                    {current.size} membre{current.size > 1 ? "s" : ""}
                  </small>
                  <h3>{current.title}</h3>
                </div>
              </div>
              <Standings user={user} modal={modal} code={current.code} />
            </>
          )}
        </>
      ) : (
        <>
          {data?.reactions.map((r) => (
            <p key={r.name + r.day}>
              {r.name} a réagi à ton défi du {date(r.day, true)} {r.emoji}
            </p>
          ))}
          {!data?.feed.length ? (
            <p>Les défis de tes amis apparaîtront ici.</p>
          ) : (
            data.feed.map((r) => (
              <article className="moment" key={r.id + "-" + r.day}>
                <button
                  className="friendResult"
                  onClick={() => modal({ type: "compare", other: r.id })}
                >
                  <img alt="" src={picture(r.avatar)} />
                  <div>
                    <b>{r.name}</b>
                    <small>
                      {modes[r.mode].title} · {date(r.day, true)}
                    </small>
                  </div>
                  <strong>{metric(r.mode, r.result)}</strong>
                </button>
                <div className="reactions">
                  {r.record && <small>Record en défi</small>}
                  {["👏", "🔥", "🎯"].map((emoji) => (
                    <button
                      key={emoji}
                      aria-pressed={r.emoji === emoji}
                      disabled={busy}
                      onClick={() =>
                        act("react", { other: r.id, day: r.day, emoji })
                      }
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                {r.ghost && (
                  <button
                    className="link wide"
                    disabled={busy}
                    onClick={() => act("ghost", { day: r.day, other: r.id })}
                  >
                    <Ghost size={18} /> Affronter son fantôme
                  </button>
                )}
              </article>
            ))
          )}
        </>
      )}
    </section>
  );
}
