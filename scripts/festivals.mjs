import { mkdir, writeFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  Clover,
  CookingPot,
  Angry,
  Bird,
  Snowflake,
  CandyCane,
  Star,
  Crown,
  TreePine,
  Gift,
  Trophy,
} from "lucide-react";
const symbols = [
  Clover,
  CookingPot,
  Angry,
  Bird,
  Snowflake,
  CandyCane,
  Star,
  Crown,
  TreePine,
  Gift,
  Trophy,
];
const colors = [
  "78ff61",
  "ffc944",
  "ff942c",
  "d581ff",
  "92f6ff",
  "ff526c",
  "ffdb57",
  "cea4ff",
  "72f9ba",
  "ec4370",
  "c79dff",
];
const shadows = [
  "004339",
  "602601",
  "7e1951",
  "340f7c",
  "18377c",
  "671344",
  "911d63",
  "472184",
  "07365a",
  "871b58",
  "3a1873",
];
await mkdir("public/festival", { recursive: true });
for (const [i, icon] of symbols.entries()) {
  const main = colors[i],
    base = shadows[i];
  const seal = renderToStaticMarkup(
    createElement(icon, { size: 44, strokeWidth: 1.75 }),
  )
    .replace(/<svg [^>]+>/, "")
    .replace("</svg>", "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
 <defs>
 <linearGradient id="frame" x1=".2" y1="0" x2=".8" y2="1"><stop stop-color="#fff"/><stop offset=".18" stop-color="#${main}"/><stop offset=".48" stop-color="#${base}"/><stop offset=".71" stop-color="#fff"/><stop offset="1" stop-color="#${main}"/></linearGradient>
 <radialGradient id="enamel" cx=".35" cy=".2" r=".83"><stop stop-color="#${main}"/><stop offset=".65" stop-color="#${base}"/><stop offset="1" stop-color="#130d32"/></radialGradient>
 <linearGradient id="ice" x2=".2" y2="1"><stop stop-color="white"/><stop offset=".42" stop-color="#fff6ec"/><stop offset=".94" stop-color="#${main}"/></linearGradient>
 <g id="mark" transform="translate(35 35) scale(3.75)" fill="none" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${seal}</g>
 </defs>
 <circle cx="80" cy="82" r="73" fill="#171025"/>
 <circle cx="80" cy="78" r="71" fill="url(#enamel)" stroke="url(#frame)" stroke-width="8"/>
 ${Array.from({ length: 24 }, (_, j) => `<path d="M75 15 80 7 85 15 80 20Z" transform="rotate(${15 * j} 80 78)" fill="${j % 2 ? "url(#frame)" : "#fff7"}"/>`).join("")}
 <circle cx="80" cy="78" r="56" fill="none" stroke="#fff" opacity=".58"/>
 <path d="M29 70Q42 3 113 37Q65 30 29 97" fill="white" opacity=".18"/>
 <use href="#mark" stroke="#180b2d" transform="translate(0 5)"/>
 <use href="#mark" stroke="url(#ice)"/>
 <path d="M28 117 32 102 36 117 49 121 36 125 32 138 28 125 16 121Z M122 33 125 20 128 33 142 37 128 41 125 55 122 41 109 37Z" fill="#fffae7"/>
 </svg>`;
  await writeFile("public/festival/" + (201 + i) + ".svg", svg);
}
