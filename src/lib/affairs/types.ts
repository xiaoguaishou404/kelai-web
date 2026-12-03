import type { ApprovalIdentity } from "@/lib/platform-admin/types";

export type Term = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  weeksCount: number;
  isCurrent: boolean;
};

export type VenueType = "教室" | "机房" | "实验室" | "实训室" | "校外基地" | "其他";

export type Venue = {
  id: string;
  name: string;
  type: VenueType;
  capacity: number;
};

export type PeriodType = "morning_self" | "morning" | "afternoon" | "evening_self";

export type PeriodSlot = {
  id: string;
  name: string;
  type: PeriodType;
  sortOrder: number;
  startTime: string;
  endTime: string;
};

export type StaffTitle = {
  id: string;
  code: string;
  name: string;
  status: "启用" | "停用";
  createdAt: string;
};

export type UserRelation = {
  id: string;
  fromUserId: string;
  fromName: string;
  fromOrg: string;
  toUserId: string;
  toName: string;
  toOrg: string;
  type: "上下级" | "业务协同" | "管理关系" | "服务关系" | "项目参与" | "外部合作";
  createdAt: string;
};

export type ProgramStatus = "草稿" | "审批中" | "已通过" | "已驳回" | "已发布" | "已归档";
export type ProgramLevel = "中职" | "大专" | "本科";
export type ProgramItemType = "课程" | "场景" | "实践";
export type ProgramNature = "必修" | "选修";

export type ProgramItem = {
  id: string;
  type: ProgramItemType;
  refId: string;
  name: string;
  code: string;
  credits: number;
  hours: number;
  semester: number;
  nature: ProgramNature;
  sortOrder: number;
};

export type AffairsProgram = {
  id: string;
  code: string;
  name: string;
  majorId: string;
  entryYear: number;
  level: ProgramLevel;
  duration: number;
  description: string;
  targetJobIds: string[];
  items: ProgramItem[];
  status: ProgramStatus;
  batchId?: string;
  workflowId?: string;
  createdBy: string;
  updatedAt: string;
  publishedAt?: string;
};

export type PlanStatus = "草稿" | "审批中" | "已通过" | "已驳回" | "已发布" | "已归档";
export type PlanEntryStatus = "待排课" | "已排课";

export type PlanEntry = {
  id: string;
  type: ProgramItemType;
  refId: string;
  name: string;
  code: string;
  nature: ProgramNature;
  credits: number;
  hours: number;
  weekHours: number;
  startWeek: number;
  endWeek: number;
  weekPattern: "all" | "odd" | "even";
  classIds: string[];
  teacherId: string;
  venueType: VenueType | "";
  status: PlanEntryStatus;
};

export type AffairsTeachingPlan = {
  id: string;
  code: string;
  name: string;
  programId: string;
  termId: string;
  majorId: string;
  entryYear: number;
  status: PlanStatus;
  entries: PlanEntry[];
  batchId?: string;
  workflowId?: string;
  generatedAt: string;
  confirmedAt?: string;
};

export type ScheduleStatus = "草稿" | "已发布";
export type ScheduleSource = "手动" | "自动" | "导入";

export type AffairsSchedule = {
  id: string;
  termId: string;
  planEntryId: string;
  courseName: string;
  courseCode: string;
  type: ProgramItemType;
  classIds: string[];
  teacherId: string;
  dayOfWeek: number;
  periodIds: string[];
  startWeek: number;
  endWeek: number;
  weekPattern: "all" | "odd" | "even";
  venueId: string;
  status: ScheduleStatus;
  source: ScheduleSource;
  version: number;
  createdAt: string;
};

export type AffairsWorkflow = {
  id: string;
  name: string;
  description: string;
  steps: { name: string; identity: ApprovalIdentity }[];
  majorIds: string[];
  status: "启用" | "停用";
  createdAt: string;
};

export type AffairsBatch = {
  id: string;
  name: string;
  code: string;
  workflowId: string;
  status: "开放中" | "已截止";
  createdAt: string;
};

export type ApprovalTargetType = "program" | "plan";
export type ApprovalStatus = "审批中" | "已通过" | "已驳回";
export type ApprovalStepState = "pending" | "approved" | "rejected";

export type AffairsApprovalStep = {
  name: string;
  identity: ApprovalIdentity;
  state: ApprovalStepState;
  actor?: string;
  note?: string;
  at?: string;
};

export type AffairsApproval = {
  id: string;
  targetType: ApprovalTargetType;
  targetId: string;
  targetName: string;
  code: string;
  batchId?: string;
  workflowId: string;
  submittedBy: string;
  submittedAt: string;
  status: ApprovalStatus;
  currentStep: number;
  steps: AffairsApprovalStep[];
};

export type AffairsState = {
  terms: Term[];
  venues: Venue[];
  periodSlots: PeriodSlot[];
  titles: StaffTitle[];
  relations: UserRelation[];
  programs: AffairsProgram[];
  teachingPlans: AffairsTeachingPlan[];
  schedules: AffairsSchedule[];
  workflows: AffairsWorkflow[];
  batches: AffairsBatch[];
  approvals: AffairsApproval[];
  publishedVersions: Record<string, number>;
};
