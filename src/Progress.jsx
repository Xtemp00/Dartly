import { festivalTitle } from "./events.js";
import { income } from "./rewards.js";
import { Coins } from "./Shop.jsx";
import React from "react";
import { Share } from "./Share.jsx";
import { breakdown, awards, picture } from "./progress.js";

import "./features.css";
export { Medals, Level, Closet } from "./Collection.jsx";
export function Details({ games }) {
  const { hits, visits, tries, success, train, stats } = breakdown(games);
  return (
    <section className="panel padded coachRecords">
      <div>
        <h2>Précision</h2>
        <p>{hits.length} impacts et ratés enregistrés sur la cible</p>
        <div className="records">
          {[60, 100, 140, 180].map((n) => (
            <div key={n}>
              <small>
                {n}
                {n !== 180 ? "+" : ""}
              </small>
              <b>{visits.filter((v) => v >= n).length}</b>
            </div>
          ))}
        </div>
        <div className="listItem">
          Meilleure finition
          <div />
          <b>{stats.maxFinish || "—"}</b>
        </div>
        <div className="listItem">
          Doubles convertis
          <div />
          <b>
            {tries
              ? Math.round((success / tries) * 100) +
                " % · " +
                success +
                "/" +
                tries
              : "—"}
          </b>
        </div>
        <small>
          Chaque fléchette avec un double direct disponible ou imposé compte
          ici, même si tu as choisi une autre zone.
        </small>
        {train && (
          <p className="good">
            À travailler · D{train.i} réussi {train.w} fois sur {train.n}.
          </p>
        )}
      </div>
    </section>
  );
}
export function Victory({ game, games, prizes, showCoins, avatar, record }) {
  const after = breakdown(games, prizes),
    before = breakdown(
      games.filter((g) => g.id !== game.id),
      prizes,
    );
  const gain =
    income(games, after).coins -
    income(
      games.filter((g) => g.id !== game.id),
      before,
    ).coins;

  return (
    <>
      <strong
        className={"good" + (after.level > before.level ? " levelUp" : "")}
      >
        {after.level > before.level ? "Niveau supérieur ! · " : ""}+
        {after.xp - before.xp} XP · Niveau {after.level}
      </strong>
      {showCoins && gain > 0 && (
        <div className="giftCoins">
          +<Coins value={gain} />
        </div>
      )}
      {after.event.items
        .filter((id) => !before.event.items.includes(id))
        .map((id) => (
          <div key={id} className="rewardStrip">
            <span>
              <img src={picture(id)} alt="" width="58" />
              Avatar · {festivalTitle(id)}
            </span>
          </div>
        ))}
      {after.unlocked.some((ok, i) => ok && !before.unlocked[i]) && (
        <div className="rewardStrip" aria-label="Succès débloqués">
          {awards.map(
            ({ name }, i) =>
              after.unlocked[i] &&
              !before.unlocked[i] && (
                <span key={i}>
                  <img src={picture(i + 1)} alt="" width="56" />
                  {name}
                </span>
              ),
          )}
        </div>
      )}
      <Share
        game={game}
        avatar={avatar}
        record={record}
        newAwards={after.unlocked.flatMap((ok, i) =>
          ok && !before.unlocked[i] ? [i] : [],
        )}
      />
    </>
  );
}
