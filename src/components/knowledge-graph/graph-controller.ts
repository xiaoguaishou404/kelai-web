import ForceGraph3D, { type ForceGraph3DInstance } from "3d-force-graph";
import { forceCollide } from "d3-force-3d";
import {
  AmbientLight,
  DirectionalLight,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshLambertMaterial,
  OctahedronGeometry,
  SphereGeometry,
  type Material,
  type Object3D,
} from "three";
import SpriteText from "three-spritetext";
import type { KgGraphData, KgGraphLink, KgGraphNode, NodeTypeMeta } from "./types";

/** 节点半径换算比例（val -> 3D 渲染/碰撞半径） */
const NODE_RADIUS_SCALE = 2.2;
/** 顶层节点基础半径放大倍数 */
const ROOT_NODE_RADIUS_MULTIPLIER = 1.2;
/** 自定义节点材质不透明度（不受 nodeOpacity 影响） */
const NODE_OPACITY = 0.92;
/** 焦点节点（悬浮/选中）放大倍数 */
const FOCUS_NODE_SCALE = 1.3;

const BACKGROUND_COLOR = "#f6f8fc";
const CHARGE_STRENGTH = -240;
const LINK_DISTANCE = 125;
const WARMUP_TICKS = 80;
const COOLDOWN_TIME = 8000;
const FIT_PADDING = 24;

const FALLBACK_META: NodeTypeMeta = {
  key: "UNKNOWN",
  label: "未知",
  color: "#8c8c8c",
  val: 18,
  rank: 99,
  shape: "sphere",
};

const HOVER_NODE_COLOR = "#ff4d4f";
const HOVER_NEIGHBOR_COLOR = "#ff9f43";
const DIM_OPACITY = 0.22;
const NORMAL_OPACITY = 0.92;
const NORMAL_LINK_WIDTH = 1.2;
const HIGHLIGHT_LINK_WIDTH = 4;
const HIGHLIGHT_LINK_PARTICLES = 6;
const NORMAL_LINK_OPACITY = 0.2;
const HIGHLIGHT_LINK_OPACITY = 0.8;
const DEFAULT_LINK_COLOR = "#b8c2d3";

const ARROW_LENGTH = 5;
const CLICK_DELAY = 250;
const ORBIT_ANGULAR_SPEED = 0.00015;

interface GraphCallbacks {
  onNodeClick?: (node: KgGraphNode) => void;
  onNodeDoubleClick?: (node: KgGraphNode) => void;
  nodeTooltip?: (node: KgGraphNode) => string | undefined;
  /** 自动环绕状态变化时同步给 React 覆盖层 */
  onAutoOrbitChange?: (enabled: boolean) => void;
}

interface AdjacencyEntry {
  neighbors: Set<string>;
  linkKeys: Set<string>;
}

interface ControlsLike {
  target?: { x: number; y: number; z: number };
  minDistance?: number;
  maxDistance?: number;
  addEventListener?: (type: string, handler: () => void) => void;
  removeEventListener?: (type: string, handler: () => void) => void;
}

type GraphInstance = ForceGraph3DInstance<KgGraphNode, KgGraphLink>;

/**
 * 3D 力导向图谱的命令式控制器。
 * 负责图实例生命周期、节点/连线样式、一跳高亮、相机控制与交互事件，
 * React 组件只承担覆盖层 UI 与生命周期绑定。
 */
export class KnowledgeGraphController {
  private metaByKey = new Map<string, NodeTypeMeta>();
  private instance: GraphInstance | null = null;
  private initialized = false;
  private data: KgGraphData = { nodes: [], links: [] };
  private isVisible: (node: KgGraphNode) => boolean = () => true;
  private callbacks: GraphCallbacks = {};

  private nodeMeshes = new Map<string, Mesh>();
  private nodeObjects = new Map<string, Object3D>();
  private linkMaterials = new WeakMap<KgGraphLink, MeshLambertMaterial>();

