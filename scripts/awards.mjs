// Rebuild the enamel medal artwork with npm run awards. Center symbols by Lucide.
import { mkdirSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as icons from "lucide-react";
import { awards } from "../src/achievements.js";
const enamel = [
  ["#63e8ff", "#135ec0", "#071338"],
  ["#b0ff64", "#169b66", "#082334"],
  ["#ffda56", "#f45822", "#470e2b"],
  ["#ff82b7", "#c72069", "#310949"],
  ["#e1a2ff", "#7043f1", "#180659"],
  ["#72ffee", "#008d9f", "#032747"],
  ["#ffe892", "#db8319", "#4d1020"],
  ["#adc4ff", "#544af0", "#131553"],
  ["#ff8b67", "#be1e3c", "#280f31"],
];
function ring(n, r, offset = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * (i + offset)) / n;
    return [
      +(100 + r * Math.sin(a)).toFixed(1),
      +(95 - r * Math.cos(a)).toFixed(1),
    ];
  });
}
const star = "M0-12 3-3 12 0 3 3 0 12 -3 3 -12 0 -3-3Z";
mkdirSync("public/awards", { recursive: true });
awards.forEach(({ name, emblem, group: g }, i) => {
  if (!g) return;
  const index = i % 9;
  const [light, mid, dark] = enamel[(index + g * 2) % 9];
  const [highlight, gold, low] =
    index < 3
      ? ["#ecfbff", "#83d2fc", "#2b4470"]
      : index < 6
        ? ["#fff4d0", "#ff964e", "#882647"]
        : ["#fffddd", "#ffda54", "#a44a06"];
  const n = [
    0, 8, 12, 6, 16, 10, 8, 6, 10, 11, 12, 8, 16, 9, 6, 10, 14, 12, 8, 10, 7,
  ][g];
  const outline = ring(n, 86, g % 2 ? 0.5 : 0),
    core = ring(n, 75, g % 2 ? 0.5 : 0);
  const seal = renderToStaticMarkup(
    createElement(icons[emblem], { strokeWidth: 2.5, size: 67 }),
  )
    .replace(/<svg [^>]+>/, "")
    .replace("</svg>", "");
  const facets = outline
    .map(
      (v, j) =>
        '<polygon points="' +
        [v, outline[(j + 1) % n], core[(j + 1) % n], core[j]].join(" ") +
        '" fill="' +
        [highlight, gold, low, gold][(j + g) % 4] +
        '" opacity=".60"/>',
    )
    .join("");
  const shine = (x, y, s) =>
    '<path d="' +
    star +
    '" transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    s +
    ')" fill="white"/>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
 <title>${name}</title>
 <defs>
 <linearGradient id="metal" x2=".35" y2="1"><stop stop-color="${highlight}"/><stop offset=".23" stop-color="${gold}"/><stop offset=".45" stop-color="${highlight}"/><stop offset=".6" stop-color="${gold}"/><stop offset=".85" stop-color="${low}"/><stop offset="1" stop-color="${gold}"/></linearGradient>
 <radialGradient id="gem" cx=".35" cy=".14" r=".92"><stop stop-color="${light}"/><stop offset=".43" stop-color="${mid}"/><stop offset=".85" stop-color="${dark}"/><stop offset="1" stop-color="${mid}"/></radialGradient>
 <linearGradient id="gloss" x2=".75" y2="1"><stop stop-color="white" stop-opacity=".6"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
 <g id="mark" transform="translate(66 61) scale(2.84)" fill="none" stroke-linecap="round" stroke-linejoin="round">${seal}</g>
 <g id="side">
 ${g % 3 === 0 ? '<path d="M56 87 6 55 18 105 53 130Z" fill="url(#metal)" stroke="' + low + '" stroke-width="3"/><path d="M17 79 53 101 21 93Z M20 100 48 109 26 113Z" fill="' + dark + '"/>' : g % 3 === 1 ? '<path d="M64 120 33 185 70 177 84 197 103 151Z" fill="url(#gem)" stroke="' + gold + '" stroke-width="3"/>' : '<path d="M41 54 11 94 42 122 22 96Z" fill="url(#metal)" stroke="' + light + '" stroke-width="2"/>'}
 </g></defs>
 <use href="#side"/><use href="#side" transform="translate(200 0) scale(-1 1)"/>
 <polygon points="${outline.join(" ")}" transform="translate(0 6)" fill="${low}" stroke="${dark}" stroke-width="9" stroke-linejoin="round"/>
 <polygon points="${outline.join(" ")}" fill="url(#metal)" stroke="url(#metal)" stroke-width="6" stroke-linejoin="round"/>
 ${facets}
 <polygon points="${core.join(" ")}" fill="url(#gem)" stroke="${low}" stroke-width="3"/>
 <circle cx="100" cy="95" r="63" fill="${dark}" stroke="url(#metal)" stroke-width="3"/>
 <circle cx="100" cy="95" r="56" fill="url(#gem)" stroke="${light}" stroke-width="2"/>
 <circle cx="100" cy="95" r="60" fill="none" stroke="${light}" stroke-dasharray="1 9" stroke-width="3"/>
 <path d="M47 86Q60 18 140 57Q108 57 47 108Z" fill="url(#gloss)" opacity=".55"/>
 <use href="#mark" transform="translate(0 4)" stroke="${dark}" stroke-width="3.3"/>
 <use href="#mark" stroke="url(#metal)" stroke-width="2.7"/>
 <use href="#mark" stroke="${highlight}" stroke-width="1.15"/>
 <g fill="url(#metal)" stroke="${low}" stroke-width="2">${Array.from({ length: 1 + Math.floor(index / 3) }, (_, k) => '<path transform="translate(' + (100 + (k - Math.floor(index / 3) / 2) * 21) + ' 159)" d="M0-10 9 0 0 11 -9 0Z"/>').join("")}</g>
 ${shine(37, 48, 1)}${shine(160, 129, 0.63)}${shine(51, 35, 0.4)}
 </svg>`;
  writeFileSync("public/awards/" + (i + 1) + ".svg", svg);
});
