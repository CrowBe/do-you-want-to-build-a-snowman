import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { exposeToCensus } from "./engine";
import { useGameStore } from "./game/state/gameStore";
import "./styles.css";

// The performance census drives a real run from the outside — opening every
// place, then counting what the scene costs. The counting is the harness's; the
// store it drives is this game's, and this is where the two are introduced.
exposeToCensus({ store: useGameStore });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
