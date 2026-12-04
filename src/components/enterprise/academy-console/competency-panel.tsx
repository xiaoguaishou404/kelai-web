import { Suspense, useMemo, useState } from "react";
import { Link } from "@/components/router/link";
import { KnowledgeGraph3D } from "@/components/knowledge-graph";
import { Tag } from "@/components/enterprise/workspace/ui";
import { useWorkspace } from "@/components/enterprise/workspace-store";
import { useWorkspaceRuntime } from "@/components/enterprise/workspace/runtime";
import { COMPETENCY_MODEL } from "@/lib/competency/seed";
import { useCompetencyModels } from "@/lib/competency/store";
import {
  ABILITY_GRAPH_NODE_TYPES,
  buildAbilityGraph,
  buildMatrixRows,
  CLASS_AVERAGE_ID,
  competencyNodeTooltip,
  getDiagnostics,
  getDomainScore,
  getEvidenceItems,
  getNodeDetail,
  getStudentOptions,
  indexModel,
  nodeId,
  type DetailItem,
  type NodeDetail,
} from "@/lib/competency/selectors";
import type { CompetencyIssue, MatrixRow } from "@/lib/competency/types";
import { AlertCircle, CheckCircle2, Download, ExternalLink, PlayCircle } from "lucide-react";
import { CompetencyBuilderPanel } from "./competency-builder";

type Tab = "graph" | "achievement";

/**
 * 能力图谱（简版）：
 * 一张岗位能力结构图 + 学生/班级达成看板。
 * 缺口只做轻量提示，点击跳转到对应建设或练习模块，本页不编辑数据。
 */
