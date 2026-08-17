import { useEffect } from "react";
import { SNOW_LAYERS_REQUIRED } from "../game/constants";
import { useGameStore } from "../game/state/gameStore";
import { countDraftParts } from "../snowpeople/building/construction";
import { MATERIAL_DEFINITIONS } from "../snowpeople/materials/materialDefinitions";
import { VILLAGE_SEGMENTS } from "../world/village/segmentDefinitions";

export function Hud() {
  const inventory = useGameStore((state) => state.inventory);
  const draft = useGameStore((state) => state.snowDraft);
  const snowPeople = useGameStore((state) => state.snowPeople);
  const revealedSegments = useGameStore((state) => state.revealedSegments);
  const target = useGameStore((state) => state.interactionTarget);
  const toast = useGameStore((state) => state.toast);
  const clearToast = useGameStore((state) => state.clearToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(clearToast, 4800);
    return () => window.clearTimeout(timer);
  }, [clearToast, toast]);

  const items = MATERIAL_DEFINITIONS.filter((material) => (inventory[material.id] ?? 0) > 0);
  const collectedCount = Object.values(inventory).reduce((total, count) => total + count, 0);
  const draftParts = countDraftParts(draft.loadout);
  const latestSnowPerson = snowPeople.at(-1);
  const heading = latestSnowPerson?.personality.segmentId ?? null;
  const latestSegment = heading ? VILLAGE_SEGMENTS[heading] : null;
  const latestSegmentRevealed = heading
    ? revealedSegments.some((segment) => segment.id === heading)
    : false;
  const walkingSomewhereNew = Boolean(latestSegment) && !latestSegmentRevealed;
  const hasDraftProgress = draft.snowLayers > 0 || draftParts > 0;

  let goalTitle = "Shape your first snow friend";
  let goalCopy = "Walk over a treasure to pick it up, then visit the snow circle.";
  let progress = ((draft.snowLayers + draftParts) / (SNOW_LAYERS_REQUIRED + 5)) * 100;

  if (latestSnowPerson && walkingSomewhereNew) {
    goalTitle = `Follow ${latestSnowPerson.name} down the new path`;
    goalCopy = `They are opening the way to ${latestSegment?.name}. Stay behind them — the path is only there once they have walked it.`;
    progress = 82;
  } else if (hasDraftProgress && draft.snowLayers < SNOW_LAYERS_REQUIRED) {
    goalTitle = "Keep shaping the snow";
    goalCopy = `${draft.snowLayers} of ${SNOW_LAYERS_REQUIRED} snowy layers are ready. Your progress is saved.`;
  } else if (hasDraftProgress) {
    goalTitle = draftParts === 5 ? "Bring your friend to life" : "Dress your snow friend";
    goalCopy = draftParts === 5
      ? "Every part is in place — complete your snow friend!"
      : "Add each treasure whenever you find it, then come back for the rest.";
  } else if (latestSegmentRevealed && latestSegment) {
    goalTitle = `Explore ${latestSegment.name}`;
    goalCopy = "A new piece of the village has risen from the snow, with fresh treasures to find.";
    progress = 100;
  } else if (latestSnowPerson && !heading) {
    // Everywhere reachable is already open, so the next friend has no journey.
    goalTitle = "Build another friend for the village";
    goalCopy = `${latestSnowPerson.name} has settled by the square. Bring back treasures from the new places to open the last of the map.`;
    progress = 100;
  }

  return (
    <div className="hud" aria-live="polite">
      <header className="brand-pill">
        <span className="brand-mark">✦</span>
        <span><strong>Snowfolk</strong><small>village</small></span>
      </header>

      <section className="goal-card">
        <div className="goal-topline"><span>Today’s adventure</span><b>{snowPeople.length} friend{snowPeople.length === 1 ? "" : "s"}</b></div>
        <h1>{goalTitle}</h1>
        <p>{goalCopy}</p>
        <div className="goal-progress">
          <span style={{ width: `${Math.min(100, progress)}%` }} />
        </div>
      </section>

      <aside className="inventory-tray" aria-label="Collected materials">
        <div className="inventory-heading"><span>My treasures</span><b>{collectedCount}</b></div>
        <div className="inventory-items">
          {items.length ? items.map((material) => (
            <div className="inventory-item" key={material.id} title={material.name} style={{ "--item-color": material.color } as React.CSSProperties}>
              <span>{material.icon}</span><b>{inventory[material.id]}</b>
            </div>
          )) : <p>They’ll sparkle when you’re close.</p>}
        </div>
      </aside>

      {target ? (
        <div className="interaction-prompt">
          <span>✦</span>
          <div><strong>{target.label}</strong><small>Press E or tap the action button</small></div>
          <kbd>E</kbd>
        </div>
      ) : null}

      {!target ? <div className="camera-hint"><span>✦</span> Tap a treasure to fetch it</div> : null}
      <div className="desktop-controls"><span><kbd>WASD</kbd> move</span><span><kbd>DRAG</kbd> view</span><span><kbd>SCROLL</kbd> zoom</span><span><kbd>SPACE</kbd> jump</span><span><kbd>CLICK</kbd> treasure</span><span><kbd>E</kbd> build</span></div>
      {toast ? <div className="toast"><span>✦</span>{toast}</div> : null}
    </div>
  );
}
