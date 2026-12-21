import React, { useId } from "react";
import "./finish.css";
const palette = [
  ["#ffda67", "#ff9637", "#d34c20", "#ffefac"],
  ["#fff580", "#ff732e", "#d52c11", "#ffffbf"],
  ["#ffda6d", "#ff4c14", "#c81d60", "#fffbcd"],
  ["#ffade6", "#ab56ff", "#4a22cf", "#e2f6ff"],
  ["#fbff97", "#b1f332", "#259357", "#fffed8"],
];
export const stage = (run) =>
  run >= 30 ? 4 : run >= 14 ? 3 : run >= 7 ? 2 : run >= 3 ? 1 : 0;
export function Fire({ run, big = false }) {
  const id = useId().replace(/\W/g, ""),
    level = stage(run);
  const [tip, mid, edge, core] = palette[level];
  return (
    <svg
      className="torch"
      width={big ? 110 : 22}
      height={big ? 120 : 24}
      viewBox="0 0 96 108"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id + "outer"} x1="0.35" y1="0" x2="0.8" y2="1">
          <stop stopColor={tip} />
          <stop offset=".52" stopColor={mid} />
          <stop offset="1" stopColor={edge} />
        </linearGradient>
        <linearGradient id={id + "inner"} x1=".2" y1="1" x2=".7" y2="0">
          <stop stopColor={core} />
          <stop offset="1" stopColor={tip} />
        </linearGradient>
      </defs>
      {level >= 1 && (
        <path
          className="fireSpark"
          d="M17 37Q8 25 21 17Q18 25 23 30Z"
          fill={tip}
        />
      )}
      {level >= 2 && (
        <path
          className="fireSpark late"
          d="M80 24L76 15 83 6 86 18Z"
          fill={mid}
        />
      )}
      {level >= 3 && (
        <path
          d="M8 67Q-1 48 10 41L20 60M72 52Q94 39 92 26Q103 61 78 83"
          fill={mid}
        />
      )}
      <path
        d="M47 102C11 101 -1 67 18 42Q21 60 30 55C45 43 23 19 46 3C42 21 70 21 65 51Q80 41 74 28C103 53 89 101 47 102Z"
        stroke={edge}
        strokeWidth="3"
        strokeLinejoin="round"
        fill={`url(#${id}outer)`}
      />
      <path
        d="M15 66Q19 89 44 97C31 98 18 90 15 66M47 10C50 26 65 27 61 45C58 29 43 31 47 10"
        fill="#fff"
        opacity=".45"
      />
      <path
        d="M48 99C23 97 20 73 35 65Q30 77 41 78C36 64 58 57 50 40C78 60 72 97 48 99"
        fill={`url(#${id}inner)`}
      />
      <path
        d="M46 96C40 89 57 80 54 68C66 79 60 96 46 96"
        fill="white"
        opacity=".8"
      />
    </svg>
  );
}
export function Streak({ run }) {
  const count = run ? run % 7 || 7 : 0;
  return (
    <div className={"runStage heat" + stage(run)}>
      <Fire run={run} big />
      <h2>
        {run
          ? run + " jour" + (run > 1 ? "s" : "") + " de suite"
          : "Commence ta série"}
      </h2>
      <div className="runSteps" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => (
          <i key={i} style={{ "--i": i }} className={i < count ? "lit" : ""} />
        ))}
      </div>
      <strong>
        {count} / 7 · {count === 7 ? "Série réussie !" : "Prochain bonus"}
      </strong>
      <span>
        <img src="/shop/coin.svg" width="21" alt="" />
        500 DartCoins
      </span>
      <p>
        Chaque série de sept défis consécutifs te rapporte un bonus. Les défis
        rattrapés comptent pour leur date d’origine.
      </p>
    </div>
  );
}
