import React, { useState } from "react";
import { Trophy } from "lucide-react";
import { BullOption } from "./BullOption.jsx";
const key = (id) => "cup-" + (id || "guest");
export function advance(user, g, state) {
  const k = key(user?.id),
    c = JSON.parse(localStorage.getItem(k) || "null");
  if (!c || c.id !== g.cup || c.match !== g.id) return false;
  c.stages.at(-1).results.push(state.winners[0].name);
  const { names, results } = c.stages.at(-1);
  if (results.length * 2 === names.length) {
    if (results.length === 1) c.winner = results[0];
    else c.stages.push({ names: [...results], results: [] });
  }
  c.match = crypto.randomUUID();
  localStorage.setItem(k, JSON.stringify(c));
  return true;
}
export function Cup({ user, start }) {
  const k = key(user?.id),
    [cup, set] = useState(JSON.parse(localStorage.getItem(k) || "null"));
  const [size, resize] = useState(4),
    [names, edit] = useState(
      Array.from({ length: 8 }, (_, i) => "Joueur " + (i + 1)),
    );
  const [fullBull, setFullBull] = useState(false);
  const stage = cup?.stages.at(-1);
  function save(v) {
    localStorage.setItem(k, JSON.stringify(v));
    set(v);
  }
  const roster = names.slice(0, size).map((n) => n.trim());
  return (
    <>
      <h2>
        <Trophy />
        Tournoi local
      </h2>
      <p>
        Élimination directe en 301. Le tableau reste sur cet appareil, séparé
        des statistiques personnelles.
      </p>
      {cup ? (
        <>
          {cup.fullBull && <strong className="good">Bull à 50 points</strong>}
          {cup.stages.map((s, i) => (
            <div className="bracket" key={i}>
              <strong>
                {s.names.length === 2
                  ? "Finale"
                  : s.names.length === 4
                    ? "Demi-finales"
                    : "Quarts de finale"}
              </strong>
              {s.names.map((n, j) =>
                j % 2 ? null : (
                  <div className="listItem" key={j}>
                    <div>
                      {n} · {s.names[j + 1]}
                    </div>
                    <span className="good">{s.results[j / 2] || "—"}</span>
                  </div>
                ),
              )}
            </div>
          ))}
          {cup.winner ? (
            <h3 className="good">{cup.winner} remporte la coupe !</h3>
          ) : (
            <button
              className="primary wide"
              onClick={() =>
                start({
                  cup: cup.id,
                  id: cup.match,
                  mode: cup.fullBull ? "301-full" : "301",
                  day: null,
                  names: stage.names.slice(
                    stage.results.length * 2,
                    stage.results.length * 2 + 2,
                  ),
                  turns: [],
                })
              }
            >
              Jouer le match suivant
            </button>
          )}
          <button
            className="link wide"
            onClick={() => {
              if (confirm("Effacer ce tableau et recommencer ?")) save(null);
            }}
          >
            Nouveau tournoi
          </button>
        </>
      ) : (
        <>
          <div className="tabs">
            {[4, 8].map((n) => (
              <button
                key={n}
                className={n === size ? "on" : ""}
                onClick={() => resize(n)}
              >
                {n} joueurs
              </button>
            ))}
          </div>
          <BullOption checked={fullBull} onChange={setFullBull} />
          {roster.map((n, i) => (
            <label key={i}>
              Joueur {i + 1}
              <input
                value={names[i]}
                maxLength={18}
                onFocus={(e) => e.target.select()}
                onChange={(e) =>
                  edit(names.map((s, j) => (j === i ? e.target.value : s)))
                }
              />
            </label>
          ))}
          <button
            className="primary wide"
            disabled={new Set(roster).size !== size || roster.includes("")}
            onClick={() =>
              save({
                id: crypto.randomUUID(),
                match: crypto.randomUUID(),
                fullBull,
                stages: [{ names: roster, results: [] }],
              })
            }
          >
            Créer le tableau
          </button>
        </>
      )}
    </>
  );
}
