import { IsoBox, IsoPlate, SceneLabel, SceneRoute, SceneShards } from "../scene-primitives";
import { planePoint, SCENE_ORIGIN_X as OX, SCENE_ORIGIN_Y as OY } from "../scene-geometry";

const BAYS = [50, 120, 190, 260];

export function FactoryLineScene() {
  const [robotX, robotY] = planePoint(158, 118, 88, OX, OY);
  const [screenX, screenY] = planePoint(262, 214, 60, OX, OY);

  return (
    <g className="ep-scene-factory">
      <IsoPlate x={0} y={0} w={340} d={340} depth={16} tone="dark" ox={OX} oy={OY} />

      {/* 厂房骨架 */}
      <g className="factory-hall">
        {BAYS.map((x) => (
          <g key={x}>
            <IsoBox x={x} y={54} w={9} d={9} h={104} tone="steel" ox={OX} oy={OY} />
            <IsoBox x={x} y={188} w={9} d={9} h={104} tone="steel" ox={OX} oy={OY} />
            <IsoBox x={x} y={54} w={9} d={143} h={8} z={96} tone="steel" ox={OX} oy={OY} />
          </g>
        ))}
        <IsoBox x={44} y={50} w={232} d={150} h={7} z={100} tone="steel" ox={OX} oy={OY} className="hall-roof" />
        <IsoBox x={70} y={50} w={70} d={14} h={3} z={107} tone="glass" ox={OX} oy={OY} className="skylight scene-anim" />
        <IsoBox x={180} y={50} w={70} d={14} h={3} z={107} tone="glass" ox={OX} oy={OY} className="skylight skylight-b scene-anim" />
      </g>

      {/* 灵犀魔方产线 */}
      <g className="production-line">
        <IsoBox x={52} y={104} w={210} d={7} h={5} z={18} tone="dark" ox={OX} oy={OY} />
        <IsoBox x={52} y={140} w={210} d={7} h={5} z={18} tone="dark" ox={OX} oy={OY} />
        <IsoBox x={152} y={98} w={9} d={52} h={9} z={72} tone="steel" ox={OX} oy={OY} className="gantry" />
        <g className="robot-slide scene-anim">
          <IsoBox x={140} y={112} w={28} d={26} h={20} z={52} tone="accent" ox={OX} oy={OY} />
          <path
            className="robot-torch"
            d={`M${robotX} ${robotY + 24}L${robotX} ${robotY + 44}`}
          />
        </g>
        <circle className="weld-spark scene-anim" cx={robotX} cy={robotY + 46} r={4} />
        <circle className="weld-core" cx={robotX} cy={robotY + 46} r={1.8} />
      </g>

      {/* 输送构件 */}
      <g className="conveyor">
        {[0, 1, 2, 3, 4].map((index) => (
          <IsoBox
            key={index}
            x={40 + index * 48}
            y={208}
            w={44}
            d={9}
            h={9}
            tone="steel"
            ox={OX}
            oy={OY}
            className={`conveyor-beam conveyor-${index} scene-anim`}
          />
        ))}
      </g>

      {/* 成品堆 */}
      <g className="finished-yard">
        <IsoBox x={250} y={252} w={70} d={12} h={9} tone="steel" ox={OX} oy={OY} />
        <IsoBox x={252} y={268} w={70} d={12} h={9} tone="steel" ox={OX} oy={OY} />
        <IsoBox x={248} y={284} w={70} d={12} h={9} tone="steel" ox={OX} oy={OY} />
      </g>

      {/* 产线控制舱 */}
      <g className="control-cabin">
        <IsoBox x={238} y={200} w={56} d={34} h={40} tone="glass" ox={OX} oy={OY} />
        <path
          className="screen-band"
          d={`M${screenX - 18} ${screenY}L${screenX + 16} ${screenY - 17}`}
        />
      </g>

      <SceneRoute
        d="M214 402C280 380 330 352 398 326S470 300 512 296"
        tokens={[
          { duration: 16, delay: 0, r: 3 },
          { duration: 20, delay: -6, r: 2.4 },
          { duration: 24, delay: -12, r: 2 },
        ]}
      />
      <SceneRoute ghost d="M70 434C190 476 360 470 540 404S740 300 812 332" tokens={[]} />

      <SceneLabel x={566} y={126} width={94} text="灵犀魔方产线" tone="accent" leader="M612 150L592 176" />
      <SceneLabel x={548} y={400} width={108} text="GS-Building 构件" tone="dark" leader="M602 400L588 372" />

      <SceneShards points={[[150, 118], [700, 190], [764, 316], [92, 286]]} />
    </g>
  );
}
