import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff } from "lucide-react";
import { parseVoice } from "./voice.js";
import { decode } from "./darts.js";

const Recognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
// Browser speech services may use a network connection. Never start automatically.
export function Voice({ total = false, accept, disabled = false, turn }) {
  const ref = useRef(null);
  const [active, toggle] = useState(false),
    [message, show] = useState("");
  const stop = () => {
    const r = ref.current;
    ref.current = null;
    if (r) {
      r.onend = r.onresult = r.onerror = null;
      try {
        r.abort();
      } catch {}
    }
    toggle(false);
  };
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
  if (!Recognizer) return null;
  function listen() {
    if (active) {
      stop();
      show("");
      return;
    }
    if (!sessionStorage.getItem("voice-ok")) {
      if (
        !confirm(
          "La reconnaissance vocale du navigateur peut envoyer l’audio à son fournisseur. Dartly ne le conserve pas. Autoriser une écoute à la fois sur cet onglet ?",
        )
      )
        return;
      sessionStorage.setItem("voice-ok", "1");
    }
    try {
      const r = new Recognizer();
      ref.current = r;
      r.lang = "fr-FR";
      r.interimResults = false;
      r.continuous = false;
      r.onresult = (e) => {
        const result = e.results[0][0],
          value = parseVoice(result.transcript, total);
        stop();
        if (
          value === null ||
          (result.confidence > 0 && result.confidence < 0.62)
        ) {
          show("Pas sûr d’avoir compris. Réessaie ou saisis le score.");
          return;
        }
        show(total ? value + " points" : decode(value).label);
        accept(value);
      };
      r.onerror = () => {
        stop();
        show("Micro indisponible. Utilise la saisie manuelle.");
      };
      r.onend = () => {
        stop();
        show("");
      };
      show(
        total
          ? "Dis le total, par exemple « cent vingt »."
          : "Dis une zone, par exemple « triple vingt ».",
      );
      toggle(true);
      r.start();
    } catch {
      stop();
      show("Reconnaissance vocale indisponible.");
    }
  }
  return (
    <div className="voiceEntry">
      <button
        className={active ? "broadcasting" : ""}
        aria-pressed={active}
        disabled={disabled}
        onClick={listen}
      >
        {active ? <MicOff size={16} /> : <Mic size={16} />}
        {active ? "Arrêter" : total ? "Dicter le total" : "Dicter un lancer"}
      </button>
      {message && <small role="status">{message}</small>}
    </div>
  );
}
