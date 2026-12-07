import {
  abilityScores,
  classMetrics,
  dimensions,
  publishedCourses,
  taskSubmissionFor,
  type EnterpriseWorkspaceState,
} from "@/lib/enterprise-workspace";
import type { KgGraphData, KgGraphLink, KgGraphNode, NodeTypeMeta } from "@/components/knowledge-graph/types";
import { COURSE_CHAPTERS } from "./seed";
import type {
  ClosureStatus,
  CompetencyDiagnostics,
  CompetencyDomain,
  CompetencyIssue,
  CompetencyModel,
  CompetencyPoint,
  CompetencyUnit,
  KnowledgeLink,
  MasteryInfo,
  MatrixRow,
  SkillPoint,
  SupportStrength,
  WorkProcess,
  WorkTask,
} from "./types";

export const CLASS_AVERAGE_ID = "class-average";

interface CompetencyIndex {
  domainById: Map<string, CompetencyDomain>;
  unitById: Map<string, CompetencyUnit>;
  pointById: Map<string, CompetencyPoint>;
  taskById: Map<string, WorkTask>;
  processById: Map<string, WorkProcess>;
  skillById: Map<string, SkillPoint>;
  unitsByDomain: Map<string, CompetencyUnit[]>;
  pointsByUnit: Map<string, CompetencyPoint[]>;
  processesByTask: Map<string, WorkProcess[]>;
  skillsByProcess: Map<string, SkillPoint[]>;
  skillsByPoint: Map<string, string[]>;
  knowledgeBySkill: Map<string, KnowledgeLink[]>;
}

function pushToMap<T>(map: Map<string, T[]>, key: string, value: T) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

export function indexModel(model: CompetencyModel): CompetencyIndex {
  const index: CompetencyIndex = {
    domainById: new Map(model.domains.map((item) => [item.id, item])),
    unitById: new Map(model.units.map((item) => [item.id, item])),
    pointById: new Map(model.points.map((item) => [item.id, item])),
    taskById: new Map(model.tasks.map((item) => [item.id, item])),
    processById: new Map(model.processes.map((item) => [item.id, item])),
    skillById: new Map(model.skills.map((item) => [item.id, item])),
    unitsByDomain: new Map(),
    pointsByUnit: new Map(),
    processesByTask: new Map(),
    skillsByProcess: new Map(),
    skillsByPoint: new Map(),
    knowledgeBySkill: new Map(),
  };

  model.units.forEach((item) => pushToMap(index.unitsByDomain, item.domainId, item));
  model.points.forEach((item) => pushToMap(index.pointsByUnit, item.unitId, item));
  model.processes.forEach((item) => pushToMap(index.processesByTask, item.taskId, item));
  model.skills.forEach((item) => {
    pushToMap(index.skillsByProcess, item.processId, item);
    item.abilityPointIds.forEach((pointId) => pushToMap(index.skillsByPoint, pointId, item.id));
  });
  model.processes.forEach((item) => {
    index.skillsByProcess.set(item.id, index.skillsByProcess.get(item.id) ?? []);
  });
  model.knowledgeLinks.forEach((item) => pushToMap(index.knowledgeBySkill, item.skillId, item));
  return index;
}

/** 能力模型对应的课程章节，优先读取当前项目已发布课程，缺失时回退到种子章节 */
function modelChapters(state: EnterpriseWorkspaceState, model: CompetencyModel) {
  return publishedCourses(state)
    .find((course) => course.id === model.courseId)
    ?.chapters.map((chapter) => chapter.title) ?? COURSE_CHAPTERS;
}

function getDomainOfPoint(index: CompetencyIndex, point: CompetencyPoint) {
  const unit = index.unitById.get(point.unitId);
  return unit ? index.domainById.get(unit.domainId) : undefined;
}

function getPointSkills(index: CompetencyIndex, pointId: string) {
  return (index.skillsByPoint.get(pointId) ?? [])
    .map((id) => index.skillById.get(id))
    .filter((item): item is SkillPoint => Boolean(item));
}

