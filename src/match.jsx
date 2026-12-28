import { cosmetic } from "./catalog.js";
import { Trophy } from "lucide-react";
import { Voice } from "./Voice.jsx";
import { BullOption } from "./BullOption.jsx";
import { isDrill } from "./drills.js";
import { TrainingOptions, TrainingSummary } from "./Training.jsx";
import { Victory } from "./Progress.jsx";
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
import { play, modes, possible, finishes, metric, countDarts } from "./game.js";
import { Start, Log, Badge, Modal } from "./ui.jsx";
export function Library({ setup, modal }) {
  return (
    <>
      <h2 className="first">
        <Gamepad2 />
        Partie libre
      </h2>
      <p>
        Choisis un mode pour jouer seul ou à plusieurs sur le même appareil.
      </p>
      <button className="panel quick" onClick={() => modal({ type: "cup" })}>
        <Gamepad2 />
        Tournoi local · 4 ou 8 joueurs
        <ArrowRight />
      </button>
      <div className="grid2 library">
        {Object.entries(modes)
          .filter(([, m]) => !m.base)
          .map(([v, m]) => (
            <button
              key={v}
              className={"pastCard tone" + m.badge}
              onClick={() =>
                v === "weekend" ? modal({ type: "weekend" }) : setup(v, null)
              }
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
export function Setup({ mode: initialMode, day, user, start, suggestion }) {
  const [mode, chooseMode] = useState(
    day === null ? modes[initialMode].classic || initialMode : initialMode,
  );
  const [fullBull, setFullBull] = useState(!!modes[initialMode].fullBull);
  const base = modes[mode].base || mode;
  const variant = base + "-alt";
  const [drill, edit] = useState(() => ({
    n: 20,
    k: 0,
    rounds: 5,
    ...suggestion,
    seconds: mode === "timed" ? 300 : 0,
  }));
  const [names, setNames] = useState([
      user?.name || "Moi",
      "Joueur 2",
      "Joueur 3",
    ]),
    [count, setCount] = useState(modes[mode].min || 1);
  const canChooseBull = day === null && !!modes[mode + "-full"];
  const m = modes[mode],
    chosen = names.slice(0, count).map((n) => n.trim());
  return (
    <>
      <Badge id={m.badge} />
      <h2>{m.challengeTitle ?? m.title}</h2>
      <p>
        {m.desc}
        {mode === "weekend" ? " Partie libre sans classement." : ""}
      </p>
      {day === null && modes[variant] && (
        <label className="outRule">
          Finition
          <select value={mode} onChange={(e) => chooseMode(e.target.value)}>
            {[base, variant].map((id) => (
              <option key={id} value={id}>
                {modes[id].double ? "Double obligatoire" : "Libre"}
              </option>
            ))}
          </select>
        </label>
      )}
      {canChooseBull && (
        <BullOption checked={fullBull} onChange={setFullBull} />
      )}
      {m.fullBull && <BullOption checked />}
      {isDrill(mode) && <TrainingOptions value={drill} edit={edit} />}
      <strong>Joueurs sur cet appareil</strong>
      <div className="tabs">
        {["Solo", "Duo", "Trio"].map((t, i) => (
          <button
            key={i}
            disabled={i + 1 < (m.min || 1) || i + 1 > (m.max || 3)}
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
            mode: canChooseBull && fullBull ? mode + "-full" : mode,
            names: chosen,
            ...(isDrill(mode) ? { drill } : {}),
            ...(mode === "timed" ? { started: Date.now() } : {}),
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
export function Pad({ game, update, state }) {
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
    if (!input || !possible(value, m))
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
      <div className="quickScores">
        {[26, 45, 60, 81, 100, 140, 180].map((n) => (
          <button key={n} onClick={() => edit(String(n))}>
            {n}
          </button>
        ))}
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
      <div className="gameTools">
        <Voice
          total
          rules={m}
          turn={history.length}
          disabled={finish}
          accept={(n) => edit(String(n))}
        />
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
export function Result({
  state,
  modal,
  game,
  games,
  look,
  save,
  rank,
  go,
  setup,
  error,
  undo,
}) {
  const { winners, result, players } = play(game);
  const m = modes[game.mode],
    valid = game.day !== null && result !== null;
  if (game.cup)
    return (
      <div className="panel result narrow">
        <Badge id={2} />
        <h3>{winners[0].name} gagne !</h3>
        <button className="primary wide" onClick={() => go("cup")}>
          Voir le tableau
        </button>
      </div>
    );
  const past = games
    .filter(
      (g) =>
        g.id !== game.id &&
        g.mode === game.mode &&
        (!game.drill ||
          ["n", "k", "rounds", "seconds"].every(
            (key) => g.drill?.[key] === game.drill[key],
          )) &&
        countDarts(g.mode, g.names.length) ===
          countDarts(game.mode, players.length),
    )
    .map((g) => play(g).result)
    .filter((n) => n !== null);
  const best =
    result !== null &&
    !(game.mode === "bob" && result < 0) &&
    past.every((v) =>
      countDarts(game.mode, players.length) ? v > result : v < result,
    );
  const palette = cosmetic("theme", look?.theme)?.colors;
  const dart =
    cosmetic("dart", look?.dart)?.value ??
    [12, 14, 15, 16][look?.dart ?? 0] ??
    12;
  return (
    <div className={"panel result narrow party" + (look?.party || 0)}>
      <div className="impact" aria-hidden="true">
        <div
          className="board"
          style={
            palette
              ? {
                  "--ring": palette[0],
                  "--triple": palette[1],
                  "--double": palette[3],
                  "--dark": palette[4],
                  "--pale": palette[5],
                }
              : undefined
          }
        >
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
        <svg className="fissure" viewBox="-90 -90 180 180" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <path
              key={i}
              transform={"rotate(" + (i * 40 + (i % 3) * 7) + ")"}
              d={
                i % 2
                  ? "M0 0L-3 -14L8 -26L4 -39L18 -52L16 -76M4 -39L-9 -46L-14 -61"
                  : "M0 0L6 -11L-6 -23L-2 -37L-17 -50L-16 -75M-2 -37L5 -47L3 -62"
              }
            />
          ))}
        </svg>
        <img
          className="winningDart"
          src={"/shop/dart-" + dart + ".svg"}
          alt=""
        />
        <div className="shock" />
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
        <span className={best ? "recordTag good" : "good"}>
          {best && <Trophy size={16} />}
          {best ? "Record personnel !" : m.title}
        </span>
        <h2>
          {valid
            ? "Défi réussi !"
            : players.length > 1
              ? winners.map((p) => p.name).join(" & ") + " · Victoire !"
              : game.mode === "bob" && result < 0
                ? "Éliminé !"
                : "Partie terminée !"}
        </h2>
        <h3 className={best ? "recordTotal" : ""}>
          {metric(game.mode, result ?? winners[0].darts, players.length)}
        </h3>
        {game.ghost && (
          <div className="rivalry">
            <h3>
              {result === game.ghost.result
                ? "Égalité"
                : result > game.ghost.result === !!m.rounds
                  ? "Fantôme battu !"
                  : "Le fantôme l’emporte"}
            </h3>
            <small>
              {game.ghost.name} · {metric(game.mode, game.ghost.result)}
            </small>
          </div>
        )}
        {game.drill && <TrainingSummary game={game} />}
        {players.map((p, i) => (
          <p key={i}>
            {p.name} ·{" "}
            {m.precise
              ? p.score + " pts · " + p.darts + " fléchettes"
              : p.points + " pts · Meilleure volée " + p.best}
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
            {(valid || game.duel || game.weekend != null) && (
              <button
                className="outline"
                onClick={() =>
                  save({ ...game, day: null, duel: null, weekend: null })
                }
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
            <Victory
              avatar={look?.avatar}
              record={best}
              game={game}
              games={games}
              prizes={state.prizes}
              showCoins={state.user && !state.offline && !state.unsynced}
            />
            {game.weekend != null && state.offline && (
              <p>Reconnecte-toi avant la clôture pour classer ton score.</p>
            )}
            <button
              className="primary"
              onClick={() =>
                valid
                  ? rank(game.day)
                  : game.weekend != null
                    ? modal({ type: "weekend" })
                    : game.duel
                      ? go("friends")
                      : setup(game.mode, game.day, game.drill)
              }
            >
              {valid
                ? "Voir le classement"
                : game.weekend != null
                  ? "Voir la course"
                  : game.duel
                    ? "Voir le duel"
                    : "Rejouer"}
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
