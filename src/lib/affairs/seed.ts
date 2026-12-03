import { courses, scenes } from "@/lib/enterprise-workspace/catalog";
import type {
  AffairsApproval,
  AffairsBatch,
  AffairsProgram,
  AffairsSchedule,
  AffairsState,
  AffairsTeachingPlan,
  AffairsWorkflow,
  PeriodSlot,
  ProgramItem,
  ProgramItemType,
  Term,
  Venue,
} from "./types";

const seededAt = "2026-11-18 16:40";

const nameOf = (type: ProgramItemType, refId: string) => {
  if (type === "课程") return courses.find((item) => item.id === refId)?.name ?? refId;
  if (type === "场景") return scenes.find((item) => item.id === refId)?.name ?? refId;
  return refId;
};

const itemCode = (type: ProgramItemType, refId: string) => {
  if (type === "课程") return `KC-${refId.replace("course-", "").padStart(3, "0")}`;
  if (type === "场景") return `CJ-${refId.toUpperCase()}`;
  return `SJ-${refId.replace(/\D/g, "").slice(-3).padStart(3, "0")}`;
};

const item = (
  type: "课程" | "场景",
  refId: string,
  credits: number,
  hours: number,
  semester: number,
  sortOrder: number,
  nature: ProgramItem["nature"] = "必修",
): ProgramItem => ({
  id: `pitem-${type}-${refId}`,
  type,
  refId,
  name: nameOf(type, refId),
  code: itemCode(type, refId),
  credits,
  hours,
  semester,
  nature,
  sortOrder,
});

const practiceItem = (
  name: string,
  code: string,
  credits: number,
  hours: number,
  semester: number,
  sortOrder: number,
  nature: ProgramItem["nature"] = "必修",
): ProgramItem => ({
  id: `pitem-practice-${code}`,
  type: "实践",
  refId: code,
  name,
  code,
  credits,
  hours,
  semester,
  nature,
  sortOrder,
});

const terms: Term[] = [
  { id: "term-2025-1", name: "2025 第一学期", startDate: "2025-09-01", endDate: "2026-01-12", weeksCount: 18, isCurrent: false },
  { id: "term-2025-2", name: "2025 第二学期", startDate: "2026-02-23", endDate: "2026-06-29", weeksCount: 18, isCurrent: false },
  { id: "term-2026-1", name: "2026 第一学期", startDate: "2026-09-01", endDate: "2027-01-11", weeksCount: 18, isCurrent: true },
  { id: "term-2026-2", name: "2026 第二学期", startDate: "2027-02-22", endDate: "2027-06-28", weeksCount: 18, isCurrent: false },
];

const venues: Venue[] = [
  { id: "venue-1", name: "博学楼 101 教室", type: "教室", capacity: 60 },
  { id: "venue-2", name: "网络分析机房 A203", type: "机房", capacity: 50 },
  { id: "venue-3", name: "6B201 机房", type: "机房", capacity: 60 },
  { id: "venue-4", name: "网络安全实验室 402", type: "实验室", capacity: 28 },
  { id: "venue-5", name: "网络流量实训中心", type: "实训室", capacity: 45 },
  { id: "venue-6", name: "全流量分析实训室", type: "实训室", capacity: 40 },
  { id: "venue-7", name: "逸夫楼阶梯教室 501", type: "教室", capacity: 120 },
  { id: "venue-8", name: "校外网络攻防实训基地", type: "校外基地", capacity: 150 },
];

