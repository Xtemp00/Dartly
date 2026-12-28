import { Television, PairScreen, useScreen } from "./Television.jsx";
import { Festival } from "./Festival.jsx";
import { Season } from "./Season.jsx";
import { Shop } from "./Shop.jsx";
import { badgeTitle, frameStyle } from "./catalog.js";
import { Weekend } from "./Weekend.jsx";
import { Rename } from "./Rename.jsx";
import {
  Mobile,
  Security,
  queue,
  sync,
  localState,
  cacheScores,
  renameCachedPlayer,
} from "./Mobile.jsx";
import { Cup, advance } from "./Cup.jsx";
import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  House,
  Gamepad2,
  Trophy,
  Users,
  ChartNoAxesColumn,
  ChevronDown,
  LogOut,
  Pencil,
  Play,
  Trash2,
} from "lucide-react";
import "@fontsource/barlow-condensed/latin-800-italic.css";
import "@fontsource/barlow-condensed/latin-900-italic.css";
import "./style.css";
import { Fire, Streak, stage } from "./Streak.jsx";
import {
  daily,
  resumeChallenge,
  today,
  modes,
  play,
  rules,
  streak,
} from "./game.js";
import {
  api,
  Modal,
  Home,
  Stats,
  Rankings,
  Friends,
  Log,
  Badge,
} from "./ui.jsx";
import { Calendar } from "./Calendar.jsx";
import { Library, Setup, Result } from "./match.jsx";

