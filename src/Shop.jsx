import { armAudio, playCue } from "./feedback.js";
import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ChevronRight,
  Check,
  Gem,
  Gift,
  Package,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import { api } from "./ui.jsx";
import {
  catalog,
  categories,
  chestNames,
  chestRules,
  findItem,
  frameStyle,
  rarities,
} from "./catalog.js";
import { Board } from "./Board.jsx";
import { Chest } from "./Chest.jsx";
import { picture } from "./progress.js";
import "./shop.css";

const format = (n) => n.toLocaleString("fr-FR");
export function Coins({ value }) {
  return (
    <span className="coins">
      <img src="/shop/coin.svg" width="21" alt="DartCoins" />
      {format(value)}
    </span>
  );
}
export function VisitShop({ modal }) {
  return (
    <button className="shopEntry panel" onClick={() => modal({ type: "shop" })}>
      <img src="/shop/coin.svg" width="44" alt="" />
      <span>
        Boutique<small>Équipements et coffres</small>
      </span>
      <img className="entryDart" src="/shop/dart-17.svg" alt="" />
      <ChevronRight size={19} />
    </button>
  );
}
function Art({ item, look, full = false }) {
  const { kind, value, name, id } = item;
  const style = { ...look, [kind]: value };
  if (kind === "dart")
    return <img className="merchDart" alt="" src={"/shop/" + id + ".svg"} />;
  if (kind === "theme" || (kind === "impact" && full))
    return (
      <div className="sampleBoard">
        <Board
          theme={style.theme}
          dart={style.dart}
          impact={style.impact}
          shots={
            full
              ? [
                  [0, 0],
                  [1, -116],
                ]
              : []
          }
        />
      </div>
    );
  if (kind === "avatar" || kind === "frame")
    return (
      <img
        className="merchAvatar"
        src={picture(style.avatar)}
        style={frameStyle(style.frame)}
        alt=""
      />
    );
  if (kind === "title")
    return (
      <span className="inscription">
        <Gem />
        {name}
      </span>
    );
  return (
    <span className={"itemBurst partyArt" + value}>
      {Array.from({ length: 16 }, (_, i) => (
        <i key={i} style={{ "--a": 22.5 * i + "deg" }} />
      ))}
      <Sparkles />
    </span>
  );
}
const tabs = [
  ["Boutique", ShoppingBag],
  ["Coffres", Gift],
  ["Inventaire", Package],
];
const accents = ["#ace3c4", "#69daf9", "#cc97ff", "#ffbd58", "#ff8ac6"];
function glow(item) {
  return {
    "--ink": item.colors[1] || item.colors[0],
    "--rarity": accents[item.rarity],
  };
}
const isEquipped = (look, item) => look?.[item.kind] === item.value;

