import React, { useId, useState, useRef } from "react";
import { wheel, radii, identify, polar } from "./darts.js";
const palettes = [
  ["#7243eb", "#b388ff", "#95da24", "#dcff64"],
  ["#c81539", "#ff6477", "#007b68", "#13d49e"],
  ["#0076cb", "#6ceeff", "#dd460f", "#ffb54f"],
  ["#bb8327", "#ffe695", "#9321cd", "#fc87f2"],
];
function segment(r, R, a) {
  const from = polar(r, a - 9),
    to = polar(R, a - 9),
    end = polar(R, a + 9),
    back = polar(r, a + 9);
  return (
    "M" +
    from +
    "L" +
    to +
    "A" +
    R +
    " " +
    R +
    " 0 0 1 " +
    end +
    "L" +
    back +
    "A" +
    r +
    " " +
    r +
    " 0 0 0 " +
    from +
    "Z"
  );
}
// Fan the flights out on repeated hits. Near the rim, keep the tail inside the board.
function tilt(x, y, i) {
  const base = (i - 1) * 25;
  if (Math.hypot(x, y) < 180) return base;
  const direction = (Math.atan2(-y, -x) * 180) / Math.PI;
  return direction + 45 + base;
}
const slices = wheel.flatMap((n, i) =>
  [2, 3, 4, 5].map((b) => ({
    n,
    b,
    i,
    d: segment(radii[b - 1], radii[b], 18 * i),
  })),
);
export function Board({ shots = [], onHit, heat, theme = 0, dart = 0, aim }) {
  const id = "b" + useId().replace(/\W/g, "");
  const [focus, setFocus] = useState(null),
    [lens, setLens] = useState(false);
  const down = useRef(null);
  const colors = palettes[theme] || palettes[0];
  const paint = (k) => "url(#" + id + k + ")";
  function point(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    return identify(
      Math.round(((e.clientX - rect.left) * 500) / rect.width - 250),
      Math.round(((e.clientY - rect.top) * 500) / rect.height - 250),
    );
  }
  function move(e) {
    if (!onHit || !e.isPrimary || (!down.current && e.pointerType !== "mouse"))
      return;
    const p = point(e);
    setFocus(p);
    if (
      down.current &&
      (Math.hypot(p.x - down.current.x, p.y - down.current.y) > 5 ||
        performance.now() - down.current.time > 170)
    )
      setLens(true);
  }
  function reset() {
    clearTimeout(down.current?.timer);
    down.current = null;
    setLens(false);
    setFocus(null);
  }
  const heatDots = heat || [];
  return (
    <div className={"targetFrame" + (heat ? " map" : "")}>
      <svg
        viewBox="-250 -250 500 500"
        role="img"
        aria-label={
          heat ? "Carte des impacts" : "Cible de fléchettes interactive"
        }
        className="dartboard"
        onPointerDown={(e) => {
          if (!onHit || !e.isPrimary || e.button !== 0) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = point(e);
          down.current = {
            ...p,
            time: performance.now(),
            timer: setTimeout(() => setLens(true), 190),
          };
          setFocus(p);
        }}
        onPointerMove={move}
        onPointerCancel={reset}
        onPointerLeave={() => {
          if (!down.current) setFocus(null);
        }}
        onPointerUp={(e) => {
          if (!e.isPrimary || !down.current) return;
          const p = point(e);
          reset();
          if (Math.hypot(p.x, p.y) <= 247) onHit([p.x, p.y]);
        }}
      >
        <defs>
          {Object.entries({
            rim: [
              "#8e91ab",
              "#292a39",
              "#0e101c",
              "#484e64",
              "#151521",
              "#79768d",
            ],
            wire: ["#fffefc", "#a0a1ae", "#676675", "#d3d5e0"],
            dark: ["#313342", "#151623", "#20212e"],
            cream: ["#fff7dd", "#e5d9c3", "#f6efdb"],
            a: [colors[1], colors[0], colors[1]],
            b: [colors[3], colors[2], colors[3]],
          }).map(([name, list]) => (
            <linearGradient
              key={name}
              id={id + name}
              x2="0.35"
              y2="1"
              gradientUnits="objectBoundingBox"
            >
              {list.map((c, i) => (
                <stop key={i} offset={i / (list.length - 1)} stopColor={c} />
              ))}
            </linearGradient>
          ))}
          <linearGradient id={id + "gold"} x2=".4" y2="1">
            <stop stopColor="#fff4af" />
            <stop offset=".35" stopColor="#ffba18" />
            <stop offset=".55" stopColor="#fffadc" />
            <stop offset=".8" stopColor="#ffd24d" />
            <stop offset="1" stopColor="#c06407" />
          </linearGradient>
          <radialGradient id={id + "edge"}>
            <stop offset="70%" stopColor="#0d0e18" />
            <stop offset="86%" stopColor="#1f202f" />
            <stop offset="97%" stopColor="#11121b" />
            <stop offset="100%" stopColor="#04060d" />
          </radialGradient>
          <radialGradient id={id + "hot"}>
            <stop stopColor="#fff46a" />
            <stop offset=".35" stopColor="#ff6733" stopOpacity=".9" />
            <stop offset="1" stopColor="#ef004e" stopOpacity="0" />
          </radialGradient>
          <pattern
            id={id + "grain"}
            width="3"
            height="3"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1" cy="1" r=".6" fill="#141223" opacity=".27" />
          </pattern>
        </defs>
        <g id={id + "face"}>
          <circle r="248" fill={paint("rim")} />
          <circle r="245" fill={paint("edge")} />
          <circle
            r="239"
            fill="none"
            stroke={colors[1]}
            opacity=".6"
            strokeWidth="1.2"
          />
          {Array.from({ length: 100 }, (_, i) => (
            <path
              key={i}
              transform={"rotate(" + 3.6 * i + ")"}
              d="M0 -237v3"
              stroke="#fff"
              opacity={i % 5 === 0 ? 0.85 : 0.22}
            />
          ))}
          {wheel.map((n, i) => {
            const [x, y] = polar(220, 18 * i);
            return (
              <text
                key={n}
                x={x}
                y={y + 8}
                fontSize={23}
                letterSpacing="-.8"
                fontWeight={680}
                textAnchor="middle"
                fill={n === focus?.n ? colors[3] : "#f9f8ff"}
              >
                {n}
              </text>
            );
          })}
          <g opacity={heat ? 0.57 : 1}>
            {slices.map(({ n, b, i, d }) => (
              <path
                key={n + "-" + b}
                d={d}
                fill={paint(
                  b % 2 ? (i % 2 ? "b" : "a") : i % 2 ? "cream" : "dark",
                )}
                stroke="#181726"
                strokeWidth="2.4"
              />
            ))}
            <circle r="23" fill={paint("b")} />
            <circle r="10" fill={paint("a")} />
            <circle r="202" fill={paint("grain")} />
            <g fill="none" stroke={paint("wire")} strokeWidth="1.2">
              {radii.map((r) => (
                <circle key={r} r={r} />
              ))}
            </g>
            {wheel.map((n, i) => (
              <path
                key={n}
                transform={"rotate(" + (18 * i + 9) + ")"}
                d="M0 -23V-202"
                stroke="#cbc7cb"
                strokeWidth="1.1"
              />
            ))}
          </g>
          {focus &&
            focus.band >= 0 &&
            (focus.band < 2 ? (
              <circle
                r={radii[focus.band]}
                fill="#fff5"
                stroke="white"
                strokeWidth="2"
              />
            ) : (
              <path
                d={slices.find((s) => s.n === focus.n && s.b === focus.band).d}
                fill="#ffffff49"
                stroke="white"
                strokeWidth="2.4"
              />
            ))}
          {aim &&
            slices
              .filter((s) => s.n === aim.n && (!aim.double || s.b === 5))
              .map((s) => (
                <path
                  key={s.b}
                  d={s.d}
                  stroke="white"
                  fill="#ffc43244"
                  strokeWidth="2"
                />
              ))}
          {heatDots.slice(-1200).map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="21"
              fill={paint("hot")}
              opacity=".8"
            />
          ))}
        </g>
        {shots.map(([x, y], i) => (
          <g
            key={i + "-" + x + "-" + y}
            transform={
              "translate(" + x + "," + y + ") rotate(" + tilt(x, y, i) + ")"
            }
            className="landed"
          >
            <circle
              className="ripple"
              r="13"
              fill="none"
              stroke="#dcff7f"
              strokeWidth="2"
            />
            <g
              className="glints"
              fill="none"
              strokeLinecap="round"
              strokeWidth="2.4"
            >
              {Array.from({ length: 7 }, (_, k) => (
                <path
                  key={k}
                  d={k % 2 ? "M13 0h8" : "M12 0h4"}
                  transform={"rotate(" + k * 51 + ")"}
                  stroke={k % 2 ? "#fff" : colors[3]}
                />
              ))}
            </g>
            <circle r="8" fill="#15131f" stroke="#fff" strokeWidth="2" />
            <circle r="3.5" fill="#c0fb46" />
            <g className={dart === 3 ? "pin golden" : "pin"}>
              <g transform="rotate(-45)">
                <path
                  className="speed"
                  d="M66 0h63 M61 -5h28 M67 5h16"
                  stroke="#fff"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <path d="M0 0L42 0" stroke="#191629" strokeWidth="5" />
                <path d="M0 0L42 0" stroke="white" strokeWidth="2" />
                <rect
                  x="10"
                  y="-3.6"
                  width="21"
                  height="7.2"
                  rx="3.5"
                  stroke="#191525"
                  fill={paint(dart === 3 ? "gold" : "wire")}
                />
                {[12, 15, 18, 21, 24, 27].map((v) => (
                  <path
                    key={v}
                    d={"M" + v + " -3v6"}
                    stroke="#1b1930"
                    strokeWidth="1.5"
                  />
                ))}
                <path
                  d="M34 0L43 -10 59 -7 55 0 59 7 43 10Z"
                  fill={
                    dart === 3
                      ? paint("gold")
                      : ["#beff34", "#53eafa", "#ff8144"][dart] || "#beff34"
                  }
                  stroke="#16142c"
                  strokeWidth="1.6"
                />
                <path d="M34 0L55 0 59 7 43 10Z" fill="#151431" opacity=".34" />
                <path
                  d="M35 0L55 0 M44 -8L56 -6"
                  stroke="#fff"
                  strokeWidth="1.3"
                />
              </g>
            </g>
          </g>
        ))}
        {focus && lens && (
          <g transform={"translate(" + (focus.x < 0 ? 158 : -158) + " -140)"}>
            <circle r="77" fill="#161521" stroke="#fff" strokeWidth="3" />
            <svg
              x="-73"
              y="-73"
              width="146"
              height="146"
              viewBox={[focus.x - 32, focus.y - 32, 64, 64].join(" ")}
              style={{ clipPath: "circle(50%)" }}
            >
              <use href={"#" + id + "face"} />
            </svg>
            <circle r="6" fill="#191229" stroke="white" strokeWidth="2" />
            <rect
              x="-40"
              y="46"
              width="80"
              height="35"
              rx="14"
              fill="#161521"
            />
            <text
              y="71"
              fontWeight="800"
              textAnchor="middle"
              fontSize="24"
              fill="#c0fb46"
            >
              {focus.label}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
