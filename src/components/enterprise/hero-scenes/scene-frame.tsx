import type { ReactNode } from "react";
import { SCENE_HEIGHT, SCENE_WIDTH } from "./scene-geometry";

export type HeroSceneVariant =
  | "steel-frames"
  | "factory-line"
  | "site-plan"
  | "inspection"
  | "modular-hoist"
  | "urban-renewal";

export function SceneFrame({
  variant,
  children,
}: {
  variant: HeroSceneVariant;
  children: ReactNode;
}) {
  return (
    <div className={`ep-hero-scene ep-hero-scene--${variant}`} aria-hidden="true">
      <div className="ep-hero-scene-grid" />
      <div className="ep-hero-scene-glow" />
      <div className="ep-hero-scene-orbit">
        <span />
        <span />
        <span />
      </div>
      <div className="ep-hero-scene-sweep" />
      <svg
        className="ep-hero-scene-art"
        viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
        focusable="false"
      >
        {children}
      </svg>
    </div>
  );
}