  private adjacency = new Map<string, AdjacencyEntry>();
  private nodesById = new Map<string, KgGraphNode>();
  private highlightNodeIds = new Set<string>();
  private highlightLinkKeys = new Set<string>();
  private hoverNodeId: string | null = null;
  private activeClickNodeId: string | null = null;

  private clickTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingNodeId: string | null = null;

  private fitRequestId = 0;
  private userInteracted = false;

  private controlsRef: ControlsLike | null = null;
  private autoOrbitEnabled = false;
  private orbitRAF: number | null = null;

  constructor(nodeTypes: NodeTypeMeta[]) {
    nodeTypes.forEach((meta) => this.metaByKey.set(meta.key, meta));
  }

  setCallbacks(callbacks: GraphCallbacks) {
    this.callbacks = callbacks;
  }

  setVisibility(isVisible: (node: KgGraphNode) => boolean) {
    this.isVisible = isVisible;
  }

  checkInitialized() {
    return this.initialized && this.instance !== null;
  }

  /** 初始化图实例（容器必须已有尺寸） */
  init(container: HTMLElement) {
    if (!container.clientWidth || !container.clientHeight) return false;

    // destroy 会重置环绕状态，初始化前先保留用户当前的开关
    const resumeOrbit = this.autoOrbitEnabled;
    this.destroy();
    this.autoOrbitEnabled = resumeOrbit;

    const instance = new ForceGraph3D(container, {
      controlType: "trackball",
    }) as unknown as GraphInstance;

    instance
      .backgroundColor(BACKGROUND_COLOR)
      .showNavInfo(false)
      .width(container.clientWidth)
      .height(container.clientHeight)
      .nodeOpacity(NODE_OPACITY)
      .linkOpacity(NORMAL_LINK_OPACITY)
      .nodeResolution(8)
      .linkResolution(6);

    const charge = instance.d3Force("charge") as { strength?: (value: number) => void } | undefined;
    charge?.strength?.(CHARGE_STRENGTH);
    const link = instance.d3Force("link") as { distance?: (value: number) => void } | undefined;
    link?.distance?.(LINK_DISTANCE);
    instance.d3Force(
      "collide",
      forceCollide((node: KgGraphNode) => this.getNodeRadius(node) * 1.15) as never,
    );

    instance.warmupTicks(WARMUP_TICKS).cooldownTime(COOLDOWN_TIME);

    instance.lights([new AmbientLight(0xffffff, 1.35), new DirectionalLight(0xffffff, 0.7)]);

    instance.onEngineStop(() => {
      // 引擎冷却结束前若用户没有交互，按最终布局再适配一次，避免初始适配与布局收敛之间的时间差导致节点出界
      if (!this.userInteracted) {
        instance.zoomToFit(400, FIT_PADDING, this.isVisible);
      }
    });

    this.instance = instance;
    this.initialized = true;

    this.applyNodeStyles();
    this.applyLinkStyles();
    this.applyInteractionHandlers();
    this.setupCamera();
    // 初始化前若已开启自动环绕，实例就绪后立即恢复
    if (this.autoOrbitEnabled) this.startOrbitAnimation();
    return true;
  }

  /** 更新图数据；resetView 仅在切换数据源时为 true */
  setData(data: KgGraphData, resetView = false) {
    if (!this.instance) return;

    this.data = data;
    if (resetView) {
      this.userInteracted = false;
    }

    this.disposeNodeObjects();
    this.linkMaterials = new WeakMap();

    const clonedData = {
      nodes: data.nodes.map((node) => ({ ...node })),
      links: data.links.map((link) => ({
        source: typeof link.source === "string" ? link.source : link.source.id,
        target: typeof link.target === "string" ? link.target : link.target.id,
        value: link.value,
      })),
    };

    this.instance.graphData(clonedData);

    if (resetView) {
      const instance = this.instance;
      const requestId = ++this.fitRequestId;
      const attemptFit = (retriesLeft: number) => {
        if (this.instance !== instance || requestId !== this.fitRequestId) return;
        if (instance.getGraphBbox(this.isVisible)) {
          instance.zoomToFit(0, FIT_PADDING, this.isVisible);
          return;
        }
        if (retriesLeft <= 0) return;
        requestAnimationFrame(() => attemptFit(retriesLeft - 1));
      };
      requestAnimationFrame(() => attemptFit(20));
    }
  }

