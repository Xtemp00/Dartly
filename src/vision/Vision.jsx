import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Aperture,
  BatteryMedium,
  Check,
  Crosshair,
  Focus,
  Maximize,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  ScanLine,
  ShieldCheck,
  Undo2,
  X,
} from "lucide-react";
import { Board } from "../Board.jsx";
import { Voice } from "../Voice.jsx";
import { decode, miss } from "../darts.js";
import { calibration, defaults, locate, transform } from "./geometry.js";
import { automatic } from "./calibrate.js";
import { Observer } from "./detect.js";
import { useCamera } from "./useCamera.js";
import Sight from "./Sight.jsx";
import "./vision.css";

const storage = "vision-layout-v1";
const inside = (pts, size) =>
  calibration(pts)
    ?.path(170)
    .every((p) => p.every((n) => n > 0 && n < size));
const load = (size) => {
  try {
    const saved = JSON.parse(localStorage.getItem(storage)).map((p) =>
      p.map((c) => c * size),
    );
    if (inside(saved, size)) return saved;
  } catch {}
  return null;
};
function Guide({ open, error }) {
  return (
    <div className="vGuide">
      <div className="vScan">
        <Board theme={0} />
        <i />
      </div>
      <h2>Cadre ta cible</h2>
      <p>
        Fixe le téléphone sur un support stable,{" "}
        <strong>hors des trajectoires</strong>. Centre la cible vide et bien
        éclairée, avec le 20 en haut. Garde un léger angle pour voir les
        pointes.
      </p>
      <p>
        Attends le feu vert avant chaque lancer. Si le score ne s’affiche pas,
        touche <strong>Analyser</strong>, puis vérifie la pointe.
      </p>
      <small>
        <ShieldCheck size={18} />
        La vidéo reste sur cet appareil. Aucune image envoyée ou enregistrée.
      </small>
      {error && <p role="alert">{error}</p>}
      <button className="primary wide" onClick={open}>
        <Aperture size={19} />
        {error ? "Réessayer" : "Activer la caméra"}
      </button>
    </div>
  );
}
const status = {
  start: "Cible vide · stabilisation…",
  ready: "Prêt pour le lancer",
  wait: "Analyse du mouvement…",
  remove: "Retire toutes les fléchettes",
  bounce: "Rebond possible · vérifie le lancer",
  gone: "Retrait ou rebond · vérifie la volée",
  blocked: "Vue interrompue · dégage la cible",
  uncertain: "Ajuste la pointe en touchant l’image",
  dart: "Vérifie la pointe avant de continuer",
};
export default function Vision({
  close,
  shots,
  declared,
  player,
  hint,
  outs,
  rules,
  v,
  hit,
  undo,
  validate,
  flash,
}) {
  const dialog = useRef(null),
    fullscreenHere = useRef(false);
  const { video, size, read, start, exit, opening, error } = useCamera(close);
  const [points, setPoints] = useState(null),
    [remember, save] = useState(false),
    [note, notify] = useState("");
  const [live, watch] = useState(false),
    [auto, automate] = useState(false),
    [eco, economize] = useState(false);
  const [phase, setPhase] = useState("start"),
    [proposal, propose] = useState(null),
    [slot, edit] = useState(-1);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [held, hold] = useState(false);
  const [delayed, setDelayed] = useState(false);
  const waitingForEmpty = phase === "start" || phase === "remove";
  useEffect(() => {
    setDelayed(false);
    if (!live || !waitingForEmpty) return;
    const timeout = setTimeout(() => setDelayed(true), 2200);
    return () => clearTimeout(timeout);
  }, [phase, live, waitingForEmpty]);
  const observer = useRef(null),
    previous = useRef(null);
  const grid = useMemo(() => calibration(points), [points]);
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => {
      observer.current?.reset();
      el.close();
      if (fullscreenHere.current && document.fullscreenElement)
        document.exitFullscreen().catch(() => {});
    };
  }, []);
  useEffect(() => {
    if (!size) return;
    const saved = load(size);
    save(!!saved);
    setPoints(saved || defaults(size, size));
    notify(saved ? "Repères chargés. Vérifie le 20 et les anneaux." : "");
  }, [size]);
  function adjust(next) {
    if (!inside(next, size)) {
      notify("Garde les 4 repères dans le cadre.");
      return;
    }
    setPoints(next);
    notify("");
  }
  function scan() {
    const frame = read();
    if (!frame) {
      notify("Attends que la caméra soit prête.");
      return;
    }
    try {
      const found = automatic(frame);
      adjust(found.points);
      if (inside(found.points, size))
        notify(
          `Anneaux · ${Math.round(found.quality * 100)} % · ${found.bull ? "Vérifie le 20" : "Confirme le centre et le 20"}`,
        );
    } catch (e) {
      notify(e.message);
    }
  }
  function begin() {
    try {
      if (remember)
        localStorage.setItem(
          storage,
          JSON.stringify(points.map((p) => p.map((n) => n / size))),
        );
      else localStorage.removeItem(storage);
      notify("");
    } catch {
      notify("Repères temporaires. Stockage indisponible.");
    }
    observer.current = new Observer(grid);
    setPhase("start");
    watch(true);
  }
  function clear() {
    hold(false);
    notify("");
    previous.current = null;
    propose(null);
    edit(-1);
  }
  function setup() {
    clear();
    watch(false);
    notify("");
    observer.current?.reset();
    observer.current = null;
  }
  function record(xy, voice = false) {
    const o = observer.current;
    if (!o?.reference || (slot < 0 && v.ready)) return;
    if (phase === "gone" && o.previous) {
      o.reference = o.previous;
      o.count = 0;
      o.ignore();
    } else if (slot < 0) {
      if (o.proposal && phase === "dart") o.accept();
      else if (o.proposal) o.ignore();
      else if (o.previous && decode(xy).n) o.reference = o.previous;
    }
    clear();
    setPhase("ready");
    hit(xy, voice, slot);
  }
  function ignore() {
    const o = observer.current;
    if (phase === "gone" && o.previous) {
      o.reference = o.previous;
      o.count = 0;
    }
    o.ignore();
    clear();
    setPhase("ready");
  }
  function inspect() {
    const o = observer.current;
    try {
      const frame = read();
      if (!frame) {
        notify("Flux interrompu. Ferme Vision puis relance la caméra.");
        return;
      }
      if (waitingForEmpty) {
        if (o.reference && !o.clearing) return;
        o.captureEmpty(frame);
        clear();
        automate(false);
        setPhase("ready");

        return;
      }
      const result = o.inspect(frame);
      previous.current = null;
      hold(true);
      propose(result.type === "dart" ? result : null);
      setPhase(
        result.type === "dart"
          ? "dart"
          : result.type === "gone"
            ? "gone"
            : "uncertain",
      );
      notify(
        result.type === "dart"
          ? ""
          : result.type === "blocked"
            ? "Si le téléphone a bougé, recale la grille."
            : result.type === "clear"
              ? "Aucun impact net. Touche la pointe sur l’image."
              : result.message,
      );
    } catch {
      notify("Image illisible. Recale la grille sur la cible vide.");
    }
  }
  function pick(point) {
    if (!canEnter) return;
    try {
      const zone = locate(grid.toBoard(point));
      propose({ ...zone, point, manual: true });
    } catch {
      notify("Point en dehors de la grille.");
    }
  }
  const canEnter =
    live &&
    phase !== "start" &&
    phase !== "remove" &&
    phase !== "blocked" &&
    (!v.ready || slot >= 0);
  const review = held || proposal?.manual || slot >= 0;
  const onTick = React.useEffectEvent(() => {
    const o = observer.current;
    if (
      !o ||
      review ||
      voiceBusy ||
      v.ready ||
      phase === "gone" ||
      phase === "bounce"
    )
      return;
    let r;
    try {
      const frame = read();
      if (!frame) return;
      r = o.push(frame);
    } catch {
      setup();
      notify("Image instable. Vérifie ensuite les repères.");
      return;
    }
    if (r.type === "wait") {
      previous.current = null;
      if (o.reference && !o.clearing) {
        propose(null);
        setPhase("wait");
      }
      return;
    }
    setPhase(r.type);
    if (r.type !== "dart") {
      previous.current = null;
      propose(null);
      return;
    }
    const prior = previous.current;
    const same =
      prior?.hit.label === r.hit.label &&
      Math.hypot(prior.point[0] - r.point[0], prior.point[1] - r.point[1]) < 2;
    if (same && prior.auto && r.auto && auto) {
      record(r.xy);
      return;
    }
    previous.current = r;
    if (!same || prior.auto !== r.auto) propose(r);
  });
  useEffect(() => {
    if (!live || v.ready || review || voiceBusy) return;
    const t = setInterval(() => onTick(), eco ? 250 : 125);
    return () => clearInterval(t);
  }, [live, eco, v.ready, review, voiceBusy]);
  const total = v.points ?? v.value;
  const suggested = proposal && decode(proposal.xy, rules);
  const neighbors = proposal?.neighbors
    ?.map(({ xy }) => ({ xy, label: decode(xy, rules).label }))
    .filter(
      ({ label }, i, all) =>
        label !== suggested.label &&
        all.findIndex((n) => n.label === label) === i,
    );
  const readyText = v.bust
    ? "Volée annulée"
    : v.finish
      ? "Finition réussie"
      : "Volée complète";
  const focus =
    slot >= 0
      ? "Corrige le tir " + (slot + 1) + " sur l’image"
      : v.ready
        ? readyText
        : status[phase];
  function guidance() {
    if (proposal) {
      if (proposal.manual) return "Correction tactile";
      return (
        "Confiance " +
        Math.round(proposal.confidence * 100) +
        " % · " +
        (proposal.reasons.join(", ") || "Pointe détectée")
      );
    }
    if (v.ready) return "Vérifie les tirs, puis valide la volée.";
    if (note) return note;
    if (waitingForEmpty)
      return delayed
        ? "Si la cible est bien vide, confirme-la."
        : "Garde la cible vide jusqu’au feu vert.";
    if (phase === "wait")
      return "Si la fléchette est plantée, lance l’analyse.";
    if (phase === "blocked")
      return "Si le téléphone a bougé, recale la grille.";
    if (phase === "ready")
      return (
        hint ||
        (auto
          ? "Les impacts nets sont ajoutés automatiquement."
          : "Touche l’image pour ajuster un lancer.")
      );
    return "";
  }
  const tools = [
    ["Réduire", Minus, { scale: 0.98 }],
    ["Agrandir", Plus, { scale: 1.02 }],
    ["Tourner à gauche", RotateCcw, { angle: -1 }],
    ["Tourner à droite", RotateCw, { angle: 1 }],
  ];
  return (
    <dialog
      className="vision"
      ref={dialog}
      onCancel={exit}
      aria-label="Dartly Vision"
    >
      <div className="vShell">
        <div className="vHeader">
          <ScanLine size={25} />
          <h2>
            Dartly <em>Vision</em>
          </h2>
          <span>Bêta</span>
          <div />
          {!!size && document.fullscreenEnabled && (
            <button
              aria-label="Plein écran"
              onClick={async () => {
                try {
                  if (document.fullscreenElement)
                    await document.exitFullscreen();
                  else {
                    await document.documentElement.requestFullscreen();
                    fullscreenHere.current = true;
                  }
                } catch {
                  notify("Plein écran indisponible.");
                }
              }}
            >
              <Maximize size={18} />
            </button>
          )}
          <button onClick={exit} aria-label="Quitter Vision">
            <X size={21} />
          </button>
        </div>
        {!size && !opening && <Guide open={start} error={error} />}
        {opening && <p role="status">Accès à la caméra en attente…</p>}
        <div className="vContent" hidden={!size && !opening}>
          <div className="vPreview">
            <video
              ref={video}
              muted
              autoPlay
              playsInline
              disablePictureInPicture
            />
            {points && (
              <Sight
                {...{
                  size,
                  points,
                  grid,
                  shots,
                  declared,
                  proposal,
                  outs,
                  pick,
                  slot,
                }}
                manual={!live}
                change={adjust}
              />
            )}
            {live && flash && (
              <strong className="vFlash" key={flash}>
                {flash}
              </strong>
            )}
          </div>
          <div className="vPanel" hidden={!size}>
            {live ? (
              <>
                <div className="vLine">
                  <strong>
                    {player.name} <small>· Volée {player.rounds + 1}</small>
                  </strong>
                  <b>{v.remaining ?? player.score}</b>
                </div>
                <div className="vLine">
                  <div className="vToggle">
                    {[false, true].map((n) => (
                      <button
                        key={String(n)}
                        aria-pressed={n === auto}
                        onClick={() => automate(n)}
                      >
                        {n ? "Auto" : "Assisté"}
                      </button>
                    ))}
                  </div>
                  <span className="vPts">{total} pts</span>
                </div>
                <div className="vStatus" data-stage={phase}>
                  <div aria-live="polite">
                    <strong>
                      {suggested
                        ? suggested.label + " · " + suggested.value + " pts"
                        : focus}
                    </strong>
                    <small>{guidance()}</small>
                  </div>
                  {!v.ready &&
                    !review &&
                    !voiceBusy &&
                    (!waitingForEmpty || delayed) && (
                      <button
                        className="vAnalyze"
                        type="button"
                        onClick={inspect}
                        aria-label={
                          waitingForEmpty
                            ? "Confirmer la cible vide"
                            : "Analyser le lancer"
                        }
                      >
                        <ScanLine size={17} />
                        {waitingForEmpty ? "Cible vide" : "Analyser"}
                      </button>
                    )}
                </div>
                <div className="vSlots">
                  {[0, 1, 2].map((i) => {
                    const shot = shots[i] && decode(shots[i], rules);
                    return (
                      <button
                        key={i}
                        className={
                          slot === i ||
                          (!v.ready && i === shots.length && slot < 0)
                            ? "isNext"
                            : ""
                        }
                        disabled={
                          !shot ||
                          ["start", "wait", "blocked", "remove"].includes(phase)
                        }
                        onClick={() => {
                          propose(null);
                          edit(i === slot ? -1 : i);
                        }}
                      >
                        <small>{i + 1}</small>
                        {shot ? shot.label : "—"}
                      </button>
                    );
                  })}
                </div>
                {neighbors?.length > 0 && (
                  <div className="vNearby">
                    À côté{" "}
                    {neighbors.map(({ xy, label }) => (
                      <button key={label} onClick={() => record(xy, true)}>
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="vLine vActions">
                  <button
                    className="outline"
                    aria-label="Annuler le dernier tir"
                    disabled={!shots.length}
                    onClick={() => {
                      undo();
                      clear();
                    }}
                  >
                    <Undo2 size={18} />
                  </button>
                  <button
                    className="outline"
                    disabled={!canEnter}
                    onClick={() => record(miss)}
                  >
                    Raté
                  </button>
                  {v.ready && slot < 0 ? (
                    <button
                      className="primary"
                      onClick={() => {
                        observer.current.remove();
                        clear();
                        setPhase("remove");
                        validate();
                      }}
                    >
                      <Check size={18} />
                      Valider
                    </button>
                  ) : (
                    <button
                      className="primary"
                      disabled={!proposal}
                      onClick={() => record(proposal.xy)}
                    >
                      <Check size={18} />
                      {slot < 0 ? "Ajouter" : "Corriger"}
                    </button>
                  )}
                </div>
                {review ? (
                  <button
                    className="link"
                    onClick={() => {
                      clear();
                      if (held) setPhase("ready");
                    }}
                  >
                    {held ? "Reprendre le direct" : "Annuler la correction"}
                  </button>
                ) : (
                  ["dart", "uncertain", "bounce", "gone"].includes(phase) &&
                  !v.ready && (
                    <button className="link" onClick={ignore}>
                      {phase === "gone"
                        ? "Reprendre sur cette image"
                        : "Ignorer le changement"}
                    </button>
                  )
                )}
                <div className="gameTools">
                  <button onClick={setup}>
                    <Focus size={17} />
                    Recaler
                  </button>
                  <button
                    aria-pressed={eco}
                    className={eco ? "broadcasting" : ""}
                    onClick={() => economize(!eco)}
                  >
                    <BatteryMedium size={17} />
                    {eco ? "Éco" : "Fluide"}
                  </button>
                  <Voice
                    rules={rules}
                    onBusy={setVoiceBusy}
                    turn={
                      player.name +
                      "-" +
                      player.rounds +
                      "-" +
                      shots.length +
                      "-" +
                      slot
                    }
                    accept={(xy) => record(xy, true)}
                    disabled={!canEnter}
                  />
                </div>
                <small className="vDiag">
                  {size} × {size} · {eco ? 4 : 8} images/s max · Traitement
                  local
                </small>
              </>
            ) : (
              <>
                <h2>Aligne les anneaux</h2>
                <p>
                  Glisse le centre et les quatre pastilles sur le bord extérieur
                  des doubles. Vérifie le 20 en haut, le Bull et les triples.
                </p>
                <div className="vAdjust">
                  <button onClick={scan}>
                    <Crosshair size={17} />
                    Détecter
                  </button>
                  {tools.map(([name, Icon, delta]) => (
                    <button
                      key={name}
                      aria-label={name}
                      onClick={() => adjust(transform(points, delta))}
                    >
                      <Icon size={18} />
                    </button>
                  ))}
                </div>
                <small role="status">
                  {note ||
                    "Ajuste les repères à la main ou lance la détection."}
                </small>
                <label>
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(e) => save(e.target.checked)}
                  />
                  Mémoriser les repères ici
                </label>
                <button
                  className="primary wide"
                  disabled={!grid}
                  onClick={begin}
                >
                  <Check size={18} />
                  Cible vide et alignée
                </button>
              </>
            )}
          </div>
        </div>
        <button className="link vReturn" onClick={exit}>
          Revenir à la cible tactile
        </button>
      </div>
    </dialog>
  );
}
