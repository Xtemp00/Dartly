import React, { useEffect, useRef, useState } from "react";
import { Tv, Maximize, Radio, X } from "lucide-react";
import { api } from "./ui.jsx";
import { modes, play } from "./game.js";
import { decode } from "./darts.js";
import "./screen.css";

const endpoint = "tv/watch";
export function tvFrame(game) {
  const { active, players, winners, done, history } = play(game);
  const last = history.at(-1);
  return {
    mode: game.mode,
    active,
    done,
    last: last?.points ?? null,
    players: players.map(({ name, darts, rounds, score }, i) => ({
      name,
      darts: darts + (i === active && !done ? game.pending?.length || 0 : 0),
      rounds,
      score,
      won: winners.includes(players[i]),
    })),
    shots: (game.pending?.length ? game.pending : last?.shots || []).map(
      (xy) => decode(xy, modes[game.mode]).label,
    ),
  };
}
export function useScreen(game, state) {
  const [room, change] = useState(null),
    [warning, warn] = useState(""),
    [watching, setWatching] = useState(false);
  const seq = useRef(0);
  const owner = state?.user?.id;
  const allowed = owner && state.cloud && !state.offline;
  async function open() {
    warn("");
    try {
      const r = await api("tv", {
        action: "open",
        owner,
        frame: tvFrame(game),
      });
      change({ ...r, id: game.id, owner });
      setWatching(false);
    } catch (e) {
      warn(e.message);
    }
  }
  useEffect(() => {
    if (!room) return;
    const remove = () => {
      api("tv", {
        action: "off",
        owner: room.owner,
        session: room.session,
      }).catch(() => {});
    };
    return remove;
  }, [room]);
  useEffect(() => {
    if (!room) return;
    if (room.id !== game?.id || room.owner !== owner) {
      change(null);
      return;
    }
    let stale = false;
    const frame = tvFrame(game);
    const id = setTimeout(
      () => {
        api("tv", {
          action: "show",
          session: room.session,
          owner,
          frame,
          sequence: ++seq.current,
        })
          .then((r) => {
            if (!stale) {
              setWatching(r.watching);
              warn("");
            }
          })
          .catch((e) => {
            if (!stale) warn(e.message);
          });
      },
      frame.done ? 0 : 160,
    );
    return () => {
      stale = true;
      clearTimeout(id);
    };
  }, [room, game, owner]);
  return { room, allowed, open, stop: () => change(null), warning, watching };
}
export function PairScreen({ screen }) {
  const ref = useRef(null);
  const { room, open, stop, warning, watching } = screen;
  const [busy, wait] = useState(false);
  const [now, tick] = useState(Date.now);
  const code = room?.code;
  const active = room && now < room.until;
  useEffect(() => {
    if (!code) return;
    let stopped = false;
    const timer = setInterval(() => tick(Date.now()), 1000);
    import("qrcode").then(({ default: q }) => {
      if (!stopped && ref.current)
        q.toCanvas(ref.current, location.origin + "/#tv=" + code, {
          width: 212,
          margin: 2,
        });
    });
    return () => {
      clearInterval(timer);
      stopped = true;
    };
  }, [code]);
  return (
    <section className="pairTv">
      <h2>
        <Tv /> Mode TV
      </h2>
      {!room ? (
        <p>
          Affiche cette partie sur un autre écran. Seuls les noms des joueurs,
          les résultats et les lancers sont transmis. La caméra reste sur ton
          téléphone. Partage valable deux heures au maximum.
        </p>
      ) : watching ? (
        <p className="good">Écran connecté. Le score suivra tes lancers.</p>
      ) : active ? (
        <>
          <p>
            Scanne ce code sur le deuxième appareil ou ouvre{" "}
            <b>{location.host}/#tv</b> sur la télé et entre le code ci-dessous.
          </p>
          <canvas ref={ref} aria-label="QR privé de la partie" />
          <h3>{code}</h3>
          <small>
            Un seul écran · {Math.ceil((room.until - now) / 1000)} secondes pour
            rejoindre
          </small>
        </>
      ) : (
        <p>
          Code expiré ou déjà utilisé. Si ton écran affiche le score, continue à
          jouer.
        </p>
      )}
      {warning && <p role="status">{warning}</p>}
      {(!room || (!active && !watching)) && (
        <button
          className="primary wide"
          disabled={busy}
          onClick={async () => {
            wait(true);
            await open();
            wait(false);
          }}
        >
          Créer un code privé
        </button>
      )}
      {room && (
        <button className="outline wide" onClick={stop}>
          Arrêter la diffusion
        </button>
      )}
    </section>
  );
}

