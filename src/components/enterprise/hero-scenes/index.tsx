import type { JSX } from "react";
import { SceneFrame, type HeroSceneVariant } from "./scene-frame";
import { SteelFrameScene } from "./scenes/steel-frame-scene";
import { FactoryLineScene } from "./scenes/factory-line-scene";
import { SitePlanScene } from "./scenes/site-plan-scene";
import { InspectionScene } from "./scenes/inspection-scene";
import { ModularHoistScene } from "./scenes/modular-hoist-scene";
import { UrbanRenewalScene } from "./scenes/urban-renewal-scene";

export type { HeroSceneVariant };

const scenes: Record<HeroSceneVariant, () => JSX.Element> = {
  "steel-frames": SteelFrameScene,
  "factory-line": FactoryLineScene,
  "site-plan": SitePlanScene,
  inspection: InspectionScene,
  "modular-hoist": ModularHoistScene,
  "urban-renewal": UrbanRenewalScene,
};

export function HeroScene({ variant }: { variant: HeroSceneVariant }) {
  const Scene = scenes[variant];
  return (
    <SceneFrame variant={variant}>
      <Scene />
    </SceneFrame>
  );
}
