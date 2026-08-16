import { useState } from "react";
import { GameCanvas } from "./rendering/GameCanvas";
import { useKeyboardInput } from "./input/useKeyboardInput";
import { useCameraInput } from "./input/useCameraInput";
import { useGameStore } from "./game/state/gameStore";
import { BuilderPanel } from "./ui/BuilderPanel";
import { Hud } from "./ui/Hud";
import { IntroOverlay } from "./ui/IntroOverlay";
import { RevealOverlay } from "./ui/RevealOverlay";
import { TouchControls } from "./ui/TouchControls";

export function App() {
  const [showIntro, setShowIntro] = useState(true);
  const mode = useGameStore((state) => state.mode);
  useKeyboardInput();
  useCameraInput();

  return (
    <main className="game-shell">
      <GameCanvas />
      <Hud />
      <TouchControls />
      {mode === "building" ? <BuilderPanel /> : null}
      {mode === "reveal" ? <RevealOverlay /> : null}
      {showIntro ? <IntroOverlay onStart={() => setShowIntro(false)} /> : null}
    </main>
  );
}
