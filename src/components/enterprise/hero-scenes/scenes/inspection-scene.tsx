import { IsoBox, IsoPlate, SceneLabel, SceneRoute, SceneShards } from "../scene-primitives";
import {
  planePoint,
  verticalGuide,
  SCENE_ORIGIN_X as OX,
  SCENE_ORIGIN_Y as OY,
} from "../scene-geometry";

export function InspectionScene() {
  const [probeX, probeY] = planePoint(246, 200, 42, OX, OY);
  const [sealX, sealY] = planePoint(286, 168, 96, OX, OY);
  const [carX, carY] = planePoint(252, 246, 34, OX, OY);

  return (
    <g className="ep-scene-inspection">
      <IsoPlate x={10} y={30} w={160} d={126} depth={12} tone="concrete" ox={OX} oy={OY} />
      <IsoPlate x={168} y={150} w={160} d={120} depth={12} tone="dark" ox={OX} oy={OY} />

      {/* 二层切角建筑 */}
      <g className="inspection-building">
        {[
          [40, 44],
          [120, 44],
          [40, 120],
          [120, 120],
        ].map(([x, y], index) => (
          <IsoBox key={index} x={x} y={y} w={10} d={10} h={132} tone="concrete" ox={OX} oy={OY} />
        ))}
        <IsoBox x={34} y={38} w={110} d={100} h={7} z={62} tone="concrete" ox={OX} oy={OY} />
        <IsoBox x={34} y={38} w={110} d={100} h={7} z={128} tone="steel" ox={OX} oy={OY} className="roof-slab" />
        <IsoBox x={74} y={80} w={40} d={12} h={8} z={69} tone="steel" ox={OX} oy={OY} className="reinforce-beam" />
        <path className="reinforce-line scene-anim" d={verticalGuide(96, 106, 70, 126, OX, OY)} />
        {[0, 1, 2, 3].map((index) => (
          <IsoBox key={index} x={52 + index * 10} y={96} w={8} d={16} h={8} z={index * 15} tone="steel" ox={OX} oy={OY} />
        ))}
      </g>

      {/* 梁式检测台 */}
      <g className="inspection-bench">
        <IsoBox x={182} y={186} w={16} d={16} h={34} tone="concrete" ox={OX} oy={OY} />
        <IsoBox x={272} y={186} w={16} d={16} h={34} tone="concrete" ox={OX} oy={OY} />
        <IsoBox x={182} y={190} w={106} d={12} h={8} z={34} tone="steel" ox={OX} oy={OY} className="test-beam" />
        <g className="probe-slide scene-anim">
          <IsoBox x={232} y={188} w={22} d={18} h={14} z={42} tone="accent" ox={OX} oy={OY} />
          <path className="probe-wave scene-anim" d={`M${probeX - 12} ${probeY + 22}Q${probeX} ${probeY + 34} ${probeX + 12} ${probeY + 22}`} />
        </g>
        <IsoBox x={236} y={238} w={48} d={28} h={26} tone="glass" ox={OX} oy={OY} className="instrument-cart" />
        <path className="screen-line screen-a scene-anim" d={`M${carX - 14} ${carY + 4}h20`} />
        <path className="screen-line screen-b scene-anim" d={`M${carX - 14} ${carY + 10}h14`} />
      </g>

      {/* 取芯试块 */}
      <g className="core-samples">
        <IsoBox x={214} y={270} w={10} d={10} h={12} tone="concrete" ox={OX} oy={OY} />
        <IsoBox x={228} y={270} w={10} d={10} h={12} tone="concrete" ox={OX} oy={OY} />
        <IsoBox x={242} y={270} w={10} d={10} h={12} tone="concrete" ox={OX} oy={OY} />
      </g>

      {/* 验收印章 */}
      <g className="acceptance-seal">
        <circle className="seal-ring" cx={sealX} cy={sealY} r={22} />
        <path className="seal-check scene-anim" d={`M${sealX - 9} ${sealY}l7 8 13-15`} />
      </g>

      <SceneRoute
        d="M236 392C280 380 320 358 366 336"
        tokens={[
          { duration: 15, delay: 0, r: 3 },
          { duration: 19, delay: -7, r: 2.2 },
        ]}
      />
      <SceneRoute ghost d="M120 428C240 470 420 462 570 396S740 300 808 330" tokens={[]} />

      <SceneLabel x={548} y={196} width={92} text="超声波探伤" tone="accent" leader="M594 220L582 246" />
      <SceneLabel x={84} y={470} width={92} text="加固验收" tone="dark" leader="M130 470L120 444" />

      <SceneShards points={[[150, 120], [680, 190], [752, 356], [92, 330]]} />
    </g>
  );
}
