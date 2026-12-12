import { useEffect } from "react";
import { giggle, playBuildSound, playPickupSound, playSnowPatSound, say } from "../audio/gameAudio";
import { SNOW_LAYERS_REQUIRED } from "../game/constants";
import { useGameStore } from "../game/state/gameStore";
import type { ConstructionSlot, MaterialDefinition } from "../game/types";
import { MATERIAL_DEFINITIONS } from "../snowpeople/materials/materialDefinitions";
import { Picture } from "./Picture";
import { SnowPersonPreview } from "./SnowPersonPreview";

export function BuilderPanel() {
  const {
    inventory,
    snowDraft,
    closeBuilder,
    addSnowLayer,
    setDraftMaterial,
    removeDraftMaterial,
    completeSnowPerson,
  } = useGameStore();
  const { snowLayers, loadout } = snowDraft;
  const ready = snowLayers >= SNOW_LAYERS_REQUIRED;
  const basket = MATERIAL_DEFINITIONS.filter((item) => inventory[item.id] > 0);
  const prompt = !ready
    ? "Pat the snow!"
    : !loadout.nose && inventory.carrot
      ? "A carrot nose!"
      : !Object.keys(loadout).length && basket.length
        ? "Dress me up!"
        : "Wake me up!";

  useEffect(() => {
    const timer = setTimeout(() => say(prompt), 400);
    return () => clearTimeout(timer);
  }, [prompt]);

  function choose(item: MaterialDefinition) {
    const slots: ConstructionSlot[] = item.slot === "arm" ? ["leftArm", "rightArm"] : [item.slot];
    const used = slots.filter((slot) => loadout[slot] === item.id);
    if (used.length && (used.length >= inventory[item.id] || used.length === slots.length)) {
      for (const slot of used) removeDraftMaterial(slot);
    } else {
      const slot = slots.find((slot) => !loadout[slot]) ?? slots.find((slot) => loadout[slot] !== item.id);
      if (slot) setDraftMaterial(slot, item.id);
    }
    playPickupSound();
  }
  function pat() {
    if (ready) {
      giggle();
      return;
    }
    addSnowLayer();
    playSnowPatSound();
  }

  return (
    <section className="workshop" role="dialog" aria-label="Build a snow friend">
      <button className="round close" aria-label="Keep exploring" onClick={closeBuilder}>
        <Picture name="close" />
      </button>
      <h2>{prompt}</h2>
      <button className="snow-stage" onClick={pat} aria-label={ready ? "Giggle" : "Pat snow"}>
        <SnowPersonPreview loadout={loadout} snowLayers={snowLayers} />
        {!snowLayers && (
          <span className="first-ball">
            <Picture name="ball" />
          </span>
        )}
      </button>
      {!ready ? (
        <div className="dock">
          <button className="action pats" aria-label="Add snow" onClick={pat}>
            {[0, 1, 2].map((i) => (
              <span key={i} className={snowLayers === i ? "next" : snowLayers > i ? "done" : ""}>
                <Picture name="ball" />
              </span>
            ))}
          </button>
        </div>
      ) : (
        <div className="dock">
          {!!basket.length && (
            <div className="basket">
              {basket.map((item) => (
                <button
                  key={item.id}
                  aria-label={item.name}
                  aria-pressed={Object.values(loadout).includes(item.id)}
                  onClick={() => choose(item)}
                >
                  <Picture name={item.id} />
                </button>
              ))}
            </div>
          )}
          <button
            className="berry wake"
            aria-label="Wake up"
            onClick={() => {
              completeSnowPerson();
              playBuildSound();
            }}
          >
            <Picture name="heart" />
          </button>
        </div>
      )}
    </section>
  );
}