export function Television() {
  const [initial] = useState(
    () => location.hash.match(/^#tv=([1-9]\d{0,9}-\d{10})$/)?.[1] || "",
  );
  const [code, edit] = useState(initial),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  const [frame, set] = useState(null),
    [session, join] = useState(null);
  async function connect(value) {
    if (busy) return;
    wait(true);
    warn("");
    try {
      const r = await api(endpoint, {
        action: "join",
        code: value.replace(/\s/g, ""),
      });
      join({ host: r.host, viewer: r.viewer });
      set(r.frame);
      edit("");
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    history.replaceState(null, "", location.pathname + "#tv");
    if (initial) connect(initial);
  }, []);
  useEffect(() => {
    if (!session) return;
    let ended = false,
      timer,
      loading = false;
    async function fetchScore() {
      clearTimeout(timer);
      if (ended || loading || document.hidden) return;
      loading = true;
      try {
        const r = await api(endpoint, { action: "view", ...session });
        if (ended) return;
        set(r.frame);
        warn("");
        timer = setTimeout(fetchScore, r.frame.done ? 12000 : 4500);
      } catch (e) {
        if (ended) return;
        if (e instanceof TypeError) {
          warn("Reconnexion…");
          timer = setTimeout(fetchScore, 9000);
        } else {
          join(null);
          set(null);
          warn(e.message);
        }
      } finally {
        loading = false;
      }
    }
    timer = setTimeout(fetchScore, 3500);
    document.addEventListener("visibilitychange", fetchScore);
    return () => {
      ended = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", fetchScore);
    };
  }, [session]);
  return (
    <main className="tvView">
      <div className="tvTools">
        <h2>
          <img src="/dart.svg" width="36" alt="" />
          Dartly
        </h2>
        {document.fullscreenEnabled && (
          <button
            className="circle"
            aria-label="Plein écran"
            onClick={() => {
              (document.fullscreenElement
                ? document.exitFullscreen()
                : document.documentElement.requestFullscreen()
              ).catch(() => {});
            }}
          >
            <Maximize size={20} />
          </button>
        )}
        <a className="circle" href="/" aria-label="Quitter le mode TV">
          <X />
        </a>
      </div>
      {frame ? (
        <section className="tvScores">
          <h1>{modes[frame.mode].title}</h1>
          <div className="tvGrid">
            {frame.players.map((p, i) => (
              <div
                key={i}
                className={
                  (frame.done ? p.won : frame.active === i) ? "onAir" : ""
                }
              >
                <span>{p.name}</span>
                <b key={p.score}>{p.score}</b>
                <small>
                  {frame.done
                    ? p.won
                      ? "Victoire"
                      : "Terminé"
                    : frame.active === i
                      ? "À toi de jouer"
                      : "En attente"}{" "}
                  · {p.darts} fléchette{p.darts > 1 ? "s" : ""}
                </small>
              </div>
            ))}
          </div>
          <div className="tvDarts">
            {frame.shots.map((s, i) => (
              <b key={i}>{s}</b>
            ))}
          </div>
          {frame.last != null && <p>Dernière volée · {frame.last} pts</p>}
        </section>
      ) : (
        <form
          className="panel padded"
          onSubmit={(e) => {
            e.preventDefault();
            connect(code);
          }}
        >
          <h2>
            <Radio /> Rejoindre une partie
          </h2>
          <p>
            Sur ton téléphone, touche Mode TV pendant une partie et crée un code
            privé.
          </p>
          <label>
            Code de l’écran
            <input
              autoComplete="off"
              maxLength={24}
              placeholder="123-1234567890"
              required
              value={code}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          <button className="primary wide" disabled={busy}>
            Afficher le score
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
