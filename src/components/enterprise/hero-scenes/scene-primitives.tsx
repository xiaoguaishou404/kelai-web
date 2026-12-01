import { useId } from "react";
import {
  boxFaces,
  planePoint,
  SCENE_ORIGIN_X,
  SCENE_ORIGIN_Y,
  type BoxSpec,
} from "./scene-geometry";

export type SceneTone = "steel" | "concrete" | "glass" | "dark" | "accent";

type IsoBoxProps = BoxSpec & {
  tone?: SceneTone;
  className?: string;
  dashed?: boolean;
};

export function IsoBox({
  tone = "steel",
  className = "",
  dashed = false,
  ...spec
}: IsoBoxProps) {
  const faces = boxFaces(spec);
  return (
    <g className={`iso-box tone-${tone}${dashed ? " is-dashed" : ""}${className ? ` ${className}` : ""}`}>
      <polygon className="iso-left" points={faces.left} />
      <polygon className="iso-right" points={faces.right} />
      <polygon className="iso-top" points={faces.top} />
    </g>
  );
}

type IsoPlateProps = {
  x: number;
  y: number;
  w: number;
  d: number;
  depth?: number;
  tone?: SceneTone;
  grid?: boolean;
  ox?: number;
  oy?: number;
  className?: string;
};

export function IsoPlate({
  x,
  y,
  w,
  d,
  depth = 14,
  tone = "dark",
  grid = true,
  ox = SCENE_ORIGIN_X,
  oy = SCENE_ORIGIN_Y,
  className = "",
}: IsoPlateProps) {
  const rawId = useId();
  const gridId = `iso-grid-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const faces = boxFaces({ x, y, w, d, h: depth, ox, oy });
  return (
    <g className={`iso-plate tone-${tone}${className ? ` ${className}` : ""}`}>
      <polygon className="iso-left" points={faces.left} />
      <polygon className="iso-right" points={faces.right} />
      <polygon className="iso-top" points={faces.top} />
      {grid && (
        <>
          <defs>
            <pattern id={gridId} width="40" height="20" patternUnits="userSpaceOnUse">
              <path d="M0 10L20 0L40 10M0 10L20 20L40 10" className="iso-grid-line" />
            </pattern>
          </defs>
          <polygon className="iso-grid" points={faces.top} fill={`url(#${gridId})`} />
        </>
      )}
    </g>
  );
}

type RouteToken = {
  r?: number;
  duration: number;
  delay?: number;
};

type SceneRouteProps = {
  d: string;
  tokens?: RouteToken[];
  ghost?: boolean;
  className?: string;
};

export function SceneRoute({ d, tokens = [], ghost = false, className = "" }: SceneRouteProps) {
  const start = d.match(/M\s*(-?[\d.]+)[ ,]+(-?[\d.]+)/);
  const startX = start ? Number(start[1]) : 0;
  const startY = start ? Number(start[2]) : 0;
  return (
    <g className={`scene-route${ghost ? " is-ghost" : ""}${className ? ` ${className}` : ""}`}>
      <path className="route-line scene-anim" d={d} />
      {tokens.map((token, index) => (
        <circle
          key={index}
          className="route-token scene-anim"
          cx={startX}
          cy={startY}
          r={token.r ?? 3}
          style={{
            offsetPath: `path("${d}")`,
            animationDuration: `${token.duration}s`,
            animationDelay: `${token.delay ?? 0}s`,
          }}
        />
      ))}
    </g>
  );
}

type SceneLabelProps = {
  x: number;
  y: number;
  width: number;
  text: string;
  tone?: "dark" | "accent";
  leader?: string;
};

export function SceneLabel({ x, y, width, text, tone = "dark", leader }: SceneLabelProps) {
  return (
    <g className={`scene-label tone-${tone}`}>
      {leader && <path className="label-leader" d={leader} />}
      <rect x={x} y={y} width={width} height={24} rx={4} />
      <text x={x + width / 2} y={y + 16} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

export function SceneRing({
  cx,
  cy,
  r,
  className = "",
  dashed = false,
}: {
  cx: number;
  cy: number;
  r: number;
  className?: string;
  dashed?: boolean;
}) {
  return (
    <circle
      className={`scene-ring${dashed ? " is-dashed" : ""}${className ? ` ${className}` : ""}`}
      cx={cx}
      cy={cy}
      r={r}
    />
  );
}

/** 地面安全锥：所有场景共用的小物件。 */
export function SceneCone({
  x,
  y,
  ox = SCENE_ORIGIN_X,
  oy = SCENE_ORIGIN_Y,
}: {
  x: number;
  y: number;
  ox?: number;
  oy?: number;
}) {
  const [cx, cy] = planePoint(x, y, 0, ox, oy);
  return <path className="safe-cone" d={`M${cx - 5} ${cy}L${cx} ${cy - 14}L${cx + 5} ${cy}Z`} />;
}

export function SceneShards({ points }: { points: readonly [number, number][] }) {
  return (
    <g className="scene-shards">
      {points.map(([x, y], index) => (
        <circle key={index} className={`shard shard-${index} scene-anim`} cx={x} cy={y} r={index % 2 === 0 ? 2.2 : 1.6} />
      ))}
    </g>
  );
}
