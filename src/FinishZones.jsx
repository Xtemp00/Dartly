import React from "react";
import { polar, radii, wheel } from "./darts.js";

// Trace the same beds in touch coordinates or through Vision's calibrated grid.
function arc(radius, start, end, steps) {
  return Array.from({ length: steps + 1 }, (_, i) =>
    polar(radius, start + ((end - start) * i) / steps),
  );
}
function outline({ n, bands }, rings, path) {
  if (n === 25) {
    const circle = (r) => "M" + path(r, 0, 360, 96).join("L") + "Z";
    return (
      circle(rings[bands.at(-1)]) + (bands[0] === 1 ? circle(rings[0]) : "")
    );
  }
  const a = wheel.indexOf(n) * 18;
  return bands
    .map((b) => {
      const outer = path(rings[b], a - 9, a + 9, 10);
      const inner = path(rings[b - 1], a + 9, a - 9, 10);
      return "M" + [...outer, ...inner].join("L") + "Z";
    })
    .join("");
}
export function FinishZones({ outs, rings = radii, path = arc }) {
  return (
    <g
      className="finishZones"
      fillRule="evenodd"
      pointerEvents="none"
      aria-hidden="true"
    >
      {outs.map((bed) => (
        <path
          key={bed.label}
          data-out={bed.label}
          d={outline(bed, rings, path)}
        />
      ))}
    </g>
  );
}
