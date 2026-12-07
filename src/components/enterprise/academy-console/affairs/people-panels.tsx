import { useState } from "react";
import { GraduationCap, Pencil, Plus, Trash2, UserRoundCheck } from "lucide-react";
import { useWorkspace } from "@/components/enterprise/workspace-store";
import type { SchoolMajor, StudentRecord, TeacherRecord } from "@/lib/enterprise-workspace/types";
import { nameOf } from "@/lib/affairs";
import { EmptyLine, Field, PanelHead, SearchBox, Segmented, StatRow, StatusTag, type Notify } from "./shared";


export function AffairsMajorsPanel({ notify, readOnly }: { notify: Notify; readOnly: boolean }) {
  const { state, saveCatalogItem, removeCatalogItem } = useWorkspace();
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<SchoolMajor | null>(null);
  const rows = state.schoolMajors.filter((item) =>
    `${item.code}${item.name}${item.alias ?? ""}`.toLowerCase().includes(query.toLowerCase()),
  );

  const save = () => {
    if (!draft) return;
    if (!draft.name.trim()) return notify("请填写专业名称");
    saveCatalogItem("schoolMajors", draft);
    notify("专业信息已保存");
    setDraft(null);
  };

  return (
    <section className="affairs-panel">
      <PanelHead
        title="专业管理"
        meta="专业是培养方案、班级与学生归属的中间层，可配置别名并启用或停用。"
        actions={!readOnly && (
          <button className="ep-button" onClick={() => setDraft({
            id: crypto.randomUUID(),
            code: `MAJ-${String(state.schoolMajors.length + 1).padStart(2, "0")}`,
            name: "",
            alias: "",
            departmentId: state.departments[0]?.id ?? "",
            schoolId: state.activeSchoolId,
            description: "",
            status: "启用",
          })}>
            <Plus size={15} />新建专业
          </button>
        )}
      />
      <div className="affairs-toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="搜索专业代码、名称或别名" />
        <span className="affairs-count">共 {rows.length} 个专业</span>
      </div>
      <div className="ep-tablewrap ep-academy-table affairs-table">
        <table>
          <thead>
            <tr><th>专业代码</th><th>专业名称</th><th>别名</th><th>所属院系</th><th>状态</th><th>操作</th></tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.id}>
                <td><span className="affairs-code">{item.code}</span></td>
                <td><b>{item.name}</b></td>
                <td>{item.alias || "-"}</td>
                <td>{nameOf(state.departments, item.departmentId)}</td>
                <td><StatusTag status={item.status} /></td>
                <td>
                  {!readOnly && (
                    <div className="ep-actions">
                      <button onClick={() => setDraft({ ...item })}><Pencil size={13} />编辑</button>
                      <button onClick={() => {
                        saveCatalogItem("schoolMajors", { ...item, status: item.status === "启用" ? "停用" : "启用" });
                        notify(item.status === "启用" ? "专业已停用" : "专业已启用");
                      }}>{item.status === "启用" ? "停用" : "启用"}</button>
                      <button onClick={() => {
                        if (state.classGroups.some((group) => group.majorId === item.id)) return notify("专业下仍有班级，无法删除");
                        if (state.studentRecords.some((student) => student.majorId === item.id)) return notify("专业下仍有学生，无法删除");
                        removeCatalogItem("schoolMajors", item.id);
                        notify("专业已删除");
                      }}><Trash2 size={13} />删除</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyLine>没有匹配的专业。</EmptyLine>}
      </div>
      {draft && (
        <div className="ep-catalog-form affairs-form">
          <div className="ep-catalog-form-head">
            <h3>{state.schoolMajors.some((item) => item.id === draft.id) ? "编辑专业" : "新建专业"}</h3>
            <button onClick={() => setDraft(null)}>关闭</button>
          </div>
          <div className="ep-form-grid">
            <Field label="专业代码"><input value={draft.code} onChange={(event) => setDraft({ ...draft, code: event.target.value })} /></Field>
            <Field label="专业名称"><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
            <Field label="别名"><input value={draft.alias ?? ""} onChange={(event) => setDraft({ ...draft, alias: event.target.value })} placeholder="用于检索与简称显示" /></Field>
            <Field label="所属院系">
              <select value={draft.departmentId} onChange={(event) => setDraft({ ...draft, departmentId: event.target.value })}>
                {state.departments.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
              </select>
            </Field>
            <Field label="状态">
              <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as "启用" | "停用" })}>
                <option>启用</option><option>停用</option>
              </select>
            </Field>
            <Field label="专业说明" wide><textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Field>
          </div>
          <div className="ep-actions">
            <button className="ep-button" onClick={save}>保存</button>
            <button className="ep-button secondary" onClick={() => setDraft(null)}>取消</button>
          </div>
        </div>
      )}
    </section>
  );
}

