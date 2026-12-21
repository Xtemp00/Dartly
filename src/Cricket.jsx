import React from "react";
import { CirclePlus, LockKeyhole, Target } from "lucide-react";
import { sectors } from "./practice.js";
import "./cricket.css";

const labels = {
  open: "À fermer",
  score: "Pour marquer",
  closed: "Fermé",
};

export function CricketLegend({ solo }) {
  return (
    <div className="cricketLegend">
      <span data-status="open">
        <Target />
        {labels.open}
      </span>
      {!solo && (
        <span data-status="score">
          <CirclePlus />
          {labels.score}
        </span>
      )}
      <span data-status="closed">
        <LockKeyhole />
        {solo ? "Fermé" : "Fermé par tous"}
      </span>
    </div>
  );
}

export function marksLabel(count) {
  return count + (count === 1 ? " marque" : " marques");
}

function Marks({ count }) {
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label={marksLabel(count)}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    >
      {count === 0 && (
        <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
      )}
      {count >= 1 && <path d="M6 18L18 6" />}
      {count >= 2 && <path d="M6 6L18 18" />}
      {count === 3 && <circle cx="12" cy="12" r="10" />}
    </svg>
  );
}

export function CricketSheet({ players, active, zones }) {
  return (
    <table className="cricket" aria-label="Marques de Cricket">
      <thead>
        <tr>
          <th scope="col">Marques</th>
          {sectors.map((n) => {
            const name = n === 25 ? "Bull" : n;
            const status = zones[n];
            return (
              <th
                scope="col"
                key={n}
                data-zone={n}
                data-status={status}
                aria-label={name + " · " + labels[status]}
              >
                {name}
                {status === "score" && <sup>+</sup>}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {players.map((pl, i) => (
          <tr key={i} aria-current={active === i ? "true" : undefined}>
            <th scope="row" title={pl.name}>
              {pl.name}
            </th>
            {sectors.map((n) => (
              <td key={n} data-status={zones[n]}>
                <Marks count={pl.marks[n]} key={pl.marks[n]} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function CricketDart({ label, hit: { marks, points } }) {
  return (
    <span className="cricketDart">
      <b>{label}</b>
      <small>
        {marks > 0 && marksLabel(marks)}
        {points > 0 && <strong> +{points} pts</strong>}
        {!marks && !points && "—"}
      </small>
    </span>
  );
}