function getPointTasks(index: CompetencyIndex, pointId: string) {
  const taskIds = new Set<string>();
  getPointSkills(index, pointId).forEach((skill) => {
    const process = index.processById.get(skill.processId);
    if (process) taskIds.add(process.taskId);
  });
  return [...taskIds]
    .map((id) => index.taskById.get(id))
    .filter((item): item is WorkTask => Boolean(item))
    .sort((a, b) => a.courseChapterIndex - b.courseChapterIndex);
}

function getPointKnowledge(index: CompetencyIndex, pointId: string) {
  const byName = new Map<string, KnowledgeLink>();
  const order: Record<SupportStrength, number> = { strong: 0, medium: 1, weak: 2 };
  getPointSkills(index, pointId).forEach((skill) => {
    (index.knowledgeBySkill.get(skill.id) ?? []).forEach((link) => {
      const current = byName.get(link.name);
      if (!current || order[link.strength] < order[current.strength]) byName.set(link.name, link);
    });
  });
  return [...byName.values()].sort((a, b) => order[a.strength] - order[b.strength]);
}

function getPointCourseChapters(index: CompetencyIndex, pointId: string, chapters: string[]) {
  const titles = new Set<string>();
  getPointSkills(index, pointId).forEach((skill) => {
    const title = chapters[skill.courseChapterIndex];
    if (title) titles.add(title);
  });
  return [...titles];
}

function getPointAssessments(index: CompetencyIndex, pointId: string) {
  return [...new Set(
    getPointSkills(index, pointId)
      .map((skill) => skill.assessmentMethod)
      .filter(Boolean),
  )];
}

function profileScore(
  index: CompetencyIndex,
  point: CompetencyPoint,
  state: EnterpriseWorkspaceState,
  studentId: string,
) {
  const domain = getDomainOfPoint(index, point);
  if (!domain) return undefined;
  if (studentId === CLASS_AVERAGE_ID) return classMetrics(state).abilities[domain.dimension] || undefined;
  if (studentId === state.activeStudentId) return abilityScores(state, studentId)[domain.dimension] || undefined;
  const learner = state.classmates.find((item) => item.id === studentId);
  return learner?.abilityScores[domain.dimension] || undefined;
}

function evidenceScore(state: EnterpriseWorkspaceState, task: WorkTask, studentId: string) {
  if (studentId !== state.activeStudentId) return undefined;
  const submission = taskSubmissionFor(state, task.sceneId, task.sceneTaskId, studentId);
  if (!submission || submission.status !== "已通过") return undefined;
  const review = submission.reviews[submission.reviews.length - 1];
  return review?.total;
}

function getPointMastery(
  index: CompetencyIndex,
  point: CompetencyPoint,
  state: EnterpriseWorkspaceState,
  studentId: string,
): MasteryInfo {
  const tasks = getPointTasks(index, point.id);
  const scores = tasks
    .map((task) => evidenceScore(state, task, studentId))
    .filter((score): score is number => typeof score === "number");
  if (scores.length) {
    const score = Math.round(scores.reduce((sum, item) => sum + item, 0) / scores.length);
    return {
      score,
      type: "evidence",
      evidenceCount: scores.length,
      taskCount: tasks.length,
      partial: scores.length < tasks.length,
    };
  }
  const profile = profileScore(index, point, state, studentId);
  return {
    score: profile ?? 0,
    type: profile ? "profile" : "none",
    evidenceCount: 0,
    taskCount: tasks.length,
    partial: false,
  };
}

function closureStatus(mastery: MasteryInfo, tasks: WorkTask[], skills: SkillPoint[], assessments: string[]): ClosureStatus {
  if (!tasks.length || !skills.length) return "待补图";
  if (!assessments.length) return "待评价";
  if (mastery.type !== "evidence") return "待证据";
  return "已闭环";
}

