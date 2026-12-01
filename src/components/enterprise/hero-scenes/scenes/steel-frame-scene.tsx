import { IsoBox, IsoPlate, SceneCone, SceneLabel, SceneRoute, SceneShards } from "../scene-primitives";
import { planePoint, SCENE_ORIGIN_X as OX, SCENE_ORIGIN_Y as OY } from "../scene-geometry";

type Tier = { x: number; y: number; w: number; d: number; h: number };

const TOWER: Tier[] = [
  { x: 85, y: 115, w: 170, d: 110, h: 46 },
  { x: 95, y: 120, w: 150, d: 100, h: 44 },
  { x: 105, y: 125, w: 130, d: 90, h: 42 },
  { x: 115, y: 130, w: 110, d: 80, h: 40 },
  { x: 125, y: 135, w: 90, d: 70, h: 38 },
];

function SteelTier({ tier, z }: { tier: Tier; z: number }) {
  const { x, y, w, d, h } = tier;
  const col = 7;
  const beam = 5;
  const inset = 6;
  const columns = [
    { x: x + inset, y: y + inset },
    { x: x + w - inset - col, y: y + inset },
    { x: x + inset, y: y + d - inset - col },
    { x: x + w - inset - col, y: y + d - inset - col },
  ];
  return (
    <g>
      <IsoBox x={x} y={y} z={z + h - 6} w={w} d={d} h={6} tone="steel" />
      {columns.map((c, index) => (
        <IsoBox key={index} x={c.x} y={c.y} z={z} w={col} d={col} h={h} tone="steel" className="tower-column" />
      ))}
      <IsoBox x={x + inset} y={y + inset} z={z} w={w - inset * 2} d={beam} h={beam} tone="steel" />
      <IsoBox x={x + inset} y={y + d - inset - beam} z={z} w={w - inset * 2} d={beam} h={beam} tone="steel" />
      <IsoBox x={x + inset} y={y + inset} z={z} w={beam} d={d - inset * 2} h={beam} tone="steel" />
      <IsoBox x={x + w - inset - beam} y={y + inset} z={z} w={beam} d={d - inset * 2} h={beam} tone="steel" />
    </g>
  );
}

export function SteelFrameScene() {
  const [beaconX, beaconY] = planePoint(170, 170, 232, OX, OY);
  const [weldX, weldY] = planePoint(262, 176, 186, OX, OY);
  const [armX, armY] = planePoint(250, 40, 220, OX, OY);
  const hookY = 252;

  return (
    <g className="ep-scene-steel">
      <IsoPlate x={0} y={0} w={340} d={340} depth={16} tone="dark" ox={OX} oy={OY} />

      {/* 材料堆场 */}
      <g className="steel-yard">
        <IsoBox x={28} y={240} w={92} d={14} h={8} tone="steel" ox={OX} oy={OY} />
        <IsoBox x={30} y={258} w={92} d={14} h={8} tone="steel" ox={OX} oy={OY} />
        <IsoBox x={26} y={276} w={92} d={14} h={8} tone="steel" ox={OX} oy={OY} />
        <SceneCone x={140} y={250} />
        <SceneCone x={150} y={272} />
      </g>

      {/* 核心筒 */}
      <IsoBox x={196} y={132} w={40} d={40} h={214} tone="glass" ox={OX} oy={OY} className="core-tube" />

      {/* 塔楼 */}
      {TOWER.map((tier, index) => (
        <SteelTier
          key={index}
          tier={tier}
          z={TOWER.slice(0, index).reduce((sum, item) => sum + item.h, 0)}
        />
      ))}

      {/* 智慧胶囊工厂 */}
      <g className="capsule-factory scene-anim">
        <IsoBox x={232} y={104} w={54} d={26} h={18} z={142} tone="glass" ox={OX} oy={OY} />
        <path
          className="capsule-arm"
          d={`M${planePoint(238, 110, 142, OX, OY)[0]} ${planePoint(238, 110, 142, OX, OY)[1]}l10 5`}
        />
        <path
          className="capsule-arm"
          d={`M${planePoint(280, 110, 142, OX, OY)[0]} ${planePoint(280, 110, 142, OX, OY)[1]}l-10 5`}
        />
      </g>

      {/* 塔吊 */}
      <g className="tower-crane">
        <IsoBox x={296} y={36} w={18} d={18} h={230} tone="steel" ox={OX} oy={OY} />
        <IsoBox x={290} y={30} w={30} d={30} h={10} tone="dark" ox={OX} oy={OY} />
        <g className="crane-trolley scene-anim">
          <IsoBox x={92} y={38} w={214} d={7} h={7} z={220} tone="steel" ox={OX} oy={OY} />
          <IsoBox x={296} y={38} w={54} d={7} h={7} z={220} tone="steel" ox={OX} oy={OY} />
          <IsoBox x={336} y={38} w={16} d={16} h={18} z={212} tone="dark" ox={OX} oy={OY} />
          <IsoBox x={244} y={39} w={12} d={10} h={9} z={212} tone="accent" ox={OX} oy={OY} />
          <g className="crane-hook scene-anim">
            <path className="hook-line" d={`M${armX} ${armY}L${armX} ${hookY}`} />
            <IsoBox x={232} y={30} w={44} d={14} h={10} z={112} tone="steel" ox={OX} oy={OY} />
          </g>
        </g>
        <circle className="beacon scene-anim" cx={beaconX + 14} cy={beaconY - 4} r={3} />
      </g>

      {/* 焊接点 */}
      <g className="weld-point">
        <circle className="weld-spark scene-anim" cx={weldX} cy={weldY} r={5} />
        <circle className="weld-core" cx={weldX} cy={weldY} r={2.2} />
      </g>

      {/* 运输路径 */}
      <SceneRoute
        d="M214 402C286 388 330 356 388 322S470 288 520 286"
        tokens={[
          { duration: 17, delay: 0, r: 3 },
          { duration: 21, delay: -8, r: 2.4 },
        ]}
      />
      <SceneRoute
        ghost
        d="M70 430C180 470 350 470 520 400S720 300 810 330"
        tokens={[]}
      />

      <SceneLabel x={470} y={96} width={128} text="深圳湾 C 塔 · 400m" tone="dark" leader="M534 120L520 150L470 168" />
      <SceneLabel x={588} y={196} width={92} text="智慧胶囊工厂" tone="accent" leader="M634 220L612 236" />

      <SceneShards points={[[150, 120], [700, 176], [760, 300], [96, 300]]} />
    </g>
  );
}
