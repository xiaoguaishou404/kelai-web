export type Pt = readonly [number, number];

export const SCENE_WIDTH = 900;
export const SCENE_HEIGHT = 570;
export const SCENE_ORIGIN_X = 450;
export const SCENE_ORIGIN_Y = 230;

const round = (value: number) => Math.round(value * 10) / 10;

/** 2:1 等距投影：x 向右下、y 向左下、z 向上。 */
export function projectPoint(
  x: number,
  y: number,
  z: number,
  ox = SCENE_ORIGIN_X,
  oy = SCENE_ORIGIN_Y,
): Pt {
  return [round(ox + (x - y)), round(oy + (x + y) / 2 - z)];
}

function toPoints(points: readonly Pt[]): string {
  return points.map(([x, y]) => `${x},${y}`).join(" ");
}

export type BoxSpec = {
  x: number;
  y: number;
  z?: number;
  w: number;
  d: number;
  h: number;
  ox?: number;
  oy?: number;
};

export type BoxFaces = {
  top: string;
  left: string;
  right: string;
};

/** x/y 为箱体后下角的平面坐标，w 沿右下、d 沿左下、h 向上。 */
export function boxFaces({
  x,
  y,
  z = 0,
  w,
  d,
  h,
  ox = SCENE_ORIGIN_X,
  oy = SCENE_ORIGIN_Y,
}: BoxSpec): BoxFaces {
  const p = (px: number, py: number, pz: number) => projectPoint(x + px, y + py, z + pz, ox, oy);
  return {
    top: toPoints([p(0, 0, h), p(w, 0, h), p(w, d, h), p(0, d, h)]),
    left: toPoints([p(0, d, 0), p(w, d, 0), p(w, d, h), p(0, d, h)]),
    right: toPoints([p(w, 0, 0), p(w, d, 0), p(w, d, h), p(w, 0, h)]),
  };
}

/** 平面坐标点（可带高度）转屏幕坐标。 */
export function planePoint(
  x: number,
  y: number,
  z = 0,
  ox = SCENE_ORIGIN_X,
  oy = SCENE_ORIGIN_Y,
): Pt {
  return projectPoint(x, y, z, ox, oy);
}

/** 生成指向某一高度的竖直虚线。 */
export function verticalGuide(
  x: number,
  y: number,
  from: number,
  to: number,
  ox = SCENE_ORIGIN_X,
  oy = SCENE_ORIGIN_Y,
): string {
  const [x1, y1] = projectPoint(x, y, from, ox, oy);
  const [x2, y2] = projectPoint(x, y, to, ox, oy);
  return `M${x1} ${y1}L${x2} ${y2}`;
}
