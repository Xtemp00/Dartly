import { mkdir, writeFile } from "node:fs/promises";
import { divisions } from "../src/season.js";
await mkdir("public/season", { recursive: true });
const palettes = [
  ["ffdc99", "de8448", "804832", "391f30"],
  ["f6ffff", "b8d6ed", "55728c", "24234d"],
  ["fff6c1", "ffc636", "c57113", "582331"],
  ["c9fffa", "46fad5", "147f94", "1a2857"],
  ["d6faff", "56ceff", "4364e3", "1e1161"],
  ["fff8bf", "f678ef", "8b54f2", "360b62"],
];
function star(x, y, r, c) {
  return `<path transform="translate(${x} ${y}) scale(${r / 10})" fill="${c}" d="M0 -10 3 -3 10 -3 4 2 6 9 0 5 -6 9 -4 2 -10 -3 -3 -3Z"/>`;
}
for (const [i, name] of divisions.entries()) {
  const [shine, light, dark, deep] = palettes[i];
  const grad = (id, colors) =>
    `<linearGradient id="${id}" x1=".3" y1="0" x2=".7" y2="1">${colors.map((c, j) => `<stop offset="${j / (colors.length - 1)}" stop-color="#${c}"/>`).join("")}</linearGradient>`;
  const outline = "M110 22 172 49 166 113 145 146 110 164 75 146 54 113 48 49Z";
  const wing = `<g id="wing">${Array.from({ length: Math.min(i + 1, 4) }, (_, j) => `<path d="M63 ${108 - j * 14} L${38 - j * 11} ${94 - j * 23}  ${49 - j * 8} ${116 - j * 17} 73 ${130 - j * 14}Z" fill="url(#metal)" stroke="#${deep}" stroke-width="2.5"/><path d="M62 ${112 - j * 14} L${43 - j * 11} ${100 - j * 23}  ${51 - j * 8} ${111 - j * 17} 64 ${120 - j * 14}Z" fill="#${shine}" opacity=".57"/>`).join("")}</g>`;
  const stones = [
    "M110 56 135 94 110 119 85 94Z",
    "M110 54 142 86 110 118 78 86Z",
    "M110 51 121 74 148 77 128 96 133 119 110 107 87 119 92 96 72 77 99 74Z",
    "M110 51 143 70 143 103 110 122 77 103 77 70Z",
    "M110 127 69 75 87 55H133L151 75Z",
    "M72 61 93 79 110 47 127 79 148 61 136 109 110 122 84 109Z",
  ];
  const top =
    i >= 4
      ? `<path d="M73 40 63 13 92 25 110 3 128 25 157 13 147 40Z" fill="url(#metal)" stroke="#${deep}" stroke-width="2"/>`
      : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 186"><title>${name}</title><defs>${grad("metal", [shine, light, dark, shine, light, dark])}${grad("inner", [dark, deep, "130c26"])}${grad("gem", ["ffffff", shine, light, dark])}${wing}<clipPath id="stone"><path d="${stones[i]}"/></clipPath></defs>
 <ellipse cx="110" cy="174" rx="48" ry="5" opacity=".23"/>
 <use href="#wing"/><use href="#wing" transform="translate(220 0) scale(-1 1)"/>${top}
 <path d="${outline}" transform="translate(0 6)" fill="#${deep}" stroke="#0f0b20" stroke-width="4"/>
 <path d="${outline}" fill="url(#inner)" stroke="url(#metal)" stroke-width="8"/>
 <path d="M110 32 162 55 157 110 138 139 110 153 82 139 63 110 58 55Z" fill="none" stroke="#${shine}" stroke-width="1.6" opacity=".6"/>
 <path d="M110 27 52 52 59 111 79 142 110 159Z" fill="#fff" opacity=".06"/>
 <path d="${stones[i]}" transform="translate(0 5)" fill="#${deep}" stroke="#140c28" stroke-width="5"/>
 <path d="${stones[i]}" fill="url(#gem)" stroke="#${shine}" stroke-width="2.5"/>
 <g clip-path="url(#stone)"><path d="M110 50 110 87 64 72Z" fill="white" opacity=".7"/><path d="M110 87 161 71 110 129Z" fill="#${dark}" opacity=".68"/><path d="M110 129 97 76 112 52 124 76Z" fill="#${shine}" opacity=".42"/><path d="M62 75 160 75" stroke="#fff" opacity=".6"/></g>
 ${Array.from({ length: i + 1 }, (_, n) => star(110 + (n - i / 2) * 10, 139 - Math.abs(n - i / 2) * 4, 5.3, "#" + shine)).join("")}
 <path d="M66 31 68 45 80 48 68 50 66 64 63 50 51 48 63 45Z" fill="white"/></svg>`;
  await writeFile("public/season/" + i + ".svg", svg);
}