const periodSlots: PeriodSlot[] = [
  { id: "period-1", name: "早自习 1", type: "morning_self", sortOrder: 0, startTime: "07:30", endTime: "07:50" },
  { id: "period-2", name: "上午 1", type: "morning", sortOrder: 1, startTime: "08:00", endTime: "08:45" },
  { id: "period-3", name: "上午 2", type: "morning", sortOrder: 2, startTime: "08:55", endTime: "09:40" },
  { id: "period-4", name: "上午 3", type: "morning", sortOrder: 3, startTime: "09:50", endTime: "10:35" },
  { id: "period-5", name: "上午 4", type: "morning", sortOrder: 4, startTime: "10:45", endTime: "11:30" },
  { id: "period-6", name: "下午 1", type: "afternoon", sortOrder: 5, startTime: "14:00", endTime: "14:45" },
  { id: "period-7", name: "下午 2", type: "afternoon", sortOrder: 6, startTime: "14:55", endTime: "15:40" },
  { id: "period-8", name: "下午 3", type: "afternoon", sortOrder: 7, startTime: "15:50", endTime: "16:35" },
  { id: "period-9", name: "下午 4", type: "afternoon", sortOrder: 8, startTime: "16:45", endTime: "17:30" },
  { id: "period-10", name: "晚自习 1", type: "evening_self", sortOrder: 9, startTime: "18:30", endTime: "19:15" },
  { id: "period-11", name: "晚自习 2", type: "evening_self", sortOrder: 10, startTime: "19:25", endTime: "20:10" },
];

const programs: AffairsProgram[] = [
  {
    id: "program-network-2026",
    code: "RP-2026-001",
    name: "网络工程人才培养方案（2026 级）",
    majorId: "major-network-engineering",
    entryYear: 2026,
    level: "大专",
    duration: 3,
    description: "以网络流量分析与运行保障岗位能力为目标，按学期组织课程、场景与实践模块。",
    targetJobIds: ["service", "deployment"],
    items: [
      item("课程", "course-0", 4, 64, 1, 0),
      item("课程", "course-1", 3, 48, 1, 1),
      item("场景", "bank", 4, 64, 1, 2),
      practiceItem("流量分析综合实训", "SJ-001", 2, 32, 1, 3),
      item("课程", "course-3", 3, 48, 2, 4),
      item("场景", "tap-quality", 4, 64, 2, 5),
    ],
    status: "已发布",
    createdBy: "周启明",
    updatedAt: "2026-09-18 10:20",
    publishedAt: "2026-09-18 10:20",
  },
  {
    id: "program-security-2026",
    code: "RP-2026-002",
    name: "网络空间安全人才培养方案（2026 级）",
    majorId: "major-cyber-security",
    entryYear: 2026,
    level: "本科",
    duration: 4,
    description: "面向安全研判、事件响应与证据组织岗位，强化流量分析、应急处置与协同交付能力。",
    targetJobIds: ["security", "incident"],
    items: [
      item("课程", "course-3", 4, 64, 1, 0),
      practiceItem("安全事件响应实训", "SJ-002", 2, 32, 1, 1),
      item("场景", "incident-handoff", 5, 80, 2, 2),
    ],
    status: "已发布",
    createdBy: "王明",
    updatedAt: "2026-11-08 09:00",
    publishedAt: "2026-11-08 09:00",
  },
  {
    id: "program-computer-2026",
    code: "RP-2026-003",
    name: "计算机科学与技术人才培养方案（2026 级）",
    majorId: "major-computer",
    entryYear: 2026,
    level: "大专",
    duration: 3,
    description: "围绕系统性能、数据采集与交付验证组织课程、场景与实践。",
    targetJobIds: ["nfr", "deployment"],
    items: [
      item("课程", "course-2", 4, 64, 1, 0),
      practiceItem("性能诊断综合实训", "SJ-003", 3, 48, 1, 1),
      item("场景", "trace-degradation", 5, 80, 2, 2),
    ],
    status: "审批中",
    batchId: "batch-2026-fall",
    workflowId: "wf-affairs-3",
    createdBy: "李静",
    updatedAt: "2026-11-18 09:10",
  },
  {
    id: "program-media-2025",
    code: "RP-2025-004",
    name: "数字媒体技术人才培养方案（2025 级）",
    majorId: "major-digital-media",
    entryYear: 2025,
    level: "大专",
    duration: 3,
    description: "面向可视化表达与客户方案交付的历史版本。",
    targetJobIds: ["presales", "solution"],
    items: [
      item("课程", "course-5", 4, 64, 1, 0),
      item("场景", "poc-value", 4, 64, 2, 1),
    ],
    status: "已归档",
    createdBy: "陈晨",
    updatedAt: "2026-06-30 15:00",
    publishedAt: "2025-09-01 09:00",
  },
];