  /** 数据变化时重建邻接表 */
  buildAdjacency(data: KgGraphData) {
    this.resetHighlightState();
    this.adjacency = new Map();
    this.nodesById = new Map();

    data.nodes.forEach((node) => {
      this.nodesById.set(node.id, node);
      this.adjacency.set(node.id, { neighbors: new Set(), linkKeys: new Set() });
    });

    data.links.forEach((link) => {
      const sourceId = this.resolveId(link.source);
      const targetId = this.resolveId(link.target);
      const key = this.linkKey(link);
      const sourceEntry = this.adjacency.get(sourceId);
      const targetEntry = this.adjacency.get(targetId);
      if (sourceEntry) {
        sourceEntry.neighbors.add(targetId);
        sourceEntry.linkKeys.add(key);
      }
      if (targetEntry) {
        targetEntry.neighbors.add(sourceId);
        targetEntry.linkKeys.add(key);
      }
    });
  }

  /** 应用图例筛选后的可见性 */
  updateVisibility() {
    const instance = this.instance;
    if (!instance) return;

    instance
      .nodeVisibility((node) => this.isVisible(node))
      .linkVisibility((link) => this.isLinkVisible(link));

    this.data.nodes.forEach((node) => this.setNodeVisibility(node.id, this.isVisible(node)));
  }

  destroy() {
    this.fitRequestId += 1;
    this.clearClickTimer();
    this.stopOrbitAnimation();
    this.teardownCamera();

    if (this.instance) {
      this.instance.pauseAnimation();
      this.disposeNodeObjects();
      this.instance._destructor();
      this.instance = null;
    }

    this.initialized = false;
    this.userInteracted = false;
    this.resetHighlightState();
    this.adjacency = new Map();
    this.nodesById = new Map();
  }

