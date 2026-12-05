import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ChevronRight,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { KnowledgeGraphController } from "./graph-controller";
import type { KgGraphData, KgGraphNode, NodeTypeMeta } from "./types";

export interface KnowledgeGraph3DProps {
  data: KgGraphData;
  nodeTypes: NodeTypeMeta[];
  updateTime?: string;
  nodeTooltip?: (node: KgGraphNode) => string | undefined;
  onNodeClick?: (node: KgGraphNode) => void;
  onNodeDoubleClick?: (node: KgGraphNode) => void;
  empty?: ReactNode;
  className?: string;
}

const MAX_SEARCH_RESULTS = 8;
const LEGEND_CLOSE_DELAY = 140;

export function KnowledgeGraph3D({
  data,
  nodeTypes,
  updateTime,
  nodeTooltip,
  onNodeClick,
  onNodeDoubleClick,
  empty,
  className = "",
}: KnowledgeGraph3DProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<KnowledgeGraphController | null>(null);
  const dataRef = useRef(data);
  const tooltipRef = useRef(nodeTooltip);
  const clickRef = useRef(onNodeClick);
  const doubleClickRef = useRef(onNodeDoubleClick);
  const nodeTypesRef = useRef(nodeTypes);
  const skipDataSyncRef = useRef(true);
  const legendTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [visibleTypes, setVisibleTypes] = useState<Set<string>>(
    () => new Set(nodeTypes.map((type) => type.key)),
  );
  const visibleRef = useRef(visibleTypes);
  const previousTypeKeysRef = useRef(new Set(nodeTypes.map((type) => type.key)));
  const [autoOrbit, setAutoOrbit] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeLegendType, setActiveLegendType] = useState<string | null>(null);

  useEffect(() => {
    dataRef.current = data;
    tooltipRef.current = nodeTooltip;
    clickRef.current = onNodeClick;
    doubleClickRef.current = onNodeDoubleClick;
    nodeTypesRef.current = nodeTypes;
  }, [data, nodeTooltip, onNodeClick, onNodeDoubleClick, nodeTypes]);

  const typeByKey = useMemo(
    () => new Map(nodeTypes.map((type) => [type.key, type])),
    [nodeTypes],
  );

  const groupedNodes = useMemo(() => {
    const groups = new Map<string, KgGraphNode[]>();
    nodeTypes.forEach((type) => groups.set(type.key, []));
    data.nodes.forEach((node) => {
      const list = groups.get(node.nodeType);
      if (list) list.push(node);
      else groups.set(node.nodeType, [node]);
    });
    return groups;
  }, [data.nodes, nodeTypes]);

  const searchResults = useMemo(() => {
    const trimmed = keyword.trim().toLowerCase();
    if (!trimmed) return [];
    return data.nodes
      .filter((node) => visibleTypes.has(node.nodeType))
      .filter((node) => node.name.toLowerCase().includes(trimmed))
      .slice(0, MAX_SEARCH_RESULTS);
  }, [data.nodes, keyword, visibleTypes]);

  const applyVisibleTypes = useCallback((next: Set<string>) => {
    visibleRef.current = next;
    setVisibleTypes(next);
    const controller = controllerRef.current;
    if (!controller) return;
    controller.setVisibility((node) => next.has(node.nodeType));
    controller.updateVisibility();
  }, []);

  const focusNode = useCallback((node: KgGraphNode) => {
    if (!visibleRef.current.has(node.nodeType)) {
      applyVisibleTypes(new Set([...visibleRef.current, node.nodeType]));
    }
    setActiveLegendType(null);
    setSearchOpen(false);
    setKeyword("");
    controllerRef.current?.focusNode(node.id);
  }, [applyVisibleTypes]);

  const initGraph = useCallback(() => {
    const container = chartRef.current;
    const controller = controllerRef.current;
    if (!container || !controller) return;

    let attempt = 0;
    const start = () => {
      if (!controllerRef.current) return;
      if (!container.clientWidth || !container.clientHeight) {
        if (attempt < 24) {
          attempt += 1;
          requestAnimationFrame(start);
        }
        return;
      }
      if (controller.checkInitialized()) {
        controller.syncSize(container);
        return;
      }
      if (!controller.init(container)) return;
      controller.buildAdjacency(dataRef.current);
      controller.setData(dataRef.current, true);
      controller.updateVisibility();
    };
    start();
  }, []);

  useEffect(() => {
    const container = chartRef.current;
    if (!container) return;

    const controller = new KnowledgeGraphController(nodeTypesRef.current);
    controller.setCallbacks({
      nodeTooltip: (node) => tooltipRef.current?.(node),
      onNodeClick: (node) => clickRef.current?.(node),
      onNodeDoubleClick: (node) => doubleClickRef.current?.(node),
      onAutoOrbitChange: (enabled) => setAutoOrbit(enabled),
    });
    controller.setVisibility((node) => visibleRef.current.has(node.nodeType));
    controllerRef.current = controller;

    initGraph();
    skipDataSyncRef.current = true;

    const resizeObserver = new ResizeObserver(() => {
      const current = controllerRef.current;
      if (!current) return;
      // 容器从隐藏变为可见时（尺寸由 0 恢复）补一次初始化
      if (!current.checkInitialized()) {
        initGraph();
        return;
      }
      current.syncSize(container);
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      controller.destroy();
      controllerRef.current = null;
    };
  }, [initGraph]);

  useEffect(() => {
    dataRef.current = data;
    if (skipDataSyncRef.current) {
      skipDataSyncRef.current = false;
      return;
    }
    const controller = controllerRef.current;
    if (!controller?.checkInitialized()) {
      initGraph();
      return;
    }
    controller.buildAdjacency(data);
    controller.setData(data, true);
    controller.updateVisibility();
  }, [data, initGraph]);

  // 图谱类型变化时合并可见状态：保留用户手动筛选，新增类型默认可见
  useEffect(() => {
    const keys = nodeTypes.map((type) => type.key);
    const current = visibleRef.current;
    const next = new Set(
      keys.filter((key) => current.has(key) || !previousTypeKeysRef.current.has(key)),
    );
    if (!next.size && keys.length) keys.forEach((key) => next.add(key));
    previousTypeKeysRef.current = new Set(keys);
    const same = next.size === current.size && [...next].every((key) => current.has(key));
    if (!same) applyVisibleTypes(next);
  }, [nodeTypes, applyVisibleTypes]);

  useEffect(() => {
    const handler = () => {
      const isFull = Boolean(wrapperRef.current) && document.fullscreenElement === wrapperRef.current;
      setFullscreen(isFull);
      window.setTimeout(() => {
        const container = chartRef.current;
        if (container) controllerRef.current?.syncSize(container);
      }, 80);
    };
    document.addEventListener("fullscreenchange", handler);
    return () => document.removeEventListener("fullscreenchange", handler);
  }, []);

  useEffect(() => () => {
    if (legendTimerRef.current) clearTimeout(legendTimerRef.current);
  }, []);

  const toggleType = (key: string) => {
    const next = new Set(visibleRef.current);
    if (next.has(key)) {
      if (next.size === 1) return;
      next.delete(key);
    } else {
      next.add(key);
    }
    applyVisibleTypes(next);
  };

  const showLegend = (key: string) => {
    if (legendTimerRef.current) clearTimeout(legendTimerRef.current);
    setActiveLegendType(key);
  };

  const scheduleLegendClose = () => {
    if (legendTimerRef.current) clearTimeout(legendTimerRef.current);
    legendTimerRef.current = setTimeout(() => setActiveLegendType(null), LEGEND_CLOSE_DELAY);
  };

  const toggleAutoOrbit = () => {
    const next = !autoOrbit;
    setAutoOrbit(next);
    controllerRef.current?.setAutoOrbitEnabled(next);
  };

  const resetView = () => {
    setAutoOrbit(false);
    controllerRef.current?.setAutoOrbitEnabled(false);
    controllerRef.current?.resetView();
  };

  const toggleFullscreen = async () => {
    const el = wrapperRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen?.();
      } else {
        await el.requestFullscreen?.();
      }
    } catch {
      // 浏览器可能因权限或非用户手势拒绝全屏请求，保持当前视图即可
    }
  };

  const hasNodes = data.nodes.length > 0;

  return (
    <div ref={wrapperRef} className={`kg-graph ${className}`.trim()}>
      <div ref={chartRef} className="kg-graph-canvas" aria-label="三维知识图谱" role="img" />

      <div className="kg-graph-toolbar">
        <div className="kg-graph-search">
          <Search size={14} />
          <input
            value={keyword}
            onChange={(event) => {
              setKeyword(event.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setSearchOpen(false)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && searchResults[0]) focusNode(searchResults[0]);
              if (event.key === "Escape") {
                setKeyword("");
                setSearchOpen(false);
              }
            }}
            placeholder="搜索节点"
            aria-label="搜索图谱节点"
            maxLength={40}
          />
          {searchOpen && searchResults.length > 0 && (
            <ul className="kg-graph-search-list">
              {searchResults.map((node) => (
                <li key={node.id}>
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => focusNode(node)}
                  >
                    <i style={{ background: typeByKey.get(node.nodeType)?.color ?? "#8c8c8c" }} />
                    <span>{node.name}</span>
                    <em>{typeByKey.get(node.nodeType)?.label ?? node.nodeType}</em>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <span className="kg-graph-toolbar-divider" aria-hidden="true" />
        <button type="button" className="kg-graph-tool" title="缩小" aria-label="缩小" onClick={() => controllerRef.current?.zoomBy(1.22)}>
          <Minus size={15} />
        </button>
        <button type="button" className="kg-graph-tool" title="放大" aria-label="放大" onClick={() => controllerRef.current?.zoomBy(0.82)}>
          <Plus size={15} />
        </button>
        <button type="button" className="kg-graph-tool" title="重置视角" aria-label="重置视角" onClick={resetView}>
          <RotateCcw size={15} />
        </button>
        <button
          type="button"
          className={`kg-graph-tool ${autoOrbit ? "is-active" : ""}`}
          title={autoOrbit ? "停止环绕" : "自动环绕"}
          aria-label={autoOrbit ? "停止自动环绕" : "开启自动环绕"}
          aria-pressed={autoOrbit}
          onClick={toggleAutoOrbit}
        >
          {autoOrbit ? <Pause size={15} /> : <Play size={15} />}
        </button>
        <button
          type="button"
          className={`kg-graph-tool ${fullscreen ? "is-active" : ""}`}
          title={fullscreen ? "退出全屏" : "全屏查看"}
          aria-label={fullscreen ? "退出全屏" : "全屏查看"}
          onClick={() => void toggleFullscreen()}
        >
          {fullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </button>
      </div>

      <div className="kg-graph-legend">
        <div className="kg-graph-legend-head">
          <span>图例</span>
          {updateTime && <small>更新于 {updateTime}</small>}
        </div>
        {nodeTypes.map((type) => {
          const nodes = groupedNodes.get(type.key) ?? [];
          if (!nodes.length) return null;
          const on = visibleTypes.has(type.key);
          return (
            <div
              key={type.key}
              className={`kg-graph-legend-row ${on ? "" : "is-off"}`.trim()}
              onMouseEnter={() => showLegend(type.key)}
              onMouseLeave={scheduleLegendClose}
            >
              <button
                type="button"
                className="kg-graph-legend-main"
                onClick={() => toggleType(type.key)}
                aria-pressed={on}
                title={on ? `隐藏${type.label}` : `显示${type.label}`}
              >
                <i style={{ background: type.color }} />
                <span>{type.label}</span>
                <em>{nodes.length}</em>
              </button>
              <button
                type="button"
                className="kg-graph-legend-more"
                aria-label={`查看${type.label}节点`}
                onClick={() => setActiveLegendType((current) => current === type.key ? null : type.key)}
              >
                <ChevronRight size={13} />
              </button>
              {activeLegendType === type.key && (
                <div className="kg-graph-legend-flyout" onMouseLeave={scheduleLegendClose}>
                  <div className="kg-graph-legend-flyout-head">
                    <span>{type.label}</span>
                    <button type="button" aria-label="关闭" onClick={() => setActiveLegendType(null)}>
                      <X size={13} />
                    </button>
                  </div>
                  <ul>
                    {nodes.map((node) => (
                      <li key={node.id}>
                        <button type="button" onClick={() => focusNode(node)}>
                          <i style={{ background: type.color }} />
                          <span>{node.name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!hasNodes && (
        <div className="kg-graph-empty">
          {empty ?? "暂无可展示的关系数据"}
        </div>
      )}
    </div>
  );
}