export function buildMatrixRows(
  model: CompetencyModel,
  index: CompetencyIndex,
  state: EnterpriseWorkspaceState,
  studentId: string,
): MatrixRow[] {
  const chapters = modelChapters(state, model);
  return model.points
    .map((point) => {
      const unit = index.unitById.get(point.unitId);
      const domain = unit ? index.domainById.get(unit.domainId) : undefined;
      if (!unit || !domain) return undefined;
      const tasks = getPointTasks(index, point.id);
      const skills = getPointSkills(index, point.id);
      const knowledge = getPointKnowledge(index, point.id);
      const courseChapters = getPointCourseChapters(index, point.id, chapters);
      const assessments = getPointAssessments(index, point.id);
      const mastery = getPointMastery(index, point, state, studentId);
      return {
        point,
        domain,
        unit,
        tasks,
        skills,
        knowledge,
        courseChapter: courseChapters.join(" / "),
        assessments,
        mastery,
        status: closureStatus(mastery, tasks, skills, assessments),
      };
    })
    .filter((row): row is MatrixRow => Boolean(row));
}

export function getDiagnostics(
  model: CompetencyModel,
  index: CompetencyIndex,
  state: EnterpriseWorkspaceState,
  studentId: string,
): CompetencyDiagnostics {
  const rows = buildMatrixRows(model, index, state, studentId);
  const chapters = modelChapters(state, model);
  const modelIssues: CompetencyIssue[] = [];
  const studentGaps: CompetencyIssue[] = [];

  rows.forEach((row) => {
    if (!row.skills.length || !row.tasks.length) {
      modelIssues.push({
        id: `issue-point-${row.point.id}`,
        type: "ability",
        severity: "high",
        targetId: `point:${row.point.id}`,
        targetName: row.point.name,
        message: "能力点尚未落到技能点和真实工作任务，课程中无法被训练。",
      });
    }
    if (row.mastery.type !== "evidence" && studentId !== CLASS_AVERAGE_ID) {
      studentGaps.push({
        id: `gap-point-${row.point.id}`,
        type: "evidence",
        severity: row.mastery.type === "profile" ? "low" : "medium",
        targetId: `point:${row.point.id}`,
        targetName: row.point.name,
        message: row.mastery.type === "profile"
          ? "当前只有能力画像，尚无任务级证据。"
          : "尚无学习证据与画像数据。",
        sceneId: row.tasks[0]?.sceneId,
      });
    }
  });

  model.skills.forEach((skill) => {
    if (!skill.assessmentMethod) {
      modelIssues.push({
        id: `issue-skill-assess-${skill.id}`,
        type: "skill",
        severity: "medium",
        targetId: `skill:${skill.id}`,
        targetName: skill.name,
        message: "技能点尚未设计考核方式，无法判断学生是否掌握。",
      });
    }
    const knowledge = index.knowledgeBySkill.get(skill.id) ?? [];
    if (!knowledge.length) {
      modelIssues.push({
        id: `issue-skill-knowledge-${skill.id}`,
        type: "knowledge",
        severity: "medium",
        targetId: `skill:${skill.id}`,
        targetName: skill.name,
        message: "技能点缺少知识点支撑，教学时容易变成纯操作演示。",
      });
    } else if (knowledge.every((item) => item.strength === "weak")) {
      modelIssues.push({
        id: `issue-skill-weak-${skill.id}`,
        type: "knowledge",
        severity: "low",
        targetId: `skill:${skill.id}`,
        targetName: skill.name,
        message: "知识点支撑均为弱支撑，建议补充核心概念或原理。",
      });
    }
  });

  chapters.forEach((title, chapterIndex) => {
    if (!model.skills.some((skill) => skill.courseChapterIndex === chapterIndex)) {
      modelIssues.push({
        id: `issue-chapter-${chapterIndex}`,
        type: "course",
        severity: "low",
        targetId: `course:${model.courseId}`,
        targetName: title,
        message: "课程章节尚未承载任何技能点，可能是纯理论章节或待补内容。",
      });
    }
  });

  return {
    metrics: {
      points: rows.length,
      mappedPoints: rows.filter((row) => row.skills.length && row.tasks.length).length,
      assessedPoints: rows.filter((row) => row.assessments.length).length,
      evidencePoints: rows.filter((row) => row.mastery.type === "evidence").length,
      skills: model.skills.length,
      assessedSkills: model.skills.filter((skill) => skill.assessmentMethod).length,
      knowledgeSkills: model.skills.filter((skill) => (index.knowledgeBySkill.get(skill.id) ?? []).length).length,
    },
    modelIssues,
    studentGaps,
  };
}

