import { polar, miss, wheel } from "./darts.js";
import { possible } from "./game.js";
const names =
  "zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize".split(
    " ",
  );
function french(n) {
  if (n <= 16) return names[n];
  if (n < 20) return "dix " + names[n - 10];
  if (n >= 100) return n === 100 ? "cent" : "cent " + french(n - 100);
  const t = Math.floor(n / 10),
    u = n % 10;
  if (t === 7) return "soixante " + (u === 1 ? "et " : "") + french(n - 60);
  if (t >= 8)
    return n === 80 ? "quatre vingt" : "quatre vingt " + french(n - 80);
  return (
    ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"][t] +
    (u ? (u === 1 ? " et " : " ") + names[u] : "")
  );
}
const normalize = (t) =>
  t
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[-\s]+/g, " ")
    .replace(/[.,!?]+$/, "");
const words = new Map(
  Array.from({ length: 181 }, (_, n) => [normalize(french(n)), n]),
);
function number(t) {
  return /^\d{1,3}$/.test(t)
    ? Number(t)
    : words.get(t.replace(/vingts$/, "vingt"));
}
export function parseVoice(text, total = false, rules) {
  if (typeof text !== "string" || text.length > 100) return null;
  const t = normalize(text);
  if (total) {
    const n = number(t.replace(/ points?$/, ""));
    return possible(n, rules) ? n : null;
  }
  if (["rate", "manque", "zero", "0", "miss"].includes(t)) return miss;
  if (
    [
      "bull",
      "bulle",
      "double bull",
      "double bulle",
      "50",
      "cinquante",
    ].includes(t)
  )
    return [0, 0];
  if (["centre", "25", "vingt cinq", "simple bull"].includes(t))
    return [0, -17];
  const [, ring, raw] = t.match(/^(?:(simple|double|triple) )?(.+)$/) || [];
  if (!raw) return null;
  const n = number(raw);
  if (!wheel.includes(n)) return null;
  return polar(
    ring === "triple" ? 119 : ring === "double" ? 193 : 154,
    wheel.indexOf(n) * 18,
  );
}
