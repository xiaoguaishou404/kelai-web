import { useMemo, useState } from "react";
import { ArrowLeft, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { useWorkspace } from "@/components/enterprise/workspace-store";
import { Link } from "@/components/router/link";
import {
  nameOf,
  nextSequenceCode,
  submitTarget,
  withdrawTarget,
  type AffairsProgram,
  type AffairsTeachingPlan,
  type PlanEntry,
} from "@/lib/affairs";
import { EmptyLine, Field, PanelHead, SearchBox, Segmented, StatRow, StatusTag, type Notify } from "./shared";

const statusOptions = ["全部", "草稿", "审批中", "已通过", "已驳回", "已发布", "已归档"] as const;

export function AffairsTeachingPlansPanel({ notify, readOnly }: { notify: Notify; readOnly: boolean }) {
  const { state, replaceAffairs } = useWorkspace();
  const affairs = state.affairs;
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("全部");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewOnly, setViewOnly] = useState(false);
  const [creating, setCreating] = useState(false);
  const publishedPrograms = affairs.programs.filter((program) => program.status === "已发布");
  const classesForProgram = (program?: AffairsProgram) => {
    const all = state.classGroups.filter((group) => group.majorId === program?.majorId);
    const sameYear = all.filter((group) => !group.entryYear || group.entryYear === program?.entryYear);
    return (sameYear.length > 0 ? sameYear : all).sort((a, b) => {
      const aHasStudents = state.studentRecords.some((student) => student.classId === a.id) ? 1 : 0;
      const bHasStudents = state.studentRecords.some((student) => student.classId === b.id) ? 1 : 0;
      return bHasStudents - aHasStudents;
    });
  };
  const initialProgram = publishedPrograms[0];
  const [createDraft, setCreateDraft] = useState({
    programId: initialProgram?.id ?? "",
    termId: affairs.terms.find((term) => term.isCurrent)?.id ?? affairs.terms[0]?.id ?? "",
    semester: 1,
    classIds: classesForProgram(initialProgram).map((group) => group.id),
  });

  const counts = {
    草稿: affairs.teachingPlans.filter((item) => item.status === "草稿").length,
    审批中: affairs.teachingPlans.filter((item) => item.status === "审批中").length,
    已驳回: affairs.teachingPlans.filter((item) => item.status === "已驳回").length,
    已通过: affairs.teachingPlans.filter((item) => item.status === "已通过").length,
    已发布: affairs.teachingPlans.filter((item) => item.status === "已发布").length,
    已归档: affairs.teachingPlans.filter((item) => item.status === "已归档").length,
  };

  const rows = affairs.teachingPlans
    .filter((item) => status === "全部" || item.status === status)
    .filter((item) => `${item.name}${item.code}${nameOf(affairs.programs, item.programId)}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.generatedAt.localeCompare(a.generatedAt));

  const editing = affairs.teachingPlans.find((item) => item.id === editingId) ?? null;
  if (editing) {
    return <PlanEditor plan={editing} notify={notify} viewOnly={viewOnly || readOnly} onDone={() => setEditingId(null)} />;
  }

  const now = () => new Date().toLocaleString("zh-CN", { hour12: false });

  const createPlan = () => {
    const program = affairs.programs.find((item) => item.id === createDraft.programId);
    const term = affairs.terms.find((item) => item.id === createDraft.termId);
    if (!program || program.status !== "已发布") return notify("只能从已发布的人培方案生成教学计划");
    if (!term) return notify("请选择学期");
    if (createDraft.classIds.length === 0) return notify("请选择至少一个授课班级");
    const existing = affairs.teachingPlans.find((plan) => plan.programId === program.id && plan.termId === term.id);
    if (existing) {
      if (!["草稿", "已驳回"].includes(existing.status)) {
        return notify("该方案与学期已有教学计划，请先处理原计划");
      }
      const scheduled = affairs.schedules.some((schedule) => existing.entries.some((entry) => entry.id === schedule.planEntryId));
      if (scheduled) return notify("该方案与学期已有排课记录，无法重新生成");
    }
    const teacherId = state.classGroups.find((group) =>
      createDraft.classIds.includes(group.id) &&
      state.studentRecords.some((student) => student.classId === group.id),
    )?.teacherId ?? state.classGroups.find((group) => group.id === createDraft.classIds[0])?.teacherId ?? "";
    const entries: PlanEntry[] = program.items
      .filter((item) => item.semester === createDraft.semester)
      .map((item) => ({
        id: crypto.randomUUID(),
        type: item.type,
        refId: item.refId,
        name: item.name,
        code: item.code,
        nature: item.nature,
        credits: item.credits,
        hours: item.hours,
        weekHours: Math.max(1, Math.round(item.hours / term.weeksCount)),
        startWeek: 1,
        endWeek: term.weeksCount,
        weekPattern: "all",
        classIds: createDraft.classIds,
        teacherId,
        venueType: item.type === "课程" ? "教室" : "实训室",
        status: "待排课",
      }));
    if (entries.length === 0) return notify("该方案在所选学期没有课程模块");
    const plan: AffairsTeachingPlan = {
      id: crypto.randomUUID(),
      code: nextSequenceCode("TP-2026-", affairs.teachingPlans.map((item) => item.code), 3),
      name: `${nameOf(state.schoolMajors, program.majorId)} ${program.entryYear} 级 · ${term.name}教学计划`,
      programId: program.id,
      termId: term.id,
      majorId: program.majorId,
      entryYear: program.entryYear,
      status: "草稿",
      entries,
      generatedAt: now(),
    };
    replaceAffairs({
      ...affairs,
      teachingPlans: [plan, ...affairs.teachingPlans.filter((item) => item.id !== existing?.id)],
      approvals: existing
        ? affairs.approvals.filter((item) => !(item.targetType === "plan" && item.targetId === existing.id))
        : affairs.approvals,
    });
    setCreating(false);
    setViewOnly(false);
    setEditingId(plan.id);
    notify(existing ? `已重新生成 ${entries.length} 条教学计划条目` : `已生成 ${entries.length} 条教学计划条目`);
  };

  const publish = (plan: AffairsTeachingPlan) => {
    if (plan.status !== "已通过") return notify("教学计划需先通过审批才能发布");
    replaceAffairs({
      ...affairs,
      teachingPlans: affairs.teachingPlans.map((item) => item.id === plan.id
        ? { ...item, status: "已发布", confirmedAt: now() }
        : item),
    });
    notify("教学计划已发布，可进入排课");
  };

  const hasActiveSchedules = (plan: AffairsTeachingPlan) =>
    affairs.schedules.some((schedule) =>
      plan.entries.some((entry) => entry.id === schedule.planEntryId) &&
      (schedule.status === "草稿" || schedule.version === (affairs.publishedVersions[schedule.termId] ?? 0)),
    );

  const unpublish = (plan: AffairsTeachingPlan) => {
    if (hasActiveSchedules(plan)) return notify("该计划仍有排课记录，请先在排课管理撤下已发布课表或删除草稿");
    replaceAffairs({
      ...affairs,
      teachingPlans: affairs.teachingPlans.map((item) => item.id === plan.id ? { ...item, status: "已通过", confirmedAt: undefined } : item),
    });
    notify("教学计划已取消发布");
  };

  const remove = (plan: AffairsTeachingPlan) => {
    if (hasActiveSchedules(plan)) return notify("该计划仍有排课记录，无法删除");
    if (plan.status === "已发布") return notify("已发布计划请先取消发布");
    replaceAffairs({
      ...affairs,
      teachingPlans: affairs.teachingPlans.filter((item) => item.id !== plan.id),
      approvals: affairs.approvals.filter((item) => !(item.targetType === "plan" && item.targetId === plan.id)),
    });
    notify("教学计划已删除");
  };

  return (
    <section className="affairs-panel">
      <PanelHead
        title="教学计划"
        meta="从已发布的人培方案按学期生成；审批发布后进入排课。"
        actions={!readOnly && (
          <button className="ep-button" disabled={publishedPrograms.length === 0} onClick={() => setCreating(!creating)}>
            <Plus size={15} />新建教学计划
          </button>
        )}
      />
      <StatRow
        items={[
          { label: "计划总数", value: affairs.teachingPlans.length },
          { label: "未提交", value: counts.草稿 + counts.已驳回 },
          { label: "审批中", value: counts.审批中 },
          { label: "已发布", value: counts.已发布 },
        ]}
      />
      {creating && (
        <div className="ep-catalog-form affairs-form">
          <div className="ep-catalog-form-head">
            <h3>从已发布方案生成教学计划</h3>
            <button onClick={() => setCreating(false)}>关闭</button>
          </div>
          <div className="ep-form-grid">
            <Field label="人才培养方案">
              <select value={createDraft.programId} onChange={(event) => {
                const program = affairs.programs.find((item) => item.id === event.target.value);
                const duration = program?.duration ?? 3;
                setCreateDraft({
                  ...createDraft,
                  programId: event.target.value,
                  semester: Math.min(createDraft.semester, duration),
                  classIds: classesForProgram(program).map((group) => group.id),
                });
              }}>
                {publishedPrograms.map((program) => <option value={program.id} key={program.id}>{program.name}</option>)}
              </select>
            </Field>
            <Field label="学期">
              <select value={createDraft.termId} onChange={(event) => setCreateDraft({ ...createDraft, termId: event.target.value })}>
                {affairs.terms.map((term) => <option value={term.id} key={term.id}>{term.name}{term.isCurrent ? " · 当前" : ""}</option>)}
              </select>
            </Field>
            <Field label="开课学期">
              <select value={createDraft.semester} onChange={(event) => setCreateDraft({ ...createDraft, semester: Number(event.target.value) })}>
                {(affairs.programs.find((item) => item.id === createDraft.programId)?.duration ?? 3) > 0 &&
                  Array.from({ length: affairs.programs.find((item) => item.id === createDraft.programId)?.duration ?? 3 }, (_, index) => index + 1).map((semester) => (
                    <option value={semester} key={semester}>第 {semester} 学期</option>
                  ))}
              </select>
            </Field>
            <Field label="授课班级" wide>
              <div className="affairs-check-list">
                {classesForProgram(affairs.programs.find((item) => item.id === createDraft.programId)).map((group) => (
                  <label key={group.id}>
                    <input
                      type="checkbox"
                      checked={createDraft.classIds.includes(group.id)}
                      onChange={(event) => setCreateDraft({
                        ...createDraft,
                        classIds: event.target.checked
                          ? [...createDraft.classIds, group.id]
                          : createDraft.classIds.filter((id) => id !== group.id),
                      })}
                    />
                    {group.name}{group.entryYear ? ` · ${group.entryYear} 级` : ""}
                  </label>
                ))}
                {classesForProgram(affairs.programs.find((item) => item.id === createDraft.programId)).length === 0 && (
                  <small>该专业下暂无班级，请先在组织架构中建立班级。</small>
                )}
              </div>
            </Field>
          </div>
          <div className="ep-actions">
            <button className="ep-button" onClick={createPlan}>生成计划</button>
            <button className="ep-button secondary" onClick={() => setCreating(false)}>取消</button>
          </div>
        </div>
      )}
      <div className="affairs-toolbar affairs-toolbar-wrap">
        <SearchBox value={query} onChange={setQuery} placeholder="搜索计划或方案名称" />
        <Segmented
          value={status}
          onChange={setStatus}
          options={statusOptions.map((option) => ({
            value: option,
            label: option,
            count: option === "全部" ? affairs.teachingPlans.length : counts[option as keyof typeof counts],
          }))}
        />
      </div>
      <div className="ep-tablewrap ep-academy-table affairs-table">
        <table>
          <thead><tr><th>计划名称</th><th>人培方案</th><th>学期</th><th>专业 / 年级</th><th>条目</th><th>状态</th><th>生成时间</th><th>操作</th></tr></thead>
          <tbody>
            {rows.map((plan) => (
              <tr key={plan.id}>
                <td><b>{plan.name}</b><small className="affairs-code">{plan.code}</small></td>
                <td>{nameOf(affairs.programs, plan.programId)}</td>
                <td>{nameOf(affairs.terms, plan.termId)}</td>
                <td>{nameOf(state.schoolMajors, plan.majorId)} · {plan.entryYear} 级</td>
                <td>{plan.entries.length} 项</td>
                <td><StatusTag status={plan.status} /></td>
                <td><small>{plan.generatedAt}</small></td>
                <td>
                  <div className="ep-actions affairs-row-actions">
                    <button onClick={() => { setViewOnly(true); setEditingId(plan.id); }}>查看</button>
                    {!readOnly && (
                      <>
                        {(plan.status === "草稿" || plan.status === "已驳回") && (
                          <>
                            <button onClick={() => { setViewOnly(false); setEditingId(plan.id); }}><Pencil size={13} />编辑</button>
                            <button onClick={() => {
                              const result = submitTarget({
                                state: affairs,
                                targetType: "plan",
                                targetId: plan.id,
                                targetName: plan.name,
                                code: plan.code,
                                majorId: plan.majorId,
                                submittedBy: "陈疏影",
                                now: now(),
                              });
                              if (result.error) return notify(result.error);
                              replaceAffairs(result.state);
                              notify("教学计划已提交审批");
                            }}><Send size={13} />提交</button>
                            <button onClick={() => remove(plan)}><Trash2 size={13} /></button>
                          </>
                        )}
                        {plan.status === "审批中" && (
                          <button onClick={() => {
                            replaceAffairs(withdrawTarget(affairs, "plan", plan.id, now()));
                            notify("已撤回审批");
                          }}>撤回</button>
                        )}
                        {plan.status === "已通过" && <button onClick={() => publish(plan)}>发布</button>}
                        {plan.status === "已发布" && (
                          <>
                            <Link href={`/platform/admin/affairs/scheduling?planId=${plan.id}`}>去排课</Link>
                            <button onClick={() => unpublish(plan)}>取消发布</button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyLine>没有匹配的教学计划。</EmptyLine>}
      </div>
    </section>
  );
}

function PlanEditor({ plan, notify, onDone, viewOnly = false }: { plan: AffairsTeachingPlan; notify: Notify; onDone: () => void; viewOnly?: boolean }) {
  const { state, replaceAffairs } = useWorkspace();
  const affairs = state.affairs;
  const [draft, setDraft] = useState<AffairsTeachingPlan>(() => ({ ...plan, entries: plan.entries.map((entry) => ({ ...entry })) }));
  const term = affairs.terms.find((item) => item.id === draft.termId);
  const totalCredits = useMemo(() => draft.entries.reduce((total, entry) => total + entry.credits, 0), [draft.entries]);
  const totalHours = useMemo(() => draft.entries.reduce((total, entry) => total + entry.hours, 0), [draft.entries]);

  const updateEntry = (id: string, patch: Partial<PlanEntry>) => {
    setDraft({ ...draft, entries: draft.entries.map((entry) => entry.id === id ? { ...entry, ...patch } : entry) });
  };

  return (
    <section className="affairs-panel affairs-editor">
      <header className="affairs-editor-head">
        <button className="affairs-back" onClick={onDone}><ArrowLeft size={16} />返回列表</button>
        <div>
          <h3>{draft.name}</h3>
          <small>{draft.code} · {nameOf(affairs.terms, draft.termId)} · {nameOf(state.schoolMajors, draft.majorId)} {draft.entryYear} 级</small>
        </div>
        <StatusTag status={draft.status} />
        {!viewOnly && <button className="ep-button" onClick={() => {
          const invalid = draft.entries.find((entry) => entry.startWeek < 1 || entry.endWeek < entry.startWeek || entry.weekHours < 1);
          if (invalid) return notify(`「${invalid.name}」的起止周或周学时无效`);
          const next = { ...draft };
          replaceAffairs({ ...affairs, teachingPlans: affairs.teachingPlans.map((item) => item.id === next.id ? next : item) });
          notify("教学计划已保存");
          onDone();
        }}>保存</button>}
      </header>
      <StatRow items={[
        { label: "课程条目", value: `${draft.entries.length} 项` },
        { label: "总学分", value: totalCredits },
        { label: "总学时", value: totalHours },
        { label: "学期周数", value: term ? `${term.weeksCount} 周` : "-" },
      ]} />
      <div className="ep-tablewrap ep-academy-table affairs-table">
        <table>
          <thead><tr><th>课程 / 场景 / 实践</th><th>编码</th><th>类型</th><th>学分</th><th>总学时</th><th>起止周</th><th>周学时</th><th>班级</th><th>教师</th><th>场地类型</th><th>排课状态</th></tr></thead>
          <tbody>
            {draft.entries.map((entry) => (
              <tr key={entry.id}>
                <td><b>{entry.name}</b></td>
                <td><span className="affairs-code">{entry.code}</span></td>
                <td>{entry.type}</td>
                <td>{entry.credits}</td>
                <td>{entry.hours}</td>
                <td>
                  {viewOnly ? `${entry.startWeek}-${entry.endWeek} 周` : (
                    <span className="affairs-week-range">
                      <input className="affairs-cell-input" type="number" min={1} value={entry.startWeek} onChange={(event) => updateEntry(entry.id, { startWeek: Number(event.target.value) || 1 })} />
                      <span>至</span>
                      <input className="affairs-cell-input" type="number" min={1} value={entry.endWeek} onChange={(event) => updateEntry(entry.id, { endWeek: Number(event.target.value) || 1 })} />
                      <span>周</span>
                    </span>
                  )}
                </td>
                <td>{viewOnly ? entry.weekHours : <input className="affairs-cell-input" type="number" min={1} value={entry.weekHours} onChange={(event) => updateEntry(entry.id, { weekHours: Number(event.target.value) || 1 })} />}</td>
                <td><small>{entry.classIds.map((id) => nameOf(state.classGroups, id)).join("、") || "未设置"}</small></td>
                <td>
                  {viewOnly ? (entry.teacherId ? nameOf(state.teacherRecords, entry.teacherId) : "未设置") : (
                    <select value={entry.teacherId} onChange={(event) => updateEntry(entry.id, { teacherId: event.target.value })}>
                      <option value="">未设置</option>
                      {state.teacherRecords.filter((teacher) => teacher.status === "在职").map((teacher) => (
                        <option value={teacher.id} key={teacher.id}>{teacher.name}</option>
                      ))}
                    </select>
                  )}
                </td>
                <td>
                  {viewOnly ? (entry.venueType || "-") : (
                    <select value={entry.venueType} onChange={(event) => updateEntry(entry.id, { venueType: event.target.value as PlanEntry["venueType"] })}>
                      <option value="">不限</option>
                      <option>教室</option><option>机房</option><option>实验室</option><option>实训室</option><option>校外基地</option>
                    </select>
                  )}
                </td>
                <td><StatusTag status={entry.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {draft.entries.length === 0 && <EmptyLine>该计划没有课程条目。</EmptyLine>}
      </div>
      <p className="affairs-note">发布后，计划条目自动进入排课待办；调整起止周会同步到新排课。</p>
    </section>
  );
}
