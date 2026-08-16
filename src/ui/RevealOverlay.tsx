import { useEffect } from "react";
import { SNOWPERSON_REVEAL_SECONDS } from "../game/constants";
import { useGameStore } from "../game/state/gameStore";
import { VILLAGE_SEGMENTS } from "../world/village/segmentDefinitions";

export function RevealOverlay() {
  const latestId = useGameStore((state) => state.latestSnowPersonId);
  const snowPerson = useGameStore((state) => state.snowPeople.find((item) => item.id === latestId));
  const finishReveal = useGameStore((state) => state.finishReveal);

  useEffect(() => {
    if (!snowPerson) return;
    const timer = window.setTimeout(finishReveal, SNOWPERSON_REVEAL_SECONDS * 1000 + 900);
    return () => window.clearTimeout(timer);
  }, [finishReveal, snowPerson]);

  if (!snowPerson) return null;
  const destination = VILLAGE_SEGMENTS[snowPerson.personality.segmentId];

  return (
    <div className="reveal-overlay">
      <div className="reveal-rays" />
      <div className="reveal-copy">
        <p>✦ A new friend! ✦</p>
        <h2>{snowPerson.name}</h2>
        <strong>{snowPerson.personality.title}</strong>
        <span>{snowPerson.personality.tagline}</span>
        <em>{destination.name} is waiting at the village edge.</em>
        <button onClick={finishReveal}>Let’s explore!</button>
      </div>
    </div>
  );
}
