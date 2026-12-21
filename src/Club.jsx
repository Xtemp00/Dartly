import { badgeTitle, frameStyle } from "./catalog.js";
import React, { useEffect, useRef, useState } from "react";
import { Crown, Copy, Swords, RefreshCw } from "lucide-react";
import { api, date } from "./ui.jsx";
import { Medals } from "./Progress.jsx";
import { picture, titles, awards } from "./progress.js";
import { metric, modes, daily } from "./game.js";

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
          <Medals unlocked={p.unlocked} />
        </>
      )}
    </>
  );
}
export function Visibility({ state, load }) {
  const [message, set] = useState("");
  return (
    <>
      <label className="visibility">
        <input
          type="checkbox"
          checked={!!state.user.public_stats}
          onChange={async (e) => {
            try {
              await call(state.user, "visibility", {
                visible: e.target.checked,
              });
              await load();
            } catch (e) {
              set(e.message);
            }
          }}
        />
        <span>
          Profil public
          <small>
            Les joueurs connectés pourront comparer tes statistiques et tes
            succès aux leurs.
          </small>
        </span>
      </label>
      {message && <p>{message}</p>}
    </>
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
      if ((action === "duel" && !opponent) || action === "create")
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
              {["count", "501", "301", "sprint", "701"].map((m) => (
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
            const result = ready
              ? d.mine === d.theirs
                ? "Égalité"
                : d.mine > d.theirs === !!modes[d.mode].rounds
                  ? "Victoire"
                  : "Défaite"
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
                  {d.creator === user.id ? d.guest || "En attente" : d.host} ·{" "}
                  {modes[d.mode].title}
                  <small>{result}</small>
                  <small>
                    Toi {d.mine ?? "—"} · Adversaire {d.theirs ?? "—"}
                  </small>
                </div>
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
          <form
            className="featureRow"
            onSubmit={(e) => {
              e.preventDefault();
              act("create", { title });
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
              <div className="listItem" key={r.id + "-" + r.day}>
                <div>
                  {r.name} · {date(r.day, true)}
                  <small>{metric(daily(r.day, state.epoch), r.result)}</small>
                </div>
                {["👏", "🔥", "🎯"].map((emoji) => (
                  <button
                    key={emoji}
                    disabled={busy}
                    onClick={() =>
                      act("react", { other: r.id, day: r.day, emoji })
                    }
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            ))
          )}
        </>
      )}
    </section>
  );
}
