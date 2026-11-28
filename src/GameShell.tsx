import { exposeToCensus } from "./engine";
import { GameCanvas } from "./rendering/GameCanvas";
import { useKeyboardInput } from "./input/useKeyboardInput";
import { useCameraInput } from "./input/useCameraInput";
import { useGameStore } from "./game/state/gameStore";
import { BuilderPanel } from "./ui/BuilderPanel";
import { Hud } from "./ui/Hud";
import { RevealOverlay } from "./ui/RevealOverlay";
import { TouchControls } from "./ui/TouchControls";

// The performance census drives a real run from the outside — opening every
// place, then counting what the scene costs. The counting is the harness's; the
// store it drives is this game's, and this is where the two are introduced.
exposeToCensus({ store: useGameStore });

/**
 * Everything that needs three.js, in one module the intro card does not wait
 * for: it is most of the download, and the card is the first thing anyone sees.
 */
export default function GameShell() {
  const mode = useGameStore((state) => state.mode);
  useKeyboardInput();
  useCameraInput();

  return (
    <>
      <GameCanvas />
      <Hud />
      <TouchControls />
      {mode === "building" ? <BuilderPanel /> : null}
      {mode === "reveal" ? <RevealOverlay /> : null}
    </>
  );
}
