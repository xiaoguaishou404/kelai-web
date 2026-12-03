/** 知识图谱节点 */
export interface KgGraphNode {
  id: string;
  name: string;
  /** 节点类型标识，对应 NodeTypeMeta.key */
  nodeType: string;
  color?: string;
  val?: number;
  /** 承载业务附加数据，供提示文案与双击事件使用 */
  payload?: Record<string, unknown>;
}

/** 知识图谱链接 */
export interface KgGraphLink {
  source: string | KgGraphNode;
  target: string | KgGraphNode;
  value?: string;
}

/** 知识图谱数据 */
export interface KgGraphData {
  nodes: KgGraphNode[];
  links: KgGraphLink[];
}

/** 节点类型配置：决定图例、颜色、大小、层级、几何形状 */
export interface NodeTypeMeta {
  /** 节点类型标识，对应 KgGraphNode.nodeType */
  key: string;
  /** 图例中文名 */
  label: string;
  /** 默认颜色（节点自身 color 优先） */
  color: string;
  /** 默认大小（节点自身 val 优先） */
  val: number;
  /** 层级，数值越小层级越高 */
  rank: number;
  /** 几何形状，缺省按 rank 轮转：0 号层级多面体，2 号层级正八面体，其余球体 */
  shape?: "icosahedron" | "sphere" | "octahedron";
}