export function AffairsStudentsPanel({ notify, readOnly }: { notify: Notify; readOnly: boolean }) {
  const { state, saveCatalogItem, removeCatalogItem } = useWorkspace();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("全部");
  const [classId, setClassId] = useState("全部");
  const [selected, setSelected] = useState<string[]>([]);
  const [draft, setDraft] = useState<StudentRecord | null>(null);
  const [targetClass, setTargetClass] = useState(state.classGroups[0]?.id ?? "");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const rows = state.studentRecords.filter((item) => {
    if (status !== "全部" && item.status !== status) return false;
    if (classId !== "全部" && item.classId !== classId) return false;
    return `${item.studentNo}${item.name}`.toLowerCase().includes(query.toLowerCase());
  });
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const allSelected = visibleRows.length > 0 && visibleRows.every((item) => selected.includes(item.id));

  const updateStatus = (id: string, next: StudentRecord["status"]) => {
    const item = state.studentRecords.find((entry) => entry.id === id);
    if (!item) return;
    saveCatalogItem("studentRecords", { ...item, status: next });
    notify(`${item.name} 学籍已设为${next}`);
  };

  const updateAccount = (id: string, next: "启用" | "禁用") => {
    const item = state.studentRecords.find((entry) => entry.id === id);
    if (!item) return;
    saveCatalogItem("studentRecords", { ...item, accountStatus: next });
    notify(`${item.name} 账号已${next}`);
  };

  const batch = (next: StudentRecord["status"]) => {
    if (selected.length === 0) return notify("请先选择学生");
    selected.forEach((id) => {
      const item = state.studentRecords.find((entry) => entry.id === id);
      if (item) saveCatalogItem("studentRecords", { ...item, status: next });
    });
    notify(`已将 ${selected.length} 名学生设为${next}`);
    setSelected([]);
  };

  const batchJoinClass = () => {
    if (selected.length === 0) return notify("请先选择学生");
    const target = state.classGroups.find((entry) => entry.id === targetClass);
    if (!target) return notify("请选择目标班级");
    selected.forEach((id) => {
      const item = state.studentRecords.find((entry) => entry.id === id);
      if (item) saveCatalogItem("studentRecords", { ...item, classId: targetClass, majorId: target.majorId });
    });
    notify(`已将 ${selected.length} 名学生加入${nameOf(state.classGroups, targetClass)}`);
    setSelected([]);
  };

  const save = () => {
    if (!draft) return;
    if (!draft.name.trim() || !draft.studentNo.trim()) return notify("请填写学号与姓名");
    const classMajorId = state.classGroups.find((item) => item.id === draft.classId)?.majorId;
    saveCatalogItem("studentRecords", classMajorId ? { ...draft, majorId: classMajorId } : draft);
    notify("学生信息已保存");
    setDraft(null);
  };

  return (
    <section className="affairs-panel">
      <PanelHead
        title="学生管理"
        meta="维护学籍、班级归属与在读状态；班级与学生记录双向关联。"
        actions={!readOnly && (
          <button className="ep-button" onClick={() => setDraft({
            id: crypto.randomUUID(),
            studentNo: "",
            name: "",
            classId: state.classGroups[0]?.id ?? "",
            schoolId: state.activeSchoolId,
            majorId: state.classGroups[0]?.majorId ?? state.schoolMajors[0]?.id ?? "",
            phone: "",
            email: "",
            status: "在读",
            accountStatus: "启用",
          })}>
            <Plus size={15} />新建学生
          </button>
        )}
      />
      <StatRow
        items={[
          { label: "学生总数", value: state.studentRecords.length },
          { label: "在读", value: state.studentRecords.filter((item) => item.status === "在读").length },
          { label: "账号禁用", value: state.studentRecords.filter((item) => (item.accountStatus ?? "启用") === "禁用").length },
          { label: "已毕业", value: state.studentRecords.filter((item) => item.status === "已毕业").length },
        ]}
      />
      <div className="affairs-toolbar affairs-toolbar-wrap">
        <SearchBox value={query} onChange={setQuery} placeholder="搜索学号或姓名" />
        <select value={classId} onChange={(event) => setClassId(event.target.value)} aria-label="按班级筛选">
          <option value="全部">全部班级</option>
          {state.classGroups.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
        </select>
        <Segmented
          value={status}
          onChange={setStatus}
          options={[
            { value: "全部", label: "全部" },
            { value: "在读", label: "在读" },
            { value: "休学", label: "休学" },
            { value: "退学", label: "退学" },
            { value: "已毕业", label: "已毕业" },
          ]}
        />
        {!readOnly && selected.length > 0 && (
          <div className="affairs-batch-actions">
            <span>已选 {selected.length} 人</span>
            <select value={targetClass} onChange={(event) => setTargetClass(event.target.value)} aria-label="目标班级">
              {state.classGroups.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
            </select>
            <button className="ep-button secondary" onClick={batchJoinClass}>加入班级</button>
            <button className="ep-button secondary" onClick={() => batch("已毕业")}><GraduationCap size={14} />批量毕业</button>
            <button className="ep-button secondary" onClick={() => batch("在读")}><UserRoundCheck size={14} />恢复在读</button>
          </div>
        )}
      </div>
      <div className="ep-tablewrap ep-academy-table affairs-table">
        <table>
          <thead>
            <tr>
              {!readOnly && <th className="affairs-check">
                <input type="checkbox" checked={allSelected} onChange={(event) => setSelected(event.target.checked ? visibleRows.map((item) => item.id) : [])} aria-label="全选" />
              </th>}
              <th>学号</th><th>姓名</th><th>所属院系</th><th>专业</th><th>班级</th><th>学籍</th><th>账号</th><th>操作</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((item) => (
              <tr key={item.id}>
                {!readOnly && <td className="affairs-check">
                  <input type="checkbox" checked={selected.includes(item.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} aria-label={`选择 ${item.name}`} />
                </td>}
                <td><span className="affairs-code">{item.studentNo}</span></td>
                <td><b>{item.name}</b></td>
                <td>{nameOf(state.departments, state.schoolMajors.find((major) => major.id === item.majorId)?.departmentId ?? "")}</td>
                <td>{nameOf(state.schoolMajors, item.majorId)}</td>
                <td>{nameOf(state.classGroups, item.classId)}</td>
                <td><StatusTag status={item.status} /></td>
                <td><StatusTag status={(item.accountStatus ?? "启用") === "启用" ? "正常" : "停用"} /></td>
                <td>
                  {!readOnly && (
                    <div className="ep-actions">
                      <button onClick={() => setDraft({ ...item })}><Pencil size={13} />编辑</button>
                      {(item.accountStatus ?? "启用") === "启用"
                        ? <button onClick={() => updateAccount(item.id, "禁用")}>禁用账号</button>
                        : <button onClick={() => updateAccount(item.id, "启用")}>启用账号</button>}
                      {item.status !== "在读" && <button onClick={() => updateStatus(item.id, "在读")}>设为在读</button>}
                      {item.status !== "休学" && <button onClick={() => updateStatus(item.id, "休学")}>休学</button>}
                      {item.status !== "已毕业" && <button onClick={() => updateStatus(item.id, "已毕业")}>毕业</button>}
                      <button onClick={() => {
                        if (state.lessonResults.some((result) => result.studentId === item.id)) return notify("学生已有学习记录，建议设为毕业而非删除");
                        removeCatalogItem("studentRecords", item.id);
                        notify("学生已删除");
                      }}><Trash2 size={13} /></button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyLine>没有匹配的学生。</EmptyLine>}
      </div>
      {rows.length > pageSize && (
        <div className="affairs-pagination">
          <span>共 {rows.length} 名学生 · 第 {currentPage}/{totalPages} 页</span>
          <div className="ep-actions">
            <button className="ep-button secondary" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>上一页</button>
            <button className="ep-button secondary" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>下一页</button>
          </div>
        </div>
      )}
      {draft && (
        <div className="ep-catalog-form affairs-form">
          <div className="ep-catalog-form-head">
            <h3>{state.studentRecords.some((item) => item.id === draft.id) ? "编辑学生" : "新建学生"}</h3>
            <button onClick={() => setDraft(null)}>关闭</button>
          </div>
          <div className="ep-form-grid">
            <Field label="学号"><input value={draft.studentNo} onChange={(event) => setDraft({ ...draft, studentNo: event.target.value })} /></Field>
            <Field label="姓名"><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
            <Field label="班级">
              <select value={draft.classId} onChange={(event) => {
                const nextClass = state.classGroups.find((item) => item.id === event.target.value);
                setDraft({ ...draft, classId: event.target.value, majorId: nextClass?.majorId ?? draft.majorId });
              }}>
                {state.classGroups.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
              </select>
            </Field>
            <Field label="专业">
              <select value={draft.majorId} onChange={(event) => setDraft({ ...draft, majorId: event.target.value })}>
                {state.schoolMajors.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
              </select>
            </Field>
            <Field label="联系电话"><input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} /></Field>
            <Field label="邮箱"><input value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></Field>
            <Field label="状态">
              <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as StudentRecord["status"] })}>
                <option>在读</option><option>休学</option><option>退学</option><option>已毕业</option>
              </select>
            </Field>
            <Field label="账号状态">
              <select value={draft.accountStatus ?? "启用"} onChange={(event) => setDraft({ ...draft, accountStatus: event.target.value as "启用" | "禁用" })}>
                <option>启用</option><option>禁用</option>
              </select>
            </Field>
          </div>
          <div className="ep-actions">
            <button className="ep-button" onClick={save}>保存</button>
            <button className="ep-button secondary" onClick={() => setDraft(null)}>取消</button>
          </div>
        </div>
      )}
    </section>
  );
}

export function AffairsTeachersPanel({ notify, readOnly }: { notify: Notify; readOnly: boolean }) {
  const { state, saveCatalogItem, removeCatalogItem } = useWorkspace();
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<TeacherRecord | null>(null);
  const rows = state.teacherRecords.filter((item) =>
    `${item.teacherNo}${item.name}${item.title}`.toLowerCase().includes(query.toLowerCase()),
  );

  const titlesOf = (item: TeacherRecord) => {
    const ids = item.titleIds ?? state.affairs.titles.filter((title) => title.name === item.title).map((title) => title.id);
    return ids.map((id) => nameOf(state.affairs.titles, id)).filter(Boolean);
  };

  const save = () => {
    if (!draft) return;
    if (!draft.name.trim() || !draft.teacherNo.trim()) return notify("请填写工号与姓名");
    saveCatalogItem("teacherRecords", {
      ...draft,
      title: draft.titleIds === undefined
        ? draft.title
        : draft.titleIds.length
          ? nameOf(state.affairs.titles, draft.titleIds[0])
          : "",
    });
    notify("教职工信息已保存");
    setDraft(null);
  };

  return (
    <section className="affairs-panel">
      <PanelHead
        title="教职工管理"
        meta="维护教师档案、职称与院系归属，排课时直接引用在职教师。"
        actions={!readOnly && (
          <button className="ep-button" onClick={() => setDraft({
            id: crypto.randomUUID(),
            teacherNo: `T${String(state.teacherRecords.length + 1).padStart(4, "0")}`,
            name: "",
            departmentId: state.departments[0]?.id ?? "",
            schoolId: state.activeSchoolId,
            title: "",
            titleIds: [],
            phone: "",
            email: "",
            status: "在职",
          })}>
            <Plus size={15} />新建教师
          </button>
        )}
      />
      <div className="affairs-toolbar">
        <SearchBox value={query} onChange={setQuery} placeholder="搜索工号、姓名或职称" />
        <span className="affairs-count">共 {rows.length} 人</span>
      </div>
      <div className="ep-tablewrap ep-academy-table affairs-table">
        <table>
          <thead><tr><th>工号</th><th>姓名</th><th>所属院系</th><th>职称</th><th>联系方式</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.id}>
                <td><span className="affairs-code">{item.teacherNo}</span></td>
                <td><b>{item.name}</b></td>
                <td>{nameOf(state.departments, item.departmentId)}</td>
                <td>{titlesOf(item).join("、") || "-"}</td>
                <td>{item.phone || item.email || "-"}</td>
                <td><StatusTag status={item.status === "在职" ? "启用" : "停用"} /></td>
                <td>
                  {!readOnly && (
                    <div className="ep-actions">
                      <button onClick={() => setDraft({ ...item })}><Pencil size={13} />编辑</button>
                      <button onClick={() => {
                        saveCatalogItem("teacherRecords", { ...item, status: item.status === "在职" ? "离职" : "在职" });
                        notify(item.status === "在职" ? "教师已设为离职" : "教师已恢复在职");
                      }}>{item.status === "在职" ? "离职" : "恢复"}</button>
                      <button onClick={() => {
                        if (state.affairs.schedules.some((schedule) => schedule.teacherId === item.id)) return notify("教师已有排课记录，无法删除");
                        if (state.affairs.teachingPlans.some((plan) => plan.entries.some((entry) => entry.teacherId === item.id))) {
                          return notify("教师已被教学计划引用，无法删除");
                        }
                        removeCatalogItem("teacherRecords", item.id);
                        notify("教职工已删除");
                      }}><Trash2 size={13} /></button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyLine>没有匹配的教职工。</EmptyLine>}
      </div>
      {draft && (
        <div className="ep-catalog-form affairs-form">
          <div className="ep-catalog-form-head">
            <h3>{state.teacherRecords.some((item) => item.id === draft.id) ? "编辑教职工" : "新建教职工"}</h3>
            <button onClick={() => setDraft(null)}>关闭</button>
          </div>
          <div className="ep-form-grid">
            <Field label="工号"><input value={draft.teacherNo} onChange={(event) => setDraft({ ...draft, teacherNo: event.target.value })} /></Field>
            <Field label="姓名"><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
            <Field label="所属院系">
              <select value={draft.departmentId} onChange={(event) => setDraft({ ...draft, departmentId: event.target.value })}>
                {state.departments.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
              </select>
            </Field>
            <Field label="职称">
              <div className="affairs-check-list">
                {state.affairs.titles.filter((item) => item.status === "启用").map((title) => {
                  const checked = (draft.titleIds ?? []).includes(title.id) ||
                    (!draft.titleIds?.length && draft.title === title.name);
                  return (
                    <label key={title.id}>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(event) => {
                          const baseIds = draft.titleIds ?? state.affairs.titles.filter((item) => item.name === draft.title).map((item) => item.id);
                          const nextIds = event.target.checked
                            ? [...new Set([...baseIds, title.id])]
                            : baseIds.filter((id) => id !== title.id);
                          setDraft({ ...draft, titleIds: nextIds, title: nextIds.length ? nameOf(state.affairs.titles, nextIds[0]) : "" });
                        }}
                      />
                      {title.name}
                    </label>
                  );
                })}
              </div>
            </Field>
            <Field label="联系电话"><input value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} /></Field>
            <Field label="邮箱"><input value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></Field>
            <Field label="状态">
              <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as "在职" | "离职" })}>
                <option>在职</option><option>离职</option>
              </select>
            </Field>
          </div>
          <div className="ep-actions">
            <button className="ep-button" onClick={save}>保存</button>
            <button className="ep-button secondary" onClick={() => setDraft(null)}>取消</button>
          </div>
        </div>
      )}
    </section>
  );
}

