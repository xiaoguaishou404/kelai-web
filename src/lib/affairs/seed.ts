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
  { id: "venue-2", name: "软件研发机房 A203", type: "机房", capacity: 50 },
  { id: "venue-3", name: "6B201 机房", type: "机房", capacity: 60 },
  { id: "venue-4", name: "物理综合实验室 402", type: "实验室", capacity: 28 },
  { id: "venue-5", name: "智能建造实训中心", type: "实训室", capacity: 45 },
  { id: "venue-6", name: "建筑工业化实训车间", type: "实训室", capacity: 40 },
  { id: "venue-7", name: "逸夫楼阶梯教室 501", type: "教室", capacity: 120 },
  { id: "venue-8", name: "城北实习实训基地", type: "校外基地", capacity: 150 },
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
    id: "program-smart-2026",
    code: "RP-2026-001",
    name: "智能建造技术人才培养方案（2026 级）",
    majorId: "major-network-engineering",
    entryYear: 2026,
    level: "大专",
    duration: 3,
    description: "以智能建造与钢结构深化岗位能力为目标，按学期组织课程、场景与实践模块。",
    targetJobIds: ["service"],
    items: [
      item("课程", "course-0", 4, 64, 1, 0),
      item("课程", "course-1", 3, 48, 1, 1),
      item("场景", "bank", 4, 64, 1, 2),
      practiceItem("钢结构深化实训", "SJ-001", 2, 32, 1, 3),
      item("课程", "course-3", 3, 48, 2, 4),
      item("场景", "tap-quality", 4, 64, 2, 5),
    ],
    status: "已发布",
    createdBy: "陈疏影",
    updatedAt: "2026-09-18 10:20",
    publishedAt: "2026-09-18 10:20",
  },
  {
    id: "program-civil-2026",
    code: "RP-2026-002",
    name: "土木工程人才培养方案（2026 级）",
    majorId: "major-cyber-security",
    entryYear: 2026,
    level: "本科",
    duration: 4,
    description: "面向结构设计、施工组织与工程管理岗位，强化识图、检测与协同交付能力。",
    targetJobIds: ["operations", "delivery"],
    items: [
      item("课程", "course-2", 4, 64, 1, 0),
      practiceItem("土木工程认识实习", "SJ-002", 2, 32, 1, 1),
      item("场景", "hospital", 5, 80, 2, 2),
    ],
    status: "草稿",
    createdBy: "周启明",
    updatedAt: "2026-11-06 14:32",
  },
  {
    id: "program-modular-2026",
    code: "RP-2026-003",
    name: "装配式建筑工程技术人才培养方案（2026 级）",
    majorId: "major-computer",
    entryYear: 2026,
    level: "大专",
    duration: 3,
    description: "围绕构件生产、模块化产品与产线管理组织课程、场景与实践。",
    targetJobIds: ["deployment", "presales"],
    items: [
      item("课程", "course-10", 4, 64, 1, 0),
      practiceItem("装配式构件产线实训", "SJ-003", 3, 48, 1, 1),
      item("场景", "factory", 5, 80, 2, 2),
    ],
    status: "审批中",
    batchId: "batch-2026-fall",
    workflowId: "wf-affairs-3",
    createdBy: "李静",
    updatedAt: "2026-11-18 09:10",
  },
  {
    id: "program-renewal-2025",
    code: "RP-2025-004",
    name: "城市更新技术人才培养方案（2025 级）",
    majorId: "major-digital-media",
    entryYear: 2025,
    level: "大专",
    duration: 3,
    description: "面向城市体检、更新策划与既有建筑改造的历史版本。",
    targetJobIds: ["observability"],
    items: [
      item("课程", "course-7", 4, 64, 1, 0),
      item("场景", "cloud-migration", 4, 64, 2, 1),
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

const smartProgram = programs[0];
const smartFirstTerm = makeEntries(smartProgram, 1, 18);
const smartSecondTerm = makeEntries(smartProgram, 2, 18);

const scheduledEntryIds = new Set([
  smartFirstTerm[0]?.id,
  smartFirstTerm[1]?.id,
  smartFirstTerm[2]?.id,
  smartFirstTerm[3]?.id,
]);

const teachingPlans: AffairsTeachingPlan[] = [
  {
    id: "plan-smart-2026-1",
    code: "TP-2026-001",
    name: "智能建造技术 2026 级第一学期教学计划",
    programId: smartProgram.id,
    termId: "term-2026-1",
    majorId: "major-network-engineering",
    entryYear: 2026,
    status: "已发布",
    entries: smartFirstTerm.map((entry) => ({
      ...entry,
      status: scheduledEntryIds.has(entry.id) ? "已排课" : "待排课",
    })),
    generatedAt: "2026-09-18 10:40",
    confirmedAt: "2026-09-20 08:30",
  },
  {
    id: "plan-smart-2026-2",
    code: "TP-2026-002",
    name: "智能建造技术 2026 级第二学期教学计划",
    programId: smartProgram.id,
    termId: "term-2026-2",
    majorId: "major-network-engineering",
    entryYear: 2026,
    status: "草稿",
    entries: smartSecondTerm,
    generatedAt: "2026-11-20 11:15",
  },
  {
    id: "plan-civil-2026-1",
    code: "TP-2026-003",
    name: "土木工程 2026 级第一学期教学计划",
    programId: "program-civil-2026",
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
  status: "草稿",
  source: "手动",
  version: 1,
  createdAt: "2026-09-20 09:30",
});

const schedules: AffairsSchedule[] = [
  scheduleSeed(smartFirstTerm[0].id, smartFirstTerm[0].name, smartFirstTerm[0].code, "课程", 1, ["period-2", "period-3"], ["class-1"], "teacher-zhou", "venue-1", 1),
  scheduleSeed(smartFirstTerm[1].id, smartFirstTerm[1].name, smartFirstTerm[1].code, "课程", 3, ["period-4", "period-5"], ["class-1"], "teacher-wang", "venue-2", 2),
  scheduleSeed(smartFirstTerm[2].id, smartFirstTerm[2].name, smartFirstTerm[2].code, "场景", 5, ["period-6", "period-7"], ["class-1"], "teacher-chen", "venue-8", 3),
  scheduleSeed(smartFirstTerm[3].id, smartFirstTerm[3].name, smartFirstTerm[3].code, "实践", 2, ["period-8", "period-9"], ["class-1"], "teacher-zhou", "venue-5", 4),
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
    id: "approval-program-modular",
    targetType: "program",
    targetId: "program-modular-2026",
    targetName: "装配式建筑工程技术人才培养方案（2026 级）",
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
        fromOrg: "智能建造学院",
        toUserId: "teacher-wang",
        toName: "王明",
        toOrg: "智能建造学院",
        type: "管理关系",
        createdAt: "2026-09-05 10:00",
      },
      {
        id: "relation-2",
        fromUserId: "teacher-li",
        fromName: "李静",
        fromOrg: "建筑工业化学院",
        toUserId: "teacher-chen",
        toName: "陈晨",
        toOrg: "城市更新学院",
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
    publishedVersions: {},
  };
}
