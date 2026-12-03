import type {
  AffairsProgram,
  AffairsSchedule,
  AffairsState,
  AffairsTeachingPlan,
  PlanEntry,
  ProgramItem,
  UserRelation,
} from "./types";

type LegacyProgramItem = Omit<ProgramItem, "type"> & { type: string };
type LegacyPlanEntry = Omit<PlanEntry, "classIds"> & { classIds?: string[]; classId?: string };
type LegacySchedule = Omit<AffairsSchedule, "classIds" | "periodIds"> & {
  classIds?: string[];
  classId?: string;
  periodIds?: string[];
  periods?: string[];
};
type LegacyRelation = Omit<UserRelation, "type"> & { type: string };

const relationTypeMap: Record<string, UserRelation["type"]> = {
  上下级: "上下级",
  协同: "业务协同",
  业务协同: "业务协同",
  指导: "管理关系",
  管理关系: "管理关系",
  服务关系: "服务关系",
  项目参与: "项目参与",
  外部合作: "外部合作",
  其他: "服务关系",
};

/**
 * 把旧版教务存档归一化为当前模型：
 * - 方案：岗位行转为 targetJobIds，测评行移除；只保留课程/场景/实践模块。
 * - 计划条目：补班级、教师、场地类型。
 * - 排课：classId → classIds，节次名称 → periodIds。
 */
export function normalizeAffairs(base: AffairsState, saved?: Partial<AffairsState>): AffairsState {
  const state: AffairsState = { ...base, ...(saved ?? {}) };
  const periodSlots = state.periodSlots?.length ? state.periodSlots : base.periodSlots;
  const slotByName = new Map(periodSlots.map((slot) => [slot.name, slot.id]));

  const programs = (state.programs ?? base.programs).map((program) => {
    const legacyItems = (program.items ?? []) as LegacyProgramItem[];
    const targetJobIds = Array.from(new Set([
      ...(program.targetJobIds ?? []),
      ...legacyItems.filter((item) => item.type === "岗位").map((item) => item.refId),
    ]));
    const items = legacyItems
      .filter((item): item is ProgramItem => ["课程", "场景", "实践"].includes(item.type))
      .map((item) => ({
        ...item,
        type: item.type as ProgramItem["type"],
      }));
    return { ...program, targetJobIds, items } as AffairsProgram;
  });

  const teachingPlans = (state.teachingPlans ?? base.teachingPlans).map((plan) => ({
    ...plan,
    entries: plan.entries.map((entry) => {
      const legacy = entry as LegacyPlanEntry;
      return {
        ...entry,
        classIds: entry.classIds ?? (legacy.classId ? [legacy.classId] : []),
        teacherId: entry.teacherId ?? "",
        venueType: entry.venueType ?? "",
      };
    }),
  })) as AffairsTeachingPlan[];

  const schedules = (state.schedules ?? base.schedules).map((schedule) => {
    const legacy = schedule as LegacySchedule;
    return {
      ...schedule,
      classIds: schedule.classIds ?? (legacy.classId ? [legacy.classId] : []),
      periodIds: schedule.periodIds ?? (legacy.periods ?? []).map((name) => slotByName.get(name) ?? name),
    };
  }) as AffairsSchedule[];

  const relations = (state.relations ?? base.relations).map((relation) => {
    const legacy = relation as LegacyRelation;
    return { ...relation, type: relationTypeMap[legacy.type] ?? "业务协同" } as UserRelation;
  });

  const publishedVersions = { ...(state.publishedVersions ?? {}) };
  schedules.forEach((schedule) => {
    if (schedule.status !== "已发布") return;
    const version = Number(schedule.version) || 1;
    publishedVersions[schedule.termId] = Math.max(publishedVersions[schedule.termId] ?? 0, version);
  });

  return {
    ...state,
    periodSlots,
    programs,
    teachingPlans,
    schedules,
    relations,
    publishedVersions,
  };
}
