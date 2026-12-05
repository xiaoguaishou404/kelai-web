import { lazy } from "react";

/** 3D 图谱依赖 three 体积较大，按需加载，避免拖慢平台首屏 */
export const KnowledgeGraph3D = lazy(() =>
  import("./knowledge-graph-3d").then((module) => ({ default: module.KnowledgeGraph3D })),
);
