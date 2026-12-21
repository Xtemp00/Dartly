import { useState, useRef, useEffect, useCallback } from "react";

// Crop exactly the square shown by the object-fit:cover viewfinder. Frames never leave memory.
export function useCamera(close) {
  const video = useRef(null),
    stream = useRef(null),
    surface = useRef(null),
    attempt = useRef(0);
  const [size, setSize] = useState(0),
    [error, setError] = useState(""),
    [opening, setOpening] = useState(false);
  const stop = useCallback(() => {
    attempt.current++;
    const active = stream.current;
    stream.current = null;
    active?.getTracks().forEach((t) => {
      t.onended = null;
      t.stop();
    });
    if (video.current) video.current.srcObject = null;
    if (surface.current) surface.current.width = 0;
    surface.current = null;
  }, []);
  const read = useCallback(() => {
    const canvas = surface.current,
      el = video.current;
    if (!canvas || !el || el.readyState < 2) return null;
    const { videoWidth: w, videoHeight: h } = el,
      side = Math.min(w, h),
      n = canvas.width;
    if (!side) return null;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(el, (w - side) / 2, (h - side) / 2, side, side, 0, 0, n, n);
    return ctx.getImageData(0, 0, n, n);
  }, []);
  const exit = useCallback(() => {
    stop();
    close(false);
  }, [close, stop]);
  useEffect(() => {
    const hide = () => {
      if (document.hidden) exit();
    };
    window.addEventListener("pagehide", exit);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("pagehide", exit);
      document.removeEventListener("visibilitychange", hide);
      stop();
    };
  }, [exit, stop]);
  async function start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "Caméra indisponible. Utilise un navigateur récent en HTTPS ou la cible tactile.",
      );
      return;
    }
    const token = ++attempt.current;
    setError("");
    setOpening(true);
    try {
      const feed = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (token !== attempt.current) {
        feed.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = feed;
      feed.getVideoTracks()[0].onended = exit;
      const el = video.current;
      el.srcObject = feed;
      await el.play();
      if (token !== attempt.current) return;
      const side = Math.min(800, el.videoWidth, el.videoHeight);
      if (!side) throw Error("Aucun flux");
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = side;
      surface.current = canvas;
      setSize(side);
      setOpening(false);
    } catch (e) {
      if (token !== attempt.current) return;
      stop();
      setOpening(false);
      setError(
        e.name === "NotAllowedError"
          ? "Accès refusé. Autorise la caméra dans les réglages du site ou joue au toucher."
          : "Impossible d’ouvrir la caméra. Ferme les autres applis qui l’utilisent ou joue au toucher.",
      );
    }
  }
  return { video, size, read, start, exit, opening, error };
}
