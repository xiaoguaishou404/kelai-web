import { useMemo, useState, type ReactNode } from "react";
import {
  publishedCourses,
  publishedJobs,
  publishedScenes,
  dimensions,
} from "@/lib/enterprise-workspace";
import { useWorkspace } from "@/components/enterprise/workspace-store";
import { useConsoleAccess } from "@/components/enterprise/console-access";
import { Tag } from "@/components/enterprise/workspace/ui";
import {
  deleteCompetencyModel,
  nextVersion,
  saveCompetencyModel,
  today,
  useCompetencyModels,
} from "@/lib/competency/store";
import { buildImportedModel } from "@/lib/competency/import";
import { getDiagnostics, indexModel } from "@/lib/competency/selectors";
import type {
  CompetencyModel,
  CompetencyPoint,
  KnowledgeLink,
  SkillPoint,
  SupportStrength,
} from "@/lib/competency/types";
import { AlertCircle, CheckCircle2, Plus, Save, Trash2, Upload } from "lucide-react";

type BuilderTab = "ability" | "work" | "mapping" | "health";

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const DIMENSION_OPTIONS = dimensions.map((name, index) => ({ name, index }));
const STRENGTH_OPTIONS: { value: SupportStrength; label: string }[] = [
  { value: "strong", label: "强支撑" },
  { value: "medium", label: "中支撑" },
  { value: "weak", label: "弱支撑" },
];

export function CompetencyBuilderPanel({ notify }: { notify: (message: string) => void }) {
  const models = useCompetencyModels();
  const [selectedId, setSelectedId] = useState(models[0]?.id ?? "");
  const activeId = models.some((item) => item.id === selectedId) ? selectedId : models[0]?.id ?? "";
  const stored = models.find((item) => item.id === activeId);
  if (!stored) {
    return <div className="ep-comp-builder-empty"><p>还没有能力图谱。</p></div>;
  }
  return (
    <BuilderEditor
      key={stored.id}
      stored={stored}
      models={models}
      notify={notify}
      onSelect={setSelectedId}
    />
  );
}

