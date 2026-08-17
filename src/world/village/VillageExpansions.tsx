import type { ComponentType } from "react";
import type { VillageSegmentId, VillageSegmentState } from "../../game/types";
import { useGameStore } from "../../game/state/gameStore";
import { EmberlightHollow } from "./expansions/EmberlightHollow";
import { FrostfairMarket } from "./expansions/FrostfairMarket";
import { MistlightHarbour } from "./expansions/MistlightHarbour";
import { StarfallOverlook } from "./expansions/StarfallOverlook";
import { WoodlandGlade } from "./expansions/WoodlandGlade";

const SEGMENT_COMPONENTS: Record<VillageSegmentId, ComponentType<{ segment: VillageSegmentState }>> = {
  "woodland-glade": WoodlandGlade,
  "frostfair-market": FrostfairMarket,
  "mistlight-harbour": MistlightHarbour,
  "emberlight-hollow": EmberlightHollow,
  "starfall-overlook": StarfallOverlook,
};

export function VillageExpansions() {
  const segments = useGameStore((state) => state.revealedSegments);
  return segments.map((segment) => {
    const Segment = SEGMENT_COMPONENTS[segment.id];
    return <Segment key={segment.id} segment={segment} />;
  });
}
