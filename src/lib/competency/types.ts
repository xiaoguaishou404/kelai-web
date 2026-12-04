/** 能力层级：能力领域 -> 能力单元 -> 能力点 */
export type CompetencyPointLevel = "L2" | "L3" | "L4";

/** 能力—知识支撑强度 */
export type SupportStrength = "strong" | "medium" | "weak";

export interface CompetencyDomain {
  id: string;
  name: string;
  /** 对应现有 dimensions 的索引，用于复用学生能力画像 */
  dimension: number;
  description: string;
}

export interface CompetencyUnit {
  id: string;
  domainId: string;
  name: string;
  description: string;
}

export interface CompetencyPoint {
  id: string;
  unitId: string;
  name: string;
  description: string;
  level: CompetencyPointLevel;
  /** 在领域内的权重（0-100） */
  weight: number;
  /** 可观察、可考核的行为标准 */
  assessmentStandard: string;
}

export interface WorkProject {
  id: string;
  name: string;
  sceneId: string;
  description: string;
}

export interface WorkTask {
  id: string;
  projectId: string;
  /** 对应现有实践场景 id */
  sceneId: string;
  /** 对应现有场景任务 id，用于回填学生证据 */
  sceneTaskId: string;
  name: string;
  description: string;
  courseChapterIndex: number;
}

export interface WorkProcess {
  id: string;
  taskId: string;
  order: number;
  name: string;
  description: string;
}

export interface SkillPoint {
  id: string;
  processId: string;
  name: string;
  description: string;
  courseChapterIndex: number;
  /** 评价方式；为空表示尚未设计考核 */
  assessmentMethod: string;
  abilityPointIds: string[];
}

export interface KnowledgeLink {
  id: string;
  skillId: string;
  name: string;
  strength: SupportStrength;
}

export interface CompetencyModel {
  id: string;
  name: string;
  jobId: string;
  jobName: string;
  courseId: string;
  courseName: string;
  version: string;
  status: "草稿" | "待审核" | "已发布";
  updatedAt: string;
  /** 跟岗挖掘 / 企业标准来源 */
  source: string;
  domains: CompetencyDomain[];
  units: CompetencyUnit[];
  points: CompetencyPoint[];
  projects: WorkProject[];
  tasks: WorkTask[];
  processes: WorkProcess[];
  skills: SkillPoint[];
  knowledgeLinks: KnowledgeLink[];
}

export interface MasteryInfo {
  score: number;
  /** evidence=任务证据，profile=能力画像，none=暂无数据 */
  type: "evidence" | "profile" | "none";
  /** 有证据的任务数 / 关联任务数 */
  evidenceCount: number;
  taskCount: number;
  partial: boolean;
}

export type ClosureStatus = "已闭环" | "待评价" | "待证据" | "待补图";

export interface MatrixRow {
  point: CompetencyPoint;
  domain: CompetencyDomain;
  unit: CompetencyUnit;
  tasks: WorkTask[];
  skills: SkillPoint[];
  knowledge: KnowledgeLink[];
  courseChapter: string;
  assessments: string[];
  mastery: MasteryInfo;
  status: ClosureStatus;
}

export interface CompetencyIssue {
  id: string;
  type: "ability" | "skill" | "knowledge" | "course" | "evidence";
  severity: "high" | "medium" | "low";
  targetId: string;
  targetName: string;
  message: string;
  /** 证据缺口对应的练习场景，便于直接跳转 */
  sceneId?: string;
}

export interface CompetencyDiagnostics {
  metrics: {
    points: number;
    mappedPoints: number;
    assessedPoints: number;
    evidencePoints: number;
    skills: number;
    assessedSkills: number;
    knowledgeSkills: number;
  };
  modelIssues: CompetencyIssue[];
  studentGaps: CompetencyIssue[];
}
