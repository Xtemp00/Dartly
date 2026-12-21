import { extraSets } from "./extras.js";
// The order is persistent. Existing avatar numbers always point to the same award.
export const groups = [
  "Origines",
  "Carrière",
  "Assiduité",
  "Volées",
  "Précision",
  "Finitions",
  "Classiques",
  "Entraînement",
  "Week-end",
  ...Object.keys(extraSets),
];
const sets = [
  [
    ["Premier sang", "Valider un défi", "days", 1],
    ["Maximum", "Marquer 180 en une volée", "best", 180],
    ["Dans le mille", "Toucher le double bull", "bull", 1],
    ["Inarrêtable", "Valider 7 jours consécutifs", "run", 7],
    ["Légendaire", "Finir un 501 en 9 fléchettes", "nine", 1],
    ["Remontada", "Valider 3 défis le même jour", "catchup", 3],
    ["Sniper", "Réussir une finition supérieure à 100", "finish", 101],
    ["Marathonien", "Terminer 100 parties", "games", 100],
    ["Collectionneur", "Obtenir les 8 autres succès Origines", "original", 8],
  ],
  [
    ["Premiers pas", "Terminer une partie", "games", 1, "Footprints"],
    ["Échauffement", "Terminer 5 parties", "games", 5, "Dumbbell"],
    ["Habitué", "Terminer 25 parties", "games", 25, "Coffee"],
    ["Pilier du club", "Terminer 50 parties", "games", 50, "Landmark"],
    ["Vétéran", "Terminer 250 parties", "games", 250, "ShieldCheck"],
    ["Infatigable", "Terminer 500 parties", "games", 500, "Infinity"],
    ["Le millénaire", "Terminer 1 000 parties", "games", 1000, "Castle"],
    ["Touche-à-tout", "Essayer 5 modes différents", "modes", 5, "Dices"],
    ["Grand tour", "Essayer 13 modes différents", "modes", 13, "Earth"],
  ],
  [
    ["Enchaînement", "Valider 3 jours de suite", "run", 3, "Link"],
    ["Deux semaines", "Valider 14 jours de suite", "run", 14, "CalendarRange"],
    ["Feu sacré", "Valider 30 jours de suite", "run", 30, "Flame"],
    ["Série de cristal", "Valider 60 jours de suite", "run", 60, "Gem"],
    ["Cent sans faute", "Valider 100 jours de suite", "run", 100, "Bird"],
    ["Rendez-vous", "Valider 10 défis quotidiens", "days", 10, "AlarmClock"],
    ["Au long cours", "Valider 50 défis quotidiens", "days", 50, "Sailboat"],
    ["Quart de mille", "Valider 250 défis quotidiens", "days", 250, "Flag"],
    ["Tour du soleil", "Valider 365 défis quotidiens", "days", 365, "Sun"],
  ],
  [
    [
      "Décollage",
      "Marquer au moins 60 points en une volée",
      "best",
      60,
      "Rocket",
    ],
    [
      "La tonne",
      "Marquer au moins 100 points en une volée",
      "best",
      100,
      "Weight",
    ],
    [
      "Haute tension",
      "Marquer au moins 140 points en une volée",
      "best",
      140,
      "Zap",
    ],
    [
      "Mur du son",
      "Marquer au moins 160 points en une volée",
      "best",
      160,
      "AudioLines",
    ],
    ["Sans relâche", "Faire 10 volées de 100 ou plus", "tons", 10, "Repeat2"],
    [
      "Pluie de tonnes",
      "Faire 100 volées de 100 ou plus",
      "tons",
      100,
      "CloudLightning",
    ],
    ["Artillerie", "Faire 25 volées de 140 ou plus", "big", 25, "Bomb"],
    ["Cinq étoiles", "Réussir cinq 180", "maxima", 5, "Star"],
    [
      "Avalanche",
      "Réussir deux 180 de suite dans une partie",
      "chain",
      2,
      "MountainSnow",
    ],
  ],
  [
    [
      "En plein vol",
      "Saisir 100 fléchettes sur la cible",
      "shots",
      100,
      "Feather",
    ],
    [
      "Tireur confirmé",
      "Saisir 1 000 fléchettes sur la cible",
      "shots",
      1000,
      "Crosshair",
    ],
    ["Tout le cadran", "Toucher les 20 numéros", "numbers", 20, "Radar"],
    [
      "Double jeu",
      "Toucher les 20 doubles numérotés",
      "doubles",
      20,
      "CircleDot",
    ],
    ["Triplé royal", "Toucher les 20 triples", "triples", 20, "Triangle"],
    ["Zone rouge", "Toucher 50 fois le triple 20", "t20", 50, "Focus"],
    ["Œil de lynx", "Toucher 25 fois le double bull", "bull", 25, "Eye"],
    [
      "En orbite",
      "Toucher le 25 ou le 50 avec toute une volée",
      "centres",
      3,
      "Orbit",
    ],
    [
      "Trèfle rare",
      "Faire trois doubles bulls en une volée",
      "threeBull",
      3,
      "Clover",
    ],
  ],
  [
    [
      "Dernier mot",
      "Terminer un 501 ou 701 sur un double",
      "outs",
      1,
      "CheckCheck",
    ],
    [
      "Double préféré",
      "Sortir sur le double 16 en 501 ou 701",
      "d16",
      1,
      "Heart",
    ],
    [
      "Tout en haut",
      "Sortir sur le double 20 en 501 ou 701",
      "d20",
      1,
      "ArrowBigUp",
    ],
    ["Au cœur", "Finir un 501 ou 701 au double bull", "bullOut", 1, "Target"],
    [
      "Haute voltige",
      "Finir un 501 ou 701 sur 120 ou plus",
      "doubleFinish",
      120,
      "Plane",
    ],
    [
      "En apesanteur",
      "Finir un 501 ou 701 sur 150 ou plus",
      "doubleFinish",
      150,
      "Moon",
    ],
    [
      "Le gros poisson",
      "Finir un 501 ou 701 sur 170",
      "doubleFinish",
      170,
      "Fish",
    ],
    ["Calme olympien", "Finir un 501 sans volée annulée", "clean", 1, "Sprout"],
    [
      "Le finisseur",
      "Réussir 50 sorties en 501 ou 701",
      "outs",
      50,
      "KeyRound",
    ],
  ],
  [
    [
      "Express",
      "Finir un 301 en 12 fléchettes ou moins",
      "express",
      1,
      "TrainFront",
    ],
    ["Le classique", "Finir 10 parties de 501", "classic", 10, "Award"],
    [
      "Moins de seize",
      "Finir un 501 en 15 fléchettes ou moins",
      "fast",
      1,
      "Timer",
    ],
    ["Traversée", "Finir 5 parties de 701", "endurance", 5, "Route"],
    [
      "À toute vitesse",
      "Marquer 300 en Sprint ou plus",
      "sprint",
      300,
      "Gauge",
    ],
    ["Turbo", "Marquer 450 en Sprint ou plus", "sprint", 450, "Wind"],
    ["Altitude", "Marquer 500 en Count Up ou plus", "count", 500, "TrendingUp"],
    [
      "Stratosphère",
      "Marquer 800 en Count Up ou plus",
      "count",
      800,
      "Satellite",
    ],
    ["Seul au sommet", "Gagner sans égalité en trio local", "trio", 1, "Users"],
  ],
  [
    [
      "Cadran parfait",
      "Finir Around the Clock en 20 fléchettes",
      "clock",
      1,
      "Clock",
    ],
    [
      "Portes closes",
      "Gagner une partie de Cricket",
      "cricket",
      1,
      "LockKeyhole",
    ],
    [
      "Huit de légende",
      "Finir le Cricket solo en 8 fléchettes",
      "swiftCricket",
      1,
      "Rabbit",
    ],
    [
      "Shanghai !",
      "Faire simple, double et triple en Shanghai",
      "shanghai",
      1,
      "Sparkles",
    ],
    ["Dernier debout", "Gagner au Killer", "killer", 1, "Skull"],
    [
      "Survivant",
      "Terminer les 20 tours de Bob’s 27 à zéro ou plus",
      "bob",
      1,
      "Shield",
    ],
    [
      "Double dose",
      "Toucher 20 doubles imposés en un Tour des doubles",
      "drill",
      20,
      "Disc3",
    ],
    [
      "À mi-chemin",
      "Réussir 5 sorties en une séance de Finitions",
      "training",
      5,
      "Medal",
    ],
    [
      "Dix sur dix",
      "Réussir les 10 sorties en une séance de Finitions",
      "training",
      10,
      "BadgeCheck",
    ],
  ],
  [
    [
      "Dans la course",
      "Participer à une course classée",
      "races",
      1,
      "FlagTriangleRight",
    ],
    [
      "Fidèle au poste",
      "Participer à 4 week-ends différents",
      "races",
      4,
      "Tent",
    ],
    [
      "La saison",
      "Participer à 12 week-ends différents",
      "races",
      12,
      "CalendarDays",
    ],
    [
      "Bon départ",
      "Marquer 150 dans la course du week-end",
      "weekend",
      150,
      "Sunrise",
    ],
    [
      "Peloton de tête",
      "Marquer 300 dans la course du week-end",
      "weekend",
      300,
      "Bike",
    ],
    [
      "Plein centre",
      "Marquer 500 dans la course du week-end",
      "weekend",
      500,
      "Aperture",
    ],
    [
      "Quinze joyaux",
      "Atteindre le score parfait de 750",
      "weekend",
      750,
      "Diamond",
    ],
    [
      "Couronne du week-end",
      "Remporter la course entre amis",
      "wins",
      1,
      "Crown",
    ],
    ["Dynastie", "Remporter 5 courses entre amis", "wins", 5, "Trophy"],
  ],
  ...Object.values(extraSets),
];
// The difficulty of the underlying feat determines its permanent medal tier.
function rarity(key, goal, index, group) {
  if (
    [
      "nine",
      "threeBull",
      "doubleFinish",
      "chain",
      "tripleDrill",
      "bullDrill",
      "race20",
      "wins",
      "run",
      "shots",
      "games",
    ].includes(key) &&
    (key === "nine" ||
      goal >=
        {
          threeBull: 3,
          doubleFinish: 170,
          chain: 3,
          tripleDrill: 60,
          bullDrill: 60,
          race20: 900,
          wins: 25,
          run: 180,
          shots: 10000,
          games: 2000,
        }[key])
  )
    return 4;
  if (group === groups.indexOf("Secrets")) return 3;
  if (group === 0) return [0, 2, 1, 1, 4, 2, 2, 3, 4][index];
  const thresholds = {
    games: [25, 100, 500],
    days: [10, 75, 200],
    run: [5, 21, 60],
    shots: [100, 1000, 5000],
    bull: [10, 50, 100],
    wins: [1, 3, 10],
    modes: [5, 10, 16],
    tripleHits: [50, 100, 500],
    doubleHits: [50, 100, 500],
    focus: [5, 15, 50],
    best: [80, 120, 160],
    raceAttempts: [10, 30, 50],
    maxima: [1, 5, 25],
    outs: [5, 20, 50],
  };
  if (thresholds[key]) return thresholds[key].filter((n) => goal >= n).length;
  return Math.min(3, Math.floor(index / 3) + (goal >= 20 ? 1 : 0));
}
export const awards = sets.flatMap((entries, group) =>
  entries.map(([name, desc, key, goal, emblem], index) => ({
    rarity: rarity(key, goal, index, group),
    secret: groups[group] === "Secrets",
    name,
    desc,
    key,
    goal,
    emblem,
    group,
  })),
);
export const picture = (n) =>
  !n
    ? "/avatar.webp"
    : n >= 1001
      ? "/shop/avatar-" + n + ".svg"
      : n >= 201 && n <= 211
        ? "/festival/" + n + ".svg"
        : n <= 9
          ? "/medal" + (n - 1) + ".webp"
          : "/awards/" + n + ".svg";
export function achievements(counters) {
  const values = awards.map(({ key, goal }) =>
    Math.min(goal, counters[key] || 0),
  );
  values[8] = values
    .slice(0, 8)
    .filter((value, i) => value === awards[i].goal).length;
  return {
    values,
    unlocked: values.map((value, i) => value === awards[i].goal),
  };
}
