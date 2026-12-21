import { festivalTitle } from "./events.js";
// The first numbers of each category belong to the original level rewards.
// Persist item keys, never array positions in a filtered storefront.
export const rarities = ["Commun", "Rare", "Épique", "Légendaire", "Mythique"];
export const prices = [100, 250, 500, 900, 1500];
export const categories = {
  dart: "Fléchettes",
  theme: "Cibles",
  frame: "Cadres",
  avatar: "Avatars",
  title: "Titres",
  impact: "Impacts",
  party: "Victoires",
};
export const frameColors = [
  "#ac81f8",
  "#4de7ff",
  "#ffcb52",
  "#ff766a",
  "#00f5ba",
  "#f7baff",
];
export const chestNames = ["Bronze", "Argent", "Or", "Épique", "Légendaire"];
export const chestRules = [
  "Tous les 3 défis quotidiens",
  "Tous les 7 défis quotidiens",
  "Victoire du week-end entre amis",
  "Top 10 % d’une saison terminée",
  "501 en 9 fléchettes ou 3 doubles Bull dans une volée",
];
export const catalog = [];
function series(kind, start, entries) {
  entries.forEach(([name, rarity, colors, cut], i) => {
    const value = start + i;
    catalog.push({
      id: kind + "-" + value,
      kind,
      value,
      name,
      rarity,
      cost: prices[rarity],
      colors: colors.split(" ").map((c) => "#" + c),
      cut,
    });
  });
}
series("dart", 4, [
  ["Carbone", 0, "b7cfde 455467 101d29", 0],
  ["Pyrite", 0, "ffefa8 f49a44 571525", 1],
  ["Menthe", 0, "b0ffdb 12ca99 07424f", 2],
  ["Laser", 1, "ffadfa fb239f 4d0574", 3],
  ["Abysses", 1, "84f4ff 087ada 191c81", 4],
  ["Émeraude", 1, "e6ffbd 8dd32f 095836", 5],
  ["Magma", 2, "fff09b ff5721 840a3b", 6],
  ["Perle", 2, "ffffff c7a7f9 6d54b4", 7],
  ["Orage", 2, "fcffbc c6ff1a 3e4c15", 8],
  ["Sakura", 2, "fff0df ff87a7 78205d", 9],
  ["Glacier", 3, "ffffff 49e5fb 2851ad", 10],
  ["Phénix", 3, "ffda72 ff215f 52002f", 11],
  ["Solstice", 3, "fff5a8 f6b82c 58340f", 12],
  ["Pulsar", 4, "90faff aa44fa 260947", 13],
  ["Supernova", 4, "fff5cc ff64cc 4620af", 14],
]);
series("theme", 4, [
  ["Minuit", 0, "27508b 76d6ff 985819 ffc678 0a213c ffeaaf", 0],
  ["Givrée", 0, "497fdb c3fcff 009999 78ffe6 122f52 dcf6ff", 1],
  ["Bambou", 1, "007441 20e299 a95a1a ffcc69 12302a fff2ca", 2],
  ["Coucher de soleil", 1, "ad2377 ff8bc6 c74414 ffad49 401633 ffdca6", 3],
  ["Cuivre", 1, "ad4812 ffa372 526079 d9eeff 2c2124 f1dbc6", 4],
  ["Volcan", 2, "bb1034 ff3653 e84d06 ffda51 29161f ffd3c1", 5],
  ["Hologramme", 2, "0c88bb 41f6ff b332d3 ff92ff 191e4b dcc9ff", 6],
  ["Jardin zen", 3, "b31d5f f58ebe 166349 63ffb8 132a3c fff1f4", 7],
  ["Pharaon", 3, "b77209 ffe792 085969 2cf9d4 0f233e f5e5bb", 8],
  ["Voie lactée", 4, "7c34d1 c59aff 235cc7 6fffea 180d3c d4e6ff", 9],
]);
series("frame", 3, [
  ["Braise", 1, "ff766a ffce68"],
  ["Boréale", 2, "00f5ba 3393ff"],
  ["Prisme", 3, "f7baff 9354ff"],
]);
series("avatar", 1001, [
  ["Renard", 1, "ff9b56"],
  ["Chouette", 2, "00f5ba"],
  ["Loup", 3, "c298ff"],
]);
series("title", 1, [
  ["Tireur du soir", 0, "b7cfde"],
  ["As du double", 1, "80ecff"],
  ["Hors série", 2, "dca0ff"],
  ["Étoile filante", 3, "ffcf59"],
]);
series("impact", 1, [
  ["Onde", 1, "51e9ff"],
  ["Étincelles", 2, "ff9963"],
  ["Éclair", 3, "de99ff"],
]);
series("party", 3, [
  ["Pluie d’or", 2, "ffcd60"],
  ["Stellaire", 4, "c08bff"],
]);

const byId = new Map(catalog.map((item) => [item.id, item]));
export const findItem = (id) => byId.get(id);
export const cosmetic = (kind, value) => findItem(kind + "-" + value);
export function badgeTitle(look) {
  return (
    cosmetic("title", look?.title)?.name ||
    cosmetic("avatar", look?.avatar)?.name ||
    festivalTitle(look?.avatar)
  );
}
export function frameStyle(frame) {
  const ring = cosmetic("frame", frame);
  return ring
    ? {
        border: "3px solid transparent",
        borderRadius: "50%",
        background:
          "linear-gradient(145deg," + ring.colors.join(",") + ") border-box",
        boxShadow: "0 0 14px " + ring.colors[0] + "77",
      }
    : { borderColor: frameColors[frame] || frameColors[0] };
}
