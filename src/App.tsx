import { Suspense, lazy, useEffect, useState } from "react";
import { IntroOverlay } from "./ui/IntroOverlay";

// Started as soon as this module runs, not when React first renders the shell,
// so the download overlaps the intro card being read.
const shellModule = import("./GameShell");
const GameShell = lazy(() => shellModule);

export function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let live = true;
    void shellModule.then(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);

  return (
    <main className="game-shell">
      <Suspense fallback={null}>
        <GameShell />
      </Suspense>
      {showIntro ? <IntroOverlay ready={ready} onStart={() => setShowIntro(false)} /> : null}
    </main>
  );
}
