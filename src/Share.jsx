import { createPortal } from "react-dom";
import React, { useEffect, useState } from "react";
import { Share2, Download } from "lucide-react";
import { modes, metric, play } from "./game.js";
import { picture, awards } from "./achievements.js";
import { Modal } from "./ui.jsx";
import { date } from "./calendar.js";
import { today } from "./game.js";

async function bitmap(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}
export async function makeCard({ game, avatar, record, newAwards, story }) {
  const height = story ? 1920 : 1350;
  const surface = document.createElement("canvas");
  surface.width = 1080;
  surface.height = height;
  const c = surface.getContext("2d");
  const { result, players } = play(game),
    me = players[0];
  const [hero, portrait, medal] = await Promise.all([
    bitmap("/hero.webp"),
    bitmap(picture(avatar)),
    newAwards.length ? bitmap(picture(newAwards[0] + 1)) : null,
    document.fonts.ready,
  ]);
  const y = story ? 490 : 0;
  const text = (
    value,
    x,
    y,
    size,
    color = "white",
    sport = false,
    max = 936,
  ) => {
    c.fillStyle = color;
    c.font = sport
      ? "italic 800 " + size + 'px "Barlow Condensed"'
      : "bold " + size + "px Inter";
    c.fillText(value, x, y, max);
  };
  const fill = (x, y, w, h, r, color) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
  };
  c.fillStyle = "#120f21";
  c.fillRect(0, 0, 1080, height);
  const scaled = story ? 1020 : 630;
  const w = (scaled * hero.width) / hero.height;
  c.drawImage(hero, 1080 - w, 0, w, scaled);
  const veil = c.createLinearGradient(0, 0, 0, scaled);
  veil.addColorStop(0, "#120f2177");
  veil.addColorStop(0.55, "#170e310a");
  veil.addColorStop(1, "#120f21");
  fill(0, 0, 1080, scaled, 0, veil);
  const glow = c.createRadialGradient(420, height, 0, 420, height, 940);
  glow.addColorStop(0, "#6639b052");
  glow.addColorStop(1, "#2c125700");
  fill(0, 0, 1080, height, 0, glow);
  fill(44, story ? 112 : 20, 470, 180, 33, "#140e28c9");
  text("DARTLY", 64, story ? 205 : 110, 86, "#c0fb46", true);
  text(
    date(game.day ?? today(new Date(game.created || Date.now()))),
    63,
    story ? 264 : 166,
    31,
    "#ece4ff",
  );
  const lime = "#bffa45",
    title = record
      ? "RECORD PERSONNEL"
      : game.day != null
        ? "DÉFI TERMINÉ"
        : "PARTIE TERMINÉE";
  fill(64, y + 432, 408, 68, 34, lime);
  text(title, 94, y + 479, 35, "#161021", true, 350);
  c.save();
  c.beginPath();
  c.arc(130, y + 616, 68, 0, Math.PI * 2);
  c.clip();
  c.drawImage(portrait, 62, y + 548, 136, 136);
  c.restore();
  text(me.name, 226, y + 616, 49, "white", false, 765);
  text(modes[game.mode].title, 226, y + 664, 34, "#c8afff");
  text(
    result == null
      ? "PARTIE TERMINÉE"
      : metric(game.mode, result, players.length).toUpperCase(),
    60,
    y + 824,
    137,
    lime,
    true,
  );
  const stats = [
    [me.darts, "FLÉCHETTES"],
    [me.best, "MEILLEURE VOLÉE"],
    [me.rounds, "VOLÉES"],
  ];
  stats.forEach(([n, label], i) => {
    const x = 64 + 322 * i;
    fill(x, y + 880, 306, 150, 29, "#ffffff12");
    text(String(n), x + 22, y + 962, 76, "white", true);
    text(label, x + 22, y + 1003, 23, "#d1c9e6", false, 265);
  });
  if (medal) {
    c.drawImage(medal, 57, y + 1052, 130, 130);
    text(
      "SUCCÈS DÉBLOQUÉ" +
        (newAwards.length > 1 ? " · +" + (newAwards.length - 1) : ""),
      204,
      y + 1104,
      23,
      "#d2afff",
    );
    text(awards[newAwards[0]].name, 204, y + 1157, 43, "white", false, 794);
  } else {
    text("NOUVELLE PARTIE, NOUVEL OBJECTIF", 66, y + 1147, 48, "#d9bffb", true);
  }
  fill(64, y + 1210, 950, 2, 0, "#ffffff38");
  text(location.host, 64, y + 1280, 31, "#eee9fc");
  return new Promise((resolve, reject) =>
    surface.toBlob(
      (blob) =>
        blob
          ? resolve(
              new File(
                [blob],
                "Dartly-" + (story ? "story" : "score") + ".png",
                { type: "image/png" },
              ),
            )
          : reject(Error("Image indisponible")),
      "image/png",
    ),
  );
}
export function Share({ game, avatar, record, newAwards }) {
  const [open, toggle] = useState(false),
    [story, select] = useState(false);
  const [data, set] = useState(null),
    [error, warn] = useState("");

  const key = newAwards.join("-");
  useEffect(() => {
    if (!open) return;
    let stale = false,
      url;
    set(null);
    warn("");
    makeCard({ game, avatar, record, newAwards, story })
      .then((file) => {
        if (stale) return;
        url = URL.createObjectURL(file);
        set({ file, url });
      })
      .catch(() => {
        if (!stale) warn("Impossible de créer la carte sur cet appareil.");
      });
    return () => {
      stale = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [open, story, avatar, record, key, game.id]);
  return (
    <>
      <button className="link" onClick={() => toggle(true)}>
        <Share2 size={16} />
        Partager mon score
      </button>
      {open &&
        createPortal(
          <Modal close={() => toggle(false)}>
            <div className="shareCard">
              <h2>Ma carte de score</h2>
              <div className="tabs">
                {["Portrait", "Story"].map((item, i) => (
                  <button
                    key={i}
                    className={story === !!i ? "on" : ""}
                    onClick={() => select(!!i)}
                  >
                    {item}
                  </button>
                ))}
              </div>
              {data ? (
                <img key={data.url} src={data.url} alt="Aperçu de la carte" />
              ) : (
                <p>{!error && "Création…"}</p>
              )}
              {error && <p role="alert">{error}</p>}
              {data && (
                <>
                  {navigator.canShare?.({ files: [data.file] }) && (
                    <button
                      className="primary wide"
                      onClick={async () => {
                        try {
                          await navigator.share({ files: [data.file] });
                        } catch (e) {
                          if (e.name !== "AbortError")
                            warn(
                              "Partage indisponible. Tu peux enregistrer la carte.",
                            );
                        }
                      }}
                    >
                      <Share2 />
                      Partager
                    </button>
                  )}
                  <a
                    className="outline wide"
                    href={data.url}
                    download={data.file.name}
                  >
                    <Download size={18} /> Télécharger la carte
                  </a>
                </>
              )}
            </div>
          </Modal>,
          document.body,
        )}
    </>
  );
}
