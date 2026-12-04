import { Suspense, useMemo, useState } from "react";
import { useWorkspace } from "@/components/enterprise/workspace-store";
import { KnowledgeGraph3D } from "@/components/knowledge-graph";
import { Tag } from "@/components/enterprise/workspace/ui";
import { COMPETENCY_MODEL } from "@/lib/competency/seed";
import { useCompetencyModels } from "@/lib/competency/store";
import {
  ABILITY_GRAPH_NODE_TYPES,
  buildAbilityGraph,
  competencyNodeTooltip,
  getNodeDetail,
  indexModel,
  nodeId,
  type DetailItem,
  type NodeDetail,
} from "@/lib/competency/selectors";
import { Link } from "@/components/router/link";
import { PlayCircle } from "lucide-react";

/**
 * 学生能力图谱：学生自己的能力画像页签。
 * 展示“岗位要什么能力 → 我在哪练、怎么考、练得怎么样”。
 */
export function StudentCompetencyGraph() {
  const { state } = useWorkspace();
  const models = useCompetencyModels();
  const activeJobId = state.learningPaths[0]?.jobId;
  const model =
    models.find((item) => item.status === "已发布" && item.jobId === activeJobId) ??
    models.find((item) => item.status === "已发布") ??
    models[0] ??
    COMPETENCY_MODEL;
  const index = useMemo(() => indexModel(model), [model]);
  const studentId = state.activeStudentId;
  const [selectedId, setSelectedId] = useState("point:cp-wait-app");

  const knownNodeIds = useMemo(() => new Set([
    nodeId("job", model.jobId),
    ...model.domains.map((item) => nodeId("domain", item.id)),
    ...model.units.map((item) => nodeId("unit", item.id)),
    ...model.points.map((item) => nodeId("point", item.id)),
  ]), [model]);
  const fallbackNodeId = model.points[0]
    ? nodeId("point", model.points[0].id)
    : model.domains[0] ? nodeId("domain", model.domains[0].id) : "";
  const activeSelectedId = knownNodeIds.has(selectedId) ? selectedId : fallbackNodeId;
  const graph = useMemo(
    () => buildAbilityGraph(model, index, state, studentId),
    [model, index, state, studentId],
  );
  const detail = useMemo(
    () => getNodeDetail(model, index, state, activeSelectedId, studentId),
    [model, index, state, activeSelectedId, studentId],
  );

  return (
    <div className="ep-comp-student">
      <div className="ep-comp-student-head">
        <div>
          <h2>我的能力图谱</h2>
          <p>{model.jobName} · {model.courseName}</p>
        </div>
        <Tag tone="muted">点击节点查看能力点</Tag>
      </div>
      <div className="ep-comp-student-body">
        <section className="ep-comp-card ep-comp-graph-card">
          <Suspense fallback={<div className="kg-graph kg-graph-loading" aria-hidden="true" />}>
            <KnowledgeGraph3D
              className="ep-comp-graph"
              data={graph}
              nodeTypes={ABILITY_GRAPH_NODE_TYPES}
              nodeTooltip={competencyNodeTooltip}
              onNodeClick={(node) => setSelectedId(node.id)}
              empty="暂无可展示的能力节点"
            />
          </Suspense>
        </section>
        <StudentDetail detail={detail} onSelect={setSelectedId} />
      </div>
    </div>
  );
}

function StudentDetail({
  detail,
  onSelect,
}: {
  detail?: NodeDetail;
  onSelect: (id: string) => void;
}) {
  if (!detail) {
    return <section className="ep-comp-card ep-comp-detail"><div className="ep-empty">选择图谱节点查看详情。</div></section>;
  }
  const evidenceTaskCount = detail.mastery?.taskCount ?? 0;
  const practiceScene = detail.sceneId;
  return (
    <aside className="ep-comp-aside">
      <section className="ep-comp-card ep-comp-detail">
        <header className="ep-comp-detail-head">
          <small>{detail.subtitle}</small>
          <h3>{detail.title}</h3>
          <div className="ep-comp-detail-tags">
            {detail.tags.map((tag) => <Tag tone={tag.tone} key={`${tag.label}-${tag.tone ?? ""}`}>{tag.label}</Tag>)}
          </div>
        </header>
        {detail.description && <p className="ep-comp-detail-desc">{detail.description}</p>}
        {detail.mastery && detail.mastery.type !== "none" ? (
          <div className="ep-comp-mastery">
            <div>
              <span>我的达成</span>
              <b>{detail.mastery.score} 分</b>
            </div>
            <div className="ep-comp-bar"><span style={{ width: `${detail.mastery.score}%` }} /></div>
            <small>
              {detail.mastery.type === "evidence"
                ? `任务证据 ${detail.mastery.evidenceCount}/${evidenceTaskCount}`
                : "来自能力画像，完成场景任务后回填证据"}
            </small>
          </div>
        ) : (
          <div className="ep-comp-mastery">
            <div><span>我的达成</span><b>待练习</b></div>
            <small>完成对应场景任务后，这里会显示得分与证据。</small>
          </div>
        )}
        {!!detail.metrics.length && (
          <div className="ep-comp-detail-metrics">
            {detail.metrics.map((metric) => (
              <div key={metric.label}>
                <small>{metric.label}</small>
                <b className={metric.tone ? `is-${metric.tone}` : ""}>{metric.value}</b>
              </div>
            ))}
          </div>
        )}
        <div className="ep-comp-detail-groups">
          {detail.groups.map((group) => (
            <div className="ep-comp-detail-group" key={group.label}>
              <h4>{group.label}</h4>
              <div className="ep-comp-detail-list">
                {group.items.map((item, itemIndex) => (
                  <StudentDetailRow key={`${item.name}-${itemIndex}`} item={item} onSelect={onSelect} />
                ))}
              </div>
            </div>
          ))}
        </div>
        {detail.kind === "point" && practiceScene && (
          <Link className="ep-button ep-comp-practice" href={`/platform/scene/${practiceScene}`}>
            <PlayCircle size={15} />去场景练习
          </Link>
        )}
      </section>
    </aside>
  );
}

function StudentDetailRow({ item, onSelect }: { item: DetailItem; onSelect: (id: string) => void }) {
  if (!item.targetId) {
    return (
      <div className="ep-comp-detail-item is-static">
        <span>{item.name}</span>
        {item.note && <small>{item.note}</small>}
      </div>
    );
  }
  return (
    <button className="ep-comp-detail-item" onClick={() => onSelect(item.targetId!)}>
      <span>{item.name}</span>
      {item.note && <small>{item.note}</small>}
    </button>
  );
}