function BuilderEditor({
  stored,
  models,
  notify,
  onSelect,
}: {
  stored: CompetencyModel;
  models: CompetencyModel[];
  notify: (message: string) => void;
  onSelect: (id: string) => void;
}) {
  const { state } = useWorkspace();
  const { readOnly } = useConsoleAccess();
  const [draft, setDraft] = useState<CompetencyModel>(() => clone(stored));
  const [tab, setTab] = useState<BuilderTab>("ability");
  const [importOpen, setImportOpen] = useState(false);
  const [importJobId, setImportJobId] = useState("");
  const [importSceneId, setImportSceneId] = useState("");
  const [importCourseId, setImportCourseId] = useState("");

  const jobs = useMemo(() => publishedJobs(state), [state]);
  const scenes = useMemo(() => publishedScenes(state), [state]);
  const courses = useMemo(() => publishedCourses(state), [state]);
  const jobScenes = scenes.filter((item) => item.jobId === importJobId);
  const jobCourses = courses.filter((item) => item.jobId === importJobId);

  const index = useMemo(() => (draft ? indexModel(draft) : null), [draft]);
  const diagnostics = useMemo(
    () => (draft && index ? getDiagnostics(draft, index, state, state.activeStudentId) : null),
    [draft, index, state],
  );
  const dirty = useMemo(() => {
    if (!draft || !stored) return false;
    return JSON.stringify(draft) !== JSON.stringify(stored);
  }, [draft, stored]);
  const canPublish = dirty || draft.status !== "已发布";

  const patch = (fn: (model: CompetencyModel) => void) => {
    setDraft((current) => {
      const next = clone(current);
      fn(next);
      return next;
    });
  };

  const save = () => {
    if (readOnly) return;
    const next = { ...draft, updatedAt: today() };
    saveCompetencyModel(next);
    setDraft(next);
    notify("图谱草稿已保存");
  };

  const publish = () => {
    if (readOnly) return;
    const next = { ...draft, status: "已发布" as const, version: nextVersion(draft.version), updatedAt: today() };
    saveCompetencyModel(next);
    setDraft(next);
    notify(`图谱已发布为 ${next.version}`);
  };

  const removeModel = () => {
    if (readOnly || models.length <= 1) return;
    if (!window.confirm(`确定删除“${draft.name}”？`)) return;
    deleteCompetencyModel(draft.id);
    const next = models.find((item) => item.id !== draft.id);
    if (next) onSelect(next.id);
    notify("图谱已删除");
  };

  const openImport = () => {
    // 默认选一个同时具备场景与课程的岗位，避免导入对话框一打开就不可用
    const firstJob = jobs.find((job) =>
      scenes.some((scene) => scene.jobId === job.id) && courses.some((course) => course.jobId === job.id),
    ) ?? jobs[0];
    setImportJobId(firstJob?.id ?? "");
    setImportSceneId(scenes.find((item) => item.jobId === firstJob?.id)?.id ?? "");
    setImportCourseId(courses.find((item) => item.jobId === firstJob?.id)?.id ?? "");
    setImportOpen(true);
  };

  const generate = () => {
    const job = jobs.find((item) => item.id === importJobId);
    const scene = jobScenes.find((item) => item.id === importSceneId) ?? jobScenes[0];
    const course = jobCourses.find((item) => item.id === importCourseId) ?? jobCourses[0];
    if (!job || !scene || !course) {
      notify("请选择完整的岗位、场景和课程");
      return;
    }
    const model = buildImportedModel({ job, scene, course });
    saveCompetencyModel(model);
    onSelect(model.id);
    setImportOpen(false);
    setTab("ability");
    notify("已导入能力图谱草稿，请补充知识点与评价方式");
  };

  // ---- 级联删除 ----
  const removeDomain = (id: string) => patch((m) => {
    const unitIds = new Set(m.units.filter((item) => item.domainId === id).map((item) => item.id));
    const pointIds = new Set(m.points.filter((item) => unitIds.has(item.unitId)).map((item) => item.id));
    m.domains = m.domains.filter((item) => item.id !== id);
    m.units = m.units.filter((item) => !unitIds.has(item.id));
    m.points = m.points.filter((item) => !pointIds.has(item.id));
    m.skills.forEach((skill) => {
      skill.abilityPointIds = skill.abilityPointIds.filter((pointId) => !pointIds.has(pointId));
    });
  });
  const removeUnit = (id: string) => patch((m) => {
    const pointIds = new Set(m.points.filter((item) => item.unitId === id).map((item) => item.id));
    m.units = m.units.filter((item) => item.id !== id);
    m.points = m.points.filter((item) => !pointIds.has(item.id));
    m.skills.forEach((skill) => {
      skill.abilityPointIds = skill.abilityPointIds.filter((pointId) => !pointIds.has(pointId));
    });
  });
  const removePoint = (id: string) => patch((m) => {
    m.points = m.points.filter((item) => item.id !== id);
    m.skills.forEach((skill) => {
      skill.abilityPointIds = skill.abilityPointIds.filter((pointId) => pointId !== id);
    });
  });
  const removeTask = (id: string) => patch((m) => {
    const processIds = new Set(m.processes.filter((item) => item.taskId === id).map((item) => item.id));
    const skillIds = new Set(m.skills.filter((item) => processIds.has(item.processId)).map((item) => item.id));
    m.tasks = m.tasks.filter((item) => item.id !== id);
    m.processes = m.processes.filter((item) => !processIds.has(item.id));
    m.skills = m.skills.filter((item) => !skillIds.has(item.id));
    m.knowledgeLinks = m.knowledgeLinks.filter((item) => !skillIds.has(item.skillId));
  });
  const removeProcess = (id: string) => patch((m) => {
    const skillIds = new Set(m.skills.filter((item) => item.processId === id).map((item) => item.id));
    m.processes = m.processes.filter((item) => item.id !== id);
    m.skills = m.skills.filter((item) => !skillIds.has(item.id));
    m.knowledgeLinks = m.knowledgeLinks.filter((item) => !skillIds.has(item.skillId));
  });
  const removeSkill = (id: string) => patch((m) => {
    m.skills = m.skills.filter((item) => item.id !== id);
    m.knowledgeLinks = m.knowledgeLinks.filter((item) => item.skillId !== id);
  });

  const courseChapters = courses.find((item) => item.id === draft.courseId)?.chapters ?? [];
  const modelScene = scenes.find((item) => item.id === draft.projects[0]?.sceneId);
  const sceneTasks = modelScene?.taskDetails ?? [];

  return (
    <div className="ep-comp-builder">
      <div className="ep-comp-builder-head">
        <div className="ep-comp-builder-head-main">
          <select
            className="ep-comp-input ep-comp-model-select"
            value={draft.id}
            onChange={(event) => {
              if (dirty && !window.confirm("当前修改尚未保存，确定切换图谱？")) return;
              onSelect(event.target.value);
            }}
          >
            {models.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.status}</option>)}
          </select>
          <Tag tone={draft.status === "已发布" ? "success" : "warning"}>{draft.status}</Tag>
          <Tag tone="muted">{draft.version}</Tag>
          {dirty && <span className="ep-comp-dirty">未保存</span>}
        </div>
        <div className="ep-comp-builder-actions">
          {!readOnly && <button className="ep-button secondary" onClick={openImport}><Upload size={14} />导入</button>}
          {!readOnly && <button className="ep-button" onClick={save} disabled={!dirty}><Save size={14} />保存</button>}
          {!readOnly && canPublish && <button className="ep-button secondary" onClick={publish}>发布</button>}
          {!readOnly && models.length > 1 && <button className="ep-comp-del" onClick={removeModel} title="删除图谱"><Trash2 size={15} /></button>}
        </div>
      </div>

      <div className="ep-comp-builder-meta">
        <span>{draft.jobName}</span>
        <span>/</span>
        <span>{draft.courseName}</span>
        <span>·</span>
        <span>更新于 {draft.updatedAt}</span>
      </div>

      <div className="ep-detail-tabs">
        {([
          ["ability", "能力模型"],
          ["work", "课程结构"],
          ["mapping", "映射与考核"],
          ["health", "图谱体检"],
        ] as [BuilderTab, string][]).map(([key, label]) => (
          <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === "ability" && (
        <div className="ep-comp-builder-tables">
          <section className="ep-comp-builder-card">
            <div className="ep-comp-builder-card-head"><b>图谱信息</b></div>
            <div className="ep-comp-builder-form">
              <label>图谱名称<input className="ep-comp-input" value={draft.name} disabled={readOnly} onChange={(event) => patch((m) => { m.name = event.target.value; })} /></label>
              <label>来源记录<input className="ep-comp-input" value={draft.source} disabled={readOnly} onChange={(event) => patch((m) => { m.source = event.target.value; })} /></label>
            </div>
          </section>

          <EditableTable
            title="能力领域"
            count={draft.domains.length}
            onAdd={readOnly ? undefined : () => patch((m) => { m.domains.push({ id: `cd-${crypto.randomUUID().slice(0, 8)}`, name: "新能力领域", dimension: 0, description: "" }); })}
            headers={["名称", "对应维度", "说明", ""]}
            rows={draft.domains.map((domain) => ({
              key: domain.id,
              cells: [
                <input className="ep-comp-input" value={domain.name} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.domains.find((x) => x.id === domain.id); if (item) item.name = event.target.value; })} />,
                <select className="ep-comp-input" value={domain.dimension} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.domains.find((x) => x.id === domain.id); if (item) item.dimension = Number(event.target.value); })}>
                  {DIMENSION_OPTIONS.map((option) => <option value={option.index} key={option.index}>{option.name}</option>)}
                </select>,
                <input className="ep-comp-input" value={domain.description} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.domains.find((x) => x.id === domain.id); if (item) item.description = event.target.value; })} />,
                readOnly ? null : <button className="ep-comp-del" onClick={() => removeDomain(domain.id)}><Trash2 size={14} /></button>,
              ],
            }))}
          />

          <EditableTable
            title="能力单元"
            count={draft.units.length}
            onAdd={readOnly ? undefined : () => patch((m) => { m.units.push({ id: `cu-${crypto.randomUUID().slice(0, 8)}`, domainId: m.domains[0]?.id ?? "", name: "新能力单元", description: "" }); })}
            headers={["所属领域", "名称", "说明", ""]}
            rows={draft.units.map((unit) => ({
              key: unit.id,
              cells: [
                <select className="ep-comp-input" value={unit.domainId} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.units.find((x) => x.id === unit.id); if (item) item.domainId = event.target.value; })}>
                  {draft.domains.map((domain) => <option value={domain.id} key={domain.id}>{domain.name}</option>)}
                </select>,
                <input className="ep-comp-input" value={unit.name} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.units.find((x) => x.id === unit.id); if (item) item.name = event.target.value; })} />,
                <input className="ep-comp-input" value={unit.description} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.units.find((x) => x.id === unit.id); if (item) item.description = event.target.value; })} />,
                readOnly ? null : <button className="ep-comp-del" onClick={() => removeUnit(unit.id)}><Trash2 size={14} /></button>,
              ],
            }))}
          />

          <EditableTable
            title="能力点"
            count={draft.points.length}
            onAdd={readOnly ? undefined : () => patch((m) => { m.points.push({ id: `cp-${crypto.randomUUID().slice(0, 8)}`, unitId: m.units[0]?.id ?? "", name: "新能力点", description: "", level: "L3", weight: 10, assessmentStandard: "" }); })}
            headers={["所属单元", "名称", "等级", "权重", "考核标准", ""]}
            rows={draft.points.map((point) => ({
              key: point.id,
              cells: [
                <select className="ep-comp-input" value={point.unitId} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.points.find((x) => x.id === point.id); if (item) item.unitId = event.target.value; })}>
                  {draft.units.map((unit) => <option value={unit.id} key={unit.id}>{unit.name}</option>)}
                </select>,
                <input className="ep-comp-input" value={point.name} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.points.find((x) => x.id === point.id); if (item) item.name = event.target.value; })} />,
                <select className="ep-comp-input" value={point.level} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.points.find((x) => x.id === point.id); if (item) item.level = event.target.value as CompetencyPoint["level"]; })}>
                  {["L2", "L3", "L4"].map((level) => <option value={level} key={level}>{level}</option>)}
                </select>,
                <input className="ep-comp-input" type="number" value={point.weight} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.points.find((x) => x.id === point.id); if (item) item.weight = Number(event.target.value); })} />,
                <input className="ep-comp-input" value={point.assessmentStandard} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.points.find((x) => x.id === point.id); if (item) item.assessmentStandard = event.target.value; })} />,
                readOnly ? null : <button className="ep-comp-del" onClick={() => removePoint(point.id)}><Trash2 size={14} /></button>,
              ],
            }))}
          />
        </div>
      )}

      {tab === "work" && (
        <div className="ep-comp-builder-tables">
          <EditableTable
            title="工作项目"
            count={draft.projects.length}
            headers={["项目名称", "说明", "场景"]}
            rows={draft.projects.map((project) => ({
              key: project.id,
              cells: [
                <input className="ep-comp-input" value={project.name} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.projects.find((x) => x.id === project.id); if (item) item.name = event.target.value; })} />,
                <input className="ep-comp-input" value={project.description} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.projects.find((x) => x.id === project.id); if (item) item.description = event.target.value; })} />,
                <span className="ep-comp-muted">{modelScene?.name ?? project.sceneId}</span>,
              ],
            }))}
          />

          <EditableTable
            title="工作任务"
            count={draft.tasks.length}
            onAdd={readOnly ? undefined : () => patch((m) => { m.tasks.push({ id: `wt-${crypto.randomUUID().slice(0, 8)}`, projectId: m.projects[0]?.id ?? "", sceneId: m.projects[0]?.sceneId ?? "", sceneTaskId: "", name: "新工作任务", description: "", courseChapterIndex: 0 }); })}
            headers={["名称", "场景任务", "课程章节", "说明", ""]}
            rows={draft.tasks.map((task) => ({
              key: task.id,
              cells: [
                <input className="ep-comp-input" value={task.name} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.tasks.find((x) => x.id === task.id); if (item) item.name = event.target.value; })} />,
                <select className="ep-comp-input" value={task.sceneTaskId} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.tasks.find((x) => x.id === task.id); if (item) item.sceneTaskId = event.target.value; })}>
                  <option value="">未关联</option>
                  {sceneTasks.map((item) => <option value={item.id} key={item.id}>{item.title}</option>)}
                  {task.sceneTaskId && !sceneTasks.some((item) => item.id === task.sceneTaskId) && <option value={task.sceneTaskId}>{task.sceneTaskId}</option>}
                </select>,
                <select className="ep-comp-input" value={task.courseChapterIndex} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.tasks.find((x) => x.id === task.id); if (item) item.courseChapterIndex = Number(event.target.value); })}>
                  {(courseChapters.length ? courseChapters : [{ title: "未映射章节" }]).map((chapter, index) => <option value={index} key={`${chapter.title}-${index}`}>{index + 1}. {chapter.title}</option>)}
                </select>,
                <input className="ep-comp-input" value={task.description} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.tasks.find((x) => x.id === task.id); if (item) item.description = event.target.value; })} />,
                readOnly ? null : <button className="ep-comp-del" onClick={() => removeTask(task.id)}><Trash2 size={14} /></button>,
              ],
            }))}
          />

          <EditableTable
            title="工作流程"
            count={draft.processes.length}
            onAdd={readOnly ? undefined : () => patch((m) => { m.processes.push({ id: `wp-${crypto.randomUUID().slice(0, 8)}`, taskId: m.tasks[0]?.id ?? "", order: (m.processes.filter((item) => item.taskId === m.tasks[0]?.id).length ?? 0) + 1, name: "新工作流程", description: "" }); })}
            headers={["所属任务", "顺序", "名称", "说明", ""]}
            rows={draft.processes.map((process) => ({
              key: process.id,
              cells: [
                <select className="ep-comp-input" value={process.taskId} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.processes.find((x) => x.id === process.id); if (item) item.taskId = event.target.value; })}>
                  {draft.tasks.map((task) => <option value={task.id} key={task.id}>{task.name}</option>)}
                </select>,
                <input className="ep-comp-input" type="number" value={process.order} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.processes.find((x) => x.id === process.id); if (item) item.order = Number(event.target.value); })} />,
                <input className="ep-comp-input" value={process.name} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.processes.find((x) => x.id === process.id); if (item) item.name = event.target.value; })} />,
                <input className="ep-comp-input" value={process.description} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.processes.find((x) => x.id === process.id); if (item) item.description = event.target.value; })} />,
                readOnly ? null : <button className="ep-comp-del" onClick={() => removeProcess(process.id)}><Trash2 size={14} /></button>,
              ],
            }))}
          />

          <EditableTable
            title="技能点"
            count={draft.skills.length}
            onAdd={readOnly ? undefined : () => patch((m) => { m.skills.push({ id: `sp-${crypto.randomUUID().slice(0, 8)}`, processId: m.processes[0]?.id ?? "", name: "新技能点", description: "", courseChapterIndex: 0, assessmentMethod: "", abilityPointIds: [] }); })}
            headers={["所属流程", "名称", "说明", "课程章节", "评价方式", ""]}
            rows={draft.skills.map((skill) => ({
              key: skill.id,
              cells: [
                <select className="ep-comp-input" value={skill.processId} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.skills.find((x) => x.id === skill.id); if (item) item.processId = event.target.value; })}>
                  {draft.processes.map((process) => <option value={process.id} key={process.id}>{process.name}</option>)}
                </select>,
                <input className="ep-comp-input" value={skill.name} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.skills.find((x) => x.id === skill.id); if (item) item.name = event.target.value; })} />,
                <input className="ep-comp-input" value={skill.description} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.skills.find((x) => x.id === skill.id); if (item) item.description = event.target.value; })} />,
                <select className="ep-comp-input" value={skill.courseChapterIndex} disabled={readOnly} onChange={(event) => patch((m) => { const item = m.skills.find((x) => x.id === skill.id); if (item) item.courseChapterIndex = Number(event.target.value); })}>
                  {(courseChapters.length ? courseChapters : [{ title: "未映射章节" }]).map((chapter, index) => <option value={index} key={`${chapter.title}-${index}`}>{index + 1}. {chapter.title}</option>)}
                </select>,
                <input className="ep-comp-input" value={skill.assessmentMethod} disabled={readOnly} placeholder="待设计" onChange={(event) => patch((m) => { const item = m.skills.find((x) => x.id === skill.id); if (item) item.assessmentMethod = event.target.value; })} />,
                readOnly ? null : <button className="ep-comp-del" onClick={() => removeSkill(skill.id)}><Trash2 size={14} /></button>,
              ],
            }))}
          />
        </div>
      )}

      {tab === "mapping" && (
        <div className="ep-comp-map-list">
          <div className="ep-comp-builder-tip">
            <AlertCircle size={15} />
            <span>给每个技能点勾选它支撑的能力点，并补充知识点与评价方式。没有能力点或知识点的技能点会出现在“图谱体检”中。</span>
          </div>
          {draft.skills.map((skill) => (
            <SkillMappingCard
              key={skill.id}
              skill={skill}
              model={draft}
              readOnly={readOnly}
              courseChapters={courseChapters}
              onPatch={patch}
            />
          ))}
          {!draft.skills.length && <div className="ep-comp-builder-empty"><p>还没有技能点，请先在“课程结构”中添加。</p></div>}
        </div>
      )}

      {tab === "health" && diagnostics && (
        <div className="ep-comp-builder-tables">
          <div className="ep-comp-health-metrics">
            <div><small>能力点</small><b>{diagnostics.metrics.points}</b></div>
            <div><small>已落任务</small><b>{diagnostics.metrics.mappedPoints}</b></div>
            <div><small>已设考核</small><b>{diagnostics.metrics.assessedSkills}<em>/{diagnostics.metrics.skills}</em></b></div>
            <div><small>缺知识点</small><b>{diagnostics.metrics.skills - diagnostics.metrics.knowledgeSkills}</b></div>
          </div>
          <section className="ep-comp-builder-card">
            <div className="ep-comp-builder-card-head"><b>结构性问题</b><span>{diagnostics.modelIssues.length} 项</span></div>
            {diagnostics.modelIssues.map((issue) => (
              <button
                className={`ep-comp-issue is-${issue.severity}`}
                key={issue.id}
                onClick={() => setTab(issue.type === "course" ? "work" : "mapping")}
              >
                <AlertCircle size={14} />
                <span>{issue.targetName}<em>去处理</em></span>
                <small>{issue.message}</small>
              </button>
            ))}
            {!diagnostics.modelIssues.length && <div className="ep-comp-empty-row"><CheckCircle2 size={15} />结构完整，可以发布</div>}
          </section>
        </div>
      )}

      {importOpen && (
        <ImportDialog
          jobs={jobs}
          scenes={jobScenes}
          courses={jobCourses}
          jobId={importJobId}
          sceneId={importSceneId}
          courseId={importCourseId}
          onJob={(id) => {
            setImportJobId(id);
            setImportSceneId(scenes.find((item) => item.jobId === id)?.id ?? "");
            setImportCourseId(courses.find((item) => item.jobId === id)?.id ?? "");
          }}
          onScene={setImportSceneId}
          onCourse={setImportCourseId}
          onCancel={() => setImportOpen(false)}
          onConfirm={generate}
        />
      )}
    </div>
  );
}

