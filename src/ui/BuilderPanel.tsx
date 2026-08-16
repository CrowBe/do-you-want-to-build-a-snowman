import { useMemo, useState } from "react";
import type { ConstructionSlot } from "../game/types";
import { SNOW_LAYERS_REQUIRED } from "../game/constants";
import { useGameStore } from "../game/state/gameStore";
import {
  canUseLoadout,
  CONSTRUCTION_SLOTS,
  countDraftParts,
  SLOT_LABELS,
} from "../snowpeople/building/construction";
import {
  compatibleSlot,
  getMaterial,
  MATERIAL_DEFINITIONS,
} from "../snowpeople/materials/materialDefinitions";
import { playBuildSound, playSnowPatSound } from "../audio/gameAudio";
import { SnowPersonPreview } from "./SnowPersonPreview";

const SLOT_ICONS: Record<ConstructionSlot, string> = {
  nose: "●",
  leftArm: "↙",
  rightArm: "↘",
  headwear: "⌃",
  accessory: "✦",
};

const SNOW_STEP_COPY = [
  { title: "Start the base", hint: "Pat together a big, round snowball" },
  { title: "Add the middle", hint: "Give your friend a sturdy body" },
  { title: "Shape the head", hint: "One last snowball, then the fun parts!" },
] as const;

