export const nickname = /^[a-zA-Z0-9_-]{3,18}$/;
export const nameError =
  "Pseudo de 3 à 18 caractères, lettres sans accent, chiffres, _ ou -.";

export function newNickname(value) {
  const name = typeof value === "string" ? value.trim() : "";
  return nickname.test(name) ? name : null;
}