function EditableTable({
  title,
  count,
  headers,
  rows,
  onAdd,
}: {
  title: string;
  count: number;
  headers: string[];
  rows: { key: string; cells: ReactNode[] }[];
  onAdd?: () => void;
}) {
  return (
    <section className="ep-comp-builder-card">
      <div className="ep-comp-builder-card-head">
        <b>{title}</b>
        <span>{count} 项</span>
        {onAdd && <button className="ep-comp-add" onClick={onAdd}><Plus size={14} />添加</button>}
      </div>
      <div className="ep-comp-builder-table">
        <table>
          <thead><tr>{headers.map((header, index) => <th key={`${header}-${index}`}>{header}</th>)}</tr></thead>
          <tbody>
            {rows.map((row) => <tr key={row.key}>{row.cells.map((cell, index) => <td key={`${row.key}-${index}`}>{cell}</td>)}</tr>)}
          </tbody>
        </table>
        {!rows.length && <div className="ep-comp-table-empty">暂无数据</div>}
      </div>
    </section>
  );
}

function SkillMappingCard({
  skill,
  model,
  readOnly,
  courseChapters,
  onPatch,
}: {
  skill: SkillPoint;
  model: CompetencyModel;
  readOnly: boolean;
  courseChapters: { title: string }[];
  onPatch: (fn: (model: CompetencyModel) => void) => void;
}) {
  const [knowledge, setKnowledge] = useState("");
  const process = model.processes.find((item) => item.id === skill.processId);
  const task = process ? model.tasks.find((item) => item.id === process.taskId) : undefined;
  const links = model.knowledgeLinks.filter((item) => item.skillId === skill.id);

  const togglePoint = (pointId: string) => {
    if (readOnly) return;
    onPatch((m) => {
      const item = m.skills.find((x) => x.id === skill.id);
      if (!item) return;
      item.abilityPointIds = item.abilityPointIds.includes(pointId)
        ? item.abilityPointIds.filter((id) => id !== pointId)
        : [...item.abilityPointIds, pointId];
    });
  };

  const addKnowledge = () => {
    if (readOnly || !knowledge.trim()) return;
    onPatch((m) => {
      m.knowledgeLinks.push({
        id: `kl-${crypto.randomUUID().slice(0, 8)}`,
        skillId: skill.id,
        name: knowledge.trim(),
        strength: "medium",
      });
    });
    setKnowledge("");
  };

  const setStrength = (link: KnowledgeLink, strength: SupportStrength) => {
    if (readOnly) return;
    onPatch((m) => {
      const item = m.knowledgeLinks.find((x) => x.id === link.id);
      if (item) item.strength = strength;
    });
  };

  const removeLink = (id: string) => {
    if (readOnly) return;
    onPatch((m) => { m.knowledgeLinks = m.knowledgeLinks.filter((x) => x.id !== id); });
  };

  return (
    <section className="ep-comp-map-card">
      <header>
        <div>
          <b>{skill.name}</b>
          <small>{task?.name ?? "未关联任务"} · {process?.name ?? "未关联流程"} · 第 {(skill.courseChapterIndex ?? 0) + 1} 章</small>
        </div>
        <Tag tone={skill.assessmentMethod ? "success" : "warning"}>{skill.assessmentMethod || "待设计考核"}</Tag>
      </header>
      <div className="ep-comp-map-row">
        <span>课程章节</span>
        <select
          className="ep-comp-input"
          value={skill.courseChapterIndex}
          disabled={readOnly}
          onChange={(event) => onPatch((m) => { const item = m.skills.find((x) => x.id === skill.id); if (item) item.courseChapterIndex = Number(event.target.value); })}
        >
          {(courseChapters.length ? courseChapters : [{ title: "未映射章节" }]).map((chapter, index) => <option value={index} key={`${chapter.title}-${index}`}>{index + 1}. {chapter.title}</option>)}
        </select>
      </div>
      <div className="ep-comp-map-row">
        <span>评价方式</span>
        <input
          className="ep-comp-input"
          value={skill.assessmentMethod}
          disabled={readOnly}
          placeholder="例如：任务成果评审"
          onChange={(event) => onPatch((m) => { const item = m.skills.find((x) => x.id === skill.id); if (item) item.assessmentMethod = event.target.value; })}
        />
      </div>
      <div className="ep-comp-map-row">
        <span>支撑能力点</span>
        <div className="ep-comp-chips">
          {model.points.map((point) => (
            <button
              type="button"
              key={point.id}
              className={`ep-comp-chip ${skill.abilityPointIds.includes(point.id) ? "is-on" : ""}`}
              onClick={() => togglePoint(point.id)}
              disabled={readOnly}
            >
              {point.name}
            </button>
          ))}
        </div>
      </div>
      <div className="ep-comp-map-row">
        <span>知识点</span>
        <div className="ep-comp-knowledge">
          {links.map((link) => (
            <div className="ep-comp-knowledge-row" key={link.id}>
              <input className="ep-comp-input" value={link.name} disabled={readOnly} onChange={(event) => onPatch((m) => { const item = m.knowledgeLinks.find((x) => x.id === link.id); if (item) item.name = event.target.value; })} />
              <select className="ep-comp-input" value={link.strength} disabled={readOnly} onChange={(event) => setStrength(link, event.target.value as SupportStrength)}>
                {STRENGTH_OPTIONS.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
              </select>
              {!readOnly && <button className="ep-comp-del" onClick={() => removeLink(link.id)}><Trash2 size={13} /></button>}
            </div>
          ))}
          {!readOnly && (
            <div className="ep-comp-knowledge-add">
              <input className="ep-comp-input" value={knowledge} placeholder="补充知识点名称" onChange={(event) => setKnowledge(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") addKnowledge(); }} />
              <button className="ep-comp-add" onClick={addKnowledge}><Plus size={13} />添加</button>
            </div>
          )}
          {!links.length && readOnly && <span className="ep-comp-muted">待补充</span>}
        </div>
      </div>
    </section>
  );
}

function ImportDialog({
  jobs,
  scenes,
  courses,
  jobId,
  sceneId,
  courseId,
  onJob,
  onScene,
  onCourse,
  onCancel,
  onConfirm,
}: {
  jobs: ReturnType<typeof publishedJobs>;
  scenes: ReturnType<typeof publishedScenes>;
  courses: ReturnType<typeof publishedCourses>;
  jobId: string;
  sceneId: string;
  courseId: string;
  onJob: (id: string) => void;
  onScene: (id: string) => void;
  onCourse: (id: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="ep-comp-dialog" role="dialog" aria-modal="true" aria-label="从岗位和场景导入能力图谱">
      <div className="ep-comp-dialog-card">
        <header><b>从岗位与场景导入</b><button onClick={onCancel}>×</button></header>
        <p>选择岗位、实践场景和课程，生成一份能力图谱草稿。导入只生成骨架，知识点和评价方式需要继续补充。</p>
        <label className="ep-comp-dialog-field">岗位
          <select className="ep-comp-input" value={jobId} onChange={(event) => onJob(event.target.value)}>
            {jobs.map((job) => <option value={job.id} key={job.id}>{job.name}</option>)}
          </select>
        </label>
        <label className="ep-comp-dialog-field">实践场景
          <select className="ep-comp-input" value={sceneId} onChange={(event) => onScene(event.target.value)}>
            {scenes.map((scene) => <option value={scene.id} key={scene.id}>{scene.name}</option>)}
          </select>
        </label>
        <label className="ep-comp-dialog-field">课程
          <select className="ep-comp-input" value={courseId} onChange={(event) => onCourse(event.target.value)}>
            {courses.map((course) => <option value={course.id} key={course.id}>{course.name}</option>)}
          </select>
        </label>
        <footer>
          <button className="ep-button secondary" onClick={onCancel}>取消</button>
          <button className="ep-button" onClick={onConfirm} disabled={!jobId || !sceneId || !courseId}><Upload size={14} />生成草稿</button>
        </footer>
      </div>
    </div>
  );
}
