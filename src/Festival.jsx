import React, { useEffect, useState } from "react";
import { ChevronRight, Users, CalendarCheck, Check } from "lucide-react";
import { date } from "./calendar.js";
import { call } from "./Club.jsx";
import { picture } from "./achievements.js";
import { doubleXp, eventAt } from "./events.js";
import "./festival.css";
const challenges = (games, event) =>
  new Set(
    games.flatMap((g) =>
      g.day != null && g.day >= event.first && g.day <= event.last
        ? [g.day]
        : [],
    ),
  );
export function FestivalButton({ modal, day, games }) {
  const item = eventAt(day),
    days = challenges(games, item);
  return (
    <button
      className={"festivalBanner " + item.key}
      onClick={() => modal({ type: "festival" })}
    >
      <img alt="" src={picture(item.art)} />
      <div>
        <small>
          {doubleXp(day)
            ? "XP doublée · Défi du jour"
            : "Événement · " + date(item.last, true) + " inclus"}
        </small>
        <strong>{item.name}</strong>
        <span>
          {days.size} défi{days.size > 1 ? "s" : ""} · Objectif collectif
        </span>
      </div>
      <ChevronRight size={20} />
    </button>
  );
}
export function Festival({ state, modal, info }) {
  const { user, games, day } = state;
  const choices = [
    ...new Set(
      [day, day - 1, day - 2]
        .filter((d) => d >= state.epoch - 2)
        .map((d) => eventAt(d).id),
    ),
  ];
  const [choice, select] = useState(choices[0]);
  const d =
    [day, day - 1, day - 2].find((d) => eventAt(d).id === choice) ?? day;
  const item = eventAt(d),
    days = challenges(games, item);
  const [data, set] = useState(null);
  useEffect(() => {
    let stale = false;
    if (!user || !state.cloud) return;
    set(null);
    call(user, "event", { day: d })
      .then((r) => {
        if (!stale) set(r);
      })
      .catch((e) => {
        if (!stale) set({ error: e.message });
      });
    return () => {
      stale = true;
    };
  }, [user?.id, d]);
  const done = data?.total >= item.goal;
  const total = item.last - item.first + 1;
  return (
    <section className="festival">
      <h2>Événements</h2>
      {choices.length > 1 && (
        <div className="tabs">
          {choices.map((key, i) => (
            <button
              key={key}
              className={choice === key ? "on" : ""}
              onClick={() => select(key)}
            >
              {i === 0 ? "En cours" : "Rattrapage"}
            </button>
          ))}
        </div>
      )}
      <div className={"festivalBanner " + item.key}>
        <img alt="" src={picture(item.art)} />
        <div>
          <small>
            {date(item.first, true)} — {date(item.last, true)}
          </small>
          <strong>{item.name}</strong>
          <span>
            {days.size} / {total} défis validés
          </span>
        </div>
      </div>
      <div className="festDays">
        {Array.from({ length: total }, (_, i) => {
          const n = item.first + i,
            earned = days.has(n),
            unavailable =
              n > day || n < state.epoch - 2 || (n < day - 2 && !earned);
          return (
            <button
              key={i}
              className={earned ? "earned" : ""}
              aria-label={
                date(n) +
                (earned ? " · réussi" : "") +
                (doubleXp(n) ? " · XP doublée" : "")
              }
              disabled={unavailable}
              onClick={() => modal({ type: "calendar", day: n })}
            >
              {earned ? <Check size={17} /> : i + 1}
              {doubleXp(n) && <small>×2</small>}
            </button>
          );
        })}
      </div>
      <small>
        Chaque défi du premier week-end du mois vaut 150 XP au lieu de 75. Les
        jours cochés sont déjà validés.
      </small>
      {item.rewards.length > 0 && (
        <>
          <h3>Collection limitée</h3>
          <div className="festivalGifts">
            {item.rewards.map(([id, n, name]) => (
              <button
                key={id}
                disabled={!info.event.items.includes(id)}
                onClick={() => modal({ type: "closet", gear: true })}
              >
                <img src={picture(id)} alt="" />
                <b>{name}</b>
                <small>
                  {info.event.items.includes(id)
                    ? "Obtenu"
                    : n + " défi" + (n === 1 ? "" : "s")}
                </small>
              </button>
            ))}
          </div>
          <small>
            Gagne ces avatars en terminant les défis de l’événement. Les objets
            obtenus restent disponibles dans ton équipement.
          </small>
        </>
      )}
      <button
        className="primary wide"
        onClick={() => modal({ type: "calendar", day: d })}
      >
        <CalendarCheck size={18} />
        Voir les défis
      </button>
      <h2>
        <Users size={20} />
        Championnat collectif
      </h2>
      {!user || !state.cloud ? (
        <p>
          Connecte-toi sur le site pour rejoindre le championnat. Chaque défi
          terminé contribue au total de la communauté.
        </p>
      ) : !data || data.error ? (
        <p>{data?.error || "Chargement…"}</p>
      ) : (
        <>
          <b className="good">
            {done ? "Objectif atteint ! · " : ""}
            {data.total} / {item.goal} défis
          </b>
          <progress
            max={item.goal}
            value={Math.min(item.goal, data.total)}
            aria-label="Objectif collectif"
          />
          <small>
            Une participation par défi validé. Le classement reste ouvert
            pendant les deux jours de rattrapage.
          </small>
          {data.rows.map((r) => (
            <button
              key={r.id}
              className={"listItem" + (r.id === user.id ? " good" : "")}
              onClick={() => modal({ type: "compare", other: r.id })}
            >
              <b>#{r.place}</b>
              <div>{r.name}</div>
              <b>
                {r.played} / {total}
              </b>
            </button>
          ))}
        </>
      )}
    </section>
  );
}