export function getStudentOptions(state: EnterpriseWorkspaceState) {
  return [
    { id: state.activeStudentId, name: state.resume.name || "当前学生" },
    { id: CLASS_AVERAGE_ID, name: "班级平均" },
    ...state.classmates.slice(0, 4).map((item) => ({ id: item.id, name: item.name })),
  ];
}

export interface EvidenceItem {
  id: string;
  taskName: string;
  score: number;
  submittedAt: string;
  reviewer: string;
  comment: string;
}

export function getEvidenceItems(
  model: CompetencyModel,
  state: EnterpriseWorkspaceState,
  studentId: string,
): EvidenceItem[] {
  if (studentId !== state.activeStudentId) return [];
  return model.tasks
    .map((task) => {
      const submission = taskSubmissionFor(state, task.sceneId, task.sceneTaskId, studentId);
      if (!submission || submission.status !== "已通过") return undefined;
      const review = submission.reviews[submission.reviews.length - 1];
      if (!review) return undefined;
      return {
        id: submission.id,
        taskName: task.name,
        score: review.total,
        submittedAt: review.reviewedAt,
        reviewer: review.reviewer,
        comment: review.comment,
      };
    })
    .filter((item): item is EvidenceItem => Boolean(item));
}

export function getDomainScore(
  model: CompetencyModel,
  index: CompetencyIndex,
  state: EnterpriseWorkspaceState,
  studentId: string,
  domainId: string,
) {
  const points = model.points.filter((point) => index.unitById.get(point.unitId)?.domainId === domainId);
  const scores = points
    .map((point) => getPointMastery(index, point, state, studentId))
    .filter((item) => item.type !== "none")
    .map((item) => item.score);
  if (!scores.length) return 0;
  return Math.round(scores.reduce((sum, item) => sum + item, 0) / scores.length);
}

// ---------------------------------------------------------------------------
// 3D 图谱
// ---------------------------------------------------------------------------

export const ABILITY_GRAPH_NODE_TYPES: NodeTypeMeta[] = [
  { key: "COMP_JOB", label: "岗位", color: "#12496f", val: 34, rank: 0, shape: "icosahedron" },
  { key: "COMP_DOMAIN", label: "能力领域", color: "#1f6b5e", val: 24, rank: 1, shape: "sphere" },
  { key: "COMP_UNIT", label: "能力单元", color: "#b3611f", val: 17, rank: 2, shape: "sphere" },
  { key: "COMP_POINT", label: "能力点", color: "#5b6b78", val: 13, rank: 3, shape: "octahedron" },
];

export function nodeId(kind: string, id: string) {
  return `${kind}:${id}`;
}

/** 选中节点可能来自另一个模型，解析为当前模型可命中的节点 */
export function resolveActiveNodeId(model: CompetencyModel, selectedId: string) {
  const known = new Set([
    nodeId("job", model.jobId),
    ...model.domains.map((item) => nodeId("domain", item.id)),
    ...model.units.map((item) => nodeId("unit", item.id)),
    ...model.points.map((item) => nodeId("point", item.id)),
  ]);
  if (known.has(selectedId)) return selectedId;
  if (model.points[0]) return nodeId("point", model.points[0].id);
  if (model.domains[0]) return nodeId("domain", model.domains[0].id);
  return "";
}

