import React, { useState } from "react";
import { Check, Pencil } from "lucide-react";
import { api } from "./ui.jsx";
import { newNickname } from "./nickname.js";

export function Rename({ state, saved, cancel }) {
  const { user, offline, cloud } = state;
  const [draft, edit] = useState(user.name);
  const [password, secret] = useState("");
  const [error, warn] = useState("");
  const [busy, wait] = useState(false);
  const name = newNickname(draft);
  const invalid = draft !== user.name && !name;

  async function submit(event) {
    event.preventDefault();
    if (busy || offline || !name || name === user.name) return;
    wait(true);
    warn("");
    try {
      const result = await api("security", {
        action: "rename",
        owner: user.id,
        name,
        password,
      });
      saved(result.name);
    } catch (e) {
      warn(
        e instanceof TypeError
          ? "Connexion interrompue. Vérifie ton profil avant de réessayer."
          : e.message,
      );
    } finally {
      wait(false);
    }
  }

  return (
    <>
      <h2 id="rename-title">
        <Pencil aria-hidden="true" /> Modifier mon pseudo
      </h2>
      <p>
        Tes amis et les classements verront ton nouveau pseudo.{" "}
        {cloud
          ? "Utilise-le aussi pour te connecter et récupérer ton compte."
          : "Tu continueras à te connecter avec ton adresse e-mail."}
      </p>
      <form onSubmit={submit}>
        <label>
          Nouveau pseudo
          <input
            value={draft}
            onChange={(e) => {
              edit(e.target.value);
              warn("");
            }}
            onFocus={(e) => e.target.select()}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={18}
            aria-invalid={invalid}
            aria-describedby="nickname-help"
            disabled={busy}
            required
          />
        </label>
        <small id="nickname-help" className={invalid ? "invalidName" : ""}>
          De 3 à 18 caractères. Lettres sans accent, chiffres, tiret ou tiret bas.
        </small>
        <label>
          Mot de passe actuel
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              secret(e.target.value);
              warn("");
            }}
            disabled={busy}
            maxLength={128}
            required
          />
        </label>
        {offline ? (
          <p role="alert">Reconnecte-toi pour modifier ton pseudo.</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : null}
        <button
          className="primary wide"
          disabled={busy || offline || !name || name === user.name || !password}
        >
          <Check size={18} aria-hidden="true" />
          {busy ? "Enregistrement…" : "Enregistrer"}
        </button>
        <button
          type="button"
          className="link wide"
          disabled={busy}
          onClick={cancel}
        >
          Annuler
        </button>
      </form>
    </>
  );
}
