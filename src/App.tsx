import { setAudio, playBuildSound } from "./audio/gameAudio";
import { Suspense, lazy, useCallback, useState } from "react";
import { IntroOverlay } from "./ui/IntroOverlay";

// Started as soon as this module runs, not when React first renders the shell,
// so the download overlaps the intro card being read.
const shellModule = import("./GameShell");
const GameShell = lazy(() => shellModule);

export function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [ready, setReady] = useState(false);

  const onReady = useCallback(() => setReady(true), []);

  return (
    <main className="game-shell">
      <Suspense fallback={null}>
        <GameShell started={!showIntro} onReady={onReady} />
      </Suspense>
      {showIntro ? (
        <IntroOverlay
          ready={ready}
          onStart={() => {
            setAudio(true);
            playBuildSound();
            setShowIntro(false);
          }}
        />
      ) : null}
    </main>
  );
}