export function buildAbilityGraph(
  model: CompetencyModel,
  index: CompetencyIndex,
  state: EnterpriseWorkspaceState,
  studentId: string,
): KgGraphData {
  const nodes: KgGraphNode[] = [
    {
      id: nodeId("job", model.jobId),
      name: model.jobName,
      nodeType: "COMP_JOB",
      payload: { kind: "job" },
    },
  ];
  const links: KgGraphLink[] = [];

  model.domains.forEach((domain) => {
    links.push({ source: nodeId("job", model.jobId), target: nodeId("domain", domain.id), value: "要求能力" });
    nodes.push({
      id: nodeId("domain", domain.id),
      name: domain.name,
      nodeType: "COMP_DOMAIN",
      payload: { kind: "domain" },
    });
    (index.unitsByDomain.get(domain.id) ?? []).forEach((unit) => {
      nodes.push({
        id: nodeId("unit", unit.id),
        name: unit.name,
        nodeType: "COMP_UNIT",
        payload: { kind: "unit" },
      });
      links.push({ source: nodeId("domain", domain.id), target: nodeId("unit", unit.id), value: "包含能力单元" });
      (index.pointsByUnit.get(unit.id) ?? []).forEach((point) => {
        const mastery = getPointMastery(index, point, state, studentId);
        nodes.push({
          id: nodeId("point", point.id),
          name: point.name,
          nodeType: "COMP_POINT",
          payload: {
            kind: "point",
            score: mastery.type === "none" ? undefined : mastery.score,
            masteryType: mastery.type,
          },
        });
        links.push({ source: nodeId("unit", unit.id), target: nodeId("point", point.id), value: "包含能力点" });
      });
    });
  });

  return { nodes, links };
}

