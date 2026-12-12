import { Picture } from "./Picture";

export function IntroOverlay({ ready, onStart }: { ready: boolean; onStart: () => void }) {
  return (
    <div className="intro-overlay">
      <h1>
        Snowfolk <span>Village</span>
      </h1>
      <button className="berry intro-start" onClick={onStart} disabled={!ready} aria-label="Play">
        {ready ? <Picture name="play" /> : <span className="loading">❄</span>}
      </button>
    </div>
  );
}
