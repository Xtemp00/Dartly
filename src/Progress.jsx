import { income } from "./rewards.js";
import { Coins } from "./Shop.jsx";
import React, { useState } from "react";
import { Share2 } from "lucide-react";
import { breakdown, awards, picture } from "./progress.js";
import { Board } from "./Board.jsx";
import { play, modes, metric } from "./game.js";
import "./features.css";
export { Medals, Level, Closet } from "./Collection.jsx";
export function Details({ games }) {
  const { hits, visits, tries, success, train, stats } = breakdown(games);
  return (
    <section className="panel padded advanced">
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
          Doubles réussis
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
          Chaque fléchette lancée avec un double direct disponible en double out
          ou un double imposé compte comme tentative.
        </small>
        {train && (
          <p className="good">
            À travailler · D{train.i} réussi {train.w} fois sur {train.n}.
          </p>
        )}
      </div>
      {hits.length > 0 && (
        <div>
          <Board heat={hits.filter((h) => h.n !== 0).map((h) => [h.x, h.y])} />
          <small>
            Les {Math.min(1200, hits.filter((h) => h.n !== 0).length)} derniers
            impacts · les zones chaudes indiquent les touches fréquentes.
          </small>
        </div>
      )}
    </section>
  );
}
async function shareGame(g) {
  const s = play(g),
    canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  canvas.width = 1080;
  canvas.height = 1350;
  const hero = new Image();
  hero.src = "/hero.webp";
  await hero.decode();
  ctx.fillStyle = "#181327";
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.drawImage(hero, -670, 0, 1900, 633);
  ctx.fillStyle = "white";
  ctx.font = 'italic 900 78px "Barlow Condensed"';
  ctx.fillText("DARTLY", 60, 105);
  ctx.font = "bold 44px Inter";
  ctx.fillText(modes[g.mode].title, 70, 760);
  ctx.fillStyle = "#c0fb46";
  ctx.font = 'italic 800 125px "Barlow Condensed"';
  ctx.fillText(
    s.result === null
      ? "PARTIE TERMINÉE"
      : metric(g.mode, s.result, g.names.length).toUpperCase(),
    70,
    930,
    935,
  );
  ctx.fillStyle = "white";
  ctx.font = "bold 37px Inter";
  ctx.fillText("Meilleure volée · " + s.players[0].best + " points", 70, 1050);
  ctx.font = "30px Inter";
  ctx.fillText(location.host, 70, 1270);
  const file = new File(
    [await new Promise((r) => canvas.toBlob(r))],
    "Dartly.png",
    { type: "image/png" },
  );
  if (navigator.canShare?.({ files: [file] }))
    return navigator.share({ files: [file] });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
export function Victory({ game, games, prizes, showCoins }) {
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
  const [error, warn] = useState(false);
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
      <button
        className="link"
        onClick={() =>
          shareGame(game).catch((e) => warn(e.name !== "AbortError"))
        }
      >
        <Share2 size={16} />
        Partager mon score
      </button>
      {error && <small>Partage indisponible sur cet appareil.</small>}
    </>
  );
}
