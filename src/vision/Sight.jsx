import React, { useRef } from "react";
import { rings, rays, physical, transform, directions } from "./geometry.js";
import { decode } from "../darts.js";
import { FinishZones } from "../FinishZones.jsx";

function Marker({ point, index, selected = false }) {
  const [x, y] = point;
  return (
    <g
      transform={`translate(${x} ${y})`}
      className={selected ? "vMarked" : "vLanded"}
    >
      <circle r="12" fill="none" strokeWidth="2" />
      <circle r="3" />
      {index !== undefined && (
        <text x="12" y="-10">
          {index + 1}
        </text>
      )}
    </g>
  );
}

export default function Sight({
  size,
  points,
  grid,
  manual,
  change,
  shots,
  declared,
  proposal,
  pick,
  slot,
  outs,
}) {
  const drag = useRef(null);
  const unit = size / 480;
  function coord(e) {
    const b = e.currentTarget.getBoundingClientRect();
    return [
      ((e.clientX - b.left) * size) / b.width,
      ((e.clientY - b.top) * size) / b.height,
    ];
  }
  function down(e) {
    if (!e.isPrimary || e.button !== 0) return;
    const start = coord(e);
    if (!manual) {
      pick(start);
      return;
    }
    const d = points.map(([x, y]) => Math.hypot(x - start[0], y - start[1]));
    const index = Math.min(...d) < 40 * unit ? d.indexOf(Math.min(...d)) : -1;
    drag.current = { index, points, start };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e) {
    if (!drag.current || !e.isPrimary) return;
    const { index, points: initial, start } = drag.current;
    const pos = coord(e);
    const dx = pos[0] - start[0],
      dy = pos[1] - start[1];
    change(
      index === -1
        ? transform(initial, { dx, dy })
        : initial.map(([x, y], i) => (i === index ? [x + dx, y + dy] : [x, y])),
    );
  }
  const scaled = (p) => p.map((c) => c / unit);
  return (
    <svg
      className="vSight"
      viewBox={`0 0 ${size} ${size}`}
      onPointerDown={down}
      onPointerMove={move}
      onLostPointerCapture={() => (drag.current = null)}
      aria-label={
        manual
          ? "Déplace les quatre repères ou fais glisser la grille"
          : "Touche l’image pour proposer une pointe"
      }
    >
      {grid && (
        <>
          <g
            fill="none"
            stroke="var(--green)"
            strokeWidth={unit * 1.35}
            opacity={manual ? 0.88 : 0.26}
          >
            {rings.map((r) => (
              <polyline key={r} points={grid.path(r).join(" ")} />
            ))}
            {rays(grid).map((pair, i) => (
              <polyline key={i} points={pair.join(" ")} strokeWidth={unit} />
            ))}
          </g>
          {!manual && slot < 0 && outs.length > 0 && (
            <FinishZones outs={outs} rings={rings} path={grid.path} />
          )}
          {manual ? (
            <g>
              {points.map(([x, y], i) => (
                <g key={i} transform={`translate(${x} ${y}) scale(${unit})`}>
                  <circle
                    r="20"
                    fill="#14111ee0"
                    stroke={i ? "white" : "var(--green)"}
                    strokeWidth="2.5"
                  />
                  <text
                    textAnchor="middle"
                    y="7"
                    fill={i ? "white" : "var(--green)"}
                  >
                    {directions[i]}
                  </text>
                </g>
              ))}
              <path
                d="M-23,0h46M0,-23v46"
                transform={`translate(${grid.center.join(" ")}) scale(${unit})`}
                stroke="white"
                strokeWidth="2"
              />
            </g>
          ) : (
            <g transform={`scale(${unit})`}>
              {shots.map(
                (xy, i) =>
                  !(declared & (1 << i)) &&
                  decode(xy).n > 0 && (
                    <Marker
                      key={i + ":" + xy}
                      index={i}
                      selected={slot === i}
                      point={scaled(grid.toImage(physical(xy)))}
                    />
                  ),
              )}
              {proposal?.point && (
                <Marker selected point={scaled(proposal.point)} />
              )}
            </g>
          )}
        </>
      )}
    </svg>
  );
}
