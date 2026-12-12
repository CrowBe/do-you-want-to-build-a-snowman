import { useEffect, useState } from "react";
import { Vector3 } from "three";
import { giggle, say, setAudio, skateSong } from "../audio/gameAudio";
import { useGameStore } from "../game/state/gameStore";
import { followFriend, goBuild, goSkate, spin } from "../player/adventure";
import { gatherRuntime } from "../world/materials/gatherRuntime";
import { Picture } from "./Picture";

export function Hud() {
  const { mode, snowPeople, inventory, snowDraft, worldMaterials, revealedSegments, skated } = useGameStore();
  const [treasure, setTreasure] = useState<string>();
  useEffect(() => {
    let timer: number;
    const stop = useGameStore.subscribe((state, prev) => {
      if (state.inventory === prev.inventory) return;
      const found = Object.keys(state.inventory).find((id) => state.inventory[id] > (prev.inventory[id] ?? 0));
      if (!found) return;
      setTreasure(found);
      clearTimeout(timer);
      timer = window.setTimeout(() => setTreasure(undefined), 2000);
    });
    return () => {
      stop();
      clearTimeout(timer);
    };
  }, []);
  const [sound, setSound] = useState(true);
  const latest = snowPeople.at(-1)?.personality.segmentId;
  const onTrail = latest && !revealedSegments.some((s) => s.id === latest);
  const skating = mode === "skating";
  const pond = revealedSegments.some((s) => s.id === "woodland-glade");
  const carrot =
    !snowPeople.length &&
    !inventory.carrot &&
    !snowDraft.snowLayers &&
    worldMaterials.find((m) => m.definitionId === "carrot");
  const offerSkate = pond && !skated;
  const hint = skating
    ? "Spin!"
    : onTrail
      ? "Follow me!"
      : carrot
        ? "Find the carrot!"
        : offerSkate
          ? "Let’s skate!"
          : "Let’s build!";
  const icon = skating ? "spin" : onTrail ? "follow" : carrot ? "carrot" : offerSkate ? "skate" : "snow";

  useEffect(() => {
    if (!sound || (mode !== "exploring" && !skating)) return;
    const timer = setTimeout(() => say(skating ? "Tap to spin!" : hint), 650);
    return () => clearTimeout(timer);
  }, [hint, sound, mode, skating]);

  useEffect(() => {
    if (skating) skateSong();
  }, [skating]);

  function act() {
    if (skating) {
      spin();
      giggle();
    } else if (onTrail) followFriend();
    else if (carrot) gatherRuntime.requestFetch(carrot.instanceId, new Vector3(...carrot.position));
    else if (icon === "skate") goSkate();
    else goBuild();
  }

  return (
    <>
      <button
        className="round sound"
        aria-label={sound ? "Mute" : "Sound on"}
        onClick={() => {
          setAudio(!sound);
          setSound(!sound);
          if (!sound) giggle();
        }}
      >
        <Picture name={sound ? "sound" : "mute"} />
      </button>
      {mode === "exploring" || skating ? (
        <>
          {treasure && !skating && (
            <button className="round found" aria-label="Take treasure to the snow circle" onClick={goBuild}>
              <Picture name={treasure} />
            </button>
          )}
          {skating ? (
            <button
              className="round close"
              aria-label="Leave the pond"
              onClick={() => useGameStore.setState({ mode: "exploring" })}
            >
              <Picture name="close" />
            </button>
          ) : null}
          <div className="dock">
            <button key={icon} className={skating ? "berry action" : "action"} onClick={act}>
              <Picture name={icon} />
              {hint}
            </button>
            {!skating && icon !== "snow" && (
              <button className="round" aria-label="Build a snow friend" onClick={goBuild}>
                <Picture name="snow" />
              </button>
            )}
            {!skating && pond && icon !== "skate" && (
              <button className="round" aria-label="Skate" onClick={goSkate}>
                <Picture name="skate" />
              </button>
            )}
          </div>
        </>
      ) : null}
    </>
  );
}
