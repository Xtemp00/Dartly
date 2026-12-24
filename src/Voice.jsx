import React, { useEffect, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { Check, Mic, MicOff, X } from "lucide-react";
import { parseVoice } from "./voice.js";
import { decode } from "./darts.js";

// Some iOS browsers expose a recognizer that fails inside the browser process
// when started. Do not even read that API on iPhone or iPad (including desktop UA).
const appleMobile =
  /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (/Mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1);
function recognizer() {
  if (appleMobile) return null;
  try {
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  } catch {
    return null;
  }
}
function allowSpeech() {
  try {
    if (sessionStorage.getItem("voice-ok") === "1") return true;
  } catch {}
  if (
    !confirm(
      "La reconnaissance vocale du navigateur peut envoyer l’audio à son fournisseur. Dartly ne le conserve pas. Autoriser une écoute à la fois sur cet onglet ?",
    )
  )
    return false;
  try {
    sessionStorage.setItem("voice-ok", "1");
  } catch {}
  return true;
}
export function Voice({
  total = false,
  rules,
  accept,
  disabled = false,
  turn,
  onBusy,
}) {
  const ref = useRef(null),
    panel = useRef(null),
    field = useRef(null);
  const [active, toggle] = useState(false),
    [message, show] = useState(""),
    [typing, setTyping] = useState(false),
    [text, write] = useState("");
  const example = total ? "cent vingt" : "triple vingt";
  const value = typing ? parseVoice(text, total, rules) : null;
  const label = total ? "Dicter le total" : "Dicter un lancer";
  function stop(cancel = true) {
    const session = ref.current;
    ref.current = null;
    if (session) {
      clearTimeout(session.timer);
      const r = session.recognition;
      r.onend = r.onresult = r.onerror = null;
      if (cancel)
        try {
          r.abort();
        } catch {}
    }
    panel.current?.close();
    setTyping(false);
    write("");
    toggle(false);
    onBusy?.(false);
  }
  useEffect(() => {
    show("");
    const hide = () => {
      if (document.hidden) stop();
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", hide);
    };
  }, [turn, disabled]);
  function openKeyboard() {
    // Focus within the original tap so iOS brings up its keyboard.
    flushSync(() => {
      show("");
      setTyping(true);
      onBusy?.(true);
    });
    panel.current.showModal();
    field.current.focus();
  }
  function listen() {
    if (ref.current) {
      stop();
      show("");
      return;
    }
    const Recognizer = recognizer();
    if (!Recognizer) {
      openKeyboard();
      return;
    }
    try {
      if (!allowSpeech()) return;
      const r = new Recognizer();
      const session = { recognition: r };
      ref.current = session;
      r.lang = "fr-FR";
      r.interimResults = false;
      r.continuous = false;
      const finish = (reason, cancel = false) => {
        if (ref.current !== session) return;
        stop(cancel);
        show(reason);
      };
      r.onresult = (e) => {
        if (ref.current !== session) return;
        const group = e?.results?.[e.resultIndex ?? 0],
          result = group?.[0];
        if (group?.isFinal === false) return;
        const hit = parseVoice(result?.transcript, total, rules);
        if (
          hit === null ||
          (result.confidence > 0 && result.confidence < 0.62)
        ) {
          finish("Pas sûr d’avoir compris. Réessaie ou saisis le score.");
          return;
        }
        finish(total ? hit + " points" : decode(hit, rules).label);
        accept(hit);
      };
      r.onerror = () =>
        finish("Micro indisponible. Tu peux utiliser le clavier.");
      r.onend = () => finish("Aucun lancer entendu.");
      session.timer = setTimeout(
        () => finish("Écoute terminée. Réessaie ou utilise le clavier.", true),
        12000,
      );
      show(
        "Dis " +
          (total ? "le total" : "une zone") +
          ", par exemple « " +
          example +
          " ».",
      );
      toggle(true);
      onBusy?.(true);
      r.start();
    } catch {
      stop();
      show("Reconnaissance vocale indisponible. Utilise le clavier.");
    }
  }
  return (
    <div className="voiceEntry">
      <button
        type="button"
        className={active ? "broadcasting" : ""}
        aria-pressed={active}
        disabled={disabled}
        onClick={listen}
      >
        {active ? <MicOff size={16} /> : <Mic size={16} />}
        {active ? "Arrêter" : label}
      </button>
      {message && <small role="status">{message}</small>}
      {message && !active && !disabled && (
        <button type="button" onClick={openKeyboard}>
          Passer au clavier
        </button>
      )}
      {typing &&
        createPortal(
          <dialog
            ref={panel}
            className="voiceSheet"
            aria-label={label}
            onCancel={(e) => {
              e.preventDefault();
              stop();
            }}
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (value === null || disabled) return;
                stop();
                accept(value);
              }}
            >
              <div>
                <Mic size={19} />
                <h2>{label}</h2>
                <button
                  type="button"
                  aria-label="Fermer la dictée"
                  className="circle"
                  onClick={() => stop()}
                >
                  <X size={18} />
                </button>
              </div>
              <p>
                Touche le micro du clavier et dis « {example} ». Tu peux aussi
                écrire ta réponse.
              </p>
              <input
                lang="fr"
                autoCapitalize="off"
                autoComplete="off"
                maxLength={70}
                enterKeyHint="done"
                ref={field}
                aria-label={total ? "Total dicté" : "Zone dictée"}
                value={text}
                placeholder={example}
                onChange={(e) => write(e.target.value)}
              />
              <small role="status">
                {value === null
                  ? text.trim()
                    ? "Score non reconnu. Essaie « " + example + " »."
                    : "Vérifie le score avant de confirmer."
                  : total
                    ? value + " points"
                    : decode(value, rules).label +
                      " · " +
                      decode(value, rules).value +
                      " pts"}
              </small>
              <button
                className="primary wide"
                disabled={value === null || disabled}
              >
                <Check size={18} />
                Confirmer la dictée
              </button>
            </form>
          </dialog>,
          document.body,
        )}
    </div>
  );
}
