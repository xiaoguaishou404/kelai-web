import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarCheck2, Sparkles, Trash2 } from "lucide-react";
import { useWorkspace } from "@/components/enterprise/workspace-store";
import {
  autoScheduleEntries,
  conflictScope,
  nameOf,
  periodNames,
  planCredits,
  scheduleConflicts,
  type AffairsSchedule,
} from "@/lib/affairs";
import { dayLabel, EmptyLine, PanelHead, Segmented, StatRow, type Notify } from "./shared";


export function AffairsSchedulingPanel({ notify, readOnly }: { notify: Notify; readOnly: boolean }) {
  const { state, replaceAffairs } = useWorkspace();
  const affairs = state.affairs;
  const [searchParams] = useSearchParams();
  const publishedPlans = affairs.teachingPlans.filter((plan) => plan.status === "已发布");
  const initialPlanId = searchParams.get("planId");
  const [planId, setPlanId] = useState(
    publishedPlans.find((plan) => plan.id === initialPlanId)?.id ?? publishedPlans[0]?.id ?? "",
  );
  const plan = publishedPlans.find((item) => item.id === planId) ?? publishedPlans[0];
  const [mode, setMode] = useState<"custom" | "timetable">("custom");
  const [selectedEntryId, setSelectedEntryId] = useState("");
  const [pendingCell, setPendingCell] = useState<{ day: number; periodId: string } | null>(null);
  const [duration, setDuration] = useState(2);
  const [viewMode, setViewMode] = useState<"class" | "teacher">("class");
  const [viewStatus, setViewStatus] = useState<"draft" | "published">("draft");
  const [weekFilter, setWeekFilter] = useState("全部");
  const slots = [...affairs.periodSlots].sort((a, b) => a.sortOrder - b.sortOrder);
  const classes = branchClasses(state.classGroups, plan?.majorId);
  const defaultClass = classes.find((item) => state.studentRecords.some((student) => student.classId === item.id)) ?? classes[0];
  const [classId, setClassId] = useState(defaultClass?.id ?? "");
  const [teacherId, setTeacherId] = useState(defaultClass?.teacherId ?? state.teacherRecords[0]?.id ?? "");
  const [venueId, setVenueId] = useState(affairs.venues[0]?.id ?? "");
  const effectiveClassId = classes.some((item) => item.id === classId) ? classId : defaultClass?.id ?? "";
  const effectiveTeacherId = state.teacherRecords.some((item) => item.id === teacherId) ? teacherId : state.teacherRecords[0]?.id ?? "";
  const effectiveVenueId = affairs.venues.some((item) => item.id === venueId) ? venueId : affairs.venues[0]?.id ?? "";

  const latestVersion = plan ? affairs.publishedVersions[plan.termId] ?? 0 : 0;
  const termSchedules = plan ? affairs.schedules.filter((schedule) => schedule.termId === plan.termId) : [];
  const planEntryIds = useMemo(() => new Set(plan?.entries.map((entry) => entry.id) ?? []), [plan]);
  const planSchedules = termSchedules.filter((schedule) => planEntryIds.has(schedule.planEntryId));
  const planDraftSchedules = planSchedules.filter((schedule) => schedule.status === "草稿");
  const pendingEntries = plan?.entries.filter((entry) => entry.status === "待排课") ?? [];
  const selectedEntry = plan?.entries.find((entry) => entry.id === selectedEntryId) ?? null;
  const classTimetable = termSchedules.filter((schedule) =>
    schedule.status === (viewStatus === "draft" ? "草稿" : "已发布") &&
    (viewMode === "class" ? schedule.classIds.includes(effectiveClassId) : schedule.teacherId === effectiveTeacherId) &&
    (viewStatus === "draft" || schedule.version === latestVersion) &&
    (weekFilter === "全部" || (schedule.startWeek <= Number(weekFilter) && Number(weekFilter) <= schedule.endWeek)),
  );

  if (!plan) {
    return (
      <section className="affairs-panel">
        <PanelHead title="排课管理" meta="教学计划审批发布后，可按学期安排班级、教师、场地与节次。" />
        <EmptyLine>暂无已发布的教学计划，请先发布教学计划。</EmptyLine>
      </section>
    );
  }

  const now = () => new Date().toLocaleString("zh-CN", { hour12: false });

  const occupied = (day: number, periodId: string) =>
    planDraftSchedules.filter((schedule) => schedule.dayOfWeek === day && schedule.periodIds.includes(periodId));

  const viewOccupied = (day: number, periodId: string) =>
    classTimetable.filter((schedule) => schedule.dayOfWeek === day && schedule.periodIds.includes(periodId));

  const assign = () => {
    if (!selectedEntry || !pendingCell) return notify("请先选择待排课程与课表格子");
    const first = slots.find((slot) => slot.id === pendingCell.periodId);
    if (!first) return notify("节次不存在");
    const periodIds = [first.id];
    if (duration === 2) {
      const next = slots.find((slot) => slot.sortOrder === first.sortOrder + 1 && slot.type === first.type);
      if (!next) return notify("该时段之后没有可连排的节次");
      periodIds.push(next.id);
    }
    const classIds = selectedEntry.classIds.length > 0 ? selectedEntry.classIds : [effectiveClassId];
    if (classIds.length === 0 || !classIds[0]) return notify("该课程还没有授课班级");
    const currentVenue = affairs.venues.find((item) => item.id === effectiveVenueId);
    const venueId = selectedEntry.venueType && currentVenue?.type !== selectedEntry.venueType
      ? affairs.venues.find((item) => item.type === selectedEntry.venueType)?.id ?? effectiveVenueId
      : effectiveVenueId;
    const candidate: AffairsSchedule = {
      id: crypto.randomUUID(),
      termId: plan.termId,
      planEntryId: selectedEntry.id,
      courseName: selectedEntry.name,
      courseCode: selectedEntry.code,
      type: selectedEntry.type,
      classIds,
      teacherId: selectedEntry.teacherId || effectiveTeacherId,
      dayOfWeek: pendingCell.day,
      periodIds,
      startWeek: selectedEntry.startWeek,
      endWeek: selectedEntry.endWeek,
      weekPattern: selectedEntry.weekPattern,
      venueId,
      status: "草稿",
      source: "手动",
      version: 1,
      createdAt: now(),
    };
    const conflicts = scheduleConflicts(candidate, conflictScope(affairs.schedules, plan.termId, latestVersion));
    if (conflicts.length > 0) return notify(conflicts.join("；"));
    replaceAffairs({
      ...affairs,
      schedules: [...affairs.schedules, candidate],
      teachingPlans: affairs.teachingPlans.map((item) => item.id === plan.id
        ? { ...item, entries: item.entries.map((entry) => entry.id === selectedEntry.id ? { ...entry, status: "已排课" } : entry) }
        : item),
    });
    setPendingCell(null);
    setSelectedEntryId("");
    notify(`${selectedEntry.name} 已排入${dayLabel(pendingCell.day)} ${periodNames(periodIds, slots).join("、")}`);
  };

  const autoArrange = () => {
    if (pendingEntries.length === 0) return notify("所有课程均已排课");
    const classMembers = Math.max(
      1,
      ...pendingEntries.flatMap((entry) => (entry.classIds.length > 0 ? entry.classIds : [effectiveClassId]))
        .map((classId) => state.studentRecords.filter((student) => student.classId === classId).length),
    );
    const created = autoScheduleEntries({
      termId: plan.termId,
      fallbackClassIds: effectiveClassId ? [effectiveClassId] : [],
      fallbackTeacherId: effectiveTeacherId,
      venues: affairs.venues,
      capacity: classMembers,
      slots,
      entries: pendingEntries,
      schedules: conflictScope(affairs.schedules, plan.termId, latestVersion),
      now: now(),
    });
    if (created.length === 0) return notify("没有找到无冲突的空闲时段");
    const entryIds = new Set(created.map((item) => item.planEntryId));
    replaceAffairs({
      ...affairs,
      schedules: [...affairs.schedules, ...created],
      teachingPlans: affairs.teachingPlans.map((item) => item.id === plan.id
        ? { ...item, entries: item.entries.map((entry) => entryIds.has(entry.id) ? { ...entry, status: "已排课" } : entry) }
        : item),
    });
    notify(`已自动安排 ${created.length} 门课程，剩余 ${pendingEntries.length - created.length} 门待排`);
  };

  const isActiveSchedule = (schedule: AffairsSchedule) =>
    schedule.status === "草稿" || schedule.version === (affairs.publishedVersions[schedule.termId] ?? 0);

  const removeSchedule = (schedule: AffairsSchedule) => {
    if (schedule.status === "已发布") return notify("已发布课表不可直接删除，请在已发布列表中撤下");
    const nextSchedules = affairs.schedules.filter((item) => item.id !== schedule.id);
    replaceAffairs({
      ...affairs,
      schedules: nextSchedules,
      teachingPlans: affairs.teachingPlans.map((item) => item.id === plan.id
        ? {
            ...item,
            entries: item.entries.map((entry) =>
              entry.id === schedule.planEntryId && !nextSchedules.some((child) => child.planEntryId === entry.id && isActiveSchedule(child))
                ? { ...entry, status: "待排课" }
                : entry,
            ),
          }
        : item),
    });
    notify("排课已移除");
  };

  const publishTimetable = () => {
    const drafts = termSchedules.filter((schedule) => schedule.status === "草稿");
    if (drafts.length === 0) return notify("当前学期没有待发布的草稿排课");
    const version = latestVersion + 1;
    const draftEntryIds = new Set(drafts.map((schedule) => schedule.planEntryId));
    const carried = termSchedules
      .filter((schedule) =>
        schedule.status === "已发布" &&
        schedule.version === latestVersion &&
        !draftEntryIds.has(schedule.planEntryId),
      )
      .map((schedule) => ({ ...schedule, id: crypto.randomUUID(), version }));
    const published = [
      ...carried,
      ...drafts.map((schedule) => ({
        ...schedule,
        id: crypto.randomUUID(),
        status: "已发布" as const,
        version,
      })),
    ];
    replaceAffairs({
      ...affairs,
      schedules: [...affairs.schedules, ...published],
      publishedVersions: { ...affairs.publishedVersions, [plan.termId]: version },
    });
    notify(`课表已发布为 v${version}，共 ${published.length} 节（本次新增或调整 ${drafts.length} 节）；草稿保留，可继续调整后再次发布`);
  };

  const withdrawPublished = (schedule: AffairsSchedule) => {
    const version = latestVersion + 1;
    const carried = termSchedules
      .filter((item) => item.status === "已发布" && item.version === latestVersion && item.id !== schedule.id)
      .map((item) => ({ ...item, id: crypto.randomUUID(), version }));
    const nextSchedules = [...affairs.schedules.filter((item) => item.id !== schedule.id), ...carried];
    replaceAffairs({
      ...affairs,
      schedules: nextSchedules,
      publishedVersions: { ...affairs.publishedVersions, [schedule.termId]: version },
      teachingPlans: affairs.teachingPlans.map((item) => ({
        ...item,
        entries: item.entries.map((entry) => entry.id === schedule.planEntryId
          ? {
              ...entry,
              status: nextSchedules.some((child) =>
                child.planEntryId === entry.id &&
                (child.status === "草稿" || child.version === version),
              ) ? "已排课" : "待排课",
            }
          : entry),
      })),
    });
    notify(`已撤下「${schedule.courseName}」并发布为 v${version}，其余已发布课表保持不变`);
  };

  const restoreDrafts = () => {
    const published = termSchedules.filter((schedule) =>
      schedule.status === "已发布" &&
      schedule.version === latestVersion &&
      planEntryIds.has(schedule.planEntryId),
    );
    if (published.length === 0) return notify("当前计划没有可复制的已发布课表");
    const drafts = published.map((schedule) => ({
      ...schedule,
      id: crypto.randomUUID(),
      status: "草稿" as const,
      version: 1,
      source: "手动" as const,
    }));
    replaceAffairs({ ...affairs, schedules: [...affairs.schedules, ...drafts] });
    notify(`已把本计划 v${latestVersion} 课表复制为 ${drafts.length} 条草稿，可调整后重新发布`);
  };

  const publishedSchedules = termSchedules.filter((schedule) => schedule.status === "已发布" && schedule.version === latestVersion);
  const scheduledCount = plan.entries.filter((entry) => entry.status === "已排课").length;

  return (
    <section className="affairs-panel">
      <PanelHead
        title="排课管理"
        meta={plan ? `${plan.name} · ${nameOf(affairs.terms, plan.termId)} · ${nameOf(state.schoolMajors, plan.majorId)} ${plan.entryYear} 级` : undefined}
        actions={
          <div className="affairs-plan-picker">
            <select value={plan.id} onChange={(event) => { setPlanId(event.target.value); setSelectedEntryId(""); setPendingCell(null); }} aria-label="选择教学计划">
              {publishedPlans.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
            </select>
            <Segmented
              value={mode}
              onChange={(value) => { setMode(value as typeof mode); setPendingCell(null); }}
              options={[{ value: "custom", label: "自定义排课" }, { value: "timetable", label: "课表与发布" }]}
            />
          </div>
        }
      />
      <StatRow
        items={[
          { label: "已排课程", value: `${scheduledCount}/${plan.entries.length}`, hint: `待排 ${pendingEntries.length} 门` },
          { label: "计划学分", value: planCredits(plan.entries) },
          { label: "草稿排课", value: termSchedules.filter((item) => item.status === "草稿").length },
          { label: "已发布版本", value: affairs.publishedVersions[plan.termId] ? `v${affairs.publishedVersions[plan.termId]}` : "未发布" },
        ]}
      />

      {mode === "custom" ? (
        <div className="affairs-schedule-layout">
          <aside className="affairs-schedule-side">
            <header>
              <b>待排课程</b>
              <span>{pendingEntries.length} 门</span>
            </header>
            <div className="affairs-pending-list">
              {pendingEntries.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className={selectedEntryId === entry.id ? "is-active" : ""}
                  onClick={() => { setSelectedEntryId(entry.id); setPendingCell(null); }}
                >
                  <b>{entry.name}</b>
                  <small>{entry.type} · {entry.credits} 学分 · {entry.startWeek}-{entry.endWeek} 周</small>
                </button>
              ))}
              {pendingEntries.length === 0 && <EmptyLine>全部排完</EmptyLine>}
            </div>
            {!readOnly && (
              <button className="ep-button affairs-auto" onClick={autoArrange} disabled={!effectiveClassId}>
                <Sparkles size={15} />自动排课
              </button>
            )}
            {!readOnly && (
              <div className="affairs-schedule-defaults">
                <label>班级
                  <select value={effectiveClassId} onChange={(event) => setClassId(event.target.value)}>
                    {classes.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                  </select>
                </label>
                <label>教师
                  <select value={effectiveTeacherId} onChange={(event) => setTeacherId(event.target.value)}>
                    {state.teacherRecords.filter((item) => item.status === "在职").map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                  </select>
                </label>
                <label>场地
                  <select value={effectiveVenueId} onChange={(event) => setVenueId(event.target.value)}>
                    {affairs.venues.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.capacity} 人</option>)}
                  </select>
                </label>
              </div>
            )}
          </aside>

          <div className="affairs-schedule-main">
            <div className="affairs-schedule-toolbar">
              <span>{selectedEntry ? `已选：${selectedEntry.name}` : "选择左侧课程后，点击课表格子完成排课"}</span>
              {pendingCell && (
                <div className="affairs-assign-bar">
                  <b>{dayLabel(pendingCell.day)} · {nameOf(slots, pendingCell.periodId)}</b>
                  <select value={duration} onChange={(event) => setDuration(Number(event.target.value))}>
                    <option value={1}>单节</option>
                    <option value={2}>两节连排</option>
                  </select>
                  <button className="ep-button" onClick={assign}>确认排课</button>
                  <button className="ep-button secondary" onClick={() => setPendingCell(null)}>取消</button>
                </div>
              )}
            </div>
            <Timetable
              slots={slots}
              cellContent={(day, periodId) => {
                const items = occupied(day, periodId);
                if (items.length > 0) {
                  return (
                    <div className="affairs-schedule-chip">
                      <b>{items[0].courseName}</b>
                      <small>{items[0].classIds.map((id) => nameOf(state.classGroups, id)).join("、")}</small>
                      <small>{nameOf(state.teacherRecords, items[0].teacherId)} · {nameOf(affairs.venues, items[0].venueId)}</small>
                      {!readOnly && items[0].status === "草稿" && (
                        <button type="button" aria-label="移除排课" onClick={(event) => { event.stopPropagation(); removeSchedule(items[0]); }}>
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  );
                }
                if (readOnly || !selectedEntry) return null;
                return <span className="affairs-schedule-empty">+</span>;
              }}
              onCellClick={(day, periodId) => {
                if (readOnly) return;
                if (!selectedEntry) return notify("请先在左侧选择待排课程");
                if (occupied(day, periodId).length > 0) return notify("该时段已有课程");
                setPendingCell({ day, periodId });
              }}
            />
          </div>
        </div>
      ) : (
        <div className="affairs-timetable-view">
          <div className="affairs-timetable-toolbar">
            <Segmented
              value={viewMode}
              onChange={(value) => setViewMode(value as typeof viewMode)}
              options={[{ value: "class", label: "班级视图" }, { value: "teacher", label: "教师视图" }]}
            />
            {viewMode === "class" ? (
              <select value={effectiveClassId} onChange={(event) => setClassId(event.target.value)} aria-label="选择班级">
                {classes.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
              </select>
            ) : (
              <select value={effectiveTeacherId} onChange={(event) => setTeacherId(event.target.value)} aria-label="选择教师">
                {state.teacherRecords.filter((item) => item.status === "在职").map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
              </select>
            )}
            <Segmented
              value={viewStatus}
              onChange={(value) => setViewStatus(value as typeof viewStatus)}
              options={[{ value: "draft", label: "草稿" }, { value: "published", label: "已发布" }]}
            />
            <select value={weekFilter} onChange={(event) => setWeekFilter(event.target.value)} aria-label="选择周次">
              <option value="全部">全部周次</option>
              {Array.from({ length: affairs.terms.find((term) => term.id === plan.termId)?.weeksCount ?? 18 }, (_, index) => (
                <option value={index + 1} key={index + 1}>第 {index + 1} 周</option>
              ))}
            </select>
            <span className="affairs-count">
              {affairs.publishedVersions[plan.termId] ? `已发布 v${affairs.publishedVersions[plan.termId]}` : "尚未发布"}
            </span>
            {!readOnly && (
              <button className="ep-button secondary" onClick={restoreDrafts} disabled={latestVersion === 0 || planDraftSchedules.length > 0}>
                从已发布生成草稿
              </button>
            )}
            {!readOnly && (
              <button className="ep-button" onClick={publishTimetable}>
                <CalendarCheck2 size={15} />发布课表
              </button>
            )}
          </div>
          <Timetable
            slots={slots}
            cellContent={(day, period) => {
              const items = viewOccupied(day, period);
              if (items.length === 0) return null;
              return (
                <div className="affairs-schedule-chip is-published">
                  <b>{items[0].courseName}</b>
                  <small>{viewMode === "class" ? nameOf(state.teacherRecords, items[0].teacherId) : items[0].classIds.map((id) => nameOf(state.classGroups, id)).join("、")} · {nameOf(affairs.venues, items[0].venueId)}</small>
                </div>
              );
            }}
            onCellClick={() => undefined}
          />
          <div className="affairs-published-list">
            <header><b>已排课程</b><span>{publishedSchedules.length} 节</span></header>
            <div className="ep-tablewrap ep-academy-table affairs-table">
              <table>
                <thead><tr><th>课程</th><th>班级</th><th>教师</th><th>时间</th><th>场地</th><th>版本</th>{!readOnly && <th>操作</th>}</tr></thead>
                <tbody>
                  {publishedSchedules.map((schedule) => (
                    <tr key={schedule.id}>
                      <td><b>{schedule.courseName}</b></td>
                      <td>{schedule.classIds.map((id) => nameOf(state.classGroups, id)).join("、")}</td>
                      <td>{nameOf(state.teacherRecords, schedule.teacherId)}</td>
                      <td>{dayLabel(schedule.dayOfWeek)} {periodNames(schedule.periodIds, slots).join("、")}</td>
                      <td>{nameOf(affairs.venues, schedule.venueId)}</td>
                      <td>v{schedule.version}</td>
                      {!readOnly && (
                        <td>
                          <button onClick={() => withdrawPublished(schedule)}>撤下</button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              {publishedSchedules.length === 0 && <EmptyLine>当前学期还没有已发布课表。</EmptyLine>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function branchClasses(classes: { id: string; name: string; majorId: string; teacherId: string }[], majorId?: string) {
  if (!majorId) return classes;
  const matched = classes.filter((item) => item.majorId === majorId);
  return matched.length > 0 ? matched : classes;
}

function Timetable({
  slots,
  cellContent,
  onCellClick,
}: {
  slots: { id: string; name: string; startTime: string; endTime: string }[];
  cellContent: (day: number, periodId: string) => ReactNode;
  onCellClick: (day: number, periodId: string) => void;
}) {
  return (
    <div className="ep-tablewrap affairs-timetable">
      <table>
        <thead>
          <tr>
            <th className="affairs-period-col">节次</th>
            {[1, 2, 3, 4, 5, 6, 7].map((day) => <th key={day}>{dayLabel(day)}</th>)}
          </tr>
        </thead>
        <tbody>
          {slots.map((slot) => (
            <tr key={slot.id}>
              <th className="affairs-period-col">
                <b>{slot.name}</b>
                <small>{slot.startTime}-{slot.endTime}</small>
              </th>
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <td key={day}>
                  <div
                    role="button"
                    tabIndex={0}
                    className="affairs-schedule-cell"
                    onClick={() => onCellClick(day, slot.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onCellClick(day, slot.id);
                      }
                    }}
                  >
                    {cellContent(day, slot.id)}
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {slots.length === 0 && <EmptyLine>尚未配置节次，请先到教务配置维护。</EmptyLine>}
    </div>
  );
}
