import React, { useRef, useState, useMemo } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Crosshair,
  LockKeyhole,
  Play,
  Trophy,
  Medal,
  ArrowRight,
} from "lucide-react";
import { daily, DAY, modes, play, metric } from "./game.js";
import {
  date,
  monthGrid,
  remaining,
  challengeStatus,
  monthStats,
} from "./calendar.js";
import "./calendar.css";

const week = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const labels = {
  before: "Avant le premier défi",
  future: "À venir",
  done: "Réussi",
  today: "Aujourd’hui",
  catchup: "À rattraper",
  closed: "Terminé",
};
const icons = { done: Check, today: Crosshair, catchup: Clock3 };

export function Calendar({ state, initial, draft, rank, setup, start }) {
  const { day, epoch, games } = state;
  const [selected, select] = useState(initial ?? day);
  const swipe = useRef(null);
  const completed = new Map(
    games.filter((g) => g.day != null).map((g) => [g.day, g]),
  );
  const { first, last, year, name, cells } = monthGrid(selected);
  const { count, badges, series, cups, coins, records } = useMemo(
    () => monthStats(games, state.prizes || [], first, last),
    [games, state.prizes, first, last],
  );
  const status = (d) => challengeStatus(d, day, epoch, completed);
  const kind = status(selected);
  const game = completed.get(selected);
  const mode = game?.mode ?? daily(selected, epoch);
  const challenge = modes[mode];
  const resume = draft?.day === selected;
  const open = kind === "today" || kind === "catchup";
  const archived = kind === "done" || kind === "closed";
  const when =
    selected === day
      ? "Aujourd’hui"
      : selected === day - 1
        ? "Hier"
        : selected === day - 2
          ? "Avant-hier"
          : date(selected);
  function moveMonth(step) {
    const next = monthGrid(step < 0 ? first - 1 : last + 1);
    select(Math.max(next.first, Math.min(next.last, day)));
  }
  function onKey(e) {
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[
      e.key
    ];
    if (delta) select(selected + delta);
    else if (e.key === "PageUp" || e.key === "PageDown")
      moveMonth(e.key === "PageUp" ? -1 : 1);
    else if (e.key === "Home") select(first);
    else if (e.key === "End") select(last);
    else return;
    e.preventDefault();
    requestAnimationFrame(() =>
      document.querySelector(".monthGrid [aria-pressed=true]")?.focus(),
    );
  }
  const statusText =
    kind === "before"
      ? "Premier défi le " +
        date(epoch - 2, true) +
        " " +
        new Date((epoch - 2) * DAY).getUTCFullYear()
      : kind === "future"
        ? selected === day + 1
          ? "Demain"
          : "Dans " + (selected - day) + " jours"
        : game
          ? "Défi réussi · " + metric(mode, play(game).result)
          : kind === "closed"
            ? "Défi terminé"
            : remaining(selected);
  return (
    <section className="calendar">
      <div className="calHero">
        <h2 id="calendar-title">
          <CalendarDays size={17} />
          Calendrier des défis
        </h2>
        <h3 aria-live="polite" aria-atomic="true">
          {name} <span>{year}</span>
        </h3>
      </div>
      <div className="calBody">
        <div className="calTools">
          <div role="group" aria-label="Changer de mois">
            <button aria-label="Mois précédent" onClick={() => moveMonth(-1)}>
              <ChevronLeft size={20} />
            </button>
            <button onClick={() => select(day)}>Aujourd’hui</button>
            <button aria-label="Mois suivant" onClick={() => moveMonth(1)}>
              <ChevronRight size={20} />
            </button>
          </div>
          <span>
            <Trophy size={16} />
            {count} {count > 1 ? "défis réussis" : "défi réussi"}
          </span>
        </div>
        <div className="weekLabels" aria-hidden="true">
          {week.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <div
          role="group"
          aria-label={name + " " + year}
          className="monthGrid"
          key={first}
          onKeyDown={onKey}
          onTouchStart={(e) => {
            swipe.current = e.touches.length === 1 ? e.touches[0] : null;
          }}
          onTouchCancel={() => {
            swipe.current = null;
          }}
          onTouchEnd={(e) => {
            if (!swipe.current) return;
            const { clientX, clientY } = e.changedTouches[0];
            const dx = clientX - swipe.current.clientX,
              dy = clientY - swipe.current.clientY;
            swipe.current = null;
            if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6)
              moveMonth(dx < 0 ? 1 : -1);
          }}
        >
          {cells.map((d) => {
            const mark = status(d);
            const outside = d < first || d > last;
            const Mark = cups.has(d)
              ? Trophy
              : badges.has(d)
                ? Medal
                : icons[mark];
            const number = new Date(d * DAY).getUTCDate();
            const description =
              mark === "before"
                ? labels.before
                : modes[completed.get(d)?.mode ?? daily(d, epoch)].title +
                  ", " +
                  labels[mark];
            return (
              <button
                key={d}
                tabIndex={selected === d ? 0 : -1}
                className={"calDay " + mark + (outside ? " outside" : "")}
                aria-current={d === day ? "date" : undefined}
                aria-pressed={d === selected}
                aria-label={
                  date(d) +
                  ", " +
                  description +
                  (badges.has(d) ? ", record" : "") +
                  (cups.has(d) ? ", victoire du week-end" : "")
                }
                onClick={() => select(d)}
              >
                {number}
                {Mark && (
                  <Mark size={12} strokeWidth={2.8} aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
        <div className="calKey">
          {["today", "catchup", "done"].map((k) => {
            const Icon = icons[k];
            return (
              <span key={k} className={k}>
                <Icon size={14} strokeWidth={2.7} />
                {labels[k]}
              </span>
            );
          })}
        </div>
        <section
          aria-live="polite"
          aria-atomic="true"
          className={
            "calChoice tone" + (kind === "before" ? 3 : challenge.badge)
          }
        >
          <div key={selected} className="calDetail">
            {kind === "before" ? (
              <CalendarDays size={38} />
            ) : (
              <img src={"/badge" + challenge.badge + ".webp"} alt="" />
            )}
            <div>
              <span>
                {when}
                {[day, day - 1, day - 2].includes(selected)
                  ? " · " + date(selected, true)
                  : ""}
              </span>
              <h3>{kind === "before" ? "Aucun défi" : challenge.title}</h3>
              <small>{statusText}</small>
              {badges.has(selected) && (
                <small className="good">Record personnel ce jour-là</small>
              )}
              {series.has(selected) && (
                <small className="good">Série de 7 jours · +500 pièces</small>
              )}
              {cups.has(selected) && (
                <small className="good">Course gagnée · +300 pièces</small>
              )}
            </div>
          </div>
          {kind === "before" && (
            <button className="outline" onClick={() => select(epoch - 2)}>
              Voir le premier défi
              <ArrowRight size={17} />
            </button>
          )}
          {kind === "future" && (
            <div className="calLocked">
              <LockKeyhole size={14} />
              Ouverture à minuit, heure de Paris
            </div>
          )}
          {open && (
            <button
              className="primary"
              onClick={() => (resume ? start(draft) : setup(mode, selected))}
            >
              <Play size={16} fill="currentColor" />
              {resume
                ? "Reprendre le défi"
                : kind === "today"
                  ? "Relever le défi"
                  : "Rattraper le défi"}
            </button>
          )}
          {archived && (
            <button className="outline" onClick={() => rank(selected)}>
              Voir le classement
              <ArrowRight size={17} />
            </button>
          )}
        </section>
        {(coins > 0 || count > 0) && (
          <details className="calMonthStats">
            <summary>Bilan du mois · {coins} DartCoins</summary>
            <p>
              {records} record{records > 1 ? "s" : ""} personnel
              {records > 1 ? "s" : ""} en défi. Les médailles marquent les
              records par mode et les coupes, les courses gagnées entre amis.
            </p>
            <small>
              Défis, séries de sept jours et victoires du week-end uniquement.
              Les gains sont validés à la synchronisation avec ton compte.
            </small>
          </details>
        )}
      </div>
    </section>
  );
}
