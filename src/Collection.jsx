import { rarities, badgeTitle, frameStyle } from "./catalog.js";
import { festivalTitle } from "./events.js";
import React, { useState } from "react";
import { Check, ChevronRight, Lock, Sparkles, Trophy } from "lucide-react";
import { awards, picture, groups } from "./achievements.js";
import { titles } from "./progress.js";
import { Board } from "./Board.jsx";
import "./collection.css";

export function Level({ info, open }) {
  const n = info.unlocked.filter(Boolean).length;
  return (
    <button className="panel level" onClick={open}>
      <img width="62" src={picture(info.rank + 1)} alt="" />
      <div>
        <strong>
          {titles[info.rank]} · Niveau {info.level}
        </strong>
        <small>
          {info.xp} XP · {n}/{awards.length} succès
        </small>
        <progress max="150" value={info.xp % 150} />
      </div>
      <ChevronRight />
    </button>
  );
}

export function Medals({ unlocked, values, onEquip }) {
  const [group, selectGroup] = useState(-1),
    [filter, setFilter] = useState(0);
  const visible = awards
    .map((a, i) => ({ ...a, i }))
    .filter(
      ({ i, group: g }) =>
        (group === -1 || g === group) &&
        (filter === 0 || unlocked[i] === (filter === 1)),
    );
  return (
    <div className="collection">
      <div className="awardFilters">
        <div className="tabs">
          {["Tous", "Obtenus", "À débloquer"].map((name, i) => (
            <button
              key={i}
              className={filter === i ? "on" : ""}
              aria-pressed={filter === i}
              onClick={(e) => {
                setFilter(i);
                e.currentTarget
                  .closest(".collection")
                  ?.scrollIntoView({ block: "start" });
              }}
            >
              {name}
            </button>
          ))}
        </div>
        <select
          value={group}
          aria-label="Série de succès"
          onChange={(e) => {
            selectGroup(Number(e.target.value));
            e.currentTarget
              .closest(".collection")
              ?.scrollIntoView({ block: "start" });
          }}
        >
          <option value={-1}>
            Toutes les séries · {unlocked.filter(Boolean).length}/
            {awards.length}
          </option>
          {groups.map((label, i) => (
            <option value={i} key={i}>
              {label} ·{" "}
              {awards.filter((a, j) => a.group === i && unlocked[j]).length}/
              {awards.filter((a) => a.group === i).length}
            </option>
          ))}
        </select>
      </div>
      {!visible.length && (
        <p>
          {filter === 1
            ? "Aucun succès obtenu dans cette sélection."
            : "Tous les succès de cette sélection sont débloqués !"}
        </p>
      )}
      {groups.map((label, g) => {
        const entries = visible.filter((a) => a.group === g);
        if (!entries.length) return null;
        return (
          <section key={g}>
            <h4>
              {label}
              <span>{entries.length} succès</span>
            </h4>
            <div className="medals">
              {entries.map(({ i, name, desc, goal, rarity, secret }) => {
                const hidden = secret && !unlocked[i];
                const ok = unlocked[i],
                  click = ok && onEquip;
                const Tag = click ? "button" : "div";
                return (
                  <Tag
                    key={i}
                    className={"medalTile " + (ok ? "won" : "")}
                    onClick={click ? () => onEquip(i + 1) : undefined}
                  >
                    <span className="medalState">
                      {ok ? <Check size={14} /> : <Lock size={12} />}
                    </span>
                    <img
                      className={hidden ? "veiled" : ""}
                      loading="lazy"
                      decoding="async"
                      src={picture(i + 1)}
                      alt=""
                    />
                    <span className={"medalTier tier" + rarity}>
                      {rarities[rarity]}
                    </span>
                    <strong>{hidden ? "Succès secret" : name}</strong>
                    <small>{hidden ? "À découvrir en jouant" : desc}</small>
                    {ok ? (
                      <span className="medalValue">
                        {click ? "Équiper" : "Obtenu"}
                      </span>
                    ) : (
                      !hidden &&
                      values && (
                        <span className="medalValue">
                          {values[i]} / {goal}
                        </span>
                      )
                    )}
                    {!hidden && values && (
                      <progress
                        value={values[i]}
                        max={goal}
                        aria-label={name}
                      />
                    )}
                  </Tag>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
export function Closet({ info, look, apply, modal, initial = false }) {
  const [style, edit] = useState(look),
    [error, set] = useState(""),
    [gear, showGear] = useState(initial);
  const earned = info.prizes.length;
  function switchPage(on) {
    showGear(on);
    document.querySelector("dialog:has(.locker)")?.scrollTo(0, 0);
  }
  const choices = {
    theme: ["Électrique", "Classique", "Lagune", "Royal"],
    dart: ["Citron", "Glace", "Feu", "Or du week-end"],
    frame: ["Violet", "Cyan", "Or"],
    party: ["Éclats", "Néon", "Aurore"],
  };
  const labels = {
    theme: "Cible",
    dart: "Fléchettes",
    frame: "Cadre",
    party: "Victoire",
  };
  return (
    <div className="locker">
      <h2>
        <Trophy />
        Mes succès
      </h2>
      <div className="tabs">
        {["Collection", "Équipement"].map((name, i) => (
          <button
            key={i}
            className={gear === !!i ? "on" : ""}
            onClick={() => switchPage(!!i)}
          >
            {name}
          </button>
        ))}
      </div>
      {!gear ? (
        <>
          <Level info={info} open={() => switchPage(true)} />
          <p>
            Chaque succès rapporte 100 XP et débloque son avatar. Touche une
            médaille obtenue pour l’équiper.
          </p>
          <Medals
            unlocked={info.unlocked}
            values={info.values}
            onEquip={(avatar) => {
              edit({ ...style, avatar });
              switchPage(true);
            }}
          />
        </>
      ) : (
        <>
          <div className="outfit">
            <div>
              <img
                src={picture(style.avatar)}
                alt=""
                width="68"
                style={frameStyle(style.frame)}
              />
              <strong>
                {badgeTitle(style) || awards[style.avatar - 1]?.name || "Ninja"}
              </strong>
              <small>
                {titles[info.rank]} · Niveau {info.level}
              </small>
            </div>
            <div className="demoBoard">
              <Board
                theme={style.theme}
                dart={style.dart}
                impact={style.impact}
                shots={[
                  [0, 0],
                  [4, -118],
                ]}
              />
            </div>
          </div>
          <button
            className="link"
            style={{ marginBottom: 15 }}
            onClick={() => modal({ type: "shop", tab: 2 })}
          >
            Mes achats et cadeaux <ChevronRight size={16} />
          </button>
          {style.title > 0 && (
            <button
              className="link"
              onClick={() => edit({ ...style, title: 0 })}
            >
              Retirer le titre
            </button>
          )}
          {style.impact > 0 && (
            <button
              className="link"
              onClick={() => edit({ ...style, impact: 0 })}
            >
              Revenir à l’impact classique
            </button>
          )}
          <strong>Avatar et titre</strong>
          <div className="picker">
            {info.event.items.map((id) => (
              <button
                key={id}
                title={festivalTitle(id)}
                className={id === style.avatar ? "selected" : ""}
                onClick={() => edit({ ...style, avatar: id })}
              >
                <img src={picture(id)} width="42" alt={festivalTitle(id)} />
              </button>
            ))}
            {[true, ...info.unlocked].map(
              (ok, i) =>
                ok && (
                  <button
                    key={i}
                    className={i === (style.avatar || 0) ? "selected" : ""}
                    title={i ? awards[i - 1].name : "Ninja"}
                    onClick={() => edit({ ...style, avatar: i })}
                  >
                    <img
                      src={picture(i)}
                      width="42"
                      alt={i ? awards[i - 1].name : "Ninja"}
                    />
                  </button>
                ),
            )}
          </div>
          {Object.entries(choices).map(([field, list]) => (
            <div key={field}>
              <strong>{labels[field]}</strong>
              <div className="picker">
                {list.map((name, i) => {
                  const gold = field === "dart" && i === 3;
                  const level =
                    field === "theme" ? [1, 1, 3, 6][i] : [1, 2, 4][i];
                  const locked = gold ? !earned : info.level < level;
                  return (
                    <button
                      key={name}
                      disabled={locked}
                      className={
                        ((style[field] || 0) === i ? "selected " : "") +
                        (gold ? "goldPick" : "")
                      }
                      onClick={() => edit({ ...style, [field]: i })}
                    >
                      {name}
                      {locked &&
                        (gold ? " · Gagne entre amis" : " · Niv. " + level)}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          {earned > 0 && (
            <div className="goldNote">
              <Sparkles size={16} /> {earned}{" "}
              {earned > 1 ? "victoires" : "victoire"} entre amis · +
              {earned * 250} XP
            </div>
          )}
          <p>
            25 XP par partie, 50 XP de plus par défi quotidien. Un niveau tous
            les 150 XP.
          </p>
          {error && <p role="alert">{error}</p>}
          <button
            className="primary wide"
            onClick={async () => {
              try {
                await apply(style);
              } catch (e) {
                set(e.message);
              }
            }}
          >
            Équiper
          </button>
        </>
      )}
    </div>
  );
}