  syncSize(container: HTMLElement) {
    if (!this.instance) return;
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height) return;
    this.instance.width(width).height(height);
  }

  // ---------------------------------------------------------------------------
  // 样式
  // ---------------------------------------------------------------------------

  private getMeta(nodeType: string) {
    return this.metaByKey.get(nodeType) ?? FALLBACK_META;
  }

  private getNodeColor(node: KgGraphNode) {
    return node.color ?? this.getMeta(node.nodeType).color;
  }

  private getNodeVal(node: KgGraphNode) {
    return node.val ?? this.getMeta(node.nodeType).val;
  }

  private getNodeRank(node: Pick<KgGraphNode, "nodeType">) {
    return this.getMeta(node.nodeType).rank;
  }

  private getNodeShape(node: Pick<KgGraphNode, "nodeType">): NonNullable<NodeTypeMeta["shape"]> {
    const meta = this.getMeta(node.nodeType);
    if (meta.shape) return meta.shape;
    if (meta.rank === 0) return "icosahedron";
    if (meta.rank === 2) return "octahedron";
    return "sphere";
  }

  private getNodeRadius(node: KgGraphNode) {
    const base = Math.cbrt(this.getNodeVal(node)) * NODE_RADIUS_SCALE;
    return this.getNodeRank(node) === 0 ? base * ROOT_NODE_RADIUS_MULTIPLIER : base;
  }

  private createNodeObject(node: KgGraphNode): Object3D {
    const cached = this.nodeObjects.get(node.id);
    if (cached) return cached;

    const group = new Group();
    const radius = this.getNodeRadius(node);
    const geometry = this.buildGeometry(node, radius);
    const material = new MeshLambertMaterial({
      color: this.getNodeColor(node),
      transparent: true,
      opacity: NODE_OPACITY,
    });
    const mesh = new Mesh(geometry, material);
    mesh.userData.nodeId = node.id;
    mesh.userData.baseColor = this.getNodeColor(node);
    mesh.userData.radius = radius;
    group.add(mesh);
    this.nodeMeshes.set(node.id, mesh);

    const fullText = node.name?.trim() ? node.name.trim() : "--";
    const shortText = this.getNodeRank(node) === 0 ? fullText : truncate(fullText, 8);
    const label = new SpriteText(shortText || "--");
    label.color = this.getNodeColor(node);
    const textHeight = radius * 0.9;
    label.textHeight = textHeight;
    // 中文字体度量可能略微超出紧贴的字号框，补一点垂直内边距避免顶部裁切
    label.padding = [0, textHeight * 0.15];
    (label.material as { depthWrite?: boolean }).depthWrite = false;
    label.userData.fullText = fullText;
    label.userData.shortText = shortText || "--";
    label.userData.baseTextHeight = textHeight;
    label.userData.expanded = false;
    // 标签不参与拾取，保证 hover/click 由节点几何体驱动
    label.raycast = () => {};
    const scaleY = label.scale.y;
    const clearance = radius + scaleY * 0.3;
    label.center.set(0.5, -clearance / scaleY);
    group.add(label);

    this.nodeObjects.set(node.id, group);
    return group;
  }

  private buildGeometry(node: KgGraphNode, radius: number) {
    // three 的几何体按需引用，避免在文件顶部堆叠未使用导入
    const shape = this.getNodeShape(node);
    if (shape === "icosahedron") return new IcosahedronGeometry(radius, 1);
    if (shape === "octahedron") return new OctahedronGeometry(radius, 0);
    return new SphereGeometry(radius, 16, 12);
  }

  private applyNodeStyles() {
    if (!this.instance) return;
    this.instance
      .nodeVal((node) => this.getNodeVal(node))
      .nodeColor((node) => this.getNodeColor(node))
      .nodeLabel((node) => this.getNodeTooltip(node))
      .nodeThreeObject((node) => this.createNodeObject(node))
      .nodeThreeObjectExtend(false)
      .nodeVisibility(true);
  }

  private getLinkColor(link: KgGraphLink) {
    const source = typeof link.source === "object" ? link.source : null;
    if (source) return this.getNodeColor(source);
    if (typeof link.source === "string") {
      const sourceMesh = this.nodeMeshes.get(link.source);
      const color = sourceMesh?.userData.baseColor;
      if (typeof color === "string" && color) return color;
    }
    return DEFAULT_LINK_COLOR;
  }

  private getLinkMaterial(link: KgGraphLink) {
    let material = this.linkMaterials.get(link);
    if (!material) {
      material = new MeshLambertMaterial({ transparent: true });
      this.linkMaterials.set(link, material);
    }
    material.color.set(this.getLinkColor(link));
    material.opacity = this.getLinkOpacity(link);
    material.needsUpdate = true;
    return material;
  }

  private applyLinkStyles() {
    if (!this.instance) return;
    this.instance
      .linkVisibility(true)
      .linkColor((link) => this.getLinkColor(link))
      .linkMaterial((link) => this.getLinkMaterial(link))
      .linkLabel((link) => link.value ?? "")
      .linkWidth((link) => this.getLinkWidth(link))
      .linkDirectionalArrowLength(ARROW_LENGTH)
      .linkDirectionalArrowColor((link) => this.getLinkColor(link))
      .linkDirectionalArrowRelPos(1)
      .linkDirectionalParticles((link) => this.getLinkParticleCount(link))
      .linkDirectionalParticleWidth(2.2)
      .linkDirectionalParticleSpeed(0.004)
      .linkDirectionalParticleColor(() => "#8c8c8c")
      .linkDirectionalParticleResolution(4);
  }

  private getNodeTooltip(node: KgGraphNode) {
    const custom = this.callbacks.nodeTooltip?.(node);
    if (custom) return custom;
    return `${this.getMeta(node.nodeType).label}：${node.name || "--"}`;
  }

  // ---------------------------------------------------------------------------
  // 高亮
  // ---------------------------------------------------------------------------

  private resolveId(ref: string | KgGraphNode) {
    return typeof ref === "string" ? ref : ref?.id;
  }

  private linkKey(link: KgGraphLink) {
    return `${this.resolveId(link.source)}__${this.resolveId(link.target)}`;
  }

  private resetHighlightState() {
    this.activeClickNodeId = null;
    this.hoverNodeId = null;
    this.highlightNodeIds.clear();
    this.highlightLinkKeys.clear();
  }

  private computeOneHopHighlight(nodeId: string | null) {
    this.highlightNodeIds.clear();
    this.highlightLinkKeys.clear();
    if (!nodeId || !this.nodesById.has(nodeId)) return;

    this.highlightNodeIds.add(nodeId);
    const entry = this.adjacency.get(nodeId);
    entry?.neighbors.forEach((id) => this.highlightNodeIds.add(id));
    entry?.linkKeys.forEach((key) => this.highlightLinkKeys.add(key));
  }

  private isHighlightActive() {
    return this.highlightNodeIds.size > 0;
  }

  private getLinkWidth(link: KgGraphLink) {
    return this.isHighlightActive() && this.highlightLinkKeys.has(this.linkKey(link))
      ? HIGHLIGHT_LINK_WIDTH
      : NORMAL_LINK_WIDTH;
  }

  private getLinkOpacity(link: KgGraphLink) {
    return this.isHighlightActive() && this.highlightLinkKeys.has(this.linkKey(link))
      ? HIGHLIGHT_LINK_OPACITY
      : NORMAL_LINK_OPACITY;
  }

  private getLinkParticleCount(link: KgGraphLink) {
    return this.isHighlightActive() && this.highlightLinkKeys.has(this.linkKey(link))
      ? HIGHLIGHT_LINK_PARTICLES
      : 0;
  }

  private refreshHighlight() {
    const instance = this.instance;
    if (!instance) return;

    const active = this.isHighlightActive();
    this.nodesById.forEach((node, id) => {
      const mesh = this.nodeMeshes.get(id);
      const material = mesh?.material as MeshLambertMaterial | Material[] | undefined;
      if (!mesh || !material || Array.isArray(material)) return;

      const baseColor = (mesh.userData.baseColor as string) || this.getNodeColor(node);
      if (!active) {
        material.color.set(baseColor);
        material.opacity = NORMAL_OPACITY;
        this.setLabelExpanded(id, false);
        this.setNodeScaled(id, false);
        return;
      }

      const isFocus = this.highlightNodeIds.has(id) && id === (this.hoverNodeId ?? this.activeClickNodeId);
      if (this.highlightNodeIds.has(id)) {
        material.color.set(isFocus ? HOVER_NODE_COLOR : HOVER_NEIGHBOR_COLOR);
        material.opacity = NORMAL_OPACITY;
      } else {
        material.color.set(baseColor);
        material.opacity = DIM_OPACITY;
      }
      this.setNodeScaled(id, isFocus);
      this.setLabelExpanded(id, isFocus);
    });

    const inst = instance as unknown as {
      linkWidth: (value?: unknown) => unknown;
      linkMaterial: (value?: unknown) => unknown;
      linkDirectionalParticles: (value?: unknown) => unknown;
    };
    inst.linkWidth(inst.linkWidth());
    inst.linkMaterial(inst.linkMaterial());
    inst.linkDirectionalParticles(inst.linkDirectionalParticles());
  }

  private applyHoverHighlight(node: KgGraphNode | null) {
    this.hoverNodeId = node?.id ?? null;
    this.computeOneHopHighlight(this.hoverNodeId ?? this.activeClickNodeId);
    this.refreshHighlight();
  }

  private applyLinkHoverHighlight(link: KgGraphLink | null) {
    this.hoverNodeId = null;
    if (link) {
      this.highlightNodeIds.clear();
      this.highlightLinkKeys.clear();
      this.highlightLinkKeys.add(this.linkKey(link));
      this.highlightNodeIds.add(this.resolveId(link.source));
      this.highlightNodeIds.add(this.resolveId(link.target));
    } else {
      this.computeOneHopHighlight(this.activeClickNodeId);
    }
    this.refreshHighlight();
  }

  private applyPathHighlight(nodeId: string | null) {
    this.activeClickNodeId = nodeId;
    this.hoverNodeId = null;
    this.computeOneHopHighlight(nodeId);
    this.refreshHighlight();
  }

  private clearHighlight() {
    this.resetHighlightState();
    this.refreshHighlight();
  }

  // ---------------------------------------------------------------------------
  // 节点标签与缩放
  // ---------------------------------------------------------------------------

  private resolveNode(ref: string | KgGraphNode): KgGraphNode | undefined {
    return typeof ref === "string" ? this.nodesById.get(ref) : ref;
  }

  private isLinkVisible(link: KgGraphLink) {
    const source = this.resolveNode(link.source);
    const target = this.resolveNode(link.target);
    return Boolean(source && target && this.isVisible(source) && this.isVisible(target));
  }

  private setNodeVisibility(nodeId: string, visible: boolean) {
    const group = this.nodeMeshes.get(nodeId)?.parent;
    if (group) group.visible = visible;
  }

  private setNodeScaled(nodeId: string, scaled: boolean) {
    const mesh = this.nodeMeshes.get(nodeId);
    if (!mesh) return;
    const target = scaled ? FOCUS_NODE_SCALE : 1;
    if (Math.abs(mesh.scale.x - target) < 1e-3) return;
    mesh.scale.set(target, target, target);
  }

  private setLabelExpanded(nodeId: string, expanded: boolean) {
    const mesh = this.nodeMeshes.get(nodeId);
    const group = mesh?.parent;
    if (!mesh || !group) return;

    const labels: SpriteText[] = [];
    group.traverse((obj) => {
      if (obj instanceof SpriteText) labels.push(obj);
    });
    const label = labels[0];
    if (!label) return;

    const userData = label.userData as {
      fullText?: string;
      shortText?: string;
      baseTextHeight?: number;
      expanded?: boolean;
    };
    const fullText = userData.fullText?.trim() ? userData.fullText : label.text || "--";
    const shortText = userData.shortText?.trim() ? userData.shortText : label.text || "--";
    const baseTextHeight =
      typeof userData.baseTextHeight === "number" && userData.baseTextHeight > 0
        ? userData.baseTextHeight
        : (label.textHeight as number);

    if (userData.expanded !== expanded) {
      const nextTextHeight = expanded ? baseTextHeight * 1.3 : baseTextHeight;
      label.text = expanded ? fullText : shortText;
      label.textHeight = nextTextHeight;
      label.padding = [0, nextTextHeight * 0.15];
      userData.fullText = fullText;
      userData.shortText = shortText;
      userData.baseTextHeight = baseTextHeight;
      userData.expanded = expanded;
      label.userData = userData;
    }

    const baseRadius = (mesh.userData.radius as number) || 0;
    const effectiveRadius = baseRadius * (mesh.scale.x || 1);
    const scaleY = label.scale.y;
    const clearance = effectiveRadius + scaleY * 0.3;
    label.center.set(0.5, -clearance / scaleY);
  }

  private disposeNodeObjects() {
    this.nodeObjects.forEach((group) => {
      group.traverse((obj) => {
        const mesh = obj as Mesh;
        mesh.geometry?.dispose?.();
        const material = mesh.material as Material | Material[] | undefined;
        if (!material) return;
        const list = Array.isArray(material) ? material : [material];
        list.forEach((item) => {
          const map = (item as { map?: { dispose?: () => void } }).map;
          map?.dispose?.();
          item.dispose?.();
        });
      });
    });
    this.nodeObjects.clear();
    this.nodeMeshes.clear();
  }

  // ---------------------------------------------------------------------------
  // 交互
  // ---------------------------------------------------------------------------

  private clearClickTimer() {
    if (this.clickTimer !== null) clearTimeout(this.clickTimer);
    this.clickTimer = null;
    this.pendingNodeId = null;
  }

  private applyInteractionHandlers() {
    const instance = this.instance;
    if (!instance) return;

    instance.onNodeClick((node) => {
      if (!node) return;
      if (this.clickTimer !== null && this.pendingNodeId === node.id) {
        this.clearClickTimer();
        this.setAutoOrbitEnabled(false);
        this.callbacks.onNodeDoubleClick?.(node);
        return;
      }
      this.clearClickTimer();
      this.pendingNodeId = node.id;
      this.clickTimer = setTimeout(() => {
        this.clickTimer = null;
        this.pendingNodeId = null;
        this.userInteracted = true;
        this.focusNode(node.id);
        this.callbacks.onNodeClick?.(node);
      }, CLICK_DELAY);
    });

    instance.onNodeHover((node) => {
      this.applyHoverHighlight((node as KgGraphNode | null) ?? null);
    });

    instance.onLinkHover((link) => {
      this.applyLinkHoverHighlight((link as KgGraphLink | null) ?? null);
    });

    instance.onBackgroundClick(() => {
      this.clearClickTimer();
      this.clearHighlight();
      this.resetCameraTarget();
    });

    instance.showPointerCursor((obj) => Boolean(obj && (obj as KgGraphNode).nodeType));
    instance.enablePointerInteraction(true);
    instance.enableNodeDrag(true);
    instance.enableNavigationControls(true);
  }

  // ---------------------------------------------------------------------------
  // 相机
  // ---------------------------------------------------------------------------

  private setupCamera() {
    const instance = this.instance;
    if (!instance) return;
    const controls = (instance as unknown as { controls?: () => ControlsLike | null }).controls?.();
    if (controls && typeof controls.addEventListener === "function") {
      this.controlsRef = controls;
      controls.addEventListener("start", this.handleInteractionStart);
      controls.addEventListener("end", this.handleInteractionEnd);
    }
  }

  private teardownCamera() {
    this.stopOrbitAnimation();
    if (this.controlsRef?.removeEventListener) {
      this.controlsRef.removeEventListener("start", this.handleInteractionStart);
      this.controlsRef.removeEventListener("end", this.handleInteractionEnd);
    }
    this.controlsRef = null;
    this.autoOrbitEnabled = false;
  }

  zoomBy(ratio: number) {
    const instance = this.instance;
    if (!instance || ratio <= 0) return;
    const pos = instance.cameraPosition();
    if (!pos) return;

    const target = this.getOrbitTarget();
    const offset = { x: pos.x - target.x, y: pos.y - target.y, z: pos.z - target.z };
    const currentDistance = Math.hypot(offset.x, offset.y, offset.z);
    if (!currentDistance) return;

    const minDistance = typeof this.controlsRef?.minDistance === "number" ? this.controlsRef.minDistance : 0.1;
    const maxDistance = typeof this.controlsRef?.maxDistance === "number" ? this.controlsRef.maxDistance : Infinity;
    const nextDistance = Math.min(maxDistance, Math.max(minDistance, currentDistance * ratio));
    const scale = nextDistance / currentDistance;

    instance.cameraPosition(
      {
        x: target.x + offset.x * scale,
        y: target.y + offset.y * scale,
        z: target.z + offset.z * scale,
      },
      target,
      280,
    );
  }

  resetView() {
    this.instance?.zoomToFit(400, FIT_PADDING, this.isVisible);
  }

  focusNode(nodeId: string) {
    const instance = this.instance;
    if (!instance) return;
    this.setAutoOrbitEnabled(false);

    const node = this.data.nodes.find((item) => item.id === nodeId);
    if (!node) return;
    if (!this.isVisible(node)) return;

    this.applyPathHighlight(nodeId);
    this.focusOnNode(nodeId);
  }

  private focusOnNode(nodeId: string, duration = 800, distance = 120) {
    const instance = this.instance;
    if (!instance) return;
    const graphData = (instance as unknown as { graphData?: () => { nodes: KgGraphNode[] } }).graphData?.();
    if (!graphData) return;
    const node = graphData.nodes.find((item) => item.id === nodeId);
    if (!node) return;
    const x = (node as unknown as { x?: number }).x ?? 0;
    const y = (node as unknown as { y?: number }).y ?? 0;
    const z = (node as unknown as { z?: number }).z ?? 0;
    const hasPosition = Boolean(x || y || z);
    const distRatio = hasPosition ? 1 + distance / Math.hypot(x, y, z) : 1;
    const newPos = hasPosition ? { x: x * distRatio, y: y * distRatio, z: z * distRatio } : { x: 0, y: 0, z: distance };
    instance.cameraPosition(newPos, { x, y, z }, duration);
  }

  private resetCameraTarget(duration = 400) {
    const instance = this.instance;
    if (!instance) return;
    const pos = instance.cameraPosition();
    if (!pos) return;
    instance.cameraPosition(pos, { x: 0, y: 0, z: 0 }, duration);
  }

  private getOrbitTarget() {
    const controlsTarget = this.controlsRef?.target;
    if (
      controlsTarget &&
      Number.isFinite(controlsTarget.x) &&
      Number.isFinite(controlsTarget.y) &&
      Number.isFinite(controlsTarget.z)
    ) {
      return { x: controlsTarget.x, y: controlsTarget.y, z: controlsTarget.z };
    }
    return { x: 0, y: 0, z: 0 };
  }

  setAutoOrbitEnabled(enabled: boolean) {
    this.autoOrbitEnabled = enabled;
    if (enabled) {
      this.startOrbitAnimation();
    } else {
      this.stopOrbitAnimation();
    }
    this.callbacks.onAutoOrbitChange?.(enabled);
  }

  private handleInteractionStart = () => {
    this.userInteracted = true;
    this.stopOrbitAnimation();
  };

  private handleInteractionEnd = () => {
    if (this.autoOrbitEnabled) this.startOrbitAnimation();
  };

  private startOrbitAnimation() {
    if (this.orbitRAF !== null || !this.instance) return;
    const pos = this.instance.cameraPosition();
    if (!pos) return;

    const target = this.getOrbitTarget();
    const radius = Math.hypot(pos.x - target.x, pos.z - target.z) || 200;
    const y = pos.y;
    let angle = Math.atan2(pos.z - target.z, pos.x - target.x);
    let lastTime: number | null = null;

    const step = (time: number) => {
      if (!this.instance) {
        this.orbitRAF = null;
        return;
      }
      if (lastTime === null) lastTime = time;
      const dt = time - lastTime;
      lastTime = time;
      angle += ORBIT_ANGULAR_SPEED * dt;
      this.instance.cameraPosition(
        {
          x: target.x + radius * Math.cos(angle),
          y,
          z: target.z + radius * Math.sin(angle),
        },
        target,
      );
      this.orbitRAF = requestAnimationFrame(step);
    };

    this.orbitRAF = requestAnimationFrame(step);
  }

  private stopOrbitAnimation() {
    if (this.orbitRAF !== null) cancelAnimationFrame(this.orbitRAF);
    this.orbitRAF = null;
  }
}

function truncate(value: unknown, maxLen = 10) {
  const str = value === undefined || value === null ? "" : String(value);
  if (!str) return "";
  return str.length > maxLen ? `${str.slice(0, maxLen)}...` : str;
}