export function Shop({ state, modal, look, apply, initial = 0 }) {
  const uid = state.user?.id;
  const [data, setData] = useState(null),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  const [tab, move] = useState(initial),
    [kind, category] = useState("dart");
  const [picked, select] = useState(null),
    [prize, reveal] = useState(null),
    [reload, retry] = useState(0);
  const box = useRef(null);
  const shop = data?.shop;
  const current =
    data?.look && Object.keys(data.look).length ? data.look : look;
  const owned = shop?.owned || [];
  const gifts = shop?.gifts || [];
  const signIn = () => modal({ type: "auth" });
  const rows = catalog.filter((i) =>
    tab === 2 ? owned.includes(i.id) : i.kind === kind,
  );
  const view = picked || findItem(prize?.id);
  const scroll = () => box.current?.closest("dialog")?.scrollTo(0, 0);
  function navigate(t) {
    move(t);
    select(null);
    reveal(null);
    if (shop) warn("");
    scroll();
  }
  useEffect(() => {
    if (!uid || state.offline) return;
    let current = true;
    api("shop", { owner: uid, action: "list" })
      .then((d) => current && setData(d))
      .catch(() => current && warn("Impossible de charger ton inventaire."));
    return () => {
      current = false;
    };
  }, [uid, state.offline, reload]);
  async function act(action, id) {
    if (busy || !shop || state.offline) return;
    armAudio();
    wait(true);
    warn("");
    try {
      if (action === "equip") {
        await apply({ ...current, [view.kind]: view.value });
        return;
      }
      const result = await api("shop", { owner: uid, action, id });
      setData(result);
      playCue(result.receipt ? "chest" : "coin");
      if (result.receipt)
        reveal({ ...result.receipt, tier: Number(id.split("-")[0]) });
      scroll();
    } catch (e) {
      warn(
        e instanceof TypeError
          ? "Connexion interrompue. Actualise ton inventaire."
          : e.message,
      );
    } finally {
      wait(false);
    }
  }
  const ownedView = view && owned.includes(view.id);
  const cost = view?.cost;
  const inactive = busy || state.offline || !shop;
  return (
    <div className="atelier" ref={box}>
      <div className="shopHead">
        <div>
          <small>
            <ShoppingBag size={14} /> DARTLY
          </small>
          <h2 id="shop-title">
            {["Boutique", "Mes coffres", "Inventaire", "DartCoins"][tab]}
          </h2>
        </div>
        {shop && (
          <button
            className="balance"
            disabled={busy}
            aria-label="Détail des DartCoins"
            onClick={() => navigate(3)}
          >
            <Coins key={shop.balance} value={shop.balance} />
            <ChevronRight size={14} />
          </button>
        )}
      </div>
      <div className="shopBody">
        {view || tab === 3 ? (
          <button
            disabled={busy}
            className="link back"
            onClick={() => navigate(tab === 3 ? 0 : tab)}
          >
            <ArrowLeft size={16} /> Retour
          </button>
        ) : (
          <div className="tabs shopTabs">
            {tabs.map(([label, Icon], i) => (
              <button
                key={i}
                aria-pressed={tab === i}
                className={tab === i ? "on" : ""}
                onClick={() => navigate(i)}
                disabled={busy}
              >
                <Icon size={15} />
                {label}
                {i === 1 && gifts.length > 0 && <b>{gifts.length}</b>}
              </button>
            ))}
          </div>
        )}
        {state.offline && (
          <p role="status">Reviens en ligne pour accéder à ton inventaire.</p>
        )}
        {error && (
          <p role="alert">
            {error}{" "}
            <button
              className="link"
              onClick={() => {
                warn("");
                retry(reload + 1);
              }}
            >
              Actualiser
            </button>
          </p>
        )}
        {!uid && !view && (
          <button className="guestShop" onClick={signIn}>
            Connecte-toi pour gagner des DartCoins <ChevronRight size={16} />
          </button>
        )}
        {uid && !shop && !error && !state.offline && (
          <p>Chargement de ton inventaire…</p>
        )}
        {view ? (
          <div
            className={"tryItem" + (prize ? " winnerBox" : "")}
            style={glow(view)}
          >
            {prize && (
              <div className="opening">
                <Chest tier={prize.tier} open />
              </div>
            )}
            <div className="merchStage" key={view.id}>
              <Art full item={view} look={current} />
            </div>
            <div className="tryInfo">
              <small>
                {categories[view.kind]} · {rarities[view.rarity]}
              </small>
              <h3>{view.name}</h3>
              {prize && (
                <div className="giftCoins" role="status">
                  {prize.duplicate ? "Doublon compensé" : "Coffre ouvert"} · +
                  <Coins value={prize.bonus} />
                </div>
              )}
              {view.kind === "title" && (
                <p>Affiché sous ton pseudo dans ton profil.</p>
              )}
              {ownedView && (
                <p className="good" role="status">
                  <Check size={16} />{" "}
                  {isEquipped(current, view) ? "Équipé" : "Dans ton inventaire"}
                </p>
              )}
              {!uid ? (
                <button className="primary wide" onClick={signIn}>
                  Connexion
                </button>
              ) : ownedView ? (
                !isEquipped(current, view) && (
                  <button
                    disabled={inactive}
                    className="primary wide"
                    onClick={() => act("equip")}
                  >
                    Équiper
                  </button>
                )
              ) : (
                <>
                  <button
                    className="primary wide"
                    disabled={inactive || shop?.balance < cost}
                    onClick={() => act("buy", view.id)}
                  >
                    {busy ? "Achat…" : "Acheter"} <Coins value={cost} />
                  </button>
                  {shop?.balance < cost ? (
                    <p>Il te manque {format(cost - shop.balance)} DartCoins.</p>
                  ) : (
                    shop && (
                      <small>
                        Solde après achat · {format(shop.balance - cost)}{" "}
                        DartCoins
                      </small>
                    )
                  )}
                </>
              )}
            </div>
          </div>
        ) : tab === 3 && shop ? (
          <section className="purse">
            <h3>Mes DartCoins</h3>
            {shop.entries.map(([label, n, coins]) => (
              <div className="income" key={label}>
                <span>
                  {label}
                  <small>
                    {n} × {coins}
                  </small>
                </span>
                <Coins value={n * coins} />
              </div>
            ))}
            <div className="income">
              <span>Coffres</span>
              <Coins value={shop.extras} />
            </div>
            <div className="income">
              <span>Achats</span>
              <Coins value={-shop.spent} />
            </div>
            <p>
              Les défis rattrapés comptent pour leur date d’origine. Une série
              de 14 jours donne deux bonus. Les DartCoins se gagnent en jouant
              et servent uniquement à personnaliser ton jeu.
            </p>
          </section>
        ) : tab === 1 ? (
          <>
            <div className="giftList">
              {chestNames.map((name, i) => {
                const matching = gifts.filter((g) => g.tier === i);
                return (
                  <div
                    className={
                      "chestRow" + (matching.length ? " readyChest" : "")
                    }
                    key={name}
                  >
                    <Chest tier={i} />
                    <div>
                      <strong>
                        {name}
                        {matching.length > 1 ? " × " + matching.length : ""}
                      </strong>
                      <small>{chestRules[i]}</small>
                      {matching.length > 0 && (
                        <button
                          className="primary"
                          aria-label={"Ouvrir le coffre " + name}
                          disabled={inactive}
                          onClick={() => act("open", matching[0].ref)}
                        >
                          Ouvrir
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <p>
              Chaque coffre contient un objet et des pièces. Un doublon rapporte
              aussi la moitié du prix de l’objet.
            </p>
            {Object.keys(shop?.opened || {}).length > 0 && (
              <details className="dropHistory">
                <summary>Coffres ouverts</summary>
                {Object.entries(shop.opened)
                  .reverse()
                  .map(([ref, r]) => (
                    <div className="income" key={ref}>
                      <span>
                        {findItem(r.id)?.name}
                        <small>
                          {chestNames[ref.split("-")[0]]}
                          {r.duplicate ? " · Doublon" : ""}
                        </small>
                      </span>
                      <Coins value={r.bonus} />
                    </div>
                  ))}
              </details>
            )}
          </>
        ) : (
          <>
            {tab === 0 ? (
              <div className="shopSort">
                <select
                  aria-label="Catégorie de la boutique"
                  value={kind}
                  onChange={(e) => category(e.target.value)}
                >
                  {Object.entries(categories).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <small>{rows.length} modèles</small>
              </div>
            ) : (
              <button
                className="link back"
                onClick={() => modal({ type: "closet", gear: true })}
              >
                Équipement et succès <ChevronRight size={16} />
              </button>
            )}
            {tab === 2 && shop && !owned.length && (
              <p>
                Tes achats et tes cadeaux apparaîtront ici. Retrouve les
                récompenses de niveau dans Équipement et succès.
              </p>
            )}
            <div className="merchGrid">
              {rows.map((item) => (
                <button
                  key={item.id}
                  className="merchCard"
                  style={glow(item)}
                  onClick={() => {
                    select(item);
                    scroll();
                  }}
                >
                  <div className="merchStage">
                    <Art item={item} look={current} />
                  </div>
                  <small>{rarities[item.rarity]}</small>
                  <strong>{item.name}</strong>
                  {owned.includes(item.id) ? (
                    <span className="good">
                      <Check size={14} />{" "}
                      {isEquipped(current, item) ? "Équipé" : "Acquis"}
                    </span>
                  ) : (
                    <Coins value={item.cost} />
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
