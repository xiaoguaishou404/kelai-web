import type {
  AffairsSchedule,
  PeriodSlot,
  PlanEntry,
  ProgramItem,
} from "./types";

export const statusTone = (status: string) => {
  if (["已发布", "已通过", "启用", "开放中", "已排课", "正常"].includes(status)) return "success";
  if (["审批中", "待排课", "草稿"].includes(status)) return "warning";
  if (["已驳回", "已归档", "已截止", "停用"].includes(status)) return "danger";
  return "muted";
};

export const programCredits = (items: ProgramItem[]) =>
  items.reduce((total, item) => total + Number(item.credits || 0), 0);

export const programHours = (items: ProgramItem[]) =>
  items.reduce((total, item) => total + Number(item.hours || 0), 0);

export const planCredits = (entries: PlanEntry[]) =>
  entries.reduce((total, entry) => total + Number(entry.credits || 0), 0);

const patternsOverlap = (a: string, b: string) => a === "all" || b === "all" || a === b;

const rangesOverlap = (aStart: number, aEnd: number, bStart: number, bEnd: number) =>
  aStart <= bEnd && bStart <= aEnd;

/** 冲突校验只对照“当前草稿 + 最新已发布版本”，历史版本不参与。 */
export function conflictScope(schedules: AffairsSchedule[], termId: string, latestVersion: number) {
  return schedules.filter((schedule) =>
    schedule.termId === termId &&
    (schedule.status === "草稿" || schedule.version === latestVersion),
  );
}

/** 返回候选排课与已有课表的冲突说明；空数组表示可排。 */
export function scheduleConflicts(
  candidate: Omit<AffairsSchedule, "id"> & { id?: string },
  schedules: AffairsSchedule[],
): string[] {
  const reasons: string[] = [];
  for (const schedule of schedules) {
    if (candidate.id && schedule.id === candidate.id) continue;
    if (schedule.termId !== candidate.termId) continue;
    if (schedule.dayOfWeek !== candidate.dayOfWeek) continue;
    if (!schedule.periodIds.some((period) => candidate.periodIds.includes(period))) continue;
    if (!rangesOverlap(candidate.startWeek, candidate.endWeek, schedule.startWeek, schedule.endWeek)) continue;
    if (!patternsOverlap(candidate.weekPattern, schedule.weekPattern)) continue;
    // 同一计划条目的草稿与已发布副本是同一节课，不互判冲突；不同条目才校验班级/教师/场地。
    if (schedule.planEntryId === candidate.planEntryId) continue;
    const classOverlap = schedule.classIds.some((classId) => candidate.classIds.includes(classId));
    if (classOverlap) reasons.push(`班级已有「${schedule.courseName}」`);
    if (schedule.teacherId === candidate.teacherId) reasons.push(`教师已有「${schedule.courseName}」`);
    if (schedule.venueId === candidate.venueId) reasons.push(`场地已被「${schedule.courseName}」占用`);
  }
  return Array.from(new Set(reasons));
}

/** 将待排条目自动落入第一个无冲突的“两节连排”位置。 */
export function autoScheduleEntries(input: {
  termId: string;
  fallbackClassIds: string[];
  fallbackTeacherId: string;
  venues: { id: string; type: string; capacity: number }[];
  capacity: number;
  slots: PeriodSlot[];
  entries: PlanEntry[];
  schedules: AffairsSchedule[];
  now: string;
}): AffairsSchedule[] {
  const created: AffairsSchedule[] = [];
  const pool = input.slots.filter((slot) => slot.type === "morning" || slot.type === "afternoon");

  for (const [index, entry] of input.entries.entries()) {
    const classIds = entry.classIds.length > 0 ? entry.classIds : input.fallbackClassIds;
    if (classIds.length === 0) continue;
    const teacherId = entry.teacherId || input.fallbackTeacherId;
    const typedVenues = input.venues.filter((item) => !entry.venueType || item.type === entry.venueType);
    const venue =
      (typedVenues.length > 0 ? typedVenues : input.venues)
        .filter((item) => item.capacity >= input.capacity)
        .sort((a, b) => a.capacity - b.capacity)[0] ?? typedVenues[0] ?? input.venues[0];

    let placed: AffairsSchedule | null = null;
    for (let day = 1; day <= 5 && !placed; day += 1) {
      for (let cursor = 0; cursor < pool.length - 1 && !placed; cursor += 1) {
        const first = pool[cursor];
        const second = pool[cursor + 1];
        if (!second || first.type !== second.type) continue;
        const candidate: AffairsSchedule = {
          id: `schedule-auto-${Date.now()}-${index}`,
          termId: input.termId,
          planEntryId: entry.id,
          courseName: entry.name,
          courseCode: entry.code,
          type: entry.type,
          classIds,
          teacherId,
          dayOfWeek: day,
          periodIds: [first.id, second.id],
          startWeek: entry.startWeek,
          endWeek: entry.endWeek,
          weekPattern: entry.weekPattern,
          venueId: venue?.id ?? "",
          status: "草稿",
          source: "自动",
          version: 1,
          createdAt: input.now,
        };
        if (scheduleConflicts(candidate, [...input.schedules, ...created]).length === 0) {
          placed = candidate;
        }
      }
    }
    if (placed) created.push(placed);
  }
  return created;
}

export function nextSequenceCode(prefix: string, values: string[], pad = 3) {
  const max = values
    .map((value) => Number(value.replace(/\D/g, "").slice(-pad)))
    .filter((value) => Number.isFinite(value))
    .reduce((result, value) => Math.max(result, value), 0);
  return `${prefix}${String(max + 1).padStart(pad, "0")}`;
}

export function periodNames(ids: string[], slots: PeriodSlot[]) {
  return ids.map((id) => slots.find((slot) => slot.id === id)?.name ?? id);
}

export const nameOf = (list: { id: string; name: string }[], id: string) =>
  list.find((item) => item.id === id)?.name ?? id;
