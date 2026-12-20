import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Pause,
  Delete,
  Undo2,
  Check,
  Gamepad2,
  CircleHelp,
} from "lucide-react";
import { play, modes, possible, finishes, metric } from "./game.js";
import { Start, Log, Badge, Modal } from "./ui.jsx";
export function Library({ setup }) {
  return (
    <>
      <h2 className="first">
        <Gamepad2 />
        Partie libre
      </h2>
      <p>
        Choisis un mode pour jouer seul ou à plusieurs sur le même appareil.
      </p>
      <div className="grid2 library">
        {Object.entries(modes).map(([v, m]) => (
          <button
            key={v}
            className={"pastCard tone" + m.badge}
            onClick={() => setup(v, null)}
          >
            <Badge id={m.badge} />
            <div>
              <h3>{m.title}</h3>
              <small>{m.desc}</small>
            </div>
            <span className="circle">
              <ArrowRight />
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
export function Setup({ mode, day, user, start }) {
  const [names, setNames] = useState([
      user?.name || "Moi",
      "Joueur 2",
      "Joueur 3",
    ]),
    [count, setCount] = useState(1);
  const m = modes[mode],
    chosen = names.slice(0, count).map((n) => n.trim());
  return (
    <>
      <Badge id={m.badge} />
      <h2>{m.title}</h2>
      <p>{m.desc}</p>
      <strong>Joueurs sur cet appareil</strong>
      <div className="tabs">
        {["Solo", "Duo", "Trio"].map((t, i) => (
          <button
            key={i}
            className={count === i + 1 ? "on" : ""}
            onClick={() => setCount(i + 1)}
          >
            {t}
          </button>
        ))}
      </div>
      {count > 1 &&
        chosen.map((n, i) => (
          <label key={i}>
            Joueur {i + 1}
            <input
              value={names[i]}
              maxLength={18}
              disabled={i === 0 && !!user}
              onFocus={(e) => e.target.select()}
              onChange={(e) =>
                setNames(names.map((v, j) => (i === j ? e.target.value : v)))
              }
            />
          </label>
        ))}
      {day !== null && (
        <p>
          {count > 1
            ? "Seul le premier joueur peut valider ce défi. " +
              (!m.rounds ? "Il doit gagner la partie. " : "")
            : ""}
          {user
            ? "Ton pseudo et ton résultat seront visibles au classement."
            : "En invité, tes scores restent sur cet appareil."}
        </p>
      )}
      <Start
        disabled={chosen.includes("") || new Set(chosen).size !== count}
        onClick={() =>
          start({
            mode,
            names: chosen,
            turns: [],
            day,
            id:
              crypto.randomUUID?.() ??
              Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
                b.toString(16).padStart(2, "0"),
              ).join(""),
          })
        }
      >
        Commencer
      </Start>
    </>
  );
}
function Pad({ game, update, state }) {
  const [input, setInput] = useState(""),
    [error, warn] = useState(""),
    [finish, setFinish] = useState(false);
  const { players, active, history } = state,
    p = players[active],
    mode = game.mode,
    m = modes[mode],
    value = Number(input);
  const edit = (v) => {
    warn("");
    setInput(v);
  };
  function record(turn) {
    update({ ...game, turns: [...game.turns, turn] });
    edit("");
    setFinish(false);
  }
  function submit() {
    if (!input || !possible(value))
      return warn("Entre une volée réalisable de 0 à 180 points.");
    if (!m.rounds && value === p.score) return setFinish(true);
    record({ value });
  }
  function key(k) {
    if (finish) return;
    if (k === "Enter") return submit();
    if (k === "Backspace") return edit(input.slice(0, -1));
    if (/^\d$/.test(k) && input.length < 3) edit(input === "0" ? k : input + k);
  }
  useEffect(() => {
    const fn = (e) => {
      if (
        document.querySelector("dialog[open]") ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.repeat
      )
        return;
      if (e.key === "Enter" || e.key === "Backspace" || /^\d$/.test(e.key)) {
        e.preventDefault();
        key(e.key);
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  });
  const last = history.at(-1),
    options = finishes(mode, value);
  return (
    <>
      <div className="scoreLine">
        <small>
          Volée {p.rounds + 1}
          {m.rounds ? " / " + m.rounds : ""} · {p.name}
        </small>
        <output>{input || "—"}</output>
        <button aria-label="Effacer" onClick={() => key("Backspace")}>
          <Delete />
        </button>
      </div>
      <div className="notice" role="status">
        {error ||
          (last
            ? last.bust
              ? "Volée annulée · score inchangé"
              : last.points + " points pour " + game.names[last.player]
            : "Saisis le total de ta volée")}
      </div>
      <div className="pad">
        {[
          "1",
          "2",
          "3",
          "4",
          "5",
          "6",
          "7",
          "8",
          "9",
          "undo",
          "0",
          "Enter",
        ].map((k) => (
          <button
            disabled={k === "undo" && !history.length}
            aria-label={
              k === "undo"
                ? "Annuler la dernière volée"
                : k === "Enter"
                  ? "Valider"
                  : k
            }
            className={k === "Enter" ? "primary" : ""}
            key={k}
            onClick={() => {
              if (k !== "undo") return key(k);
              edit("");
              update({ ...game, turns: game.turns.slice(0, -1) });
            }}
          >
            {k === "undo" ? <Undo2 /> : k === "Enter" ? <Check /> : k}
          </button>
        ))}
      </div>
      {finish && (
        <Modal close={() => setFinish(false)}>
          <h2>Finition à {value}</h2>
          <p>
            {options.length
              ? "En combien de fléchettes as-tu terminé" +
                (m.double ? " sur un double" : "") +
                " ?"
              : "Impossible de terminer sur un double avec cette volée."}
          </p>
          {!!options.length && (
            <div className="tabs">
              {options.map((d) => (
                <button key={d} onClick={() => record({ value, darts: d })}>
                  {d}
                </button>
              ))}
            </div>
          )}
          {m.double && (
            <button
              className="outline wide"
              onClick={() => record({ value, miss: true })}
            >
              Double manqué · annuler la volée
            </button>
          )}
        </Modal>
      )}
    </>
  );
}
export function Match({ game, update, pause, modal }) {
  const state = play(game),
    m = modes[game.mode];
  return (
    <section className="narrow match">
      <div className="sectionTitle first">
        <button onClick={pause} className="circle" aria-label="Mettre en pause">
          <Pause size={18} />
        </button>
        <h2>{m.title}</h2>
        <button
          aria-label="Règles"
          onClick={() => modal({ type: "rules", mode: game.mode })}
          className="circle"
        >
          <CircleHelp size={20} />
        </button>
      </div>
      <div className="scores">
        {state.players.map((p, i) => (
          <div
            key={i}
            className={"panel " + (state.active === i ? "turn" : "")}
          >
            <small>{p.name}</small>
            <h3 key={p.score}>{p.score}</h3>
            <small>{m.rounds ? "points" : "restants"}</small>
          </div>
        ))}
      </div>
      <section className="panel keypad">
        <Pad game={game} update={update} state={state} />
      </section>
      {!!game.turns.length && (
        <details className="panel padded">
          <summary>Volées ({game.turns.length})</summary>
          <Log game={game} />
        </details>
      )}
    </section>
  );
}
export function Result({ game, games, save, rank, go, setup, error, undo }) {
  const { winners, result, players } = play(game);
  const m = modes[game.mode],
    valid = game.day !== null && result !== null;
  const past = games
    .filter((g) => g.id !== game.id && g.mode === game.mode)
    .map((g) => play(g).result)
    .filter((n) => n !== null);
  const best =
    result !== null && past.every((v) => (m.rounds ? v < result : v > result));
  return (
    <div className="panel result narrow">
      <div className="impact" aria-hidden="true">
        <div className="board">
          {Array.from({ length: 20 }, (_, i) => (
            <span
              key={i}
              style={{
                "--angle": i * 18 + "deg",
                "--length": 90 + ((i * 13) % 70) + "px",
              }}
            />
          ))}
        </div>
        <img src="/badge1.webp" alt="" />
        {Array.from({ length: 28 }, (_, i) => (
          <i
            key={i}
            style={{
              "--angle": i * 137 + "deg",
              "--length": 80 + ((i * 7) % 96) + "px",
            }}
          />
        ))}
      </div>
      <div className="reveal">
        <span className="good">{best ? "Record personnel !" : m.title}</span>
        <h2>
          {valid
            ? "Défi réussi !"
            : players.length > 1
              ? winners.map((p) => p.name).join(" & ") + " · Victoire !"
              : "Partie terminée !"}
        </h2>
        <h3>{metric(game.mode, result ?? winners[0].darts)}</h3>
        {players.map((p, i) => (
          <p key={i}>
            {p.name} · {p.points} pts · Meilleure volée {p.best}
          </p>
        ))}
        {game.day !== null && !valid && (
          <p>
            Le premier joueur doit finir à zéro pour valider ce défi. Partie
            enregistrée en jeu libre.
          </p>
        )}
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button className="primary" onClick={() => save(game)}>
              Réessayer
            </button>
            {valid && (
              <button
                className="outline"
                onClick={() => save({ ...game, day: null })}
              >
                Sauver en partie libre
              </button>
            )}
            <button className="link" onClick={undo}>
              Corriger la saisie
            </button>
          </>
        ) : games.some((g) => g.id === game.id) ? (
          <>
            <button
              className="primary"
              onClick={() =>
                valid ? rank(game.day) : setup(game.mode, game.day)
              }
            >
              {valid ? "Voir le classement" : "Rejouer"}
              <ArrowRight size={18} />
            </button>
            <button className="link" onClick={() => go("home")}>
              Retour à l’accueil
            </button>
          </>
        ) : (
          <p>Enregistrement…</p>
        )}
      </div>
    </div>
  );
}
