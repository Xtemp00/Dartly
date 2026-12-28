import { preference, setPreference } from "./feedback.js";
import { liveWeekend } from "./weekend.js";
import React, { useEffect, useState } from "react";
import { api } from "./ui.jsx";
import { resumeChallenge, today } from "./game.js";

let install;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  install = e;
});
if ("serviceWorker" in navigator && import.meta.env.PROD)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
const pendingKey = (uid) => "pending-" + uid;
const cached = "offline-player";
const readQueue = (uid) =>
  JSON.parse(localStorage.getItem(pendingKey(uid)) || "[]");
export function queue(uid, game) {
  const other = readQueue(uid).filter((item) => item.id !== game.id);
  localStorage.setItem(pendingKey(uid), JSON.stringify([...other, game]));
}
export function localState() {
  const {
    user,
    epoch,
    look,
    history = [],
    prizes = [],
  } = JSON.parse(localStorage.getItem(cached) || "{}");
  return {
    user,
    epoch: epoch || 20807,
    look,
    offline: true,
    links: [],
    prizes,
    games: user
      ? [
          ...readQueue(user.id)
            .reverse()
            .map((g) => resumeChallenge(g, epoch || 20807)),
          ...history.filter(
            (g) => !readQueue(user.id).some((o) => o.id === g.id),
          ),
        ]
      : JSON.parse(localStorage.getItem("guest") || "[]"),
    day: today(),
    preview: false,
    usernameAuth: true,
  };
}
export function renameCachedPlayer({ id, name }) {
  const data = JSON.parse(localStorage.getItem(cached) || "{}");
  if (data.user?.id !== id) return;
  data.user.name = name;
  localStorage.setItem(cached, JSON.stringify(data));
}
export function cacheScores(data) {
  if (!data.user || !preference("history-" + data.user.id)) return;
  const snapshot = JSON.parse(localStorage.getItem(cached) || "{}");
  if (snapshot.user?.id !== data.user.id) return;
  // Leave room for drafts. The pending queue always takes priority.
  const history = data.games.slice(0, 40).map(({ ghost, ...g }) => g);
  while (history.length && JSON.stringify(history).length > 300000)
    history.pop();
  try {
    localStorage.setItem(
      cached,
      JSON.stringify({ ...snapshot, history, prizes: data.prizes || [] }),
    );
  } catch {
    localStorage.setItem(
      cached,
      JSON.stringify({ user: data.user, epoch: data.epoch, look: data.look }),
    );
  }
}
export async function sync(data) {
  localStorage.setItem(
    cached,
    JSON.stringify({ user: data.user, epoch: data.epoch, look: data.look }),
  );
  if (!data.user) return;
  const owner = data.user.id;
  for (let g of readQueue(owner)) {
    if (!data.games.some((v) => v.id === g.id)) {
      g = resumeChallenge(g, data.epoch);
      if (
        g.day !== null &&
        (g.day < today() - 2 || data.games.some((v) => v.day === g.day))
      )
        g = { ...g, day: null };
      if (g.weekend != null && g.weekend !== liveWeekend(data.day))
        g = { ...g, weekend: null };
      try {
        await api("game", { ...g, owner });
      } catch {
        if (!g.duel) {
          data.unsynced = true;
          break;
        }
        try {
          g = { ...g, duel: null };
          await api("game", { ...g, owner });
        } catch {
          data.unsynced = true;
          break;
        }
      }
      data.games.unshift(g);
    }
    localStorage.setItem(
      pendingKey(owner),
      JSON.stringify(readQueue(owner).filter((v) => v.id !== g.id)),
    );
  }
  if (data.unsynced)
    data.games = [...readQueue(owner).reverse(), ...data.games];
  cacheScores(data);
}
export function Mobile({ state }) {
  const owner = state.user?.id,
    store = "reminder-" + owner;
  const [hour, choose] = useState(Number(localStorage.getItem(store) || 19)),
    [message, set] = useState(""),
    [race, includeRace] = useState(
      localStorage.getItem("race-" + owner) === "1",
    ),
    [active, enable] = useState(!!localStorage.getItem(store));
  async function change(on) {
    try {
      if (on && (await Notification.requestPermission()) !== "granted")
        throw Error("Autorise les notifications dans ton navigateur.");
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub && on) {
        const { key } = await api("mobile", { owner, action: "key" });
        sub = await reg.pushManager.subscribe({
          applicationServerKey: key,
          userVisibleOnly: true,
        });
      }
      if (sub)
        await api("mobile", {
          owner,
          action: on ? "subscribe" : "stop",
          hour,
          race,
          subscription: sub.toJSON(),
        });
      if (on) {
        localStorage.setItem(store, String(hour));
        localStorage.setItem("race-" + owner, race ? "1" : "0");
      } else {
        await sub?.unsubscribe();
        localStorage.removeItem(store);
        localStorage.removeItem("race-" + owner);
      }
      enable(on);
      set(
        on ? "Rappel enregistré pour " + hour + " h." : "Rappels désactivés.",
      );
    } catch (e) {
      set(e.message);
    }
  }
  return (
    <>
      <h2>Sur ton téléphone</h2>
      {install ? (
        <button className="primary wide" onClick={() => install.prompt()}>
          Installer Dartly
        </button>
      ) : (
        <p>
          Sur iPhone, ouvre Partager dans Safari puis « Sur l’écran d’accueil ».
          Sur Android, choisis « Installer l’application » dans le menu du
          navigateur.
        </p>
      )}
      <p>
        Après une première visite en ligne, tu peux saisir tes parties hors
        connexion. Rouvre Dartly en ligne avec le même compte pour les
        synchroniser. Un défi expiré devient une partie libre.
      </p>
      <h2>Sur cet appareil</h2>
      {owner && (
        <label className="visibility">
          <span>
            Historique hors connexion
            <small>
              Conserver jusqu’à 40 parties récentes sur cet appareil jusqu’à ta
              déconnexion.
            </small>
          </span>
          <input
            type="checkbox"
            defaultChecked={preference("history-" + owner)}
            onChange={(e) => {
              setPreference("history-" + owner, e.target.checked);
              if (e.target.checked) cacheScores(state);
              else
                localStorage.setItem(
                  cached,
                  JSON.stringify({
                    user: state.user,
                    epoch: state.epoch,
                    look: state.look,
                  }),
                );
            }}
          />
        </label>
      )}
      {[
        ["left", "Valider avec le pouce gauche"],
        ["sound", "Effets sonores"],
        ["haptic", "Vibrations"],
        ["calm", "Réduire les animations"],
      ].map(([key, title]) =>
        key === "haptic" && !navigator.vibrate ? null : (
          <label key={key} className="visibility">
            {title}
            <input
              type="checkbox"
              defaultChecked={preference(key)}
              onChange={(e) => setPreference(key, e.target.checked)}
            />
          </label>
        ),
      )}
      <h2>Rappel du jour</h2>
      {state.cloud &&
      owner &&
      "PushManager" in window &&
      "Notification" in window ? (
        <>
          <p>
            Un rappel sur cet appareil si ton défi est encore à faire. Heure de
            Paris.
          </p>
          <div className="tabs">
            {[9, 13, 19].map((h) => (
              <button
                key={h}
                className={h === hour ? "on" : ""}
                onClick={() => choose(h)}
              >
                {h} h
              </button>
            ))}
          </div>
          <label className="visibility">
            <input
              type="checkbox"
              checked={race}
              onChange={(e) => includeRace(e.target.checked)}
            />
            <span>
              Course du week-end
              <small>
                Samedi et dimanche à la même heure, même si tu as terminé le
                défi.
              </small>
            </span>
          </label>
          <button className="primary wide" onClick={() => change(true)}>
            {active ? "Modifier le rappel" : "Activer le rappel"}
          </button>
          {active && (
            <button className="link wide" onClick={() => change(false)}>
              Désactiver
            </button>
          )}
          <p role="status">{message}</p>
        </>
      ) : (
        <p>
          Connecte-toi sur un appareil compatible. Sur iPhone, lance Dartly
          depuis son icône sur l’écran d’accueil.
        </p>
      )}
    </>
  );
}
export function Security({ state, finish, go, recover }) {
  const [password, secret] = useState(""),
    [name, edit] = useState(""),
    [backup, key] = useState(""),
    [message, set] = useState(""),
    [kind, choose] = useState("backup"),
    [next, change] = useState(""),
    [repeat, confirmNext] = useState(""),
    [busy, wait] = useState(false);
  const changing = kind === "password",
    removing = kind === "delete";
  function reset(value) {
    choose(value);
    key("");
    set("");
    edit("");
    secret("");
    change("");
    confirmNext("");
  }

  async function action(e) {
    e.preventDefault();
    if (busy) return;
    if (changing && next !== repeat) {
      set("Les mots de passe ne correspondent pas.");
      return;
    }
    wait(true);
    set("");
    try {
      const owner = state.user?.id;
      if (recover) {
        await api("auth/recover", { name, password, backup });
        await finish();
        return;
      }
      if (
        removing &&
        !confirm(
          "Supprimer définitivement le compte, ses scores et ses ligues ?",
        )
      )
        return;
      const r = await api("security", {
        owner,
        password,
        action: kind,
        next: changing ? next : undefined,
        confirm: name,
      });
      if (removing) {
        for (const prefix of [
          "active-",
          "pending-",
          "look-",
          "cup-",
          "reminder-",
          "race-",
          "effect-history-",
        ])
          localStorage.removeItem(prefix + owner);
        localStorage.removeItem(cached);
        await finish();
        go("home");
      } else if (changing) {
        reset("backup");
        set(
          "Mot de passe modifié. Les autres appareils ont été déconnectés. Génère un nouveau code de secours.",
        );
      } else {
        key(r.backup);
        secret("");
      }
    } catch (e) {
      set(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <h2>{recover ? "Récupérer mon compte" : "Sécurité"}</h2>
      {!recover && (
        <div className="tabs">
          <button
            disabled={busy}
            className={kind === "backup" ? "on" : ""}
            onClick={() => reset("backup")}
          >
            Code de secours
          </button>
          <button
            disabled={busy}
            className={changing ? "on" : ""}
            onClick={() => reset("password")}
          >
            Mot de passe
          </button>
        </div>
      )}
      <p>
        {changing
          ? "Les autres appareils seront déconnectés et ton ancien code de secours sera invalidé."
          : removing
            ? "Cette suppression est définitive."
            : recover
              ? "Utilise ton code de secours pour définir un nouveau mot de passe."
              : "Génère un code à conserver hors de Dartly. Chaque nouveau code remplace le précédent. Il te permettra de réinitialiser ton mot de passe une fois."}
      </p>
      <form onSubmit={action}>
        {(recover || removing) && (
          <label>
            {recover ? "Pseudo" : "Pour confirmer, recopie ton pseudo"}
            <input
              value={name}
              onChange={(e) => edit(e.target.value)}
              required
            />
          </label>
        )}
        {recover && (
          <label>
            Code de secours
            <input
              value={backup}
              onChange={(e) => key(e.target.value.trim())}
              required
            />
          </label>
        )}
        <label>
          {recover ? "Nouveau mot de passe" : "Mot de passe"}
          <input
            value={password}
            type="password"
            autoComplete={recover ? "new-password" : "current-password"}
            required
            minLength={8}
            onChange={(e) => secret(e.target.value)}
          />
        </label>
        {changing && (
          <>
            <label>
              Nouveau mot de passe
              <input
                type="password"
                autoComplete="new-password"
                value={next}
                required
                minLength={8}
                maxLength={128}
                onChange={(e) => change(e.target.value)}
              />
            </label>
            <label>
              Confirme le nouveau mot de passe
              <input
                type="password"
                autoComplete="new-password"
                value={repeat}
                required
                minLength={8}
                maxLength={128}
                onChange={(e) => confirmNext(e.target.value)}
              />
            </label>
          </>
        )}
        <button disabled={busy} className="primary wide">
          {changing
            ? "Modifier mon mot de passe"
            : recover
              ? "Réinitialiser"
              : removing
                ? "Supprimer définitivement"
                : "Générer mon code"}
        </button>
      </form>
      {message && <p role="alert">{message}</p>}
      {backup && !recover && (
        <p className="good" style={{ wordBreak: "break-all" }}>
          {backup}
        </p>
      )}
      {!recover && (
        <button
          className="link wide"
          disabled={busy}
          onClick={() => reset(removing ? "backup" : "delete")}
        >
          {removing ? "Annuler" : "Supprimer mon compte"}
        </button>
      )}
    </>
  );
}
