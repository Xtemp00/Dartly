import React, { useEffect, useState } from "react";
import {
  ChevronRight,
  ChevronLeft,
  Swords,
  Gift,
  Crown,
  Trophy,
} from "lucide-react";
import {
  division,
  divisions,
  floors,
  epic,
  seasonTitle,
  previous,
  movement,
} from "./season.js";
import { date, monthGrid } from "./calendar.js";
import { call } from "./Club.jsx";
import { metric, modes } from "./game.js";
import "./season.css";

function Emblem({ level }) {
  return (
    <img
      className="emblem"
      alt={divisions[level]}
      src={"/season/" + level + ".svg"}
    />
  );
}
export function SeasonButton({ modal, day }) {
  return (
    <button className="seasonBanner" onClick={() => modal({ type: "season" })}>
      <Emblem level={5} />
      <div>
        <small>Saison · {seasonTitle(day)}</small>
        <b>Divisions et records</b>
      </div>
      <ChevronRight size={19} />
    </button>
  );
}
export function Podium({ rows }) {
  if (rows.length < 2) return null;
  return (
    <div className="sportPodium" aria-hidden="true">
      {rows.slice(0, 3).map((r, i) => (
        <div className={"spot spot" + i} key={r.id}>
          {(r.rank ?? r.place) === 1 && <Crown size={22} fill="#ffc951" />}
          <b>{r.name}</b>
          <div>
            <strong>#{r.rank ?? r.place}</strong>
            <small>{r.points ?? r.result} pts</small>
          </div>
        </div>
      ))}
    </div>
  );
}
function Summary({ data, user, now }) {
  const row = data.rows.find((r) => r.id === user.id);
  const points = row?.points || 0,
    level = division(points),
    next = floors[level + 1];
  const past = data.archive.find((s) => s.season === previous(data.day));
  const last = monthGrid(data.day).last;
  return (
    <>
      <div className="seasonHero">
        <Emblem level={level} />
        <div>
          <small>
            {!row
              ? "Pas encore classé"
              : data.final
                ? "Saison terminée"
                : last < now
                  ? "Rattrapage"
                  : "Saison en cours"}
          </small>
          <h3>{divisions[level]}</h3>
          <b>
            {points} pts {row && "· N° " + row.place + " mondial"}
          </b>
        </div>
        <div className="seasonTrack">
          <span
            style={{
              width: next
                ? (100 * (points - floors[level])) / (next - floors[level]) +
                  "%"
                : "100%",
            }}
          />
        </div>
        <small>
          {row && data.final
            ? movement(points, past?.points)
            : next
              ? next - points + " pts avant " + divisions[level + 1]
              : "Division maximale"}
        </small>
      </div>
      {row && data.final && epic(row) && (
        <p className="good">
          <Gift size={16} /> Top 10 % · Retrouve ton coffre épique dans la
          boutique.
        </p>
      )}
      {data.opponent && row && (
        <div className="rivalRow">
          <Swords size={19} />
          <div>
            <small>Ton rival · {data.opponent.played} défis</small>
            <b>{data.opponent.name}</b>
          </div>
          <strong>{data.opponent.points} pts</strong>
        </div>
      )}
      <details className="seasonRules">
        <summary>Divisions et récompenses</summary>
        <div className="divisionShelf">
          {divisions.map((n, i) => (
            <div key={n}>
              <Emblem level={i} />
              <b>{n}</b>
              <small>{floors[i]} pts</small>
            </div>
          ))}
        </div>
        <p>
          Les défis quotidiens valent 5, 3 et 2 points pour le podium mondial,
          puis 1 point. Les ex æquo partagent la même place. Le filtre Amis
          conserve le rang mondial.
        </p>
        <p>
          Le classement devient définitif le {date(last + 3)} à minuit, heure de
          Paris. Les premiers 10 %, arrondis au supérieur, gagnent un coffre
          épique. Chaque mois, repars de zéro. La division finale détermine ta
          promotion ou ta relégation par rapport au mois précédent.
        </p>
        <p>
          Ton rival est le joueur dont le nombre de points et de participations
          est le plus proche du tien dans la liste choisie.
        </p>
      </details>
    </>
  );
}
export function Season({ state, modal }) {
  const { user, day } = state,
    current = monthGrid(day).first;
  const [tab, choose] = useState(0),
    [month, select] = useState(current),
    [friends, toggle] = useState(false),
    [response, set] = useState(null);
  const [mode, pick] = useState("501"),
    [period, range] = useState("all");
  const key = [tab, month, friends, mode, period, user.id].join("/");
  const data = response?.key === key ? response.payload : null;
  useEffect(() => {
    let stale = false;

    call(user, tab === 1 ? "records" : "season", {
      day: month,
      mode,
      period,
      privateTable: friends,
    })
      .then((r) => {
        if (!stale) set({ key, payload: r });
      })
      .catch((e) => {
        if (!stale) set({ key, payload: { error: e.message } });
      });
    return () => {
      stale = true;
    };
  }, [key]);
  const records = tab === 1;
  return (
    <div className="seasonBox">
      <h2>
        <Trophy /> Compétition
      </h2>
      <div className="tabs">
        {["Saison", "Records", "Trophées"].map((n, i) => (
          <button
            key={i}
            className={tab === i ? "on" : ""}
            onClick={() => choose(i)}
          >
            {n}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <div className="seasonNav">
          <button
            className="circle"
            aria-label="Saison précédente"
            disabled={month <= monthGrid(state.epoch - 2).first}
            onClick={() => select(previous(month))}
          >
            <ChevronLeft size={17} />
          </button>
          <strong>{seasonTitle(month)}</strong>
          <button
            className="circle"
            aria-label="Saison suivante"
            disabled={month >= current}
            onClick={() => select(monthGrid(month).last + 1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      )}
      {records && (
        <>
          <div className="seasonNav">
            <select
              aria-label="Mode classé"
              value={mode}
              onChange={(e) => pick(e.target.value)}
            >
              {[
                "501",
                "301",
                "701",
                "sprint",
                "count",
                "weekend",
                "race20",
                "raceTour",
              ].map((id) => (
                <option key={id} value={id}>
                  {modes[id].title}
                </option>
              ))}
            </select>
            <select
              aria-label="Période des records"
              value={period}
              onChange={(e) => range(e.target.value)}
            >
              <option value="all">Toujours</option>
              <option value="week">Semaine</option>
              <option value="month">Mois</option>
            </select>
          </div>
          <small>
            Meilleur résultat classé de chaque joueur. Les parties libres
            restent privées.
          </small>
        </>
      )}
      {tab !== 2 && (
        <div className="picker">
          {["Monde", "Amis"].map((n, i) => (
            <button
              key={n}
              className={friends === !!i ? "selected" : ""}
              onClick={() => toggle(!!i)}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      {!data || data.error ? (
        <p>{data?.error || "Chargement…"}</p>
      ) : tab === 2 ? (
        <>
          <h3>Mes saisons</h3>
          {!data.archive.length && (
            <p>
              Ton premier trophée apparaîtra après la clôture d’une saison à
              laquelle tu as participé.
            </p>
          )}
          {data.archive.map((s) => (
            <button
              key={s.season}
              className="listItem"
              onClick={() => {
                select(s.season);
                choose(0);
              }}
            >
              <Emblem level={division(s.points)} />
              <div>
                {seasonTitle(s.season)}
                <small>
                  {divisions[division(s.points)]} · {s.points} pts
                </small>
              </div>
              {epic(s) && <Gift className="good" size={18} />} <b>#{s.place}</b>
            </button>
          ))}
        </>
      ) : (
        <>
          {!records && (
            <>
              <Summary data={data} user={user} now={day} />
              <Podium rows={data.rows} />
            </>
          )}
          {!data.rows.length ? (
            <p>Aucun résultat pour cette sélection.</p>
          ) : (
            data.rows.map((r) => (
              <button
                className={"listItem" + (r.id === user.id ? " good" : "")}
                key={r.id}
                onClick={() => modal({ type: "compare", other: r.id })}
              >
                <b>#{r.place}</b>
                <div>
                  {r.name}
                  <small>
                    {records
                      ? date(r.day, true)
                      : divisions[division(r.points)] +
                        " · " +
                        r.played +
                        " défis"}
                  </small>
                </div>
                <b>{records ? metric(mode, r.result) : r.points + " pts"}</b>
              </button>
            ))
          )}
        </>
      )}
    </div>
  );
}
