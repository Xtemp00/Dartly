import React, { useEffect, useState } from "react";
import { Timer, Target } from "lucide-react";
import {
  durations,
  drillLengths,
  sectorsToAim,
  clockText,
  targetLabel,
} from "./drills.js";

export function TrainingOptions({ value, edit }) {
  const { n, k, rounds, seconds } = value;
  return (
    <div className="trainingOptions">
      <label>
        Zone visée
        <select
          value={n}
          onChange={(e) => {
            const next = Number(e.target.value);
            edit({ ...value, n: next, k: next === 25 && k === 3 ? 0 : k });
          }}
        >
          {sectorsToAim.map((v) => (
            <option key={v} value={v}>
              {v === 25 ? "Centre" : v}
            </option>
          ))}
        </select>
      </label>
      <label>
        Anneau
        <select
          value={k}
          onChange={(e) => edit({ ...value, k: Number(e.target.value) })}
        >
          {(n === 25
            ? ["Tout", "25 extérieur", "Bull"]
            : ["Tout", "Simple", "Double", "Triple"]
          ).map((label, i) => (
            <option key={i} value={i}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Volées
        <select
          value={rounds}
          onChange={(e) => edit({ ...value, rounds: Number(e.target.value) })}
        >
          {drillLengths.map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </label>
      {seconds !== 0 && (
        <label>
          Temps visé
          <select
            value={seconds}
            onChange={(e) =>
              edit({ ...value, seconds: Number(e.target.value) })
            }
          >
            {durations.map((v) => (
              <option key={v} value={v}>
                {v / 60} min
              </option>
            ))}
          </select>
        </label>
      )}
      <small>
        <Target size={15} />
        {targetLabel(value)} · {rounds * 3} fléchettes
      </small>
      {seconds !== 0 && (
        <small>
          Le chrono inclut la saisie et continue en pause. Termine à ton rythme,
          même hors délai.
        </small>
      )}
    </div>
  );
}
export function TimerBar({ game }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  const left = game.drill.seconds - Math.floor((now - game.started) / 1000);
  return (
    <div className={"drillTime" + (left < 0 ? " late" : "")}>
      <Timer size={15} />
      {left < 0 ? "Délai dépassé · +" : ""}
      {clockText(Math.abs(left))}
    </div>
  );
}
export function TrainingSummary({ game }) {
  const elapsed = game.turns.at(-1)?.elapsed;
  return (
    <p>
      {targetLabel(game.drill)} · {game.drill.rounds} volées
      {game.mode === "timed" && (
        <>
          <br />
          {elapsed <= game.drill.seconds
            ? "Dans les temps"
            : "Hors délai"} · {clockText(elapsed)} sur {game.drill.seconds / 60}{" "}
          min
        </>
      )}
    </p>
  );
}
