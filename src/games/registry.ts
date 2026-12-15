import { lazy, type ComponentType, type LazyExoticComponent } from "react";
import type { ArcadeScorePayload } from "@/lib/arcade-sdk";

// Props every Track-A (in-repo) game receives. Same semantics as the
// postMessage SDK spoken by Track-B uploads — one backend path for both.
export interface ArcadeGameProps {
  onScore: (payload: ArcadeScorePayload) => void;
  onAchievement: (id: string) => void;
  /** Starting kit, snapshotted before a rail run. Practice uses the default. */
  kit?: number;
}

// Track-A games register here keyed by slug.
export const gameRegistry: Record<
  string,
  LazyExoticComponent<ComponentType<ArcadeGameProps>>
> = {
  "dead-end-depot": lazy(() => import("./dead-end-depot/DeadEndDepot")),
  "cinder-run": lazy(() => import("./cinder-run/CinderRun")),
  "canyon-courier": lazy(() => import("./canyon-courier/CanyonCourier")),
  "lantern-grove": lazy(() => import("./lantern-grove/LanternGrove")),
  "munch-maze": lazy(() => import("./munch-maze/MunchMaze")),
  "rune-ruin": lazy(() => import("./rune-ruin/RuneRuin")),
  "starfall-squadron": lazy(() => import("./starfall-squadron/StarfallSquadron")),
  "hyper-circuit": lazy(() => import("./hyper-circuit/HyperCircuit")),
  "run-n-gunner": lazy(() => import("./run-n-gunner/RunNGunner")),
  "the-undervault": lazy(() => import("./the-undervault/TheUndervault")),
  "kickflip-city": lazy(() => import("./kickflip-city/KickflipCity")),
  "sky-defense": lazy(() => import("./sky-defense/SkyDefense")),
  "gem-columns": lazy(() => import("./gem-columns/GemColumns")),
  brickstorm: lazy(() => import("./brickstorm/Brickstorm")),
  // The 3D flagship: co-op horde defense, keyboard only.
  lastwatch: lazy(() => import("./lastwatch/Lastwatch")),
};
