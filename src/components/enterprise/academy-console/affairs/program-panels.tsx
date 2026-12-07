import { useMemo, useState } from "react";
import { ArrowLeft, Copy, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { useWorkspace } from "@/components/enterprise/workspace-store";
import { publishedCourses, publishedJobs, publishedScenes } from "@/lib/enterprise-workspace";
import {
  nameOf,
  nextSequenceCode,
  programCredits,
  programHours,
  submitTarget,
  withdrawTarget,
  type AffairsProgram,
  type ProgramItem,
  type ProgramItemType,
} from "@/lib/affairs";
import { EmptyLine, Field, PanelHead, SearchBox, Segmented, StatRow, StatusTag, type Notify } from "./shared";

const itemTypes: ProgramItemType[] = ["课程", "场景", "实践"];


const statusOptions = ["全部", "草稿", "审批中", "已通过", "已驳回", "已发布", "已归档"] as const;

export function AffairsProgramsPanel({ notify, readOnly }: { notify: Notify; readOnly: boolean }) {
  const { state, replaceAffairs } = useWorkspace();
  const affairs = state.affairs;
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<string>("全部");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewOnly, setViewOnly] = useState(false);

  const counts = {
    草稿: affairs.programs.filter((item) => item.status === "草稿").length,
    审批中: affairs.programs.filter((item) => item.status === "审批中").length,
    已驳回: affairs.programs.filter((item) => item.status === "已驳回").length,
    已通过: affairs.programs.filter((item) => item.status === "已通过").length,
    已发布: affairs.programs.filter((item) => item.status === "已发布").length,
    已归档: affairs.programs.filter((item) => item.status === "已归档").length,
  };

  const rows = affairs.programs
    .filter((item) => status === "全部" || item.status === status)
    .filter((item) => `${item.name}${item.code}${nameOf(state.schoolMajors, item.majorId)}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const editing = affairs.programs.find((item) => item.id === editingId) ?? null;

  if (editing) {
    return (
      <ProgramEditor
        program={editing}
        notify={notify}
        viewOnly={viewOnly || readOnly}
        onDone={() => setEditingId(null)}
      />
    );
  }

  const now = () => new Date().toLocaleString("zh-CN", { hour12: false });

  const publish = (program: AffairsProgram) => {
    if (program.status !== "已通过") return notify("方案需先通过审批才能发布");
    replaceAffairs({
      ...affairs,
      programs: affairs.programs.map((item) => item.id === program.id
        ? { ...item, status: "已发布", publishedAt: now(), updatedAt: now() }
        : item),
    });
    notify("方案已发布，可按学期生成教学计划");
  };

  const unpublish = (program: AffairsProgram) => {
    if (affairs.teachingPlans.some((plan) => plan.programId === program.id && plan.status === "已发布")) {
      return notify("已有已发布的教学计划引用该方案，请先取消计划发布");
    }
    replaceAffairs({
      ...affairs,
      programs: affairs.programs.map((item) => item.id === program.id
        ? { ...item, status: "已通过", publishedAt: undefined, updatedAt: now() }
        : item),
    });
    notify("方案已取消发布");
  };

  const archive = (program: AffairsProgram) => {
    if (program.status === "已发布") return notify("请先取消发布再归档");
    replaceAffairs({
      ...affairs,
      programs: affairs.programs.map((item) => item.id === program.id ? { ...item, status: "已归档", updatedAt: now() } : item),
    });
    notify("方案已归档");
  };

  const clone = (program: AffairsProgram) => {
    const copy: AffairsProgram = {
      ...program,
      id: crypto.randomUUID(),
      code: nextSequenceCode("RP-2026-", affairs.programs.map((item) => item.code), 3),
      name: `${program.name}（副本）`,
      status: "草稿",
      publishedAt: undefined,
      batchId: undefined,
      workflowId: undefined,
      updatedAt: now(),
      items: program.items.map((item) => ({ ...item, id: crypto.randomUUID() })),
    };
    replaceAffairs({ ...affairs, programs: [copy, ...affairs.programs] });
    notify("方案已克隆为草稿");
  };

  const remove = (program: AffairsProgram) => {
    if (affairs.teachingPlans.some((plan) => plan.programId === program.id)) return notify("已有教学计划引用该方案，无法删除");
    if (program.status === "已发布") return notify("已发布方案请先取消发布");
    replaceAffairs({
      ...affairs,
      programs: affairs.programs.filter((item) => item.id !== program.id),
      approvals: affairs.approvals.filter((item) => !(item.targetType === "program" && item.targetId === program.id)),
    });
    notify("方案已删除");
  };

  const submit = (program: AffairsProgram) => {
    if (program.items.length === 0) return notify("方案还没有课程、场景或实践模块，无法提交审批");
    const result = submitTarget({
      state: affairs,
      targetType: "program",
      targetId: program.id,
      targetName: program.name,
      code: program.code,
      majorId: program.majorId,
      submittedBy: "陈疏影",
      now: now(),
    });
    if (result.error) return notify(result.error);
    replaceAffairs(result.state);
    notify("方案已提交审批，进入审批中心");
  };

  return (
    <section className="affairs-panel">
      <PanelHead
        title="人才培养方案"
        meta="按专业组织课程、场景与实践模块；目标岗位用于对齐培养方向。审批发布后，可按学期生成教学计划。"
        actions={!readOnly && (
          <button className="ep-button" onClick={() => {
            const program: AffairsProgram = {
              id: crypto.randomUUID(),
              code: nextSequenceCode("RP-2026-", affairs.programs.map((item) => item.code), 3),
              name: "新建人才培养方案",
              majorId: state.schoolMajors[0]?.id ?? "",
              entryYear: 2026,
              level: "大专",
              duration: 3,
              description: "",
              targetJobIds: [],
              items: [],
              status: "草稿",
              createdBy: "陈疏影",
              updatedAt: now(),
            };
            replaceAffairs({ ...affairs, programs: [program, ...affairs.programs] });
            setViewOnly(false);
            setEditingId(program.id);
            notify("已创建方案草稿");
          }}>
            <Plus size={15} />新建方案
          </button>
        )}
      />
      <StatRow
        items={[
          { label: "方案总数", value: affairs.programs.length },
          { label: "未提交", value: counts.草稿 + counts.已驳回, hint: `草稿 ${counts.草稿} · 驳回 ${counts.已驳回}` },
          { label: "审批中", value: counts.审批中 },
          { label: "已发布", value: counts.已发布 },
        ]}
      />
      <div className="affairs-toolbar affairs-toolbar-wrap">
        <SearchBox value={query} onChange={setQuery} placeholder="搜索方案名称、编码或专业" />
        <Segmented
          value={status}
          onChange={setStatus}
          options={statusOptions.map((option) => ({
            value: option,
            label: option,
            count: option === "全部" ? affairs.programs.length : counts[option as keyof typeof counts],
          }))}
        />
      </div>
      <div className="ep-tablewrap ep-academy-table affairs-table">
        <table>
          <thead>
            <tr><th>方案名称</th><th>专业</th><th>年级</th><th>条目</th><th>学分 / 学时</th><th>批次</th><th>状态</th><th>更新时间</th><th>操作</th></tr>
          </thead>
          <tbody>
            {rows.map((program) => (
              <tr key={program.id}>
                <td>
                  <b>{program.name}</b>
                  <small className="affairs-code">{program.code}</small>
                </td>
                <td>{nameOf(state.schoolMajors, program.majorId)}</td>
                <td>{program.entryYear} 级</td>
                <td>{program.items.length} 项</td>
                <td>{programCredits(program.items)} / {programHours(program.items)}</td>
                <td>{program.batchId ? nameOf(affairs.batches, program.batchId) : "-"}</td>
                <td><StatusTag status={program.status} /></td>
                <td><small>{program.updatedAt}</small></td>
                <td>
                  <div className="ep-actions affairs-row-actions">
                    <button onClick={() => { setViewOnly(true); setEditingId(program.id); }}>查看</button>
                    {!readOnly && (
                      <>
                        {(program.status === "草稿" || program.status === "已驳回") && (
                          <>
                            <button onClick={() => { setViewOnly(false); setEditingId(program.id); }}><Pencil size={13} />编辑</button>
                            <button onClick={() => submit(program)}><Send size={13} />提交</button>
                          </>
                        )}
                        {program.status === "审批中" && (
                          <button onClick={() => {
                            replaceAffairs(withdrawTarget(affairs, "program", program.id, now()));
                            notify("已撤回审批");
                          }}>撤回</button>
                        )}
                        {program.status === "已通过" && <button onClick={() => publish(program)}>发布</button>}
                        {program.status === "已发布" && <button onClick={() => unpublish(program)}>取消发布</button>}
                        {(program.status === "已通过" || program.status === "已归档") && (
                          <button onClick={() => archive(program)} disabled={program.status === "已归档"}>归档</button>
                        )}
                        <button onClick={() => clone(program)}><Copy size={13} />克隆</button>
                        {(program.status === "草稿" || program.status === "已驳回") && (
                          <button onClick={() => remove(program)}><Trash2 size={13} /></button>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyLine>没有匹配的培养方案。</EmptyLine>}
      </div>
    </section>
  );
}

function ProgramEditor({ program, notify, onDone, viewOnly = false }: { program: AffairsProgram; notify: Notify; onDone: () => void; viewOnly?: boolean }) {
  const { state, replaceAffairs } = useWorkspace();
  const affairs = state.affairs;
  const [draft, setDraft] = useState<AffairsProgram>(() => ({ ...program, items: program.items.map((item) => ({ ...item })) }));
  const [tab, setTab] = useState<"basic" | "items">("basic");
  const [newItem, setNewItem] = useState<{ type: ProgramItemType; refId: string; credits: number; hours: number; semester: number; nature: ProgramItem["nature"]; practiceName: string; practiceCode: string }>({
    type: "课程",
    refId: "",
    credits: 4,
    hours: 64,
    semester: 1,
    nature: "必修",
    practiceName: "",
    practiceCode: "",
  });

  const sources = useMemo(() => ({
    课程: publishedCourses(state).map((item) => ({ id: item.id, name: item.name, code: item.code ?? item.id })),
    场景: publishedScenes(state)
      .filter((item) => draft.targetJobIds.length === 0 || draft.targetJobIds.includes(item.jobId))
      .map((item) => ({ id: item.id, name: item.name, code: item.code ?? item.id })),
    实践: [],
  }), [state, draft.targetJobIds]);

  const options = sources[newItem.type];
  const targetJobs = publishedJobs(state);
  const save = () => {
    if (!draft.name.trim()) return notify("请填写方案名称");
    if (!draft.majorId) return notify("请选择所属专业");
    const next = { ...draft, updatedAt: new Date().toLocaleString("zh-CN", { hour12: false }) };
    replaceAffairs({ ...affairs, programs: affairs.programs.map((item) => item.id === next.id ? next : item) });
    notify("培养方案已保存");
    onDone();
  };

  const addItem = () => {
    const base = {
      id: crypto.randomUUID(),
      credits: newItem.credits,
      hours: newItem.hours,
      semester: newItem.semester,
      nature: newItem.nature,
      sortOrder: draft.items.length,
    };
    if (newItem.type === "实践") {
      if (!newItem.practiceName.trim()) return notify("请填写实践模块名称");
      const code = newItem.practiceCode.trim() || `SJ-${String(draft.items.filter((item) => item.type === "实践").length + 1).padStart(3, "0")}`;
      setDraft({
        ...draft,
        items: [...draft.items, { ...base, type: "实践", refId: code, name: newItem.practiceName.trim(), code }],
      });
      setNewItem({ ...newItem, practiceName: "", practiceCode: "" });
      return;
    }
    const option = options.find((item) => item.id === newItem.refId) ?? options[0];
    if (!option) return notify("当前类型没有可选资源");
    setDraft({
      ...draft,
      items: [...draft.items, { ...base, type: newItem.type, refId: option.id, name: option.name, code: option.code }],
    });
  };

  const updateItem = (id: string, patch: Partial<ProgramItem>) => {
    setDraft({ ...draft, items: draft.items.map((item) => item.id === id ? { ...item, ...patch } : item) });
  };

  const totalCredits = programCredits(draft.items);
  const totalHours = programHours(draft.items);

  return (
    <section className="affairs-panel affairs-editor">
      <header className="affairs-editor-head">
        <button className="affairs-back" onClick={onDone}><ArrowLeft size={16} />返回列表</button>
        <div>
          <h3>{draft.name || "新建人才培养方案"}</h3>
          <small>{draft.code} · {nameOf(state.schoolMajors, draft.majorId)} · {draft.entryYear} 级</small>
        </div>
        <StatusTag status={draft.status} />
        {!viewOnly && <button className="ep-button" onClick={save}>保存</button>}
      </header>
      <Segmented
        value={tab}
        onChange={(value) => setTab(value as typeof tab)}
        options={[{ value: "basic", label: "基本信息" }, { value: "items", label: `课程设置 · ${draft.items.length}` }]}
      />

      {tab === "basic" ? (
        <div className="ep-catalog-form affairs-form">
          <div className="ep-form-grid">
            <Field label="方案名称" wide><input disabled={viewOnly} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="如：智能建造技术人才培养方案（2026 级）" /></Field>
            <Field label="所属专业">
              <select disabled={viewOnly} value={draft.majorId} onChange={(event) => setDraft({ ...draft, majorId: event.target.value })}>
                {state.schoolMajors.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
              </select>
            </Field>
            <Field label="入学年份"><input disabled={viewOnly} type="number" min={2000} value={draft.entryYear} onChange={(event) => setDraft({ ...draft, entryYear: Number(event.target.value) || 0 })} /></Field>
            <Field label="层次">
              <select disabled={viewOnly} value={draft.level} onChange={(event) => setDraft({ ...draft, level: event.target.value as AffairsProgram["level"] })}>
                <option>中职</option><option>大专</option><option>本科</option>
              </select>
            </Field>
            <Field label="学制（年）"><input disabled={viewOnly} type="number" min={1} value={draft.duration} onChange={(event) => setDraft({ ...draft, duration: Number(event.target.value) || 1 })} /></Field>
            <Field label="方案描述" wide><textarea disabled={viewOnly} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="培养目标、规格要求等" /></Field>
            <Field label="培养目标岗位" wide>
              <div className="affairs-check-list">
                {targetJobs.map((job) => (
                  <label key={job.id}>
                    <input
                      type="checkbox"
                      disabled={viewOnly}
                      checked={draft.targetJobIds.includes(job.id)}
                      onChange={(event) => setDraft({
                        ...draft,
                        targetJobIds: event.target.checked
                          ? [...draft.targetJobIds, job.id]
                          : draft.targetJobIds.filter((id) => id !== job.id),
                      })}
                    />
                    {job.name}
                  </label>
                ))}
                {targetJobs.length === 0 && <small>暂无可选的已发布岗位。</small>}
              </div>
            </Field>
          </div>
          <StatRow items={[
            { label: "模块条目", value: `${draft.items.length} 项` },
            { label: "总学分", value: totalCredits },
            { label: "总学时", value: totalHours },
            { label: "目标岗位", value: `${draft.targetJobIds.length} 个` },
          ]} />
        </div>
      ) : (
        <div>
          <div className="affairs-subhead">
            <h4>课程、场景与实践设置</h4>
            <span className="affairs-count">共 {draft.items.length} 项 · {totalCredits} 学分 · {totalHours} 学时</span>
          </div>
          <div className="ep-tablewrap ep-academy-table affairs-table">
            <table>
              <thead><tr><th>模块 / 关联对象</th><th>编码</th><th>类型</th><th>学分</th><th>总学时</th><th>开课学期</th><th>性质</th><th>操作</th></tr></thead>
              <tbody>
                {draft.items.map((item) => (
                  <tr key={item.id}>
                    <td><b>{item.name}</b></td>
                    <td><span className="affairs-code">{item.code}</span></td>
                    <td>{item.type}</td>
                    <td>{viewOnly ? item.credits : <input className="affairs-cell-input" type="number" min={0} value={item.credits} onChange={(event) => updateItem(item.id, { credits: Number(event.target.value) || 0 })} />}</td>
                    <td>{viewOnly ? item.hours : <input className="affairs-cell-input" type="number" min={0} value={item.hours} onChange={(event) => updateItem(item.id, { hours: Number(event.target.value) || 0 })} />}</td>
                    <td>{viewOnly ? `第 ${item.semester} 学期` : (
                      <select value={item.semester} onChange={(event) => updateItem(item.id, { semester: Number(event.target.value) })}>
                        {Array.from({ length: draft.duration }, (_, index) => index + 1).map((semester) => (
                          <option value={semester} key={semester}>第 {semester} 学期</option>
                        ))}
                      </select>
                    )}</td>
                    <td>{viewOnly ? item.nature : (
                      <select value={item.nature} onChange={(event) => updateItem(item.id, { nature: event.target.value as ProgramItem["nature"] })}>
                        <option>必修</option><option>选修</option>
                      </select>
                    )}</td>
                    <td>
                      {!viewOnly && <button onClick={() => setDraft({ ...draft, items: draft.items.filter((entry) => entry.id !== item.id) })}><Trash2 size={13} />移除</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {draft.items.length === 0 && <EmptyLine>尚未添加课程、场景或实践模块。</EmptyLine>}
          </div>
          {!viewOnly && <div className="affairs-add-item">
            <select value={newItem.type} onChange={(event) => {
              const type = event.target.value as ProgramItemType;
              setNewItem({ ...newItem, type, refId: "" });
            }} aria-label="关联类型">
              {itemTypes.map((type) => <option value={type} key={type}>{type}</option>)}
            </select>
            {newItem.type === "实践" ? (
              <>
                <input
                  className="affairs-cell-input"
                  value={newItem.practiceName}
                  onChange={(event) => setNewItem({ ...newItem, practiceName: event.target.value })}
                  placeholder="实践模块名称"
                  aria-label="实践模块名称"
                />
                <input
                  className="affairs-cell-input"
                  value={newItem.practiceCode}
                  onChange={(event) => setNewItem({ ...newItem, practiceCode: event.target.value })}
                  placeholder="编码（可选）"
                  aria-label="实践模块编码"
                />
              </>
            ) : (
              <select value={newItem.refId || options[0]?.id || ""} onChange={(event) => setNewItem({ ...newItem, refId: event.target.value })} aria-label="关联对象">
                {options.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                {options.length === 0 && <option value="">暂无可选资源</option>}
              </select>
            )}
            <label>学分<input type="number" min={0} value={newItem.credits} onChange={(event) => setNewItem({ ...newItem, credits: Number(event.target.value) || 0 })} /></label>
            <label>学时<input type="number" min={0} value={newItem.hours} onChange={(event) => setNewItem({ ...newItem, hours: Number(event.target.value) || 0 })} /></label>
            <select value={newItem.semester} onChange={(event) => setNewItem({ ...newItem, semester: Number(event.target.value) })} aria-label="开课学期">
              {Array.from({ length: draft.duration }, (_, index) => index + 1).map((semester) => (
                <option value={semester} key={semester}>第 {semester} 学期</option>
              ))}
            </select>
            <select value={newItem.nature} onChange={(event) => setNewItem({ ...newItem, nature: event.target.value as ProgramItem["nature"] })} aria-label="课程性质">
              <option>必修</option><option>选修</option>
            </select>
            <button className="ep-button" onClick={addItem}><Plus size={15} />添加</button>
          </div>}
        </div>
      )}
    </section>
  );
}