const makeEntries = (
  program: AffairsProgram,
  semester: number,
  weeksCount: number,
  classIds: string[] = ["class-1"],
  teacherId = "teacher-zhou",
) =>
  program.items
    .filter((entry) => entry.semester === semester)
    .map((entry) => ({
      id: `pentry-${program.id}-${entry.id}`,
      type: entry.type,
      refId: entry.refId,
      name: entry.name,
      code: entry.code,
      nature: entry.nature,
      credits: entry.credits,
      hours: entry.hours,
      weekHours: Math.max(1, Math.round(entry.hours / weeksCount)),
      startWeek: 1,
      endWeek: weeksCount,
      weekPattern: "all" as const,
      classIds,
      teacherId,
      venueType: entry.type === "课程" ? "教室" as const : "实训室" as const,
      status: "待排课" as const,
    }));

const networkProgram = programs[0];
const networkFirstTerm = makeEntries(networkProgram, 1, 18);
const networkSecondTerm = makeEntries(networkProgram, 2, 18);

const scheduledEntryIds = new Set([
  networkFirstTerm[0]?.id,
  networkFirstTerm[1]?.id,
  networkFirstTerm[2]?.id,
  networkFirstTerm[3]?.id,
]);

const teachingPlans: AffairsTeachingPlan[] = [
  {
    id: "plan-network-2026-1",
    code: "TP-2026-001",
    name: "网络工程 2026 级第一学期教学计划",
    programId: networkProgram.id,
    termId: "term-2026-1",
    majorId: "major-network-engineering",
    entryYear: 2026,
    status: "已发布",
    entries: networkFirstTerm.map((entry) => ({
      ...entry,
      status: scheduledEntryIds.has(entry.id) ? "已排课" : "待排课",
    })),
    generatedAt: "2026-09-18 10:40",
    confirmedAt: "2026-09-20 08:30",
  },
  {
    id: "plan-network-2026-2",
    code: "TP-2026-002",
    name: "网络工程 2026 级第二学期教学计划",
    programId: networkProgram.id,
    termId: "term-2026-2",
    majorId: "major-network-engineering",
    entryYear: 2026,
    status: "草稿",
    entries: networkSecondTerm,
    generatedAt: "2026-11-20 11:15",
  },
  {
    id: "plan-security-2026-1",
    code: "TP-2026-003",
    name: "网络空间安全 2026 级第一学期教学计划",
    programId: "program-security-2026",
    termId: "term-2026-1",
    majorId: "major-cyber-security",
    entryYear: 2026,
    status: "草稿",
    entries: makeEntries(programs[1], 1, 18, ["class-3"], "teacher-wang"),
    generatedAt: "2026-11-21 09:45",
  },
];

const scheduleSeed = (
  planEntryId: string,
  courseName: string,
  courseCode: string,
  type: ProgramItemType,
  dayOfWeek: number,
  periodIds: string[],
  classIds: string[],
  teacherId: string,
  venueId: string,
  index: number,
): AffairsSchedule => ({
  id: `schedule-affairs-${index}`,
  termId: "term-2026-1",
  planEntryId,
  courseName,
  courseCode,
  type,
  classIds,
  teacherId,
  dayOfWeek,
  periodIds,
  startWeek: 1,
  endWeek: 18,
  weekPattern: "all",
  venueId,
  status: "已发布",
  source: "手动",
  version: 1,
  createdAt: "2026-09-20 09:30",
});

