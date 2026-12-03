import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { useWorkspace } from "@/components/enterprise/workspace-store";
import { Card, Empty, Metric, Tag } from "@/components/enterprise/workspace/ui";

const weekdays = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

export function MyScheduleView({ viewer }: { viewer: "student" | "teacher" }) {
  const { state } = useWorkspace();
  const affairs = state.affairs;
  const terms = [...affairs.terms].sort((a, b) => b.startDate.localeCompare(a.startDate));
  const [termId, setTermId] = useState(
    () => terms.find((term) => term.isCurrent)?.id ?? terms[0]?.id ?? "",
  );
  const slots = [...affairs.periodSlots].sort((a, b) => a.sortOrder - b.sortOrder);
  const student = viewer === "student"
    ? state.studentRecords.find((item) => item.id === state.activeStudentId)
    : undefined;
  const teacherId = viewer === "teacher" ? state.activeTeacherId : "";
  const classIds = student ? [student.classId] : [];
  const version = affairs.publishedVersions[termId] ?? 0;
  const items = affairs.schedules.filter((schedule) =>
    schedule.termId === termId &&
    schedule.status === "已发布" &&
    schedule.version === version &&
    (viewer === "student" ? schedule.classIds.some((id) => classIds.includes(id)) : schedule.teacherId === teacherId),
  );
  const term = affairs.terms.find((item) => item.id === termId);
  const nameOf = (list: { id: string; name: string }[], id: string) =>
    list.find((item) => item.id === id)?.name ?? id;
  const cell = (day: number, periodId: string) =>
    items.filter((schedule) => schedule.dayOfWeek === day && schedule.periodIds.includes(periodId));

  return (
    <div className="ep-schedule-page">
      <Card>
        <div className="ep-section-title">
          <div>
            <h1>我的课表</h1>
            <p>
              {viewer === "student"
                ? `${student?.name ?? "当前学生"} · ${nameOf(state.classGroups, student?.classId ?? "")}`
                : `${nameOf(state.teacherRecords, teacherId)} · 教师课表`}
            </p>
          </div>
          <div className="ep-actions">
            <Tag tone={version > 0 ? "success" : "muted"}>
              {version > 0 ? `已发布 v${version}` : "尚未发布"}
            </Tag>
            <select value={termId} onChange={(event) => setTermId(event.target.value)} aria-label="选择学期">
              {terms.map((item) => <option value={item.id} key={item.id}>{item.name}{item.isCurrent ? " · 当前" : ""}</option>)}
            </select>
          </div>
        </div>
        <div className="ep-stats">
          <Metric label="学期周数" value={term?.weeksCount ?? "-"} />
          <Metric label="课程节次" value={items.length} />
          <Metric label="覆盖星期" value={new Set(items.map((item) => item.dayOfWeek)).size} />
          <Metric label="最近上课" value={items.length > 0 ? weekdays[Math.min(...items.map((item) => item.dayOfWeek)) - 1] : "-"} />
        </div>
      </Card>
      <Card>
        <div className="ep-section-title">
          <div><h2>{term?.name ?? "课表"}</h2><p>仅展示已发布课表；调课以教师最新发布版本为准。</p></div>
          <CalendarDays size={18} />
        </div>
        {items.length === 0 ? (
          <Empty>当前学期还没有已发布课表。</Empty>
        ) : (
          <div className="ep-tablewrap affairs-timetable">
            <table>
              <thead>
                <tr>
                  <th className="affairs-period-col">节次</th>
                  {weekdays.map((day) => <th key={day}>{day}</th>)}
                </tr>
              </thead>
              <tbody>
                {slots.map((slot) => (
                  <tr key={slot.id}>
                    <th className="affairs-period-col">
                      <b>{slot.name}</b>
                      <small>{slot.startTime}-{slot.endTime}</small>
                    </th>
                    {weekdays.map((day, index) => {
                      const lessons = cell(index + 1, slot.id);
                      return (
                        <td key={day}>
                          {lessons.map((lesson) => (
                            <div className="affairs-schedule-chip is-published" key={lesson.id}>
                              <b>{lesson.courseName}</b>
                              <small>
                                {viewer === "teacher"
                                  ? lesson.classIds.map((id) => nameOf(state.classGroups, id)).join("、")
                                  : nameOf(state.teacherRecords, lesson.teacherId)}
                              </small>
                              <small>{nameOf(affairs.venues, lesson.venueId)}</small>
                            </div>
                          ))}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