type RelationType = "上下级" | "业务协同" | "管理关系" | "服务关系" | "项目参与" | "外部合作";

export function AffairsRelationsPanel({ notify, readOnly }: { notify: Notify; readOnly: boolean }) {
  const { state, replaceAffairs } = useWorkspace();
  const [draft, setDraft] = useState<{ fromUserId: string; toUserId: string; type: RelationType }>({
    fromUserId: state.teacherRecords[0]?.id ?? "",
    toUserId: state.teacherRecords[1]?.id ?? "",
    type: "业务协同",
  });
  const people = [
    ...state.teacherRecords.map((item) => ({ id: item.id, name: item.name, org: nameOf(state.departments, item.departmentId) })),
    ...state.studentRecords.map((item) => ({ id: item.id, name: item.name, org: nameOf(state.classGroups, item.classId) })),
  ];
  const rows = state.affairs.relations;
  const person = (id: string) => people.find((item) => item.id === id);

  return (
    <section className="affairs-panel">
      <PanelHead title="人员关系" meta="维护上下级、指导与协同关系，作为教务协同与审批转派的依据。" />
      <div className="ep-tablewrap ep-academy-table affairs-table">
        <table>
          <thead><tr><th>关系发起人</th><th>所属组织</th><th>关系目标人</th><th>所属组织</th><th>关系类型</th><th>创建时间</th><th>操作</th></tr></thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.id}>
                <td><b>{item.fromName}</b></td><td>{item.fromOrg}</td>
                <td><b>{item.toName}</b></td><td>{item.toOrg}</td>
                <td><span className="ep-tag">{item.type}</span></td>
                <td>{item.createdAt}</td>
                <td>{!readOnly && <button onClick={() => {
                  replaceAffairs({ ...state.affairs, relations: state.affairs.relations.filter((entry) => entry.id !== item.id) });
                  notify("关系已删除");
                }}>删除</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyLine>暂无人员关系。</EmptyLine>}
      </div>
      {!readOnly && (
        <div className="affairs-inline-create">
          <select value={draft.fromUserId} onChange={(event) => setDraft({ ...draft, fromUserId: event.target.value })} aria-label="关系发起人">
            {people.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.org}</option>)}
          </select>
          <select value={draft.toUserId} onChange={(event) => setDraft({ ...draft, toUserId: event.target.value })} aria-label="关系目标人">
            {people.map((item) => <option value={item.id} key={item.id}>{item.name} · {item.org}</option>)}
          </select>
          <select value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value as RelationType })} aria-label="关系类型">
            <option>上下级</option><option>业务协同</option><option>管理关系</option><option>服务关系</option><option>项目参与</option><option>外部合作</option>
          </select>
          <button className="ep-button" onClick={() => {
            const from = person(draft.fromUserId);
            const to = person(draft.toUserId);
            if (!from || !to || from.id === to.id) return notify("请选择不同的两个人");
            replaceAffairs({
              ...state.affairs,
              relations: [{
                id: crypto.randomUUID(),
                fromUserId: from.id,
                fromName: from.name,
                fromOrg: from.org,
                toUserId: to.id,
                toName: to.name,
                toOrg: to.org,
                type: draft.type,
                createdAt: new Date().toLocaleString("zh-CN", { hour12: false }),
              }, ...state.affairs.relations],
            });
            notify("人员关系已建立");
          }}>建立关系</button>
        </div>
      )}
    </section>
  );
}

