import React, { useEffect, useState } from "react";
import {
  ChevronRight,
  ChevronLeft,
  Crown,
  Trophy,
  RefreshCw,
  Gift,
  Play,
  Users,
  Globe,
} from "lucide-react";
import { date } from "./calendar.js";
import { saturday, liveWeekend } from "./weekend.js";
import { api } from "./ui.jsx";
import "./weekend.css";

const period = (start) => date(start, true) + " – " + date(start + 1, true);
export function RaceCard({ state, modal, compact = false }) {
  const start = saturday(state.day),
    open = liveWeekend(state.day) != null;
  const won = state.prizes?.[0]?.weekend === start;
  return (
    <button
      className={"raceCard" + (compact ? " compact" : "")}
      onClick={() => modal({ type: "weekend" })}
    >
      <img src="/weekend.webp" alt="" />
      <div>
        <small>
          {won
            ? "Coffre débloqué"
            : open
              ? "En cours · " + period(start)
              : "Résultats · " + period(start)}
        </small>
        <strong>Défi du week-end</strong>
        <span>
          {won
            ? "Voir mon cadeau"
            : open
              ? "15 fléchettes · Vise le centre"
              : "Prochaine course le " + date(start + 7, true)}
        </span>
      </div>
      <span className="circle">
        <ChevronRight size={20} />
      </span>
    </button>
  );
}
export function Weekend({
  state,
  modal,
  start,
  setup,
  look,
  apply,
  draft,
  go,
}) {
  const { user, day } = state,
    latest = saturday(day);
  const [week, choose] = useState(latest),
    [friends, tab] = useState(!!user),
    [data, set] = useState(null),
    [refresh, rerun] = useState(0),
    [message, warn] = useState("");
  const live = week === liveWeekend(day);
  const prize = state.prizes?.find((p) => p.weekend === week);
  const resume = week === draft?.weekend;
  useEffect(() => {
    let stale = false;
    set(null);
    warn("");
    if (!friends || user)
      api("weekend/" + week + "?friends=" + Number(friends))
        .then((result) => {
          if (!stale) set(result);
        })
        .catch((e) => {
          if (!stale) set({ error: e.message });
        });
    return () => {
      stale = true;
    };
  }, [week, friends, user?.id, refresh, day]);
  const me = data?.rows?.find((r) => r.id === user?.id);
  const gap = me && data.rows[0].result - me.result;
  const lead = me?.rank === 1 && data.count > 1;
  const first = saturday(state.epoch - 2);
  const playing = () =>
    start(
      resume
        ? draft
        : {
            id:
              crypto.randomUUID?.() ??
              Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
                b.toString(16).padStart(2, "0"),
              ).join(""),
            mode: "weekend",
            names: [user.name],
            turns: [],
            weekend: week,
            day: null,
          },
    );
  return (
    <div className="weekCup">
      <div className={"raceHero" + (prize ? " champion" : "")}>
        <div>
          <small>
            <Trophy size={15} />
            Défi du week-end
          </small>
          <h2>Course au bull</h2>
          <span>
            {live ? "Jusqu’à dimanche à 23 h 59" : "Classement final"}
          </span>
        </div>
        <img alt="" src="/weekend.webp" />
      </div>
      <div className="raceContent">
        <div className="raceDates">
          <button
            className="circle"
            aria-label="Week-end précédent"
            disabled={week <= first}
            onClick={() => choose(week - 7)}
          >
            <ChevronLeft size={18} />
          </button>
          <strong>
            {period(week)}
            <small>{new Date(week * 86400000).getUTCFullYear()}</small>
          </strong>
          <button
            className="circle"
            aria-label="Week-end suivant"
            disabled={week >= latest}
            onClick={() => choose(week + 7)}
          >
            <ChevronRight size={18} />
          </button>
          <button
            className="circle"
            aria-label="Actualiser la course"
            onClick={() => rerun(refresh + 1)}
          >
            <RefreshCw size={17} />
          </button>
        </div>
        {prize ? (
          <section className="goldGift">
            <img src="/awards/80.svg" width="72" alt="" />
            <div>
              <strong>Victoire entre amis !</strong>
              <small>{prize.result} pts · +250 XP · Fléchettes en or</small>
              <button
                disabled={look.dart === 3}
                onClick={async () => {
                  try {
                    await apply({ ...look, dart: 3 });
                  } catch (e) {
                    warn(e.message);
                  }
                }}
              >
                {look.dart === 3
                  ? "Fléchettes équipées"
                  : "Équiper les fléchettes"}
                <ChevronRight size={16} />
              </button>
              {message && <small>{message}</small>}
            </div>
          </section>
        ) : (
          <div className="racePrize">
            <Gift size={22} />
            <span>
              <strong>Fléchettes en or et 250 XP</strong>
              Termine en tête face à au moins un ami. Les premiers ex æquo
              gagnent tous le cadeau.
            </span>
          </div>
        )}
        <div className="tabs">
          <button
            className={friends ? "on" : ""}
            aria-pressed={friends}
            onClick={() => tab(true)}
          >
            <Users size={16} />
            Entre amis
          </button>
          <button
            className={!friends ? "on" : ""}
            aria-pressed={!friends}
            onClick={() => tab(false)}
          >
            <Globe size={16} />
            Monde
          </button>
        </div>
        <div aria-live="polite">
          {friends && !user ? (
            <p>Connecte-toi pour comparer tes scores avec tes amis.</p>
          ) : !data ? (
            <p>Chargement…</p>
          ) : data.error ? (
            <p role="alert">{data.error}</p>
          ) : (
            <>
              {data.count ? (
                <>
                  <div className="raceSummary">
                    <b>
                      {data.count} participant{data.count > 1 ? "s" : ""}
                    </b>
                    {me && (
                      <strong>
                        {live && gap
                          ? gap + " pts de retard"
                          : lead
                            ? "En tête"
                            : "Ta place · " +
                              me.rank +
                              (me.rank === 1 ? "er" : "e")}
                      </strong>
                    )}
                  </div>
                  <div className="raceTable">
                    {data.rows.map((r) => (
                      <div
                        key={r.id}
                        className={
                          "raceRow" + (r.id === user?.id ? " mine" : "")
                        }
                      >
                        <div className={"place p" + r.rank}>
                          {r.rank === 1 ? (
                            <Crown
                              size={18}
                              fill="currentColor"
                              aria-label="Premier"
                            />
                          ) : (
                            "#" + r.rank
                          )}
                        </div>
                        <span>
                          {r.name}
                          {r.id === user?.id ? " (toi)" : ""}
                        </span>
                        <b>
                          {r.result} <small>pts</small>
                        </b>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p>
                  {live
                    ? "Aucun score pour le moment. À toi de jouer !"
                    : "Aucune participation pour cette édition."}
                </p>
              )}
              {friends &&
                live &&
                user &&
                !state.links.some((l) => l.accepted) && (
                  <button className="link" onClick={() => go("friends")}>
                    Ajouter des amis
                    <ChevronRight size={15} />
                  </button>
                )}
            </>
          )}
        </div>
        <p className="raceRules">
          5 volées en solo. Le centre vaut 25 points, le cœur 50. Seul ton
          meilleur essai compte.{" "}
          {live
            ? "Ton pseudo et ton score seront publics. Enregistre-le avant la fin du dimanche, heure de Paris."
            : "La prochaine course ouvre le " + date(latest + 7) + "."}
        </p>
        {!user ? (
          <button
            className="primary wide"
            onClick={() => modal({ type: "auth" })}
          >
            Se connecter pour participer
          </button>
        ) : (
          live && (
            <button className="primary wide" onClick={playing}>
              <Play size={16} fill="currentColor" />
              {resume
                ? "Reprendre la course"
                : me
                  ? "Améliorer mon score"
                  : "Participer à la course"}
            </button>
          )
        )}
        <button className="link wide" onClick={() => setup("weekend", null)}>
          Partie libre · 1 à 3 joueurs
        </button>
      </div>
    </div>
  );
}
