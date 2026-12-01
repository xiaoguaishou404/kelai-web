import { IsoBox, IsoPlate, SceneLabel, SceneRing, SceneRoute, SceneShards } from "../scene-primitives";
import { planePoint, SCENE_ORIGIN_X as OX, SCENE_ORIGIN_Y as OY } from "../scene-geometry";

const TREES: Array<[number, number]> = [
  [104, 286],
  [212, 300],
  [296, 268],
];

export function UrbanRenewalScene() {
  const [treeA, treeB] = planePoint(TREES[0][0], TREES[0][1], 30, OX, OY);

  return (
    <g className="ep-scene-urban">
      <IsoPlate x={0} y={0} w={340} d={340} depth={16} tone="dark" ox={OX} oy={OY} />
      <IsoPlate x={40} y={196} w={260} d={54} depth={4} tone="dark" grid={false} ox={OX} oy={OY} className="street-road" />

      {/* 改造楼：脚手架挂在建筑前立面外侧 */}
      <g className="renewal-scaffold">
        <IsoBox x={26} y={48} w={78} d={54} h={106} tone="concrete" ox={OX} oy={OY} />
        {[26, 62, 98].map((x, index) => (
          <IsoBox
            key={`v-${index}`}
            x={x}
            y={104}
            w={6}
            d={6}
            h={118}
            tone="steel"
            ox={OX}
            oy={OY}
            className="scaffold-bar"
          />
        ))}
        {[0, 1, 2, 3].map((index) => (
          <IsoBox
            key={`h-${index}`}
            x={26}
            y={104}
            w={78}
            d={5}
            h={5}
            z={18 + index * 28}
            tone="steel"
            ox={OX}
            oy={OY}
            className="scaffold-bar"
          />
        ))}
        <path
          className="scaffold-net scene-anim"
          d={`M${planePoint(26, 101, 118, OX, OY)[0]} ${planePoint(26, 101, 118, OX, OY)[1]}L${planePoint(104, 101, 118, OX, OY)[0]} ${planePoint(104, 101, 118, OX, OY)[1]}L${planePoint(104, 101, 6, OX, OY)[0]} ${planePoint(104, 101, 6, OX, OY)[1]}L${planePoint(26, 101, 6, OX, OY)[0]} ${planePoint(26, 101, 6, OX, OY)[1]}Z`}
        />
      </g>

      {/* 更新楼 + 玻璃加建 */}
      <g className="renewal-tower">
        <IsoBox x={122} y={44} w={86} d={58} h={96} tone="concrete" ox={OX} oy={OY} />
        <IsoBox x={208} y={52} w={38} d={44} h={64} tone="glass" ox={OX} oy={OY} className="glass-ext" />
        {[0, 1, 2, 3].map((index) => (
          <IsoBox
            key={index}
            x={130}
            y={101}
            w={64}
            d={2}
            h={4}
            z={18 + index * 22}
            tone="glass"
            ox={OX}
            oy={OY}
            className={`window-band window-${index} scene-anim`}
          />
        ))}
      </g>

      {/* 公共书房 */}
      <g className="renewal-library">
        <IsoBox x={246} y={86} w={62} d={46} h={48} tone="steel" ox={OX} oy={OY} />
        <IsoBox x={242} y={82} w={70} d={54} h={5} z={48} tone="dark" ox={OX} oy={OY} className="library-roof" />
        <IsoBox x={252} y={130} w={44} d={2} h={22} z={10} tone="glass" ox={OX} oy={OY} className="library-glass" />
        <IsoBox x={262} y={132} w={36} d={10} h={4} tone="concrete" ox={OX} oy={OY} />
        <IsoBox x={258} y={142} w={44} d={10} h={3} tone="concrete" ox={OX} oy={OY} />
      </g>

      {/* 树与路灯 */}
      {TREES.map(([x, y], index) => (
        <Tree key={index} x={x} y={y} className={`tree-${index}`} />
      ))}
      <Lamp x={170} y={206} />
      <Lamp x={300} y={188} />

      {/* 人行与岗位路径 */}
      <SceneRoute
        d="M150 410C240 392 330 366 420 348S540 330 612 314"
        tokens={[
          { duration: 19, delay: 0, r: 3 },
          { duration: 24, delay: -8, r: 2.4 },
          { duration: 28, delay: -16, r: 2 },
        ]}
      />
      <SceneRoute ghost d="M96 432C220 468 400 462 560 398S736 302 806 330" tokens={[]} />

      <SceneRing cx={treeA} cy={treeB + 26} r={38} dashed />
      <SceneLabel x={556} y={146} width={124} text="百姓书房 · 城市更新" tone="dark" leader="M618 170L600 196" />
      <SceneLabel x={382} y={462} width={78} text="岗位通道" tone="accent" leader="M421 462L430 436" />

      <SceneShards points={[[150, 118], [700, 160], [760, 352], [96, 330]]} />
    </g>
  );
}

function Tree({ x, y, className }: { x: number; y: number; className?: string }) {
  const [cx, cy] = planePoint(x, y, 0, OX, OY);
  const [topX, topY] = planePoint(x, y, 34, OX, OY);
  return (
    <g className={`street-tree ${className ?? ""} scene-anim`}>
      <path className="tree-trunk" d={`M${cx} ${cy}L${topX} ${topY}`} />
      <ellipse className="tree-crown" cx={topX} cy={topY - 6} rx={13} ry={10} />
      <ellipse className="tree-crown" cx={topX - 7} cy={topY + 1} rx={8} ry={6} />
      <ellipse className="tree-crown" cx={topX + 7} cy={topY + 1} rx={8} ry={6} />
    </g>
  );
}

function Lamp({ x, y }: { x: number; y: number }) {
  const [cx, cy] = planePoint(x, y, 0, OX, OY);
  const [topX, topY] = planePoint(x, y, 32, OX, OY);
  return (
    <g className="street-lamp">
      <path className="lamp-pole" d={`M${cx} ${cy}L${topX} ${topY}`} />
      <circle className="lamp-head" cx={topX} cy={topY - 2} r={3} />
    </g>
  );
}