import { Scorer as Match } from "./Scorer.jsx";
import { Closet } from "./Progress.jsx";
import { breakdown, picture } from "./progress.js";
import {
  Compare,
  Invite,
  Visibility,
  inviteCode,
  usePresence,
} from "./Club.jsx";
const nav = [
  ["home", "Accueil", House],
  ["play", "Jouer", Gamepad2],
  ["rank", "Classement", Trophy],
  ["stats", "Statistiques", ChartNoAxesColumn],
  ["friends", "Amis", Users],
];
function Auth({ state, finish, modal, look }) {
  const [action, set] = useState("login"),
    [draft, change] = useState({ email: "", password: "", name: "", code: "" }),
    [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const verify = action === "verify",
    login = action === "login",
    usernameAuth = state.usernameAuth;
  const bind = (field) => ({
    value: draft[field],
    onChange: (e) => change({ ...draft, [field]: e.target.value }),
    required: true,
  });
  const reset = (v) => {
    warn("");
    set(v);
  };
  async function submit(e) {
    e.preventDefault();
    wait(true);
    warn("");
    try {
      const result = await api(
        "auth/" + action,
        verify
          ? { email: draft.email, code: draft.code, ticket: draft.ticket }
          : draft,
      );
      if (result.ticket) {
        change({ ...draft, ...result, password: "", code: "" });
        set("verify");
      } else await finish();
    } catch (err) {
      warn(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <img className="avatar large" src={picture(look.avatar)} alt="" />
      <h2>
        {verify
          ? "Confirme ton compte"
          : login
            ? "Connexion"
            : "Créer un compte"}
      </h2>
      <form onSubmit={submit}>
        {verify ? (
          <>
            <p>
              {draft.previewCode
                ? "Code de démonstration pour " +
                  draft.email +
                  " (aucun e-mail envoyé)"
                : "Saisis le code envoyé à " +
                  draft.email +
                  ". Il expire dans 10 minutes."}
            </p>
            {draft.previewCode && <h3 className="good">{draft.previewCode}</h3>}
            <label>
              Code à 6 chiffres
              <input
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength="6"
                {...bind("code")}
              />
            </label>
          </>
        ) : (
          <>
            {state.preview && (
              <p>
                Compte de démonstration. Utilise des identifiants fictifs. Le
                code s’affiche ici.
              </p>
            )}
            {(!login || usernameAuth) && (
              <label>
                {login ? "Pseudo" : "Pseudo public"}
                <input
                  autoComplete={usernameAuth ? "username" : "nickname"}
                  placeholder="3 à 18 caractères"
                  maxLength="18"
                  {...bind("name")}
                />
              </label>
            )}
            {!usernameAuth && (
              <label>
                {login && state.allowNickname
                  ? "Adresse e-mail ou pseudo"
                  : "Adresse e-mail"}
                <input
                  type={login && state.allowNickname ? "text" : "email"}
                  autoComplete={login ? "username" : "email"}
                  {...bind("email")}
                />
              </label>
            )}
            {usernameAuth && !login && (
              <p>
                Ton pseudo apparaît au classement. Garde ton mot de passe en
                lieu sûr, génère un code de secours dans ton profil après
                inscription.
              </p>
            )}
            <label>
              Mot de passe
              <input
                type="password"
                autoComplete={login ? "current-password" : "new-password"}
                placeholder="8 caractères minimum"
                minLength={8}
                {...bind("password")}
              />
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary wide">
          {busy
            ? "Un instant…"
            : verify
              ? "Confirmer"
              : login
                ? "Se connecter"
                : usernameAuth
                  ? "Valider mon inscription"
                  : "Obtenir mon code"}
        </button>
      </form>
      {state.cloud && login && (
        <button
          className="link wide"
          onClick={() => modal({ type: "recover" })}
        >
          Mot de passe oublié
        </button>
      )}
      <button
        className="link wide"
        onClick={() => reset(login || verify ? "signup" : "login")}
      >
        {login
          ? "Créer un compte"
          : verify
            ? "Recommencer"
            : "J’ai déjà un compte"}
      </button>
    </>
  );
}
function ImportGuest({ state, finish, close }) {
  const [busy, wait] = useState(false),
    [error, warn] = useState("");
  const source = JSON.parse(localStorage.getItem("guest") || "[]");
  async function transfer() {
    wait(true);
    try {
      for (const g of source.slice().reverse()) {
        const day =
          g.day !== null &&
          g.day >= state.day - 2 &&
          g.day <= state.day &&
          g.mode === daily(g.day, state.epoch) &&
          !state.games.some((prev) => prev.day === g.day)
            ? g.day
            : null;
        await api("game", { ...g, owner: state.user.id, day });
        source.pop();
        localStorage.setItem("guest", JSON.stringify(source));
      }
      await finish();
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <h2>Parties invité</h2>
      <p>
        Transférer tes {source.length} partie(s) invité vers le compte de{" "}
        {state.user.name} ? Elles seront retirées du profil invité de cet
        appareil.
      </p>
      <p>
        Tes défis ouverts joués selon les règles actuelles et non validés sur
        ton compte seront publiés au classement. Les autres seront enregistrés
        en parties libres à la date du transfert.
      </p>
      {error && <p role="alert">{error}</p>}
      <button disabled={busy} className="primary" onClick={transfer}>
        {busy ? "Transfert…" : "Transférer mes parties"}
      </button>
      <button disabled={busy} className="link wide" onClick={close}>
        Garder les parties séparées
      </button>
    </>
  );
}
// Tournament rosters belong to the bracket, not the signed-in player.
function playerNames(game, user) {
  if (!user || game.cup) return game.names;
  return [user.name, ...game.names.slice(1)];
}
function App() {
  const [state, setState] = useState(null),
    [view, setView] = useState(inviteCode() ? "friends" : "home"),
    [popup, modal] = useState(null),
    [ranking, setRank] = useState(),
    [game, changeGame] = useState(null),
    [error, warn] = useState(""),
    [failure, fail] = useState("");
  useEffect(() => {
    // Keep an unfinished match with its original player when a session changes.
    if (state && game && (game.ownerId ?? null) !== (state.user?.id ?? null))
      go("home");
    if (
      state &&
      !state.user &&
      [
        "profile",
        "rename",
        "security",
        "compare",
        "invite",
        "season",
        "tv",
      ].includes(popup?.type)
    )
      modal(null);
  }, [state?.user?.id]);
  usePresence(state);
  useEffect(() => {
    if (state?.user && !state.offline) cacheScores(state);
  }, [state?.user?.id, state?.games, state?.offline]);
  const broadcast = useScreen(game, state);
  const info = useMemo(
    () => (state ? breakdown(state.games, state.prizes) : null),
    [state?.games, state?.prizes],
  );
  const draftKey = "active-" + (state?.user?.id || "guest");
  const saved = JSON.parse(localStorage.getItem(draftKey) || "null");
  const draft = state ? resumeChallenge(saved, state.epoch) : saved;
  async function load() {
    try {
      const data = await api("state");
      await sync(data);
      if (!data.user)
        data.games = JSON.parse(localStorage.getItem("guest") || "[]");
      setState(data);
      fail("");
      return data;
    } catch {
      setState((prev) => (prev ? { ...prev, offline: true } : localState()));
    }
  }
  useEffect(() => {
    load();
    window.addEventListener("online", load);
    const offline = () => setState((s) => (s ? { ...s, offline: true } : s));
    window.addEventListener("offline", offline);
    return () => {
      window.removeEventListener("online", load);
      window.removeEventListener("offline", offline);
    };
  }, []);
  useEffect(() => {
    if (!state) return;
    const timer = setInterval(() => {
      if (today() !== state.day) load();
      else setState((v) => ({ ...v }));
    }, 60000);
    return () => clearInterval(timer);
  }, [state?.day]);
  function go(v) {
    modal(null);
    if (v === "cup") modal({ type: "cup" });
    setView(v === "cup" ? "play" : v);
    changeGame(null);
    warn("");
    setRank(undefined);
    window.scrollTo(0, 0);
  }
  function rank(d) {
    go("rank");
    setRank(d);
  }
  function setup(mode, day, suggestion) {
    modal({ type: "setup", mode, day, suggestion });
  }
  function start(g) {
    if (
      draft &&
      draft.id !== g.id &&
      !confirm("Remplacer la partie en pause ? Sa progression sera perdue.")
    )
      return;
    go("game");
    const match = draft?.id === g.id ? draft : g;
    update({
      ...match,
      names: playerNames(match, state.user),
      ownerId: state.user?.id ?? null,
    });
  }
  function update(g) {
    localStorage.setItem(draftKey, JSON.stringify(g));
    changeGame(g);
    if (play(g).done) {
      if (g.cup) {
        advance(state.user, g, play(g));
        localStorage.removeItem(draftKey);
      } else save(g);
    }
  }
  async function save(g) {
    warn("");
    try {
      if (play(g).result === null) g = { ...g, day: null };
      const record = { ...g, created: Date.now() };
      delete record.ghost;
      if (state.user) {
        try {
          await api("game", { ...record, owner: state.user.id });
        } catch (err) {
          if (!(err instanceof TypeError) && navigator.onLine) throw err;
          queue(state.user.id, record);
          setState((s) => ({ ...s, offline: true }));
        }
      } else {
        const previous = JSON.parse(localStorage.getItem("guest") || "[]");
        if (!previous.some((item) => item.id === g.id)) {
          if (
            g.day !== null &&
            (g.day < today() - 2 || previous.some((item) => item.day === g.day))
          )
            throw Error("Défi expiré ou déjà joué.");
          localStorage.setItem("guest", JSON.stringify([record, ...previous]));
        }
      }
      localStorage.removeItem(draftKey);
      setState((s) => ({
        ...s,
        games: [record, ...s.games.filter((item) => item.id !== g.id)],
      }));
      changeGame(g);
    } catch (e) {
      warn(e.message);
    }
  }
  if (!state)
    return (
      <div className="loading">
        {failure ? (
          <button onClick={load}>{failure} Réessayer</button>
        ) : (
          <img src="/dart.svg" width="56" />
        )}
      </div>
    );
  const { user, games, day } = state,
    run = streak(games, day),
    isGame = view === "game";

  const equipKey = "look-" + (user?.id || "guest");
  const look =
    state.look || JSON.parse(localStorage.getItem(equipKey) || '{"avatar":0}');
  const props = { state, modal, go, rank, setup, load, info, look, start };
  const apply = async (style) => {
    if (user && state.cloud)
      await api("club", { owner: user.id, action: "style", style });
    else if (user && state.wardrobe)
      await api("shop", { owner: user.id, action: "style", style });
    localStorage.setItem(equipKey, JSON.stringify(style));
    setState((s) => (s.user?.id === user?.id ? { ...s, look: style } : s));
    const cache = JSON.parse(localStorage.getItem("offline-player") || "{}");
    if (user && cache.user?.id === user.id)
      localStorage.setItem(
        "offline-player",
        JSON.stringify({ ...cache, look: style }),
      );
    modal(null);
  };
  const hasGuest = JSON.parse(localStorage.getItem("guest") || "[]").length > 0;
  const finish = async () => {
    const data = await load();
    if (isGame) go("home");
    modal(data?.user && hasGuest ? { type: "import" } : null);
  };
  function renamed(name) {
    const next = { ...user, name };
    setState((s) => (s.user?.id === next.id ? { ...s, user: next } : s));
    renameCachedPlayer(next);
    if (game && !game.cup && game.ownerId === next.id) {
      const current = { ...game, names: playerNames(game, next) };
      changeGame(current);
      if (draft?.id === game.id)
        localStorage.setItem(draftKey, JSON.stringify(current));
    }
    modal((open) =>
      open?.type === "rename" ? { type: "profile", saved: name } : open,
    );
  }
  const close = () => modal(null);
  const show = popup?.type;
  const active = isGame ? "play" : view;
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="logo" onClick={() => go("home")}>
            <img alt="" src="/dart.svg" />
            Dartly
          </button>
          <nav>
            {nav.map(([key, label, Icon]) => (
              <button
                key={key}
                className={active === key ? "current" : ""}
                onClick={() => go(key)}
              >
                <Icon size={19} />
                <span>{label}</span>
                {key === "friends" &&
                  state.links.some(
                    (l) => !l.accepted && l.sender !== user?.id,
                  ) && <i />}
              </button>
            ))}
          </nav>
          <div className="account">
            <button
              className={
                "streak heat" +
                stage(run) +
                (run >= 7 ? " blazing" : run >= 3 ? " warming" : "")
              }
              aria-label="Série en cours"
              onClick={() => modal({ type: "streak" })}
            >
              <Fire run={run} />
              {run}
            </button>
            <button
              className="profile"
              aria-label={user ? "Mon profil" : "Connexion"}
              onClick={() => modal({ type: user ? "profile" : "auth" })}
            >
              <img
                className="avatar"
                alt=""
                src={picture(look.avatar)}
                style={frameStyle(look.frame)}
              />
              <span>{user?.name || "Connexion"}</span>
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="wrap" key={view}>
        {(state.offline || state.unsynced) && (
          <button
            className="link"
            style={{ margin: "0 auto 12px" }}
            onClick={load}
          >
            {state.offline ? "Hors connexion" : "Parties à synchroniser"} ·
            Réessayer
          </button>
        )}
        {failure && (
          <button className="wide" onClick={load}>
            {failure} Réessayer
          </button>
        )}
        {draft && !isGame && (
          <div className="panel resume">
            <button onClick={() => start(draft)}>
              <Play size={16} />
              {saved.day !== draft.day
                ? "Reprendre en partie libre"
                : "Reprendre"}{" "}
              · {modes[draft.mode].title}
            </button>
            <button
              aria-label="Abandonner"
              onClick={() => {
                if (confirm("Abandonner la partie ?")) {
                  localStorage.removeItem(draftKey);
                  setState({ ...state });
                }
              }}
            >
              <Trash2 size={17} />
            </button>
          </div>
        )}
        {view === "home" ? (
          <Home {...props} />
        ) : view === "play" ? (
          <Library {...props} />
        ) : view === "rank" ? (
          <Rankings {...props} initial={ranking} key={ranking} />
        ) : view === "stats" ? (
          <Stats {...props} />
        ) : view === "friends" ? (
          <Friends {...props} />
        ) : play(game).done ? (
          <Result
            game={game}
            games={games}
            {...props}
            save={save}
            error={error}
            undo={() => update({ ...game, turns: game.turns.slice(0, -1) })}
          />
        ) : (
          <Match
            game={game}
            style={look}
            beginner={info.level < 5}
            broadcast={broadcast}
            update={update}
            modal={modal}
            pause={() => go("home")}
          />
        )}
      </main>
      {popup && (
        <Modal
          close={close}
          key={show}
          titleId={
            show === "calendar" || show === "rename" || show === "shop"
              ? show + "-title"
              : undefined
          }
        >
          {show === "import" ? (
            <ImportGuest
              state={state}
              finish={async () => {
                await load();
                close();
              }}
              close={close}
            />
          ) : show === "tv" ? (
            user && <PairScreen screen={broadcast} />
          ) : show === "festival" ? (
            <Festival {...props} />
          ) : show === "season" ? (
            user && <Season {...props} />
          ) : show === "weekend" ? (
            <Weekend {...props} apply={apply} draft={draft} />
          ) : show === "mobile" ? (
            <Mobile state={state} />
          ) : show === "security" || show === "recover" ? (
            <Security
              state={state}
              finish={finish}
              go={go}
              recover={show === "recover"}
            />
          ) : show === "cup" ? (
            <Cup user={user} start={start} />
          ) : show === "invite" ? (
            <Invite code={popup.code} />
          ) : show === "compare" ? (
            user && <Compare user={user} other={popup.other} info={info} />
          ) : show === "shop" ? (
            <Shop
              key={user?.id || "guest"}
              {...props}
              apply={apply}
              initial={popup.tab}
            />
          ) : show === "closet" ? (
            <Closet
              info={info}
              look={look}
              apply={apply}
              initial={!!popup.gear}
              modal={modal}
            />
          ) : show === "auth" ? (
            <Auth state={state} finish={finish} modal={modal} look={look} />
          ) : show === "rename" ? (
            user && (
              <Rename
                key={user.id}
                state={state}
                saved={renamed}
                cancel={() => modal({ type: "profile" })}
              />
            )
          ) : show === "profile" ? (
            !user ? (
              <p>Session terminée.</p>
            ) : (
              <>
                <img
                  className="avatar large"
                  src={picture(look.avatar)}
                  style={frameStyle(look.frame)}
                  alt=""
                />
                <h2 className="profileName">{user.name}</h2>
                {badgeTitle(look) && (
                  <small className="good">{badgeTitle(look)}</small>
                )}
                <button
                  className="link editName"
                  onClick={() => modal({ type: "rename" })}
                >
                  <Pencil size={15} aria-hidden="true" />
                  Modifier mon pseudo
                </button>
                {popup.saved === user.name && (
                  <p className="good" role="status">
                    Pseudo mis à jour.
                  </p>
                )}
                {state.cloud && (
                  <>
                    <Visibility state={state} load={load} />
                    <button
                      className="link wide"
                      onClick={() => modal({ type: "security" })}
                    >
                      Sécurité et code de secours
                    </button>
                    <button
                      className="link wide"
                      onClick={() => modal({ type: "mobile" })}
                    >
                      Sons, animations et rappels
                    </button>
                  </>
                )}
                <button
                  className="link wide"
                  onClick={() => modal({ type: "closet", gear: true })}
                >
                  Équipement et succès
                </button>
                <button
                  className="link wide"
                  onClick={() => modal({ type: "shop" })}
                >
                  Boutique et coffres
                </button>
                <p>
                  {state.preview ? "Compte de démonstration · " : ""}
                  {games.length} partie(s)
                </p>
                {hasGuest && (
                  <button
                    className="link"
                    onClick={() => modal({ type: "import" })}
                  >
                    Importer mes parties invité
                  </button>
                )}
                <button
                  className="outline wide"
                  onClick={async () => {
                    await api("logout", {});
                    localStorage.removeItem("offline-player");
                    await finish();
                    go("home");
                  }}
                >
                  <LogOut size={17} />
                  Déconnexion
                </button>
              </>
            )
          ) : show === "setup" ? (
            <Setup {...popup} user={user} start={start} />
          ) : show === "calendar" ? (
            <Calendar {...props} initial={popup.day} draft={draft} />
          ) : show === "history" ? (
            <>
              <h2>{modes[popup.game.mode].title}</h2>
              <p>Volée · Joueur · Points · Score</p>
              <Log game={popup.game} />
            </>
          ) : show === "streak" ? (
            <>
              <Streak run={run} />
              <button
                className="primary wide"
                onClick={() => modal({ type: "calendar" })}
              >
                Voir le calendrier
              </button>
            </>
          ) : (
            <>
              <Badge id={modes[popup.mode].badge} />
              <h2>{modes[popup.mode].title}</h2>
              {rules(popup.mode).map((r) => (
                <p key={r}>{r}</p>
              ))}
              <button className="primary wide" onClick={close}>
                Compris
              </button>
            </>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(
  /^#tv(?:=|$)/.test(location.hash) ? <Television /> : <App />,
);
