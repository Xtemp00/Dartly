import { FestivalButton } from "./Festival.jsx";
import { SeasonButton } from "./Season.jsx";
import { ghostMatch, replay } from "./ghost.js";
import { Ghost } from "lucide-react";
import { Coach } from "./Coach.jsx";
import { periods } from "./coach.js";
import { targetLabel } from "./drills.js";
import { VisitShop } from "./Shop.jsx";
import { RaceCard } from "./Weekend.jsx";
import { Club, Standings } from "./Club.jsx";
import { Level, Details } from "./Progress.jsx";

import { decode } from "./darts.js";
import { marksLabel } from "./Cricket.jsx";
import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Play,
  ArrowRight,
  Users,
  Check,
  CalendarDays,
  Clock3,
  History,
  ChevronRight,
  ChartNoAxesColumn,
  Trophy,
  Target,
  Gamepad2,
  CircleHelp,
  TrendingUp,
  Globe,
  UserPlus,
  RefreshCw,
} from "lucide-react";
import { daily, modes, play, metric, today } from "./game.js";

import { date, remaining } from "./calendar.js";
export { date } from "./calendar.js";

export async function api(route, body) {
  const res = await fetch(
    "/api/" + route,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Dartly": "1" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (!res.headers.get("Content-Type")?.includes("json"))
    throw Error("Serveur indisponible. Réessaie.");
  const data = await res.json();
  if (!res.ok) throw Error(data.error);
  return data;
}
export function Modal({ close, children, titleId }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={close}
      onClick={(e) => e.target === ref.current && close()}
    >
      <article>
        <button aria-label="Fermer" className="circle close" onClick={close}>
          <X size={19} />
        </button>
        {children}
      </article>
    </dialog>
  );
}
export const Badge = ({ id }) => (
  <img alt="" className="badge" src={"/badge" + id + ".webp"} />
);
export const Start = ({ children, onClick, disabled }) => (
  <button disabled={disabled} onClick={onClick} className="primary">
    <Play fill="currentColor" size={18} />
    {children}
  </button>
);
export function Home({ state, go, setup, modal, rank, info }) {
  const { day, epoch, games } = state;
  const completed = (d) => games.find((g) => g.day === d);
  const click = (d) => (completed(d) ? rank(d) : setup(daily(d, epoch), d));
  const done = completed(day);
  const mode = done?.mode ?? daily(day, epoch),
    m = modes[mode];
  return (
    <>
      <section className="hero">
        <div className="flare" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => (
            <i
              key={i}
              style={{
                top: ((i * 39) % 100) + "%",
                left: 42 + ((i * 19) % 57) + "%",
                animationDelay: -i * 0.48 + "s",
              }}
            />
          ))}
        </div>
        <div className="heroBody">
          <div className="row eyebrow">
            <span className="daily">
              {done ? <Check size={17} /> : <CalendarDays size={16} />}
              {done ? "Défi réussi" : "Défi du jour"}
            </span>
            <b>{date(day)}</b>
          </div>
          <h1>{m.challengeTitle ?? m.title}</h1>
          <p>
            {done ? (
              "Défi validé · " + metric(mode, play(done).result) + " !"
            ) : m.fullBull ? (
              <>
                Tout le Bull vaut 50.
                <br />
                {m.double ? "Finition en double." : "Finition libre."}
              </>
            ) : (
              m.desc
            )}
          </p>
          <div className="actions">
            {done ? (
              <button className="primary" onClick={() => rank(day)}>
                <Trophy size={20} />
                Classement
              </button>
            ) : (
              <Start onClick={() => click(day)}>Relever le défi</Start>
            )}
            <button
              className="outline"
              onClick={() => modal({ type: "rules", mode })}
            >
              <CircleHelp size={19} />
              Règles
            </button>
          </div>
        </div>
      </section>
      <RaceCard state={state} modal={modal} />
      <div className="sectionTitle">
        <h2>
          <History />
          Défis précédents
        </h2>
        <button className="link" onClick={() => modal({ type: "calendar" })}>
          <CalendarDays size={17} />
          Calendrier
        </button>
      </div>
      <div className="grid2 past">
        {[day - 1, day - 2].map((d, i) => {
          const ok = completed(d),
            challenge = modes[ok?.mode ?? daily(d, epoch)];
          return (
            <button
              key={d}
              className={"pastCard tone" + challenge.badge}
              onClick={() => click(d)}
            >
              <Badge id={challenge.badge} />
              <div>
                <small>
                  {i ? "Avant-hier" : "Hier"} <em>·</em> {date(d, true)}
                </small>
                <h3>{challenge.challengeTitle ?? challenge.title}</h3>
                <span className={"row time " + (ok ? "good" : "")}>
                  {ok ? <Check size={15} /> : <Clock3 size={15} />}
                  {ok ? "Défi réussi" : remaining(d)}
                </span>
              </div>
              <span className="circle">
                {ok ? <Trophy size={19} /> : <ArrowRight size={21} />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="sectionTitle">
        <h2>
          <ChartNoAxesColumn />
          Mes statistiques
        </h2>
        <button className="link" onClick={() => go("stats")}>
          Tout voir <ArrowRight size={17} />
        </button>
      </div>
      <Numbers games={games} />
      <Level info={info} open={() => modal({ type: "closet" })} />
      <FestivalButton modal={modal} day={day} games={games} />
      <VisitShop modal={modal} />
      <button className="panel quick" onClick={() => go("play")}>
        <Gamepad2 />
        Partie libre <span>Joue à ton rythme, seul ou à plusieurs.</span>
        <ChevronRight />
      </button>
      <button className="link wide" onClick={() => modal({ type: "mobile" })}>
        Installation, effets et rappels
      </button>
    </>
  );
}
function Numbers({ games }) {
  const players = games
    .filter((g) => !modes[g.mode].precise)
    .map((g) => play(g).players[0]);
  const sum = (k) => players.reduce((s, p) => s + p[k], 0);
  const stats = [
    [Gamepad2, "Parties jouées", games.length],
    [
      Target,
      "Moy. par volée",
      sum("darts")
        ? ((3 * sum("points")) / sum("darts")).toFixed(1).replace(".", ",")
        : "—",
    ],
    [
      TrendingUp,
      "Meilleure volée",
      players.length ? players.reduce((s, p) => Math.max(s, p.best), 0) : "—",
    ],
    [Trophy, "Défis réussis", games.filter((g) => g.day !== null).length],
  ];
  return (
    <div className="numbers">
      {stats.map(([Icon, label, value], i) => (
        <div className={"panel num n" + i} key={label}>
          <span>
            <Icon size={23} />
          </span>
          <div>
            <small>{label}</small>
            <strong>{value}</strong>
          </div>
        </div>
      ))}
    </div>
  );
}
export function Stats({ state, go, modal, info, setup }) {
  const [filter, set] = useState("");
  const [windowDays, period] = useState(0);
  const games = periods(state.games, state.day, windowDays, filter).now;
  const recent = games
    .filter((g) => !modes[g.mode].precise)
    .slice(0, 10)
    .reverse()
    .map((g) => play(g).players[0]);
  return (
    <>
      <div className="sectionTitle first">
        <h2>Mes statistiques</h2>
        <select
          aria-label="Filtrer par mode"
          value={filter}
          onChange={(e) => set(e.target.value)}
        >
          <option value="">Tous les modes</option>
          {Object.entries(modes).map(([v, m]) => (
            <option key={v} value={v}>
              {m.title}
            </option>
          ))}
        </select>
      </div>
      <Numbers games={games} />
      <Level info={info} open={() => modal({ type: "closet" })} />
      <div className="picker">
        {[0, 7, 30, 90].map((n) => (
          <button
            key={n}
            className={windowDays === n ? "selected" : ""}
            onClick={() => period(n)}
          >
            {n ? n + " jours" : "Tout"}
          </button>
        ))}
      </div>
      <p>
        Statistiques du premier joueur. La moyenne est calculée sur trois
        fléchettes.
      </p>
      <Coach
        all={state.games}
        day={state.day}
        days={windowDays}
        mode={filter}
        setup={setup}
      />
      {games.length ? (
        <>
          <Details games={games} />
          {recent.length > 0 && (
            <section className="panel graph">
              <h2>Progression</h2>
              <p>Moyenne par volée sur tes dernières parties</p>
              <div className="bars">
                {recent.map(({ darts, points }, i) => (
                  <div
                    key={i}
                    style={{
                      height:
                        Math.max(3, ((3 * points) / darts / 180) * 100) + "%",
                    }}
                  >
                    <small>{((3 * points) / darts).toFixed(1)}</small>
                  </div>
                ))}
              </div>
            </section>
          )}
          <div className="sectionTitle">
            <h2>Historique</h2>
          </div>
          <section className="panel padded">
            {games.map((g) => (
              <button
                key={g.id}
                className="listItem"
                onClick={() => modal({ type: "history", game: g })}
              >
                <Badge id={modes[g.mode].badge} />
                <div>
                  <small>
                    {g.day === null
                      ? (g.weekend != null ? "Course · " : "Partie libre · ") +
                        date(today(new Date(g.created)), true)
                      : "Défi du " + date(g.day, true)}
                  </small>
                  <strong>{modes[g.mode].title}</strong>
                  {g.drill && (
                    <small>
                      {targetLabel(g.drill)} · {g.drill.rounds} volées
                    </small>
                  )}
                </div>
                <b>
                  {play(g).result === null
                    ? "Défaite"
                    : metric(g.mode, play(g).result, g.names.length)}
                </b>
                <ChevronRight />
              </button>
            ))}
          </section>
        </>
      ) : (
        <Empty
          title="À toi de jouer !"
          desc="Tes résultats apparaîtront ici dès ta première partie dans ce mode."
          onClick={() => go("play")}
          label="Nouvelle partie"
        />
      )}
    </>
  );
}
export function Log({ game }) {
  const { history } = play(game);
  return (
    <div className="log">
      {history
        .slice()
        .reverse()
        .map((t, i) => (
          <div key={i} className="listItem">
            <small>V{t.round}</small>
            <div>
              {game.names[t.player]}
              {t.shots && (
                <small>
                  {t.shots
                    .map((s) => decode(s, modes[game.mode]).label)
                    .join(" · ")}
                </small>
              )}
            </div>
            {game.mode === "cricket" && <b>{marksLabel(t.marks)}</b>}
            {(game.mode !== "cricket" || game.names.length > 1) && (
              <>
                <b>{t.bust ? "Annulée" : t.points + " pts"}</b>
                <ArrowRight size={14} />
                {t.remaining}
              </>
            )}
          </div>
        ))}
    </div>
  );
}
export function Empty({ title, desc, onClick, label, id = 3 }) {
  return (
    <div className="panel empty">
      <Badge id={id} />
      <h2>{title}</h2>
      <p>{desc}</p>
      {onClick && (
        <button className="primary" onClick={onClick}>
          {label}
        </button>
      )}
    </div>
  );
}
export function Rankings({ state, initial, setup, modal, go, start }) {
  const [day, setDay] = useState(initial || state.day),
    [friends, setFriends] = useState(false),
    [data, setData] = useState(null),
    [refresh, reload] = useState(0);
  const mode = daily(day, state.epoch);
  useEffect(() => {
    let stop = false;
    setData(null);
    api("ranking/" + day + "?friends=" + Number(friends))
      .then((d) => !stop && setData(d))
      .catch(() => !stop && setData({ error: true }));
    return () => {
      stop = true;
    };
  }, [day, friends, refresh, state.user?.id, state.user?.name]);
  const done = state.games.find((g) => g.day === day);
  return (
    <section className="narrow">
      <div className="sectionTitle first">
        <h2>
          <Trophy />
          Classement
        </h2>
        <div className="row">
          <button
            className="circle"
            aria-label="Calendrier des défis"
            onClick={() => modal({ type: "calendar", day })}
          >
            <CalendarDays size={18} />
          </button>
          <button
            aria-label="Actualiser"
            className="circle"
            onClick={() => reload((v) => v + 1)}
          >
            <RefreshCw size={17} />
          </button>
        </div>
      </div>
      <RaceCard state={state} modal={modal} compact />
      {state.cloud && state.user && (
        <SeasonButton modal={modal} day={state.day} />
      )}
      {state.cloud && state.user && (
        <details className="panel padded">
          <summary>Classements hebdomadaires et mensuels</summary>
          <Standings user={state.user} modal={modal} />
        </details>
      )}
      <div className="panel rankTop">
        <Badge id={modes[mode].badge} />
        <div>
          <select
            aria-label="Choisir le défi"
            value={day}
            onChange={(e) => setDay(Number(e.target.value))}
          >
            {state.day - day >= 30 && (
              <option value={day}>
                {date(day, true)} {new Date(day * 86400000).getUTCFullYear()}
              </option>
            )}
            {Array.from(
              { length: Math.min(30, state.day - state.epoch + 3) },
              (_, i) => (
                <option key={i} value={state.day - i}>
                  {i === 0 ? "Aujourd’hui" : date(state.day - i)}
                </option>
              ),
            )}
          </select>
          <h3>{modes[mode].title}</h3>
        </div>
      </div>
      <div className="tabs">
        <button
          className={!friends ? "on" : ""}
          onClick={() => setFriends(false)}
        >
          <Globe size={18} />
          Monde
        </button>
        <button
          className={friends ? "on" : ""}
          onClick={() => setFriends(true)}
        >
          <Users size={18} />
          Amis
        </button>
      </div>
      {friends && !state.user ? (
        <Empty
          id={2}
          title="Retrouve tes amis"
          desc="Connecte-toi pour comparer vos scores."
          label="Se connecter"
          onClick={() => modal({ type: "auth" })}
        />
      ) : !data ? (
        <p>Chargement…</p>
      ) : data.error ? (
        <p>Classement indisponible. Réessaie.</p>
      ) : data.count ? (
        <div className="panel padded">
          <p>
            {data.count} participant{data.count === 1 ? "" : "s"} ·{" "}
            {modes[mode].rounds ? "Plus grand total" : "Moins de fléchettes"}
          </p>
          {data.rows.map((r) => (
            <div
              key={r.id}
              className={"listItem " + (r.id === state.user?.id ? "good" : "")}
            >
              <b>#{r.rank}</b>
              <div>
                {state.cloud && state.user ? (
                  <button
                    className="link"
                    onClick={() => modal({ type: "compare", other: r.id })}
                  >
                    {r.name}
                  </button>
                ) : (
                  r.name
                )}
                {r.id === state.user?.id ? " (toi)" : ""}
              </div>
              <b>{metric(mode, r.result)}</b>
            </div>
          ))}
        </div>
      ) : (
        <Empty
          id={2}
          title="Aucun score pour ce défi"
          desc={
            friends
              ? "Ajoute tes amis pour suivre leurs résultats."
              : "Les scores des joueurs connectés apparaîtront ici."
          }
          label={friends ? "Gérer mes amis" : undefined}
          onClick={friends ? () => go("friends") : null}
        />
      )}
      {done && (
        <button
          className="outline wide"
          onClick={() =>
            start(ghostMatch(replay(done, "Mon fantôme"), state.user))
          }
        >
          <Ghost size={18} /> Affronter mon fantôme
        </button>
      )}
      {done && !state.user ? (
        <p>
          Ton score invité de {metric(mode, play(done).result)} reste sur cet
          appareil.{" "}
          <button className="link" onClick={() => modal({ type: "auth" })}>
            Se connecter
          </button>
        </p>
      ) : !done && state.day - day < 3 ? (
        <button className="primary wide" onClick={() => setup(mode, day)}>
          Relever le défi
        </button>
      ) : null}
    </section>
  );
}
export function Friends({ state, modal, load, start }) {
  useEffect(() => {
    if (state.user) load();
  }, [state.user?.id]);
  const [error, setError] = useState(""),
    [name, setName] = useState("");
  async function change(action, name) {
    try {
      await api("friends", { owner: state.user.id, name, action });
      setName("");
      setError("");
      await load();
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <div className="narrow">
      <div className="sectionTitle first">
        <h2>
          <Users />
          Amis
        </h2>
        {state.user && (
          <button aria-label="Actualiser" className="circle" onClick={load}>
            <RefreshCw size={17} />
          </button>
        )}
      </div>
      <RaceCard state={state} modal={modal} compact />
      {!state.user ? (
        <Empty
          title="Joue avec tes amis"
          desc="Connecte-toi pour ajouter des amis et comparer vos défis quotidiens."
          label="Se connecter"
          onClick={() => modal({ type: "auth" })}
        />
      ) : (
        <>
          {state.cloud && <Club state={state} modal={modal} start={start} />}
          <section className="panel padded">
            <h2>Ajouter un ami</h2>
            <p>
              Partage ton pseudo <b className="good">@{state.user.name}</b> pour
              recevoir des invitations.
            </p>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                change("add", name);
              }}
            >
              <input
                placeholder="Pseudo exact"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <button className="primary">
                <UserPlus size={18} />
                Ajouter
              </button>
            </form>
            {error && <p role="alert">{error}</p>}
          </section>
          <div className="panel padded">
            {!state.links.length && (
              <p>Tes amis et tes invitations apparaîtront ici.</p>
            )}
            {state.links.map((l) => (
              <div key={l.id} className="listItem">
                <div>
                  {l.name}
                  <small>
                    {l.accepted
                      ? l.online && !state.offline
                        ? "● En ligne"
                        : "Ami"
                      : l.sender === state.user.id
                        ? "Demande envoyée"
                        : "Invitation reçue"}
                  </small>
                </div>
                {state.cloud && l.accepted && (
                  <button
                    className="link"
                    onClick={() => modal({ type: "compare", other: l.id })}
                  >
                    Comparer
                  </button>
                )}
                {!l.accepted && l.sender !== state.user.id && (
                  <button
                    className="link"
                    onClick={() => change("accept", l.name)}
                  >
                    Accepter
                  </button>
                )}
                <button
                  aria-label="Retirer"
                  onClick={() => {
                    if (confirm("Retirer " + l.name + " de ta liste ?"))
                      change("remove", l.name);
                  }}
                >
                  <X size={18} />
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