export function AffairsPositionsPanel({ notify, readOnly }: { notify: Notify; readOnly: boolean }) {
  const { state, replaceAffairs, saveCatalogItem } = useWorkspace();
  const [draft, setDraft] = useState<{ id?: string; code: string; name: string } | null>(null);
  const rows = state.affairs.titles;
  const usage = (title: { id: string; name: string }) =>
    state.teacherRecords.filter((item) => item.titleIds?.includes(title.id) || item.title === title.name).length;

  return (
    <section className="affairs-panel">
      <PanelHead
        title="职位管理"
        meta="职位用于标识教职工身份与职责，停用后不再出现在教师档案的选择项中。"
        actions={!readOnly && (
          <button className="ep-button" onClick={() => setDraft({ code: `TITLE-${String(rows.length + 1).padStart(2, "0")}`, name: "" })}>
            <Plus size={15} />新建职位
          </button>
        )}
      />
      <div className="ep-tablewrap ep-academy-table affairs-table">
        <table>
          <thead><tr><th>职位名称</th><th>职位编码</th><th>关联用户</th><th>状态</th><th>创建时间</th><th>操作</th></tr></thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.id}>
                <td><b>{item.name}</b></td>
                <td><span className="affairs-code">{item.code}</span></td>
                <td>{usage(item)} 人</td>
                <td><StatusTag status={item.status} /></td>
                <td>{item.createdAt}</td>
                <td>
                  {!readOnly && (
                    <div className="ep-actions">
                      <button onClick={() => setDraft({ id: item.id, code: item.code, name: item.name })}><Pencil size={13} />编辑</button>
                      <button onClick={() => {
                        replaceAffairs({
                          ...state.affairs,
                          titles: state.affairs.titles.map((entry) => entry.id === item.id
                            ? { ...entry, status: entry.status === "启用" ? "停用" : "启用" }
                            : entry),
                        });
                        notify(item.status === "启用" ? "职位已停用" : "职位已启用");
                      }}>{item.status === "启用" ? "停用" : "启用"}</button>
                      <button onClick={() => {
                        if (usage(item) > 0) return notify("仍有教职工使用该职位");
                        replaceAffairs({ ...state.affairs, titles: state.affairs.titles.filter((entry) => entry.id !== item.id) });
                        notify("职位已删除");
                      }}><Trash2 size={13} /></button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyLine>尚未建立职位。</EmptyLine>}
      </div>
      {draft && (
        <div className="ep-catalog-form affairs-form">
          <div className="ep-catalog-form-head">
            <h3>{draft.id ? "编辑职位" : "新建职位"}</h3>
            <button onClick={() => setDraft(null)}>关闭</button>
          </div>
          <div className="ep-form-grid">
            <Field label="职位编码"><input value={draft.code} onChange={(event) => setDraft({ ...draft, code: event.target.value })} /></Field>
            <Field label="职位名称"><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
          </div>
          <div className="ep-actions">
            <button className="ep-button" onClick={() => {
              if (!draft.name.trim()) return notify("请填写职位名称");
              const previous = draft.id ? rows.find((item) => item.id === draft.id) : undefined;
              const next = draft.id
                ? rows.map((item) => item.id === draft.id ? { ...item, code: draft.code, name: draft.name } : item)
                : [{ id: crypto.randomUUID(), code: draft.code, name: draft.name, status: "启用" as const, createdAt: new Date().toLocaleString("zh-CN", { hour12: false }) }, ...rows];
              replaceAffairs({ ...state.affairs, titles: next });
              if (previous && previous.name !== draft.name) {
                state.teacherRecords
                  .filter((teacher) => teacher.title === previous.name || teacher.titleIds?.includes(previous.id))
                  .forEach((teacher) => saveCatalogItem("teacherRecords", { ...teacher, title: draft.name }));
              }
              notify("职位已保存");
              setDraft(null);
            }}>保存</button>
            <button className="ep-button secondary" onClick={() => setDraft(null)}>取消</button>
          </div>
        </div>
      )}
    </section>
  );
}
