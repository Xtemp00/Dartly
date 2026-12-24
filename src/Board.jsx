import { cosmetic } from "./catalog.js";
import React, { useId, useState, useRef } from "react";
import { wheel, radii, identify, polar } from "./darts.js";
import { FinishZones } from "./FinishZones.jsx";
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
// The same radii and angles as the touch surface, including both parts of the Bull.
const CricketFace = React.memo(function CricketFace({ zones, id }) {
  const hatch = "url(#" + id + "hatch)";
  const sector = segment(radii[1], radii[5], 0);
  return (
    <g className="cricketFace" pointerEvents="none" aria-hidden="true">
      <defs>
        <pattern
          id={id + "hatch"}
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M-1 1L1 -1M0 8L8 0M7 9L9 7"
            stroke="#13151e"
            strokeWidth="3"
            opacity=".56"
          />
        </pattern>
        <linearGradient id={id + "sheen"} x2="0" y2="1">
          <stop stopColor="white" stopOpacity=".34" />
          <stop offset=".4" stopColor="white" stopOpacity="0" />
          <stop offset="1" stopColor="#0b091c" stopOpacity=".6" />
        </linearGradient>
      </defs>
      {wheel.map((n, i) => {
        const status = zones[n];
        if (!status) return null;
        const [x, y] = polar(220, i * 18);
        return (
          <g key={n} data-zone={n} data-status={status}>
            <g transform={`rotate(${i * 18})`}>
              <path d={sector} fill="var(--bed)" />
              <path d={sector} fill={"url(#" + id + "sheen)"} />
              {[3, 5].map((b) => (
                <path
                  key={b}
                  d={segment(radii[b - 1], radii[b], 0)}
                  stroke="#17142d"
                  strokeWidth="2"
                  fill="var(--band)"
                />
              ))}
              <path
                d={sector}
                fill={status === "closed" ? hatch : "url(#" + id + "grain)"}
                stroke="var(--edge)"
                strokeWidth="2"
              />
              <path d={segment(205, 236, 0)} fill="var(--badge)" />
            </g>
            <text
              x={status === "score" ? x - 4 : x}
              y={y + 8}
              fontSize="23"
              textAnchor="middle"
              fontWeight="830"
              fill="var(--ink)"
              textDecoration={status === "closed" ? "line-through" : undefined}
            >
              {n}
            </text>
            {status === "score" && (
              <g transform={`translate(${x + 18} ${y - 3})`}>
                <circle r="8" fill="var(--ink)" />
                <path
                  d="M-4 0H4M0 -4V4"
                  stroke="var(--badge)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </g>
            )}
          </g>
        );
      })}
      <g data-zone="25" data-status={zones[25]}>
        <circle
          r={radii[1]}
          fill="var(--bed)"
          stroke="var(--edge)"
          strokeWidth="2"
        />
        <circle
          r={radii[0]}
          fill="var(--band)"
          stroke="#161329"
          strokeWidth="2"
        />
        {zones[25] === "closed" && <circle r={radii[1]} fill={hatch} />}
        {zones[25] === "score" && (
          <path
            d="M-5 0H5M0 -5V5"
            stroke="var(--ink)"
            strokeWidth="3"
            strokeLinecap="round"
          />
        )}
      </g>
    </g>
  );
});
export function Board({
  shots = [],
  onHit,
  heat,
  theme = 0,
  dart = 0,
  impact = 0,
  aim,
  cricket,
  rules,
  outs = [],
}) {
  const id = "b" + useId().replace(/\W/g, "");
  const [focus, setFocus] = useState(null),
    [lens, setLens] = useState(false);
  const down = useRef(null);
  const skin = cosmetic("theme", theme);
  const colors = skin?.colors || palettes[theme] || palettes[0];
  const sparks = cosmetic("impact", impact)?.colors[0];
  const paint = (k) => "url(#" + id + k + ")";
  function point(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    return identify(
      Math.round(((e.clientX - rect.left) * 500) / rect.width - 250),
      Math.round(((e.clientY - rect.top) * 500) / rect.height - 250),
      rules,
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
          heat
            ? "Carte des impacts"
            : "Cible de fléchettes interactive" +
              (outs.length
                ? ". Sortie en une fléchette. " +
                  outs.map((o) => o.label).join(" ou ")
                : "")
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
            dark: skin
              ? [colors[4], "#0b0c1a", colors[4]]
              : ["#313342", "#151623", "#20212e"],
            cream: skin
              ? ["#fff", colors[5], colors[5]]
              : ["#fff7dd", "#e5d9c3", "#f6efdb"],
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
          {skin ? (
            <g stroke={colors[3]} fill={colors[1]}>
              <circle
                r="242"
                strokeWidth="2"
                fill="none"
                strokeDasharray={
                  [
                    "4 16",
                    "21 8 3 8",
                    "1 5",
                    "30 8",
                    "6 5 1 4",
                    "8 14",
                    "17 3 1 3",
                    "1 8",
                    "40 8 4 8",
                    "1 10",
                  ][skin.cut]
                }
              />
              {wheel.map((n, i) => (
                <path
                  key={n}
                  transform={"rotate(" + (i * 18 + 9) + ") translate(0 -220)"}
                  d={
                    [
                      "M0 -7L2 0 0 7 -2 0Z",
                      "M-4 -5L4 5M4 -5L-4 5M0 -8V8",
                      "M0 7Q-8 -3 2 -8Q7 0 0 7",
                      "M-4 4Q0 -7 4 4Z",
                      "M0 -6L5 0 0 6 -5 0ZM0 -2V2",
                      "M-3 6L1 -8 3 3Z",
                      "M-3 6V-3M1 1V-8M4 3V-5",
                      "M0 0Q-9 -5 0 -7Q9 -5 0 0Q8 6 0 7Q-8 6 0 0",
                      "M-5 5L0 -6 5 5 0 0Z",
                      "M0 -8L1 -1 5 0 1 1 0 8 -1 1 -5 0 -1 -1Z",
                    ][skin.cut]
                  }
                />
              ))}
            </g>
          ) : (
            Array.from({ length: 100 }, (_, i) => (
              <path
                key={i}
                transform={"rotate(" + 3.6 * i + ")"}
                d="M0 -237v3"
                stroke="#fff"
                opacity={i % 5 === 0 ? 0.85 : 0.22}
              />
            ))
          )}
          {wheel.map((n, i) => {
            if (cricket?.[n]) return null;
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
                fill={
                  n === focus?.n ? colors[3] : cricket ? "#9393a8" : "#f9f8ff"
                }
              >
                {n}
              </text>
            );
          })}
          <g opacity={heat ? 0.57 : cricket ? 0.36 : 1}>
            {slices.map(({ n, b, i, d }) => (
              <path
                key={n + "-" + b}
                d={d}
                fill={
                  cricket
                    ? b % 2
                      ? "#696780"
                      : i % 2
                        ? "#48495f"
                        : "#1d1e2d"
                    : paint(
                        b % 2 ? (i % 2 ? "b" : "a") : i % 2 ? "cream" : "dark",
                      )
                }
                stroke="#181726"
                strokeWidth="2.4"
              />
            ))}
            <circle r="23" fill={paint("b")} />
            <circle r="10" fill={paint(rules?.fullBull ? "b" : "a")} />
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
          {cricket && <CricketFace zones={cricket} id={id} />}
          {outs.length > 0 && (
            <g pointerEvents="none">
              <circle r="203" fill="#070818" opacity=".58" />
              <FinishZones outs={outs} />
              {outs.map(({ n, label }) => {
                if (n === 25)
                  return (
                    <g
                      key={label}
                      stroke="var(--green)"
                      strokeLinecap="round"
                      strokeWidth="3.5"
                    >
                      {[0, 90, 180, 270].map((a) => (
                        <path
                          key={a}
                          transform={"rotate(" + a + ")"}
                          d="M0 -32V-44"
                        />
                      ))}
                    </g>
                  );
                const angle = wheel.indexOf(n) * 18;
                const [x, y] = polar(220, angle);
                return (
                  <g key={label}>
                    <path
                      d={segment(205, 236, angle)}
                      fill="var(--green)"
                      stroke="#0c1314"
                      strokeWidth="1.5"
                    />
                    <text
                      x={x}
                      y={y + 8}
                      textAnchor="middle"
                      fill="#172108"
                      fontSize="23"
                      fontWeight="850"
                    >
                      {n}
                    </text>
                  </g>
                );
              })}
            </g>
          )}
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
          {aim?.n === 25 && (
            <circle
              r={aim.k === 2 ? 10 : 23}
              fill="none"
              stroke="#fff9cd"
              strokeWidth="3"
              strokeDasharray="4 2"
            />
          )}
          {aim &&
            slices
              .filter(
                (s) =>
                  s.n === aim.n &&
                  (aim.double || aim.k === 2
                    ? s.b === 5
                    : aim.k === 3
                      ? s.b === 3
                      : aim.k === 1
                        ? s.b === 2 || s.b === 4
                        : true),
              )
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
              stroke={sparks || "#dcff7f"}
              strokeWidth="2"
            />
            <g
              className="glints"
              fill="none"
              strokeLinecap="round"
              strokeWidth="2.4"
            >
              {Array.from({ length: impact === 2 ? 14 : 7 }, (_, k) => (
                <path
                  key={k}
                  d={
                    impact === 3
                      ? "M7 0L17 -3 15 1 29 -4"
                      : impact === 1
                        ? "M11 -4Q14 0 11 4"
                        : k % 2
                          ? "M13 0h8"
                          : "M12 0h4"
                  }
                  transform={"rotate(" + k * (impact === 2 ? 25.7 : 51) + ")"}
                  stroke={k % 2 ? "#fff" : sparks || colors[3]}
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
                {cosmetic("dart", dart) ? (
                  <image
                    data-model={dart}
                    href={"/shop/dart-" + dart + ".svg"}
                    x="0"
                    y="-12.6"
                    width="84"
                    height="25.2"
                  />
                ) : (
                  <>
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
                    <path
                      d="M34 0L55 0 59 7 43 10Z"
                      fill="#151431"
                      opacity=".34"
                    />
                    <path
                      d="M35 0L55 0 M44 -8L56 -6"
                      stroke="#fff"
                      strokeWidth="1.3"
                    />
                  </>
                )}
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
