import React, { useState } from "react";
import { Share2, Lock, ChevronRight } from "lucide-react";
import { breakdown, awards, picture, titles } from "./progress.js";
import { Board } from "./Board.jsx";
import { play, modes, metric } from "./game.js";
import "./features.css";
export function Medals({ unlocked }) {
  return (
    <div className="medals">
      {awards.map(([name, desc], i) => (
        <div key={i} className={unlocked[i] ? "won" : ""}>
          <img src={picture(i + 1)} alt="" />
          <strong>{name}</strong>
          <small>{desc}</small>
        </div>
      ))}
    </div>
  );
}
export function Level({ info, open }) {
  return (
    <button className="panel level" onClick={open}>
      <img width="62" src={picture(info.rank + 1)} alt="" />
      <div>
        <strong>
          {titles[info.rank]} · Niveau {info.level}
        </strong>
        <small>
          {info.xp} XP · {info.unlocked.filter(Boolean).length}/9 succès
        </small>
        <progress max="150" value={info.xp % 150} />
      </div>
      <ChevronRight />
    </button>
  );
}
export function Closet({ info, look, apply }) {
  const [style, edit] = useState(look),
    [error, set] = useState("");
  const choices = {
    theme: ["Électrique", "Classique", "Lagune", "Royal"],
    dart: ["Citron", "Glace", "Feu"],
    frame: ["Violet", "Cyan", "Or"],
    party: ["Éclats", "Néon", "Aurore"],
  };
  const labels = {
    theme: "Cible",
    dart: "Fléchettes",
    frame: "Cadre",
    party: "Victoire",
  };
  return (
    <>
      <h2>Mon équipement</h2>
      <Level
        info={info}
        open={() =>
          document
            .querySelector(".medals")
            ?.scrollIntoView({ behavior: "smooth" })
        }
      />
      <p>
        25 XP par partie, 50 XP de plus par défi et 100 par succès. Un niveau
        tous les 150 XP.
      </p>
      <strong>Avatar et titre</strong>
      <div className="picker">
        {[true, ...info.unlocked].map((ok, i) => (
          <button
            key={i}
            className={i === style.avatar ? "selected" : ""}
            title={i ? awards[i - 1][0] : "Ninja"}
            disabled={!ok}
            onClick={() => edit({ ...style, avatar: i })}
          >
            <img
              src={picture(i)}
              width="42"
              alt={i ? awards[i - 1][0] : "Ninja"}
            />
            {!ok && <Lock size={15} />}
          </button>
        ))}
      </div>
      <div className="demoBoard">
        <Board theme={style.theme} dart={style.dart} shots={[[0, 0]]} />
      </div>
      {Object.entries(choices).map(([field, list]) => (
        <div key={field}>
          <strong>{labels[field]}</strong>
          <div className="picker">
            {list.map((name, i) => {
              const level = field === "theme" ? [1, 1, 3, 6][i] : [1, 2, 4][i];
              return (
                <button
                  key={name}
                  disabled={info.level < level}
                  className={(style[field] || 0) === i ? "selected" : ""}
                  onClick={() => edit({ ...style, [field]: i })}
                >
                  {name}
                  {info.level < level ? " · Niv. " + level : ""}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      {error && <p role="alert">{error}</p>}
      <button
        className="primary wide"
        onClick={async () => {
          try {
            await apply(style);
          } catch (e) {
            set(e.message);
          }
        }}
      >
        Équiper
      </button>
      <h2 className="sectionTitle">Mes succès</h2>
      <Medals unlocked={info.unlocked} />
    </>
  );
}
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
export function Victory({ game, games }) {
  const after = breakdown(games),
    before = breakdown(games.filter((g) => g.id !== game.id));
  const [error, warn] = useState(false);
  return (
    <>
      <strong className="good">
        +{after.xp - before.xp} XP · Niveau {after.level}
      </strong>
      {awards.map(
        ([label], i) =>
          after.unlocked[i] &&
          !before.unlocked[i] && (
            <div className="reward" key={i}>
              <img src={picture(i + 1)} width="60" alt="" />
              {label} débloqué !
            </div>
          ),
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
