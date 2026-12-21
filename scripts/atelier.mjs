// Layered, scalable barrels and flights. The same SVG lands on the scoring board.
import { mkdirSync, writeFileSync } from "node:fs";
import { catalog } from "../src/catalog.js";
mkdirSync("public/shop", { recursive: true });
function asset(name, w, h, body) {
  writeFileSync(
    "public/shop/" + name + ".svg",
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" stroke-linejoin="round">${body}</svg>`,
  );
}
function tint(id, cs, side = false) {
  return `<linearGradient id="${id}" x2="${side ? 1 : 0}" y2="1">${cs.map((color, i) => `<stop offset="${i / (cs.length - 1)}" stop-color="${color}"/>`).join("")}</linearGradient>`;
}
const steel = tint("s", [
  "#243145",
  "#879ab5",
  "#fff",
  "#d0dbe8",
  "#617289",
  "#192233",
  "#3b485e",
  "#929ebf",
]);
const gold = tint(
  "g",
  ["#fffbd0", "#ffce58", "#e8840b", "#9b3c05", "#ffd34b"],
  true,
);
const gleam = `<path fill="white" d="M0-9 2-2 8 0 2 2 0 9-2 2-8 0-2-2Z"/>`;
asset(
  "coin",
  80,
  80,
  `<defs>${gold}${tint("c", ["#cc5809", "#ffad06", "#ffed67"], true)}</defs>
<circle cx="40" cy="43" r="36" fill="#ad4606"/><circle cx="40" cy="38" r="36" fill="url(#g)" stroke="#ffda50" stroke-width="2"/>
<circle cx="40" cy="38" r="31" fill="none" stroke="#fff499" stroke-width="3" stroke-dasharray="2 3"/>
<circle cx="40" cy="38" r="27" stroke="#af4700" stroke-width="2" fill="url(#c)"/>
<path d="M29 22H43Q61 22 56 40Q52 56 36 56H21L25 44H35L33 48H37Q44 48 46 39Q49 30 42 30H28ZM17 41L37 33 33 41Z" stroke="#ce6704" stroke-width="3" fill="#fff5a2" fill-rule="evenodd"/>
<g transform="translate(63 13)">${gleam}</g>`,
);
// Upper outline as seen from the profile. Each wing has its own cut and inlay.
const fins = [
  "L252 16H302L294 48",
  "L249 9 307 28 285 48",
  "Q267 -27 301 29L294 48",
  "L245 13H306L288 31 305 48",
  "Q245 4 269 11L309 19 286 48",
  "L254 5 304 20 295 36 305 48",
  "L248 16 252 25 282 7 275 21 312 19 283 48",
  "Q267 -10 301 24Q310 44 292 48",
  "L232 28 281 6 271 19 311 9 281 48",
  "Q255 -4 291 15L281 24 303 23Q306 43 290 48",
  "L247 6 294 11 310 32 288 48",
  "Q252 12 308 5L283 27 311 19 293 38 304 36 289 48",
  "L258 13H305L296 33 283 34 279 48",
  "L253 9 271 14 289 4 307 31 285 48",
  "Q255 17 298 4L289 22 314 18 287 48",
];
const emblems = [
  "M225 47L256 18H269L239 47ZM246 47L275 18H283L261 47Z",
  "M243 39L255 17 295 29 257 30Z",
  "M235 46 Q269 11 292 28 Q256 19 247 47Z",
  "M242 45L270 20H294L262 33 283 34Z",
  "M241 40 Q262 16 293 23 Q278 39 252 31Z",
  "M243 43L256 13 286 26 266 40Z",
  "M235 44L261 27 250 42 289 23 268 46Z",
  "M263 14L267 26 279 30 267 33 263 45 259 34 247 30 259 27Z",
  "M232 45L274 17 264 31 291 22 254 46 261 33Z",
  "M249 24Q253 12 267 29 Q276 9 285 26 Q278 36 268 33L258 44Z",
  "M231 45L249 14 256 39 274 13 287 44Z",
  "M237 46Q258 29 291 16L262 37 281 32 259 45Z",
  "M246 39L249 25 261 32 270 19 276 31 290 20 281 40Z",
  "M241 41L257 17 270 20 289 11 272 33 258 26Z",
  "M227 46L276 22 253 39 292 28 269 45Z",
];
for (const {
  id,
  cut: i,
  colors: [light, mid, dark],
} of catalog.filter((i) => i.kind === "dart")) {
  const band = tint("b", [dark, mid, light, "#ffffff", mid, dark, mid]);
  const inlay = tint("f", [light, mid, dark], true);
  const height = [10, 13, 9, 11, 12][i % 5];
  const body = `M49 48L65 ${48 - height}H141L169 44V52L141 ${48 + height}H65Z`;
  const grooves = Array.from({ length: 13 }, (_, j) => {
    const x = 68 + j * 6;
    const c = j % (3 + (i % 4)) === 0 ? "url(#b)" : "#111626";
    return `<path d="M${x} 34v28" stroke="${c}" stroke-width="${j % 3 === 0 ? 5 : 3}"/><path d="M${x + 2} 34v28" stroke="white" opacity=".45"/>`;
  }).join("");
  asset(
    id,
    320,
    96,
    `<defs>${steel}${band}${inlay}<clipPath id="body"><path d="${body}"/></clipPath>
  <g id="flight"><path d="M210 48${fins[i]}Z" fill="url(#f)" stroke="${light}" stroke-width="2.2"/>
  <path d="${emblems[i]}" fill="${light}"/><path d="M214 48L266 29 279 48" fill="#fff" opacity=".17"/></g></defs>
  <path d="M1 48L60 44V52Z" fill="url(#s)" stroke="#0f1022"/>
  <path d="M135 40L232 45V51L135 56Z" fill="url(#b)" stroke="#13122b"/>
  <path d="${body}" fill="url(#s)" stroke="#101225" stroke-width="2"/>
  <g clip-path="url(#body)">${grooves}<path d="M48 38H64V61H46M145 35H152V61H145Z" fill="url(#b)"/></g>
  <path d="M178 42V54M185 43V53M204 44V52" stroke="url(#s)" stroke-width="4"/>
  <use href="#flight"/><g transform="translate(0 96) scale(1 -1)"><use href="#flight"/><path d="M210 48${fins[i]}Z" fill="#081129" opacity=".38"/></g>
  <path d="M211 48H290" stroke="${dark}" stroke-width="4"/><path d="M213 47H289" stroke="${light}" stroke-width="1.7"/>
  <path d="M54 46L70 43H143" stroke="#fff" opacity=".6" stroke-width="1.6"/>
  ${i >= 10 ? `<g transform="translate(138 42)">${gleam}</g>` : ""}`,
  );
}
const animals = [
  [
    "#ff9142",
    "#c23416",
    "M23 70L15 7 67 34 105 7 99 72 60 112Z",
    "M20 56L47 76 60 99 74 75 102 53 89 91 60 112 32 92Z",
  ],
  [
    "#4bedcb",
    "#05607b",
    "M15 14L60 32 105 14 98 44Q120 97 60 110Q0 97 22 44Z",
    "M10 61Q29 19 60 51Q89 18 110 61Q98 88 60 96Q22 88 10 61Z",
  ],
  [
    "#cb96ff",
    "#5a22ba",
    "M10 77L20 41 25 6 51 24 60 16 72 24 98 6 101 47 112 77 92 73 97 95 60 110 22 95 28 73Z",
    "M19 48L49 72 60 40 71 72 102 48 85 85 60 112 35 85Z",
  ],
];
animals.forEach(([a, b, head, mask], i) => {
  asset(
    "avatar-" + (1001 + i),
    120,
    120,
    `<defs>${tint("head", [a, b])}</defs><circle cx="60" cy="60" r="60" fill="#1d1835"/>
  <path fill="url(#head)" stroke="${a}" stroke-width="3" d="${head}"/>
  <path fill="#fff2dd" d="${mask}"/><path fill="#291a3d" d="M26 50L51 62 47 70 36 67ZM94 50L69 62 73 70 84 67ZM50 86H70L60 98Z"/>
  <path d="M37 60L45 64M83 60L75 64" stroke="${a}" stroke-width="4"/>
  <g transform="translate(60 34) scale(.8)">${gleam}</g>`,
  );
});