export function BuilderPanel() {
  const inventory = useGameStore((state) => state.inventory);
  const draft = useGameStore((state) => state.snowDraft);
  const closeBuilder = useGameStore((state) => state.closeBuilder);
  const addSnowLayer = useGameStore((state) => state.addSnowLayer);
  const setDraftMaterial = useGameStore((state) => state.setDraftMaterial);
  const removeDraftMaterial = useGameStore((state) => state.removeDraftMaterial);
  const completeSnowPerson = useGameStore((state) => state.completeSnowPerson);
  const [activeSlot, setActiveSlot] = useState<ConstructionSlot>("nose");
  const readyForParts = draft.snowLayers >= SNOW_LAYERS_REQUIRED;
  const partCount = countDraftParts(draft.loadout);

  const options = useMemo(
    () => MATERIAL_DEFINITIONS.filter(
      (material) => compatibleSlot(material, activeSlot) && (inventory[material.id] ?? 0) > 0,
    ),
    [activeSlot, inventory],
  );

  const usedCount = (materialId: string, excludingSlot?: ConstructionSlot) =>
    CONSTRUCTION_SLOTS.reduce(
      (count, slot) => count + (
        slot !== excludingSlot && draft.loadout[slot] === materialId ? 1 : 0
      ),
      0,
    );

  const selectMaterial = (materialId: string) => {
    if (draft.loadout[activeSlot] === materialId) {
      removeDraftMaterial(activeSlot);
      return;
    }
    if (usedCount(materialId, activeSlot) >= (inventory[materialId] ?? 0)) return;
    setDraftMaterial(activeSlot, materialId);
    const slotIndex = CONSTRUCTION_SLOTS.indexOf(activeSlot);
    const nextIncomplete = CONSTRUCTION_SLOTS.find(
      (slot) => !draft.loadout[slot] && slot !== activeSlot,
    );
    setActiveSlot(nextIncomplete ?? CONSTRUCTION_SLOTS[(slotIndex + 1) % CONSTRUCTION_SLOTS.length]);
  };

  const addSnow = () => {
    if (readyForParts) return;
    addSnowLayer();
    playSnowPatSound();
  };

  const isComplete = readyForParts && canUseLoadout(draft.loadout, inventory);
  const finish = () => {
    if (!isComplete) return;
    completeSnowPerson();
    playBuildSound();
  };

  return (
    <div className="builder-backdrop" role="dialog" aria-modal="true" aria-label="Build a snow friend">
      <section className="builder-panel">
        <header className="builder-header">
          <div>
            <p className="eyebrow">Snow workshop</p>
            <h2>{readyForParts ? "Meet your blank canvas" : "Shape a new friend"}</h2>
            <p>Your work stays right here while you explore for more parts.</p>
          </div>
          <button className="icon-button" onClick={closeBuilder} aria-label="Close builder">×</button>
        </header>

        <div className="builder-content">
          <div className={`builder-preview snow-stage-${draft.snowLayers}`} aria-live="polite">
            <div className="preview-spark preview-spark-one">✦</div>
            <div className="preview-spark preview-spark-two">✦</div>
            <SnowPersonPreview loadout={draft.loadout} snowLayers={draft.snowLayers} />

            {!readyForParts ? (
              <button className="snow-layer-button" onClick={addSnow}>
                <span>+</span>
                <strong>{SNOW_STEP_COPY[draft.snowLayers].title}</strong>
                <small>{SNOW_STEP_COPY[draft.snowLayers].hint}</small>
              </button>
            ) : (
              <p>{isComplete ? "They’re ready to wake up!" : `${partCount} of 5 parts added`}</p>
            )}
          </div>

          <div className={readyForParts ? "builder-choices" : "builder-choices snow-instructions"}>
            {readyForParts ? (
              <>
                <div className="slot-tabs" role="tablist" aria-label="Snow friend parts">
                  {CONSTRUCTION_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      className={activeSlot === slot ? "slot-tab active" : "slot-tab"}
                      onClick={() => setActiveSlot(slot)}
                      role="tab"
                      aria-selected={activeSlot === slot}
                    >
                      <span>{draft.loadout[slot] ? getMaterial(draft.loadout[slot]!).icon : SLOT_ICONS[slot]}</span>
                      {SLOT_LABELS[slot]}
                      {draft.loadout[slot] ? <b>✓</b> : null}
                    </button>
                  ))}
                </div>

                <div className="material-picker">
                  <p className="picker-label">Choose {SLOT_LABELS[activeSlot].toLowerCase()}</p>
                  <div className="material-options">
                    {options.length ? options.map((material) => {
                      const available = (inventory[material.id] ?? 0) - usedCount(material.id, activeSlot);
                      const selected = draft.loadout[activeSlot] === material.id;
                      return (
                        <button
                          key={material.id}
                          className={selected ? "material-card selected" : "material-card"}
                          disabled={available <= 0 && !selected}
                          onClick={() => selectMaterial(material.id)}
                          style={{ "--item-color": material.color } as React.CSSProperties}
                        >
                          <span className="material-icon">{material.icon}</span>
                          <span>
                            <strong>{material.shortName}</strong>
                            <small>{selected ? "Tap to remove" : material.traits.slice(0, 2).join(" · ")}</small>
                          </span>
                          <em>{selected ? "✓" : `×${inventory[material.id]}`}</em>
                        </button>
                      );
                    }) : (
                      <div className="empty-materials">
                        <span>{SLOT_ICONS[activeSlot]}</span>
                        <strong>No matching treasures yet</strong>
                        <p>Close the workshop, explore the village, and come back whenever you find one.</p>
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="snow-step-guide">
                <span className="guide-flake">✦</span>
                <p className="eyebrow">Step one</p>
                <h3>Build the body from snow</h3>
                <p>Tap the snow three times. Each layer will appear here and at the village build circle.</p>
                <div className="snow-step-dots">
                  {[1, 2, 3].map((step) => (
                    <i key={step} className={draft.snowLayers >= step ? "complete" : ""}>{draft.snowLayers >= step ? "✓" : step}</i>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <footer className="builder-footer">
          <span className="draft-saved-note">✓ Progress saved at the snow circle</span>
          <button className="secondary-button" onClick={closeBuilder}>Keep exploring</button>
          {readyForParts ? (
            <button className="primary-button" disabled={!isComplete} onClick={finish}>
              <span>✦</span> {isComplete ? "Bring them to life" : `${partCount}/5 parts added`}
            </button>
          ) : null}
        </footer>
      </section>
    </div>
  );
}