const schedules: AffairsSchedule[] = [
  scheduleSeed(networkFirstTerm[0].id, networkFirstTerm[0].name, networkFirstTerm[0].code, "课程", 1, ["period-2", "period-3"], ["class-1"], "teacher-zhou", "venue-1", 1),
  scheduleSeed(networkFirstTerm[1].id, networkFirstTerm[1].name, networkFirstTerm[1].code, "课程", 3, ["period-4", "period-5"], ["class-1"], "teacher-zhou", "venue-7", 2),
  scheduleSeed(networkFirstTerm[2].id, networkFirstTerm[2].name, networkFirstTerm[2].code, "场景", 5, ["period-6", "period-7"], ["class-1"], "teacher-zhou", "venue-5", 3),
  scheduleSeed(networkFirstTerm[3].id, networkFirstTerm[3].name, networkFirstTerm[3].code, "实践", 2, ["period-8", "period-9"], ["class-1"], "teacher-zhou", "venue-6", 4),
];

const workflows: AffairsWorkflow[] = [
  {
    id: "wf-affairs-3",
    name: "教务三级审批",
    description: "院系初审、专业复核、教务终审",
    steps: [
      { name: "院系初审", identity: "departmentLead" },
      { name: "专业复核", identity: "majorLead" },
      { name: "教务终审", identity: "academicAffairs" },
    ],
    majorIds: [],
    status: "启用",
    createdAt: "2026-09-01 09:00",
  },
  {
    id: "wf-affairs-2",
    name: "专业负责人审批",
    description: "专业负责人单节点审核",
    steps: [{ name: "专业复核", identity: "majorLead" }],
    majorIds: ["major-computer"],
    status: "启用",
    createdAt: "2026-09-10 10:00",
  },
];

const batches: AffairsBatch[] = [
  { id: "batch-2026-fall", name: "2026 秋季教务建设批次", code: "BG-2026-001", workflowId: "wf-affairs-3", status: "开放中", createdAt: "2026-09-01 09:00" },
  { id: "batch-2026-spring", name: "2026 春季教务建设批次", code: "BG-2026-002", workflowId: "wf-affairs-2", status: "已截止", createdAt: "2026-03-01 09:00" },
];

const approvals: AffairsApproval[] = [
  {
    id: "approval-program-computer",
    targetType: "program",
    targetId: "program-computer-2026",
    targetName: "计算机科学与技术人才培养方案（2026 级）",
    code: "RP-2026-003 · BG-2026-001",
    batchId: "batch-2026-fall",
    workflowId: "wf-affairs-3",
    submittedBy: "李静",
    submittedAt: "2026-11-18 09:10",
    status: "审批中",
    currentStep: 0,
    steps: [
      { name: "院系初审", identity: "departmentLead", state: "pending" },
      { name: "专业复核", identity: "majorLead", state: "pending" },
      { name: "教务终审", identity: "academicAffairs", state: "pending" },
    ],
  },
];

export function createAffairsSeed(): AffairsState {
  return {
    terms,
    venues,
    periodSlots,
    titles: [
      { id: "title-professor", code: "TITLE-01", name: "教授", status: "启用", createdAt: seededAt },
      { id: "title-associate", code: "TITLE-02", name: "副教授", status: "启用", createdAt: seededAt },
      { id: "title-lecturer", code: "TITLE-03", name: "讲师", status: "启用", createdAt: seededAt },
      { id: "title-tutor", code: "TITLE-04", name: "助教", status: "启用", createdAt: seededAt },
      { id: "title-enterprise", code: "TITLE-05", name: "企业导师", status: "启用", createdAt: seededAt },
    ],
    relations: [
      {
        id: "relation-1",
        fromUserId: "teacher-zhou",
        fromName: "周启明",
        fromOrg: "网络空间安全学院",
        toUserId: "teacher-wang",
        toName: "王明",
        toOrg: "网络空间安全学院",
        type: "管理关系",
        createdAt: "2026-09-05 10:00",
      },
      {
        id: "relation-2",
        fromUserId: "teacher-li",
        fromName: "李静",
        fromOrg: "计算机学院",
        toUserId: "teacher-chen",
        toName: "陈晨",
        toOrg: "数字媒体学院",
        type: "业务协同",
        createdAt: "2026-09-12 14:30",
      },
    ],
    programs,
    teachingPlans,
    schedules,
    workflows,
    batches,
    approvals,
    publishedVersions: { "term-2026-1": 1 },
  };
}
