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
  const heading = snowPerson.personality.segmentId;
  const destination = heading ? VILLAGE_SEGMENTS[heading] : null;

  return (
    <div
      className="reveal-overlay"
      style={destination ? ({ "--reveal-glow": destination.glow } as React.CSSProperties) : undefined}
    >
      <div className="reveal-rays" />
      <div className="reveal-copy">
        <p>✦ A new friend! ✦</p>
        <h2>{snowPerson.name}</h2>
        <strong>{snowPerson.personality.title}</strong>
        <span>{snowPerson.personality.tagline}</span>
        {destination ? (
          <>
            <em>They are opening a path to {destination.name}</em>
            <small className="reveal-promise">{destination.promise}</small>
            <button onClick={finishReveal}>Follow them!</button>
          </>
        ) : (
          <>
            <em>Staying home in the village square</em>
            <small className="reveal-promise">
              Every path from here is already open — find treasures out there to shape a friend who can go further.
            </small>
            <button onClick={finishReveal}>Let’s explore!</button>
          </>
        )}
      </div>
    </div>
  );
}
