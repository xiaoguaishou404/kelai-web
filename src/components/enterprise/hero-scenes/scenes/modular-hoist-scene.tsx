import { IsoBox, IsoPlate, SceneLabel, SceneRoute, SceneShards } from "../scene-primitives";
import {
  planePoint,
  verticalGuide,
  SCENE_ORIGIN_X as OX,
  SCENE_ORIGIN_Y as OY,
} from "../scene-geometry";

const MODULE = { w: 76, d: 58, h: 56 };
const HOIST = { x: 228, y: 196, lift: 150 };

export function ModularHoistScene() {
  const hookArmY = planePoint(150, 100, 188, OX, OY)[1];
  const [centerX] = planePoint(HOIST.x + MODULE.w / 2, HOIST.y + MODULE.d / 2, 0, OX, OY);
  const moduleTopY = planePoint(HOIST.x + MODULE.w / 2, HOIST.y + MODULE.d / 2, HOIST.lift + MODULE.h, OX, OY)[1];

  return (
    <g className="ep-scene-modular">
      <IsoPlate x={0} y={0} w={360} d={340} depth={16} tone="dark" ox={OX} oy={OY} />
      <IsoPlate x={16} y={30} w={180} d={110} depth={8} tone="concrete" grid={false} ox={OX} oy={OY} />
      <IsoPlate x={204} y={168} w={170} d={112} depth={8} tone="concrete" grid={false} ox={OX} oy={OY} />

      {/* 堆场：两个并排 + 一个叠放 */}
      <g className="module-yard">
        <IsoBox x={28} y={44} w={MODULE.w} d={MODULE.d} h={MODULE.h} tone="steel" ox={OX} oy={OY} className="module-box" />
        <IsoBox x={110} y={50} w={MODULE.w} d={MODULE.d} h={MODULE.h} tone="steel" ox={OX} oy={OY} className="module-box" />
        <IsoBox x={64} y={48} w={MODULE.w} d={MODULE.d} h={MODULE.h} z={MODULE.h} tone="steel" ox={OX} oy={OY} className="module-box" />
        <IsoBox x={58} y={152} w={26} d={14} h={6} tone="accent" ox={OX} oy={OY} />
      </g>

      {/* 已就位 */}
      <g className="module-placed">
        <IsoBox x={212} y={180} w={MODULE.w} d={MODULE.d} h={MODULE.h} tone="glass" ox={OX} oy={OY} className="module-box" />
        <IsoBox x={290} y={180} w={MODULE.w} d={MODULE.d} h={MODULE.h} tone="glass" ox={OX} oy={OY} className="module-box" />
      </g>

      {/* 吊装模块：悬在左侧就位位正上方 */}
      <g className="module-hoist scene-anim">
        <IsoBox
          x={HOIST.x}
          y={HOIST.y}
          w={MODULE.w}
          d={MODULE.d}
          h={MODULE.h}
          z={HOIST.lift}
          tone="steel"
          ox={OX}
          oy={OY}
          className="module-box"
        />
        <path className="hook-line" d={`M${centerX} ${moduleTopY}L${centerX} ${hookArmY}`} />
      </g>

      {/* 对位虚线 */}
      <g className="alignment-guides scene-anim">
        <path className="align-line" d={verticalGuide(HOIST.x, HOIST.y, 0, HOIST.lift, OX, OY)} />
        <path className="align-line" d={verticalGuide(HOIST.x + MODULE.w, HOIST.y, 0, HOIST.lift, OX, OY)} />
        <path className="align-line" d={verticalGuide(HOIST.x, HOIST.y + MODULE.d, 0, HOIST.lift, OX, OY)} />
        <path className="align-line" d={verticalGuide(HOIST.x + MODULE.w, HOIST.y + MODULE.d, 0, HOIST.lift, OX, OY)} />
      </g>
      {[
        [HOIST.x, HOIST.y],
        [HOIST.x + MODULE.w, HOIST.y],
        [HOIST.x, HOIST.y + MODULE.d],
        [HOIST.x + MODULE.w, HOIST.y + MODULE.d],
      ].map(([x, y], index) => (
        <circle
          key={index}
          className={`align-node scene-anim node-${index}`}
          cx={planePoint(x, y, 0, OX, OY)[0]}
          cy={planePoint(x, y, 0, OX, OY)[1]}
          r={3}
        />
      ))}

      {/* 塔吊 */}
      <g className="hoist-crane">
        <IsoBox x={306} y={92} w={16} d={16} h={198} tone="steel" ox={OX} oy={OY} />
        <IsoBox x={302} y={88} w={24} d={24} h={8} tone="dark" ox={OX} oy={OY} />
        <IsoBox x={150} y={96} w={172} d={7} h={7} z={188} tone="steel" ox={OX} oy={OY} />
        <IsoBox x={306} y={96} w={42} d={7} h={7} z={188} tone="steel" ox={OX} oy={OY} />
      </g>

      <SceneRoute
        d="M196 396C250 380 300 356 344 330"
        tokens={[
          { duration: 18, delay: 0, r: 3 },
          { duration: 22, delay: -9, r: 2.2 },
        ]}
      />
      <SceneRoute ghost d="M96 432C230 474 420 468 570 400S740 300 806 330" tokens={[]} />

      <SceneLabel x={70} y={182} width={92} text="ME-House 模块" tone="dark" leader="M116 206L128 226" />
      <SceneLabel x={556} y={452} width={78} text="吊装就位" tone="accent" leader={`M595 452L${centerX} ${moduleTopY + 8}`} />

      <SceneShards points={[[140, 130], [700, 180], [770, 350], [90, 330]]} />
    </g>
  );
}
