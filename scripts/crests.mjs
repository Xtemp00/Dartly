import { writeFile, mkdir } from "node:fs/promises";
import { crests } from "../src/social.js";
const shapes = [
  "M63 16 26 63H49L39 93 81 43H58Z",
  "M23 37 40 49 54 25 68 49 85 37 74 71H34ZM35 75H73V80H35Z",
  "M54 19 63 42 88 44 68 60 75 84 54 70 33 84 40 60 20 44 45 42Z",
  "M54 19Q85 43 70 56L80 49C86 73 67 83 55 84Q20 80 32 51L42 61Q33 40 54 19M55 52Q37 74 57 77Q68 73 55 52",
  "M54 24A29 29 0 1 1 53.99 24M54 31A22 22 0 1 0 54.01 31M54 38A15 15 0 1 1 53.99 38M54 44A9 9 0 1 0 54.01 44M54 49A4 4 0 1 1 53.99 49",
  "M18 72 46 24 61 48 69 36 90 72ZM38 52 46 44 53 52 46 37Z",
  "M24 69Q18 49 42 41L84 26 62 46 85 42 62 58Q59 88 35 81ZM32 61A12 12 0 1 0 56 61 12 12 0 1 0 32 61",
  "M15 31 44 42 54 60 64 42 93 31 81 51 65 54 80 56 69 68 59 68 54 80 49 68 39 68 28 56 43 54 27 51Z",
];
const colors = [
  "baff30",
  "ffca34",
  "f593ff",
  "ff5940",
  "27ddff",
  "8a84ff",
  "ff832e",
  "16f9ae",
];
await mkdir("public/club", { recursive: true });
for (const [i, title] of crests.entries()) {
  const color = colors[i],
    symbol = shapes[i];
  const gradient = (id, a, b, c) =>
    `<linearGradient id="${id}" x2=".35" y2="1"><stop stop-color="#${a}"/><stop offset=".45" stop-color="#${b}"/><stop offset="1" stop-color="#${c}"/></linearGradient>`;
  const shield = "M54 3 103 20 96 73 80 93 54 108 28 93 12 73 5 20Z";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 115"><title>${title}</title><defs>${gradient("bevel", "ffffff", color, "361260")}${gradient("glass", "552791", "2e1855", "120c25")}${gradient("foil", "ffffff", color, color)}</defs><path d="${shield}" transform="translate(0 5)" fill="#100b1f"/><path d="${shield}" fill="url(#glass)" stroke="url(#bevel)" stroke-width="5"/><path d="M54 11 95 25 89 71 75 88 54 100 33 88 19 71 13 25Z" fill="none" stroke="#${color}" opacity=".57"/><path d="M9 22 54 7V105L31 91 15 72Z" fill="#ffffff" opacity=".06"/><path d="${symbol}" fill="#110d21" stroke="#190430" stroke-width="3" transform="translate(0 4)"/><path d="${symbol}" fill-rule="evenodd" fill="url(#foil)" stroke="#fff9" stroke-width="1"/></svg>`;
  await writeFile("public/club/" + i + ".svg", svg);
}