export function CompetencyGraphPanel({ notify }: { notify: (message: string) => void }) {
  const { state } = useWorkspace();
  const { go } = useWorkspaceRuntime();
  const models = useCompetencyModels();
  const [modelId, setModelId] = useState(models[0]?.id ?? "");
  const model = models.find((item) => item.id === modelId) ?? models[0] ?? COMPETENCY_MODEL;
  const index = useMemo(() => indexModel(model), [model]);
  const [tab, setTab] = useState<Tab>("graph");
  const [selectedId, setSelectedId] = useState("point:cp-wait-app");
  const [studentId, setStudentId] = useState(state.activeStudentId);

  const students = useMemo(() => getStudentOptions(state), [state]);
  const rows = useMemo(() => buildMatrixRows(model, index, state, studentId), [model, index, state, studentId]);
  const diagnostics = useMemo(() => getDiagnostics(model, index, state, studentId), [model, index, state, studentId]);
  const evidence = useMemo(() => getEvidenceItems(model, state, studentId), [model, state, studentId]);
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
  const detail = useMemo(
    () => getNodeDetail(model, index, state, activeSelectedId, studentId),
    [model, index, state, activeSelectedId, studentId],
  );
  const graph = useMemo(
    () => buildAbilityGraph(model, index, state, studentId),
    [model, index, state, studentId],
  );
  const selectedStudent = students.find((item) => item.id === studentId);
  const isClassAverage = studentId === CLASS_AVERAGE_ID;
  const { metrics } = diagnostics;

  /** 缺口跳转：结构性缺口去图谱建设，证据缺口去对应场景练习 */
  const openIssue = (issue: CompetencyIssue) => {
    if (issue.type === "evidence") {
      if (issue.sceneId) go(`scene/${issue.sceneId}`);
      return;
    }
    go("admin/ability/competency-builder");
  };

  const exportList = () => {
    const headers = ["能力领域", "能力点", "等级", "支撑任务", "课程章节", "评价方式", "达成", "状态"];
    const content = [
      headers.join(","),
      ...rows.map((row) => [
        row.domain.name,
        row.point.name,
        row.point.level,
        row.tasks.map((task) => task.name).join("；") || "待关联",
        row.courseChapter || "待映射",
        row.assessments.join("；") || "待设计",
        row.mastery.type === "none" ? "—" : `${row.mastery.score} 分`,
        row.status,
      ].map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([`\ufeff${content}`], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "能力点清单.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    notify("能力点清单已导出");
  };

  return (
    <div className="ep-competency">
      <div className="ep-comp-context">
        <div className="ep-comp-context-main">
          <Link className="ep-comp-context-link" href={`/platform/job/${model.jobId}`}>{model.jobName}<ExternalLink size={13} /></Link>
          <span className="ep-comp-context-sep">/</span>
          <Link className="ep-comp-context-link" href={`/platform/course/${model.courseId}`}>{model.courseName}<ExternalLink size={13} /></Link>
          {models.length > 1 && (
            <select className="ep-comp-input ep-comp-model-select" value={model.id} onChange={(event) => setModelId(event.target.value)}>
              {models.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
            </select>
          )}
          <Tag tone="muted">{model.version}</Tag>
          <Tag tone={model.status === "已发布" ? "success" : "warning"}>{model.status}</Tag>
        </div>
        <div className="ep-comp-context-actions">
          <button className="ep-button secondary" onClick={exportList}><Download size={14} />导出清单</button>
          <label className="ep-comp-viewer">
            <span>达成视角</span>
            <select value={studentId} onChange={(event) => setStudentId(event.target.value)}>
              {students.map((student) => <option value={student.id} key={student.id}>{student.name}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="ep-comp-metrics">
        <div className="ep-comp-metric">
          <small>能力点</small>
          <strong>{metrics.points}</strong>
          <span>已落到真实任务 {metrics.mappedPoints} 个</span>
        </div>
        <div className="ep-comp-metric">
          <small>考核设计</small>
          <strong>{metrics.assessedSkills}<em>/{metrics.skills}</em></strong>
          <span>技能点已有评价方式</span>
        </div>
        <div className="ep-comp-metric">
          <small>{isClassAverage ? "画像覆盖" : "任务证据"}</small>
          <strong>
            {(isClassAverage ? rows.filter((row) => row.mastery.type !== "none").length : metrics.evidencePoints)}<em>/{metrics.points}</em>
          </strong>
          <span>{isClassAverage ? "班级平均能力画像" : `${selectedStudent?.name ?? "当前学生"}已获证据`}</span>
        </div>
        <div className="ep-comp-metric">
          <small>待处理</small>
          <strong>{diagnostics.modelIssues.length + diagnostics.studentGaps.length}</strong>
          <span>缺口可点击跳转处理</span>
        </div>
      </div>

      <div className="ep-detail-tabs">
        {([
          ["graph", "能力图谱"],
          ["achievement", "达成分析"],
        ] as [Tab, string][]).map(([key, label]) => (
          <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === "graph" && (
        <>
          <section className="ep-comp-card ep-comp-graph-card">
            <div className="ep-comp-card-head">
              <b>岗位能力结构</b>
              <span>岗位 → 能力领域 → 能力单元 → 能力点，点击节点查看详情</span>
            </div>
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
          <div className="ep-comp-graph-bottom">
            <div>
              <DetailPanel detail={detail} onSelect={setSelectedId} onPractice={(sceneId) => go(`scene/${sceneId}`)} />
            </div>
            <IssuePanel
              diagnostics={diagnostics}
              isClassAverage={isClassAverage}
              onOpen={openIssue}
            />
          </div>
        </>
      )}

      {tab === "achievement" && (
        <AchievementView
          model={model}
          index={index}
          state={state}
          studentId={studentId}
          rows={rows}
          evidence={evidence}
          diagnostics={diagnostics}
          studentName={selectedStudent?.name ?? "当前学生"}
          isClassAverage={isClassAverage}
          onSelect={(id) => {
            setSelectedId(id);
            setTab("graph");
          }}
        />
      )}
    </div>
  );
}

function DetailPanel({
  detail,
  onSelect,
  onPractice,
}: {
  detail?: NodeDetail;
  onSelect: (id: string) => void;
  onPractice: (sceneId: string) => void;
}) {
  if (!detail) {
    return <section className="ep-comp-card ep-comp-detail"><div className="ep-empty">选择图谱节点查看详情。</div></section>;
  }
  return (
    <section className="ep-comp-card ep-comp-detail">
      <header className="ep-comp-detail-head">
        <small>{detail.subtitle}</small>
        <h3>{detail.title}</h3>
        <div className="ep-comp-detail-tags">
          {detail.tags.map((tag) => <Tag tone={tag.tone} key={`${tag.label}-${tag.tone ?? ""}`}>{tag.label}</Tag>)}
        </div>
      </header>
      {detail.description && <p className="ep-comp-detail-desc">{detail.description}</p>}
      {detail.mastery && detail.mastery.type !== "none" && (
        <div className="ep-comp-mastery">
          <div>
            <span>当前达成</span>
            <b>{detail.mastery.score} 分</b>
          </div>
          <div className="ep-comp-bar"><span style={{ width: `${detail.mastery.score}%` }} /></div>
          <small>{detail.mastery.type === "evidence" ? `任务证据 ${detail.mastery.evidenceCount}/${detail.mastery.taskCount}` : "来自能力画像"}</small>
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
                <DetailRow key={`${item.name}-${itemIndex}`} item={item} onSelect={onSelect} />
              ))}
            </div>
          </div>
        ))}
      </div>
      {detail.kind === "point" && detail.sceneId && (
        <button className="ep-button ep-comp-practice" onClick={() => onPractice(detail.sceneId!)}>
          <PlayCircle size={15} />去场景练习
        </button>
      )}
    </section>
  );
}

function DetailRow({ item, onSelect }: { item: DetailItem; onSelect: (id: string) => void }) {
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

function IssuePanel({
  diagnostics,
  isClassAverage,
  onOpen,
}: {
  diagnostics: ReturnType<typeof getDiagnostics>;
  isClassAverage: boolean;
  onOpen: (issue: CompetencyIssue) => void;
}) {
  const issues = [...diagnostics.modelIssues, ...(isClassAverage ? [] : diagnostics.studentGaps)]
    .sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      return order[a.severity] - order[b.severity];
    })
    .slice(0, 5);
  return (
    <section className="ep-comp-card ep-comp-issues">
      <div className="ep-comp-card-head">
        <b>待处理</b>
        <span>{issues.length ? "点击跳转到对应模块" : ""}</span>
      </div>
      {issues.map((issue) => (
        <button className={`ep-comp-issue is-${issue.severity}`} key={issue.id} onClick={() => onOpen(issue)}>
          <AlertCircle size={14} />
          <span>{issue.targetName}<em>{issue.type === "evidence" ? "去练习" : "去建设"}</em></span>
          <small>{issue.message}</small>
        </button>
      ))}
      {!issues.length && <div className="ep-comp-empty-row"><CheckCircle2 size={15} />暂无缺口</div>}
    </section>
  );
}

function AchievementView({
  model,
  index,
  state,
  studentId,
  rows,
  evidence,
  diagnostics,
  studentName,
  isClassAverage,
  onSelect,
}: {
  model: typeof COMPETENCY_MODEL;
  index: ReturnType<typeof indexModel>;
  state: ReturnType<typeof useWorkspace>["state"];
  studentId: string;
  rows: MatrixRow[];
  evidence: ReturnType<typeof getEvidenceItems>;
  diagnostics: ReturnType<typeof getDiagnostics>;
  studentName: string;
  isClassAverage: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="ep-comp-body">
      <section className="ep-comp-card">
        <div className="ep-comp-card-head">
          <b>领域达成</b>
          <span>{studentName}</span>
        </div>
        <div className="ep-comp-domain-list">
          {model.domains.map((domain) => {
            const score = getDomainScore(model, index, state, studentId, domain.id);
            return (
              <div className="ep-comp-domain" key={domain.id}>
                <div>
                  <b>{domain.name}</b>
                  <span>{score} 分</span>
                </div>
                <div className="ep-comp-bar"><span style={{ width: `${score}%` }} /></div>
              </div>
            );
          })}
        </div>
        <div className="ep-comp-card-head ep-comp-card-head-spaced">
          <b>能力点达成</b>
          <span>
            {isClassAverage
              ? `${rows.filter((row) => row.mastery.type !== "none").length} 个有画像`
              : `${rows.filter((row) => row.mastery.type === "evidence").length} 个有任务证据`}
          </span>
        </div>
        <div className="ep-comp-point-list">
          {rows.map((row) => (
            <button className="ep-comp-point-row" key={row.point.id} onClick={() => onSelect(nodeId("point", row.point.id))}>
              <span>
                <b>{row.point.name}</b>
                <small>{row.domain.name} · {row.unit.name}</small>
              </span>
              <span className="ep-comp-point-score">
                {row.mastery.type === "none" ? "—" : `${row.mastery.score} 分`}
                <Tag tone={row.mastery.type === "evidence" ? "success" : row.mastery.type === "profile" ? "muted" : "warning"}>
                  {row.mastery.type === "evidence" ? "证据" : row.mastery.type === "profile" ? "画像" : "待评价"}
                </Tag>
              </span>
            </button>
          ))}
        </div>
      </section>
      <aside className="ep-comp-aside">
        {isClassAverage ? (
          <section className="ep-comp-card">
            <div className="ep-comp-card-head"><b>班级视角</b></div>
            <div className="ep-comp-empty-row"><AlertCircle size={15} />班级平均来自能力画像，不统计个体任务证据</div>
          </section>
        ) : (
          <section className="ep-comp-card">
            <div className="ep-comp-card-head"><b>任务证据</b><span>{evidence.length} 条</span></div>
            {evidence.length ? evidence.map((item) => (
              <div className="ep-comp-evidence" key={item.id}>
                <div><b>{item.taskName}</b><span>{item.score} 分</span></div>
                <small>{item.reviewer} · {item.submittedAt}</small>
                <p>{item.comment}</p>
              </div>
            )) : <div className="ep-comp-empty-row"><AlertCircle size={15} />该视角暂无任务级证据</div>}
          </section>
        )}
        {!isClassAverage && !!diagnostics.studentGaps.length && (
          <section className="ep-comp-card">
            <div className="ep-comp-card-head"><b>证据缺口</b><span>{diagnostics.studentGaps.length} 项</span></div>
            {diagnostics.studentGaps.slice(0, 6).map((gap) => (
              <button className="ep-comp-issue is-low" key={gap.id} onClick={() => onSelect(gap.targetId)}>
                <AlertCircle size={14} />
                <span>{gap.targetName}</span>
                <small>{gap.message}</small>
              </button>
            ))}
          </section>
        )}
      </aside>
    </div>
  );
}

export function renderCompetencyPage(
  platformId: string,
  pageId: string,
  notify: (message: string) => void,
) {
  if (platformId === "ability" && pageId === "competency-graph") {
    return <CompetencyGraphPanel notify={notify} />;
  }
  if (platformId === "ability" && pageId === "competency-builder") {
    return <CompetencyBuilderPanel notify={notify} />;
  }
  return null;
}
