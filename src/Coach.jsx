import React, { useMemo, useState } from "react";
import { Crosshair, ArrowRight, ChartNoAxesCombined } from "lucide-react";
import { analyze, periods, prescription, percentage } from "./coach.js";
import { targetLabel, sectorsToAim } from "./drills.js";
import { Board } from "./Board.jsx";
import { identify } from "./darts.js";
import "./coach.css";

const format = (v) => (v == null ? "—" : v.toLocaleString("fr-FR"));
const pct = (v) => (v == null ? "—" : format(v) + " %");
function Comparison({ current, prior, days }) {
  const entries = [
    ["average", "Par fléchette"],
    ["perTurn", "Par volée"],
    ["finish", "Finitions"],
    ["precision", "Cibles visées"],
  ];
  return (
    <div className="coachStats">
      {entries.map(([key, label], i) => {
        const v = current[key],
          past = prior[key],
          diff =
            v != null && past != null
              ? Math.round((v - past) * 100) / 100
              : null;
        return (
          <div key={key}>
            <small>{label}</small>
            <strong>{i < 2 ? format(v) : pct(v)}</strong>
            {days > 0 && (
              <small className={diff > 0 ? "good" : diff < 0 ? "decline" : ""}>
                {diff == null
                  ? "Sans repère"
                  : (diff > 0 ? "+" : "") +
                    format(diff) +
                    (i >= 2 ? " pts" : "")}
              </small>
            )}
          </div>
        );
      })}
    </div>
  );
}
function Heat({ data }) {
  const [zone, select] = useState(null);
  const filtered =
    zone === null ? data.hits : data.hits.filter((h) => h.n === zone);
  const points = filtered.filter((h) => h.n).map((h) => [h.x, h.y]);
  return (
    <section className="panel padded mapPanel">
      <div>
        <h2>
          <Crosshair />
          Carte des impacts
        </h2>
        <p>
          {data.hits.length} fléchettes localisées ou déclarées ratées. Touche
          un secteur pour l’isoler.
        </p>
        <select
          aria-label="Secteur de la carte"
          value={zone ?? ""}
          onChange={(e) =>
            select(e.target.value === "" ? null : Number(e.target.value))
          }
        >
          <option value="">Tous les secteurs</option>
          {sectorsToAim.map((n) => (
            <option key={n} value={n}>
              {n === 25 ? "Centre" : "Secteur " + n}
            </option>
          ))}
          <option value="0">Ratés</option>
        </select>
        <p aria-live="polite">
          {filtered.length} sur {data.hits.length} ·{" "}
          {pct(percentage(filtered.length, data.hits.length))}
        </p>
        <div className="hitMix">
          {[
            ["Doubles", data.doubles],
            ["Triples", data.triples],
            ["Centre", data.bull],
            ["Ratés", data.missed],
          ].map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <strong>{pct(v)}</strong>
            </div>
          ))}
        </div>
        <small>
          Parts sur l’ensemble des lancers saisis sur la cible. Le centre
          regroupe le 25 et le 50.
        </small>
      </div>
      <div className="coachMap">
        <Board
          heat={points}
          aim={zone ? { n: zone } : null}
          onHit={([x, y]) => {
            const n = identify(x, y).n;
            select(n === zone ? null : n);
          }}
        />
        {points.length > 1200 && (
          <small>Les 1 200 derniers impacts de la sélection.</small>
        )}
      </div>
    </section>
  );
}
export function Coach({ all, day, days, mode, setup }) {
  const { data, prior } = useMemo(() => {
    const { now, previous } = periods(all, day, days, mode);
    return { data: analyze(now), prior: analyze(previous) };
  }, [all, day, days, mode]);
  const tip = prescription(data);
  return (
    <>
      <section className="coachPanel panel padded">
        <h2>
          <ChartNoAxesCombined /> Coach
        </h2>
        <Comparison current={data} prior={prior} days={days} />
        <small>
          {days > 0
            ? "Écarts par rapport aux " + days + " jours précédents. "
            : ""}
          Moyennes des parties classiques.{" "}
          {data.opportunities > 0 && (
            <>
              Finitions réussies sur les volées qui le permettaient ·{" "}
              {data.outs}/{data.opportunities}.{" "}
            </>
          )}
          {data.aimedTotal > 0 && (
            <>
              Touches en zone imposée · {data.aimedMade}/{data.aimedTotal}.
            </>
          )}
        </small>
        <div className="recommend">
          <div>
            <small>EXERCICE · 5 MIN</small>
            <h3>{tip.label}</h3>
            <p>{tip.text}</p>
          </div>
          <button
            className="primary"
            onClick={() => setup("timed", null, tip.drill)}
          >
            S’entraîner <ArrowRight size={17} />
          </button>
        </div>
        {data.aimed.length > 0 && (
          <details className="dispersion">
            <summary>Précision par zone visée</summary>
            <p>
              La dispersion mesure l’écart quadratique moyen au centre du
              groupement, en pourcentage du rayon de la cible. Il faut au moins
              trois impacts localisés. Une valeur faible indique un tir groupé.
            </p>
            {data.aimed.map((a) => (
              <div className="income" key={a.n + "-" + a.k}>
                <span>
                  {targetLabel(a)}
                  <small>
                    {a.made} / {a.total} · Dispersion {pct(a.spread)}
                  </small>
                </span>
                <b>{pct(a.ratio)}</b>
              </div>
            ))}
          </details>
        )}
      </section>
      {data.hits.length > 0 && <Heat data={data} key={mode + "-" + days} />}
    </>
  );
}
