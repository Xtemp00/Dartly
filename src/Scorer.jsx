import { Voice } from "./Voice.jsx";
import { Camera, Tv } from "lucide-react";
import { gapToGhost } from "./ghost.js";
import { Ghost } from "lucide-react";
import { TimerBar } from "./Training.jsx";
import { playCue } from "./feedback.js";
import { preview, cricketZones, sectors } from "./practice.js";
import {
  CricketLegend,
  CricketSheet,
  CricketDart,
  marksLabel,
} from "./Cricket.jsx";
import React, { useEffect, useState } from "react";
import {
  Target,
  Undo2,
  Keyboard,
  Volume2,
  VolumeX,
  Check,
  X,
  Pause,
  CircleHelp,
  ChevronRight,
} from "lucide-react";
import { modes, play } from "./game.js";
import { visit, decode, checkout, miss, oneDartOuts } from "./darts.js";
import { Board } from "./Board.jsx";
import { Log } from "./ui.jsx";
import { Pad } from "./match.jsx";
import "./target.css";
const Vision = React.lazy(() => import("./vision/Vision.jsx"));
function speak(value) {
  try {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    const voice = new SpeechSynthesisUtterance(
      value === 180 ? "One hundred and eighty!" : value + " points",
    );
    voice.lang = value === 180 ? "en-GB" : "fr-FR";
    voice.rate = value === 180 ? 0.81 : 1;
    voice.pitch = 0.8;
    speechSynthesis.cancel();
    speechSynthesis.speak(voice);
  } catch {
    /* Announcements must never prevent a score being saved. */
  }
}
function keepAwake() {
  let lock,
    done = false;
  async function request() {
    if (navigator.wakeLock && document.visibilityState === "visible") {
      try {
        lock = await navigator.wakeLock.request("screen");
        if (done) lock.release();
      } catch {}
    }
  }
  request();
  document.addEventListener("visibilitychange", request);
  return () => {
    done = true;
    lock?.release();
    document.removeEventListener("visibilitychange", request);
  };
}
export function Scorer({
  game,
  update,
  pause,
  modal,
  style = {},
  beginner = false,
  extra,
  broadcast,
}) {
  const state = play(game),
    { history, players, active } = state,
    p = players[active],
    m = modes[game.mode];
  const [vision, setVision] = useState(false);
  const [keyboard, switchInput] = useState(
    !game.pending?.length && localStorage.getItem("pad") === "1" && !m.precise,
  );
  const [sound, setSound] = useState(localStorage.getItem("voice") === "1");
  const [flash, setFlash] = useState(""),
    [editing, setEdit] = useState(-1);
  useEffect(keepAwake, []);
  useEffect(() => {
    if (flash) {
      const t = setTimeout(() => setFlash(""), 1300);
      return () => clearTimeout(t);
    }
  }, [flash]);
  const shots = game.pending || [];
  const v = m.precise
      ? preview(game.mode, state, shots)
      : visit(p.score, shots, m),
    last = history.at(-1);
  const zones =
    game.mode === "cricket" ? cricketZones(v.players, active) : null;
  const soloCricket = zones && players.length === 1;
  if (m.precise)
    extra = {
      preview: v,
      hint: editing >= 0 ? "Remplace la fléchette" : v.hint,
      aim: v.aim,
      detail: zones ? (
        <CricketSheet players={v.players} active={active} zones={zones} />
      ) : game.mode === "killer" ? (
        <div className="killer">
          {v.players.map((o) => (
            <small key={o.name}>
              {o.name} · {o.number} {o.killer ? "⚡" : ""} · {o.score} ♥
            </small>
          ))}
        </div>
      ) : null,
    };
  const canFinish = !m.rounds && !m.precise && !v.ready && editing < 0;
  const outs = canFinish ? oneDartOuts(v.remaining, m) : [];
  const route =
    canFinish && !outs.length
      ? checkout(v.remaining, 3 - shots.length, m.double, beginner, m.fullBull)
      : [];
  function change(next) {
    const before =
      next.turns.length === game.turns.length + 1
        ? play(next).history.at(-1)
        : null;
    if (before) {
      if (before.points === 180) playCue("max");
      else if (play(next).done) playCue("win");
      if (before.points >= 100 || before.bust)
        setFlash(
          before.bust
            ? "Volée annulée"
            : before.points === 180
              ? "180 !"
              : before.points + " points",
        );
    }
    setEdit(-1);
    update({ ...next, pending: [], declared: 0 });
    if (before && sound) speak(before.points);
  }
  function setShots(list, mask = game.declared || 0) {
    update({
      ...game,
      pending: list,
      declared: mask & ((1 << list.length) - 1),
    });
  }
  function hit(xy, voice = false, slot = editing) {
    if (v.ready && slot < 0) return;
    const bull = decode(xy, m).value === 50;
    playCue(bull ? "bull" : "dart");
    if (bull && !zones) setFlash("Bull !");
    const list =
      slot === -1 ? [...shots, xy] : shots.map((s, i) => (i === slot ? xy : s));
    if (slot >= 0) {
      for (let i = 1; i < list.length; i++)
        if (
          (m.precise
            ? preview(game.mode, state, list.slice(0, i))
            : visit(p.score, list.slice(0, i), m)
          ).ready
        ) {
          list.length = i;
          break;
        }
    }
    setEdit(-1);
    const flag = 1 << (slot < 0 ? shots.length : slot);
    const mask =
      voice === true
        ? (game.declared || 0) | flag
        : (game.declared || 0) & ~flag;
    setShots(list, mask);
  }
  function undo() {
    setEdit(-1);
    if (shots.length) setShots(shots.slice(0, -1));
    else if (last)
      update({
        ...game,
        pending: last.shots || [],
        declared: last.declared || 0,
        turns: game.turns.slice(0, -1),
      });
  }
  function validate() {
    if (!v.ready) return;
    const t = {
      value: v.value,
      ...(game.mode === "timed"
        ? {
            elapsed: Math.max(
              state.elapsed,
              Math.ceil((Date.now() - game.started) / 1000),
            ),
          }
        : {}),
      shots,
      ...(game.declared ? { declared: game.declared } : {}),
      ...(v.finish ? { darts: shots.length } : {}),
      ...(v.bust ? { miss: true } : {}),
    };
    change({ ...game, turns: [...game.turns, t] });
  }
  const shadow = game.ghost && gapToGhost(game.ghost, p);
  const toggle = () => {
    switchInput(!keyboard);
    localStorage.setItem("pad", keyboard ? "0" : "1");
  };
  const text =
    editing >= 0
      ? "Corrige la fléchette " + (editing + 1)
      : v.bust
        ? "Score dépassé · volée annulée"
        : v.finish
          ? "Finition réussie !"
          : v.ready
            ? "Volée complète"
            : shots.length
              ? "Fléchette " + (shots.length + 1) + " sur 3"
              : "Touche la cible ou maintiens pour zoomer";
  return (
    <section className={zones ? "arena cricketGame" : "arena"}>
      <div className="arenaTop">
        <button className="circle" aria-label="Mettre en pause" onClick={pause}>
          <Pause size={18} />
        </button>
        <div>
          <small>
            {shadow
              ? "Fantôme · Libre"
              : game.weekend != null
                ? "Course classée"
                : game.day === null
                  ? "Partie libre"
                  : "Défi quotidien"}
            {zones && !soloCricket && " · Volée " + (p.rounds + 1)}
            {m.fullBull && (m.double ? " · Double" : " · Libre")}
          </small>
          <h2>
            {m.fullBull ? (
              <>
                {m.start}
                <span className="fullBullBadge">Bull 50</span>
              </>
            ) : (
              m.title
            )}
          </h2>
        </div>
        <button
          className={"circle " + (sound ? "good" : "")}
          aria-pressed={sound}
          aria-label="Annonce vocale"
          onClick={() => {
            localStorage.setItem("voice", sound ? "0" : "1");
            setSound(!sound);
          }}
        >
          {sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
        </button>
        <button
          className="circle"
          aria-label="Règles"
          onClick={() => modal({ type: "rules", mode: game.mode })}
        >
          <CircleHelp size={20} />
        </button>
      </div>
      <div className="arenaLayout">
        <div className="players">
          {players.map((pl, i) => (
            <div key={i} className={i === active ? "live" : ""}>
              <div>
                <small>{pl.name}</small>
                {i === active && (!zones || soloCricket) && (
                  <span>
                    Volée {pl.rounds + 1}
                    {m.rounds ? " / " + (game.drill?.rounds ?? m.rounds) : ""}
                  </span>
                )}
              </div>
              {soloCricket ? (
                <b className="cricketCount" aria-live="polite">
                  <small>Secteurs fermés</small>
                  {sectors.filter((n) => zones[n] === "closed").length} /{" "}
                  {sectors.length}
                </b>
              ) : (
                <b>{pl.score}</b>
              )}
              {i === active && shots.length > 0 && v.remaining !== pl.score && (
                <>
                  <ChevronRight size={16} />
                  <b className="good">{v.remaining}</b>
                </>
              )}
            </div>
          ))}
          {shadow && (
            <div className="shadowScore">
              <div>
                <small>
                  <Ghost size={14} /> {game.ghost.name}
                </small>
                <span>
                  {shadow.ended
                    ? "Terminé"
                    : p.rounds === 0
                      ? "À battre"
                      : shadow.delta === 0
                        ? "Égalité"
                        : (shadow.delta > 0 ? "+" : "") + shadow.delta + " pts"}
                </span>
              </div>
              <b key={p.rounds}>{shadow.score}</b>
            </div>
          )}
        </div>
        <div className="hints">
          {zones && editing < 0 ? (
            <CricketLegend solo={soloCricket} />
          ) : m.precise ? (
            extra.hint
          ) : outs.length ? (
            <div className="oneOut" role="status">
              <Target size={17} /> Sortie en 1
              {outs.map(({ label }, i) => (
                <React.Fragment key={label}>
                  {i > 0 && <span>ou</span>}
                  <b>{label}</b>
                </React.Fragment>
              ))}
            </div>
          ) : route.length ? (
            <>
              <Target size={16} /> Finition{" "}
              {route.map((s, i) => (
                <b key={i}>{s}</b>
              ))}
            </>
          ) : (
            <>
              <Target size={16} />
              {keyboard ? "Entre le total de la volée" : text}
            </>
          )}
        </div>
        <div className="stage">
          {keyboard ? (
            <div className="panel keypad">
              <Pad game={game} update={change} state={state} />
            </div>
          ) : (
            <Board
              theme={style.theme}
              dart={style.dart}
              impact={style.impact}
              shots={shots}
              onHit={hit}
              aim={extra?.aim}
              cricket={zones}
              rules={m}
              outs={outs}
            />
          )}
          {flash && !outs.length && (
            <div
              className={
                "shout" +
                (flash === "180 !"
                  ? " maximum"
                  : flash === "Bull !"
                    ? " bullShot"
                    : "")
              }
              key={flash}
            >
              {flash === "180 !" &&
                [0, 1, 2].map((n) => (
                  <img
                    alt=""
                    key={n}
                    style={{ "--n": n }}
                    src={
                      "/shop/dart-" +
                      (style.dart >= 4 ? style.dart : 12) +
                      ".svg"
                    }
                  />
                ))}
              {flash}
            </div>
          )}
        </div>
        <div className="controls">
          {game.mode === "timed" && <TimerBar game={game} />}
          {extra?.detail}
          {!keyboard && (
            <>
              <div className="throwLine">
                <span>Ta volée</span>
                <strong aria-live="polite">
                  {zones && (
                    <small className="throwMarks">{marksLabel(v.marks)}</small>
                  )}
                  {!soloCricket && (
                    <>
                      {m.precise ? v.points : v.value} <small>pts</small>
                    </>
                  )}
                </strong>
              </div>
              <div className="darts">
                {[0, 1, 2].map((i) => {
                  const h = shots[i] && decode(shots[i], m);
                  return (
                    <button
                      key={i}
                      aria-label={
                        "Fléchette " + (i + 1) + (h ? " " + h.label : "")
                      }
                      className={
                        editing === i ||
                        (editing < 0 && !v.ready && i === shots.length)
                          ? "next"
                          : ""
                      }
                      disabled={!h}
                      onClick={() => setEdit(editing === i ? -1 : i)}
                    >
                      {h && zones ? (
                        <CricketDart label={h.label} hit={v.cricketHits[i]} />
                      ) : h ? (
                        <>
                          <span>{h.label}</span>
                          <b>{h.value}</b>
                        </>
                      ) : (
                        <>
                          <img src="/dart.svg" width="18" alt="" /> {i + 1}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="arenaBtns">
                <button
                  onClick={undo}
                  className="outline"
                  aria-label={
                    shots.length
                      ? "Retirer une fléchette"
                      : "Annuler la dernière volée"
                  }
                  disabled={!shots.length && !last}
                >
                  <Undo2 size={20} />
                </button>
                <button
                  onClick={() => hit(miss)}
                  disabled={v.ready && editing < 0}
                  className="outline"
                >
                  <X size={17} />
                  Raté
                </button>
                <button
                  onClick={validate}
                  disabled={!v.ready || editing >= 0}
                  className="primary"
                >
                  <Check size={18} />
                  Valider
                </button>
              </div>
            </>
          )}
          {!m.precise && (
            <button
              className="link toggle"
              disabled={shots.length > 0}
              onClick={toggle}
            >
              {keyboard ? (
                <>
                  <Target size={16} />
                  Afficher la cible
                </>
              ) : (
                <>
                  <Keyboard size={17} />
                  Clavier et scores rapides
                </>
              )}
            </button>
          )}
          <div className="gameTools">
            {!keyboard && (
              <button
                onClick={() => {
                  setEdit(-1);
                  setVision(true);
                }}
              >
                <Camera size={16} />
                Dartly Vision
              </button>
            )}
            {!keyboard && !vision && (
              <Voice
                rules={m}
                turn={
                  game.id +
                  "-" +
                  history.length +
                  "-" +
                  shots.length +
                  "-" +
                  editing
                }
                disabled={v.ready && editing < 0}
                accept={(xy) => hit(xy, true)}
              />
            )}
            {broadcast?.allowed && (
              <button
                className={broadcast.room ? "broadcasting" : ""}
                onClick={() => modal({ type: "tv" })}
              >
                <Tv size={16} /> {broadcast.room ? "En diffusion" : "Mode TV"}
              </button>
            )}
          </div>
          {last && (
            <details className="turnLog">
              <summary>
                Dernière volée · {game.names[last.player]} ·{" "}
                {zones && marksLabel(last.marks)}
                {zones && !soloCricket && " · "}
                {!soloCricket && (last.bust ? "Annulée" : last.points + " pts")}
              </summary>
              <Log game={game} />
            </details>
          )}
        </div>
      </div>
      {vision && (
        <React.Suspense
          fallback={<small role="status">Ouverture de Vision…</small>}
        >
          <Vision
            close={setVision}
            shots={shots}
            declared={game.declared || 0}
            player={p}
            rules={m}
            outs={outs}
            hint={
              extra?.hint ||
              (outs.length
                ? "Sortie en 1 · " + outs.map((o) => o.label).join(" ou ")
                : route.join(" · "))
            }
            v={v}
            hit={hit}
            undo={undo}
            validate={validate}
            flash={outs.length ? "" : flash}
          />
        </React.Suspense>
      )}
    </section>
  );
}