export function competencyNodeTooltip(node: KgGraphNode) {
  const payload = node.payload as { kind?: string; score?: number; masteryType?: string } | undefined;
  if (payload?.kind === "point" && typeof payload.score === "number") {
    return `${node.name}<br/>当前达成：${payload.score} 分${payload.masteryType === "profile" ? "（画像）" : ""}`;
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// 详情面板
// ---------------------------------------------------------------------------

interface DetailTag { label: string; tone?: string }
interface DetailMetric { label: string; value: string | number; tone?: string }
export interface DetailItem { name: string; note?: string; targetId?: string }
interface DetailGroup { label: string; items: DetailItem[] }

export interface NodeDetail {
  id: string;
  kind: string;
  title: string;
  subtitle: string;
  description?: string;
  tags: DetailTag[];
  metrics: DetailMetric[];
  groups: DetailGroup[];
  mastery?: MasteryInfo;
  /** 能力点关联的练习场景 id，供“去练习”跳转 */
  sceneId?: string;
}

function scoreTone(score: number) {
  if (score >= 85) return "success";
  if (score >= 70) return "warning";
  return "danger";
}

function pointScoreMetrics(index: CompetencyIndex, state: EnterpriseWorkspaceState, studentId: string, points: CompetencyPoint[]) {
  const masters = points
    .map((point) => getPointMastery(index, point, state, studentId))
    .filter((item) => item.type !== "none");
  if (!masters.length) return { score: 0, tone: "muted" };
  const score = Math.round(masters.reduce((sum, item) => sum + item.score, 0) / masters.length);
  return { score, tone: scoreTone(score) };
}

export function getNodeDetail(
  model: CompetencyModel,
  index: CompetencyIndex,
  state: EnterpriseWorkspaceState,
  nodeIdValue: string,
  studentId: string,
): NodeDetail | undefined {
  const [kind, ...rest] = nodeIdValue.split(":");
  const id = rest.join(":");
  const chapters = modelChapters(state, model);

  if (kind === "job") {
    const score = pointScoreMetrics(index, state, studentId, model.points);
    return {
      id: nodeIdValue,
      kind,
      title: model.jobName,
      subtitle: "岗位",
      description: `岗位能力要求来源于真实工作任务与跟岗挖掘记录：${model.source}。`,
      tags: [{ label: model.courseName, tone: "muted" }],
      metrics: [
        { label: "能力领域", value: model.domains.length },
        { label: "能力点", value: model.points.length },
        { label: "平均达成", value: score.score ? `${score.score} 分` : "—", tone: score.tone },
      ],
      groups: [
        { label: "能力领域", items: model.domains.map((domain) => ({ name: domain.name, targetId: nodeId("domain", domain.id) })) },
      ],
    };
  }

  if (kind === "domain") {
    const domain = index.domainById.get(id);
    if (!domain) return undefined;
    const units = index.unitsByDomain.get(domain.id) ?? [];
    const points = model.points.filter((point) => units.some((unit) => unit.id === point.unitId));
    const score = pointScoreMetrics(index, state, studentId, points);
    return {
      id: nodeIdValue,
      kind,
      title: domain.name,
      subtitle: "能力领域",
      description: domain.description,
      tags: [{ label: dimensions[domain.dimension] ?? "综合能力" }],
      metrics: [
        { label: "能力单元", value: units.length },
        { label: "能力点", value: points.length },
        { label: "平均达成", value: score.score ? `${score.score} 分` : "—", tone: score.tone },
      ],
      groups: [
        { label: "能力单元", items: units.map((unit) => ({ name: unit.name, targetId: nodeId("unit", unit.id) })) },
        { label: "能力点", items: points.map((point) => ({ name: point.name, note: point.level, targetId: nodeId("point", point.id) })) },
      ],
    };
  }

  if (kind === "unit") {
    const unit = index.unitById.get(id);
    if (!unit) return undefined;
    const domain = index.domainById.get(unit.domainId);
    const points = index.pointsByUnit.get(unit.id) ?? [];
    const score = pointScoreMetrics(index, state, studentId, points);
    return {
      id: nodeIdValue,
      kind,
      title: unit.name,
      subtitle: "能力单元",
      description: unit.description,
      tags: domain ? [{ label: domain.name }] : [],
      metrics: [
        { label: "能力点", value: points.length },
        { label: "平均达成", value: score.score ? `${score.score} 分` : "—", tone: score.tone },
      ],
      groups: [
        { label: "能力点", items: points.map((point) => ({ name: point.name, note: point.level, targetId: nodeId("point", point.id) })) },
      ],
    };
  }

  if (kind === "point") {
    const point = index.pointById.get(id);
    if (!point) return undefined;
    const unit = index.unitById.get(point.unitId);
    const domain = unit ? index.domainById.get(unit.domainId) : undefined;
    const tasks = getPointTasks(index, point.id);
    const skills = getPointSkills(index, point.id);
    const knowledge = getPointKnowledge(index, point.id);
    const courseChapters = getPointCourseChapters(index, point.id, chapters);
    const assessments = getPointAssessments(index, point.id);
    const mastery = getPointMastery(index, point, state, studentId);
    return {
      id: nodeIdValue,
      kind,
      title: point.name,
      subtitle: `能力点 · ${point.level}`,
      description: point.description,
      tags: [
        ...(domain ? [{ label: domain.name }] : []),
        { label: `权重 ${point.weight}%`, tone: "muted" },
      ],
      metrics: [
        { label: "当前达成", value: mastery.type === "none" ? "—" : `${mastery.score} 分`, tone: mastery.type === "none" ? "muted" : scoreTone(mastery.score) },
        { label: "任务证据", value: `${mastery.evidenceCount}/${mastery.taskCount}` },
        { label: "技能点", value: skills.length },
      ],
      groups: [
        { label: "考核标准", items: [{ name: point.assessmentStandard }] },
        {
          label: "关联任务",
          items: tasks.map((task) => ({ name: task.name, note: chapters[task.courseChapterIndex] })),
        },
        {
          label: "技能点",
          items: skills.map((skill) => ({ name: skill.name, note: skill.assessmentMethod || "待设计考核" })),
        },
        {
          label: "知识点",
          items: knowledge.map((item) => ({ name: item.name, note: item.strength === "strong" ? "强支撑" : item.strength === "medium" ? "中支撑" : "弱支撑" })),
        },
        {
          label: "课程与评价",
          items: [
            ...courseChapters.map((chapter) => ({ name: chapter, note: "课程章节" })),
            ...assessments.map((method) => ({ name: method, note: "评价方式" })),
          ],
        },
      ],
      mastery,
      sceneId: tasks[0]?.sceneId,
    };
  }

  return undefined;
}
