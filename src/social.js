import { modes } from "./game.js";
export const options = {
  friends: [
    "Profil entre amis",
    "Tes amis peuvent consulter tes statistiques et tes succès quand ton profil public est désactivé.",
  ],
  feed: [
    "Défis dans le fil",
    "Tes amis peuvent réagir à tes défis. Tes résultats restent dans les classements.",
  ],
  online: [
    "Présence en ligne",
    "Tes amis voient si tu as utilisé Dartly au cours des trois dernières minutes.",
  ],
  ghost: [
    "Fantôme entre amis",
    "Tes amis peuvent rejouer tes défis contre toi, volée par volée. Seuls les scores sont partagés.",
  ],
};
export const defaultPrefs = {
  friends: false,
  feed: true,
  online: false,
  ghost: false,
};
export const crests = [
  "Éclair",
  "Couronne",
  "Étoile",
  "Flamme",
  "Cible",
  "Montagne",
  "Comète",
  "Ailes",
];
export const duelModes = ["count", "501", "301", "sprint", "701", "1001"];
export function outcome(d) {
  if (d.mine == null || d.theirs == null) return null;
  if (d.mine === d.theirs) return "draw";
  return d.mine > d.theirs === !!modes[d.mode].rounds ? "win" : "loss";
}
export const resultNames = {
  win: "Victoire",
  loss: "Défaite",
  draw: "Égalité",
};
export function headToHead(duels) {
  const score = { win: 0, loss: 0, draw: 0 };
  for (const duel of duels) {
    const key = outcome(duel);
    if (key) score[key]++;
  }
  return { ...score, recent: duels.slice(0, 5) };
}
