import { useEffect } from "react";
import { giggle, say } from "../audio/gameAudio";
import { useGameStore } from "../game/state/gameStore";
import { followFriend } from "../player/adventure";
import { Picture } from "./Picture";

export function RevealOverlay() {
  const friend = useGameStore((state) => state.snowPeople.at(-1));
  useEffect(() => {
    const timer = setTimeout(() => say("Hello, friend!"), 650);
    return () => clearTimeout(timer);
  }, []);
  if (!friend) return null;
  const leaving = !!friend.personality.segmentId;
  return (
    <div className="reveal">
      <h2>Hello, {friend.name.split(" ")[0]}!</h2>
      <div className="hearts" aria-hidden>
        <span>♥</span>
        <span>♥</span>
        <span>♥</span>
      </div>
      <div className="dock">
        <button
          className="action"
          onClick={() => {
            useGameStore.getState().finishReveal();
            giggle();
            if (leaving) followFriend();
          }}
        >
          <Picture name={leaving ? "follow" : "snow"} />
          {leaving ? "Follow me!" : "Let’s play!"}
        </button>
      </div>
    </div>
  );
}
