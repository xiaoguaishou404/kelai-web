import { IsoBox, IsoPlate, SceneCone, SceneLabel, SceneRing, SceneRoute, SceneShards } from "../scene-primitives";
import { planePoint, SCENE_ORIGIN_X as OX, SCENE_ORIGIN_Y as OY } from "../scene-geometry";

const PILES = [
  { x: 22, y: 196 },
  { x: 24, y: 224 },
  { x: 20, y: 252 },
  { x: 96, y: 150 },
];

export function SitePlanScene() {
  const [cabX, cabY] = planePoint(276, 130, 190, OX, OY);
  const [digX, digY] = planePoint(168, 262, 18, OX, OY);

  return (
    <g className="ep-scene-site">
      <IsoPlate x={0} y={0} w={340} d={340} depth={16} tone="dark" ox={OX} oy={OY} />

      {/* 后侧办公平台与集装箱 */}
      <IsoPlate x={196} y={26} w={128} d={86} depth={9} tone="concrete" grid={false} ox={OX} oy={OY} />
      <g className="site-cabins">
        <IsoBox x={204} y={34} w={48} d={30} h={26} z={9} tone="glass" ox={OX} oy={OY} />
        <IsoBox x={256} y={34} w={48} d={30} h={26} z={9} tone="glass" ox={OX} oy={OY} />
        <IsoBox x={226} y={68} w={48} d={28} h={24} z={9} tone="glass" ox={OX} oy={OY} />
      </g>

      {/* 加工棚 */}
      <g className="rebar-shed">
        {[
          [34, 42],
          [104, 42],
          [34, 96],
          [104, 96],
        ].map(([x, y], index) => (
          <IsoBox key={index} x={x} y={y} w={7} d={7} h={46} tone="steel" ox={OX} oy={OY} />
        ))}
        <IsoBox x={30} y={38} w={88} d={66} h={5} z={46} tone="steel" ox={OX} oy={OY} className="shed-roof" />
        <IsoBox x={44} y={58} w={34} d={20} h={10} z={0} tone="dark" ox={OX} oy={OY} />
      </g>

      {/* 材料堆场 */}
      <g className="site-piles">
        {PILES.map((pile, index) => (
          <g key={index}>
            <IsoBox x={pile.x} y={pile.y} w={66} d={11} h={8} tone="steel" ox={OX} oy={OY} />
            <IsoBox x={pile.x + 2} y={pile.y + 13} w={66} d={11} h={8} tone="steel" ox={OX} oy={OY} />
          </g>
        ))}
      </g>

      {/* 塔吊 */}
      <g className="site-crane">
        <IsoBox x={284} y={116} w={16} d={16} h={186} tone="steel" ox={OX} oy={OY} />
        <IsoBox x={280} y={112} w={24} d={24} h={8} tone="dark" ox={OX} oy={OY} />
        <g className="site-crane-arm scene-anim">
          <IsoBox x={92} y={120} w={204} d={7} h={7} z={178} tone="steel" ox={OX} oy={OY} />
          <IsoBox x={284} y={120} w={48} d={7} h={7} z={178} tone="steel" ox={OX} oy={OY} />
          <path className="hook-line" d={`M${cabX} ${cabY + 26}L${cabX} ${cabY + 88}`} />
          <IsoBox x={184} y={130} w={22} d={9} h={7} z={122} tone="accent" ox={OX} oy={OY} />
        </g>
      </g>

      {/* 挖机 */}
      <g className="site-digger">
        <IsoBox x={150} y={252} w={40} d={18} h={6} tone="dark" ox={OX} oy={OY} />
        <IsoBox x={154} y={246} w={26} d={20} h={14} z={6} tone="accent" ox={OX} oy={OY} />
        <path className="digger-arm" d={`M${digX + 8} ${digY + 18}L${digX + 34} ${digY - 2}L${digX + 52} ${digY + 16}`} />
        <path className="digger-arm" d={`M${digX + 52} ${digY + 16}l8 16`} />
      </g>

      {/* 场界与道路 */}
      <SceneRoute
        ghost
        d="M120 452C240 486 420 482 566 434C690 392 742 330 686 288C610 236 400 240 268 286C176 318 92 396 120 452Z"
        tokens={[
          { duration: 22, delay: 0, r: 3 },
          { duration: 26, delay: -9, r: 2.4 },
          { duration: 30, delay: -18, r: 2 },
        ]}
      />
      <SceneRoute d="M190 430C300 448 430 440 512 396" tokens={[]} />

      <SceneRing cx={636} cy={300} r={54} dashed />
      <SceneCone x={64} y={330} />
      <SceneCone x={78} y={306} />

      <SceneLabel x={548} y={104} width={116} text="智慧工地 · 总平面" tone="dark" leader="M606 128L620 160" />
      <SceneLabel x={250} y={470} width={92} text="01 测量放线" tone="accent" leader="M296 470L300 444" />

      <SceneShards points={[[140, 150], [700, 170], [774, 388], [96, 400]]} />
    </g>
  );
}
