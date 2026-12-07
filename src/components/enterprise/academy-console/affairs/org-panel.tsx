import { useState, type ReactNode } from "react";
import { Building2, ChevronRight, GraduationCap, Layers3, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useWorkspace } from "@/components/enterprise/workspace-store";
import type { ClassGroup, Department, SchoolMajor } from "@/lib/enterprise-workspace/types";
import { EmptyLine, Field, PanelHead, StatRow, StatusTag, type Notify } from "./shared";

type NodeKind = "department" | "major" | "class";

type Draft =
  | { kind: "department"; item: Department }
  | { kind: "major"; item: SchoolMajor }
  | { kind: "class"; item: ClassGroup };

type OrgNode = {
  id: string;
  kind: "school" | NodeKind;
  name: string;
  code: string;
  status: string;
  memberCount: number;
  depth: number;
  children: OrgNode[];
};

export function AffairsOrgPanel({ notify, readOnly }: { notify: Notify; readOnly: boolean }) {
  const { state, saveCatalogItem, removeCatalogItem } = useWorkspace();
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set([state.activeSchoolId, ...state.departments.map((item) => item.id)]),
  );
  const [draft, setDraft] = useState<Draft | null>(null);
  const school = state.schools.find((item) => item.id === state.activeSchoolId) ?? state.schools[0];
  const departments = state.departments.filter((item) => item.schoolId === (school?.id ?? state.activeSchoolId));
  const majors = state.schoolMajors.filter((item) => departments.some((department) => department.id === item.departmentId));
  const classes = state.classGroups.filter((item) => majors.some((major) => major.id === item.majorId));

  const tree: OrgNode = {
    id: school?.id ?? state.activeSchoolId,
    kind: "school",
    name: school?.name ?? "本校",
    code: "ROOT",
    status: "启用",
    memberCount: state.studentRecords.length + state.teacherRecords.length,
    depth: 0,
    children: departments.map((department) => {
      const departmentMajors = majors.filter((item) => item.departmentId === department.id);
      return {
        id: department.id,
        kind: "department" as const,
        name: department.name,
        code: department.code,
        status: department.status,
        memberCount:
          state.teacherRecords.filter((item) => item.departmentId === department.id).length +
          state.studentRecords.filter((student) => departmentMajors.some((major) => major.id === student.majorId)).length,
        depth: 1,
        children: departmentMajors.map((major) => {
          const majorClasses = classes.filter((item) => item.majorId === major.id);
          return {
            id: major.id,
            kind: "major" as const,
            name: major.name,
            code: major.code,
            status: major.status,
            memberCount: state.studentRecords.filter((item) => item.majorId === major.id).length,
            depth: 2,
            children: majorClasses.map((group) => ({
              id: group.id,
              kind: "class" as const,
              name: group.name,
              code: group.code,
              status: group.status,
              memberCount: state.studentRecords.filter((item) => item.classId === group.id).length,
              depth: 3,
              children: [],
            })),
          };
        }),
      };
    }),
  };

  const toggle = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const startAdd = () => {
    setDraft({
      kind: "department",
      item: {
        id: crypto.randomUUID(),
        code: `DEPT-${String(state.departments.length + 1).padStart(2, "0")}`,
        name: "",
        schoolId: school?.id ?? state.activeSchoolId,
        status: "启用",
      },
    });
  };

  const addMajor = (department: Department) => {
    setDraft({
      kind: "major",
      item: {
        id: crypto.randomUUID(),
        code: `MAJ-${String(state.schoolMajors.length + 1).padStart(2, "0")}`,
        name: "",
        alias: "",
        departmentId: department.id,
        schoolId: school?.id ?? state.activeSchoolId,
        description: "",
        status: "启用",
      },
    });
  };

  const addClass = (major: SchoolMajor) => {
    setDraft({
      kind: "class",
      item: {
        id: crypto.randomUUID(),
        code: `CLS-${String(state.classGroups.length + 1).padStart(4, "0")}`,
        name: "",
        majorId: major.id,
        schoolId: school?.id ?? state.activeSchoolId,
        teacherId: state.teacherRecords[0]?.id ?? "",
        entryYear: new Date().getFullYear(),
        status: "在读",
      },
    });
  };

  const editNode = (node: OrgNode) => {
    if (node.kind === "department") {
      const item = state.departments.find((entry) => entry.id === node.id);
      if (item) setDraft({ kind: "department", item: { ...item } });
    } else if (node.kind === "major") {
      const item = state.schoolMajors.find((entry) => entry.id === node.id);
      if (item) setDraft({ kind: "major", item: { ...item } });
    } else if (node.kind === "class") {
      const item = state.classGroups.find((entry) => entry.id === node.id);
      if (item) setDraft({ kind: "class", item: { ...item } });
    }
  };

  const removeNode = (node: OrgNode) => {
    if (node.children.length > 0) return notify("请先移除下级节点");
    if (node.kind === "department") {
      if (state.teacherRecords.some((item) => item.departmentId === node.id)) return notify("院系下仍有教职工，无法删除");
      if (state.studentRecords.some((item) => majors.some((major) => major.id === item.majorId && major.departmentId === node.id))) {
        return notify("院系下仍有学生，无法删除");
      }
      removeCatalogItem("departments", node.id);
    } else if (node.kind === "major") {
      if (state.studentRecords.some((item) => item.majorId === node.id)) return notify("专业下仍有学生，无法删除");
      if (state.affairs.programs.some((item) => item.majorId === node.id)) return notify("专业已有培养方案引用，无法删除");
      if (state.affairs.teachingPlans.some((item) => item.majorId === node.id)) return notify("专业已有教学计划引用，无法删除");
      removeCatalogItem("schoolMajors", node.id);
    } else if (node.kind === "class") {
      if (state.studentRecords.some((item) => item.classId === node.id)) return notify("班级下仍有学生，无法删除");
      if (state.affairs.teachingPlans.some((plan) => plan.entries.some((entry) => entry.classIds.includes(node.id)))) {
        return notify("班级已被教学计划引用，无法删除");
      }
      if (state.affairs.schedules.some((schedule) => schedule.classIds.includes(node.id))) return notify("班级已有排课，无法删除");
      removeCatalogItem("classGroups", node.id);
    } else {
      return;
    }
    notify(`已删除${node.name}`);
  };

  const saveDraft = () => {
    if (!draft) return;
    if (!draft.item.name.trim()) return notify("请填写名称");
    if (draft.kind === "department") saveCatalogItem("departments", draft.item);
    if (draft.kind === "major") saveCatalogItem("schoolMajors", draft.item);
    if (draft.kind === "class") {
      const existing = state.classGroups.find((item) => item.id === draft.item.id);
      const referenced = state.studentRecords.some((item) => item.classId === draft.item.id) ||
        state.affairs.teachingPlans.some((plan) => plan.entries.some((entry) => entry.classIds.includes(draft.item.id))) ||
        state.affairs.schedules.some((schedule) => schedule.classIds.includes(draft.item.id));
      if (existing && existing.majorId !== draft.item.majorId && referenced) {
        return notify("班级已有学生或教学计划引用，不能直接修改所属专业");
      }
      saveCatalogItem("classGroups", draft.item);
    }
    notify("组织架构已更新");
    setDraft(null);
  };

  const renderNode = (node: OrgNode): ReactNode => {
    const open = expanded.has(node.id);
    const Icon = node.kind === "school" ? Building2 : node.kind === "department" ? Layers3 : node.kind === "major" ? GraduationCap : Users;
    return (
      <div key={node.id}>
        <div className="affairs-org-row" style={{ paddingLeft: `calc(var(--scale-base) * ${node.depth * 22 + 12})` }}>
          <button
            type="button"
            className={"affairs-org-toggle" + (node.children.length === 0 ? " is-empty" : "")}
            aria-label={open ? "折叠" : "展开"}
            onClick={() => node.children.length > 0 && toggle(node.id)}
          >
            <ChevronRight size={14} className={open ? "is-open" : ""} />
          </button>
          <span className={"affairs-org-icon is-" + node.kind}><Icon size={15} /></span>
          <div className="affairs-org-name">
            <b>{node.name}</b>
            <small>{node.kind === "school" ? "学校" : node.kind === "department" ? "二级学院" : node.kind === "major" ? "专业" : "班级"} · {node.code}</small>
          </div>
          <span className="affairs-org-count">{node.memberCount} 人</span>
          <StatusTag status={node.status} />
          {!readOnly && node.kind !== "school" && (
            <div className="ep-actions affairs-org-actions">
              {node.kind === "department" && (
                <button type="button" title="添加专业" onClick={() => {
                  const department = state.departments.find((item) => item.id === node.id);
                  if (department) addMajor(department);
                }}><Plus size={13} />专业</button>
              )}
              {node.kind === "major" && (
                <button type="button" title="添加班级" onClick={() => {
                  const major = state.schoolMajors.find((item) => item.id === node.id);
                  if (major) addClass(major);
                }}><Plus size={13} />班级</button>
              )}
              <button type="button" title="编辑" onClick={() => editNode(node)}><Pencil size={13} /></button>
              <button type="button" title="删除" onClick={() => removeNode(node)}><Trash2 size={13} /></button>
            </div>
          )}
        </div>
        {open && node.children.map(renderNode)}
      </div>
    );
  };

  return (
    <section className="affairs-panel">
      <PanelHead
        title="组织架构"
        meta="院系、专业与班级共用一套归属关系，学生与教职工按节点统计。"
        actions={!readOnly && (
          <button className="ep-button" onClick={startAdd}>
            <Plus size={15} />新建节点
          </button>
        )}
      />
      <StatRow
        items={[
          { label: "二级学院", value: departments.length },
          { label: "专业", value: majors.length },
          { label: "班级", value: classes.length },
          { label: "总人数", value: state.studentRecords.length + state.teacherRecords.length, hint: `${state.studentRecords.length} 学生 · ${state.teacherRecords.length} 教职工` },
        ]}
      />
      <div className="affairs-org">
        {renderNode(tree)}
      </div>
      {draft && (
        <div className="ep-catalog-form affairs-form">
          <div className="ep-catalog-form-head">
            <h3>{state.departments.some((item) => item.id === (draft.item as { id: string }).id) ||
              state.schoolMajors.some((item) => item.id === (draft.item as { id: string }).id) ||
              state.classGroups.some((item) => item.id === (draft.item as { id: string }).id)
              ? "编辑节点" : "新建节点"}</h3>
            <button onClick={() => setDraft(null)}>关闭</button>
          </div>
          <div className="ep-form-grid">
            <Field label="编码"><input value={draft.item.code} onChange={(event) => setDraft({ ...draft, item: { ...draft.item, code: event.target.value } } as Draft)} /></Field>
            <Field label="名称"><input value={draft.item.name} onChange={(event) => setDraft({ ...draft, item: { ...draft.item, name: event.target.value } } as Draft)} /></Field>
            {draft.kind === "department" && (
              <Field label="状态">
                <select value={draft.item.status} onChange={(event) => setDraft({ ...draft, item: { ...draft.item, status: event.target.value as "启用" | "停用" } })}>
                  <option>启用</option><option>停用</option>
                </select>
              </Field>
            )}
            {draft.kind === "major" && (
              <>
                <Field label="所属院系">
                  <select value={draft.item.departmentId} onChange={(event) => setDraft({ ...draft, item: { ...draft.item, departmentId: event.target.value } })}>
                    {state.departments.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                  </select>
                </Field>
                <Field label="别名"><input value={draft.item.alias ?? ""} onChange={(event) => setDraft({ ...draft, item: { ...draft.item, alias: event.target.value } })} placeholder="如：网工" /></Field>
                <Field label="状态">
                  <select value={draft.item.status} onChange={(event) => setDraft({ ...draft, item: { ...draft.item, status: event.target.value as "启用" | "停用" } })}>
                    <option>启用</option><option>停用</option>
                  </select>
                </Field>
              </>
            )}
            {draft.kind === "class" && (
              <>
                <Field label="所属专业">
                  <select value={draft.item.majorId} onChange={(event) => setDraft({ ...draft, item: { ...draft.item, majorId: event.target.value } })}>
                    {state.schoolMajors.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                  </select>
                </Field>
                <Field label="班主任">
                  <select value={draft.item.teacherId} onChange={(event) => setDraft({ ...draft, item: { ...draft.item, teacherId: event.target.value } })}>
                    {state.teacherRecords.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                  </select>
                </Field>
                <Field label="状态">
                  <select value={draft.item.status} onChange={(event) => setDraft({ ...draft, item: { ...draft.item, status: event.target.value as "在读" | "已毕业" } })}>
                    <option>在读</option><option>已毕业</option>
                  </select>
                </Field>
              </>
            )}
          </div>
          <div className="ep-actions">
            <button className="ep-button" onClick={saveDraft}>保存</button>
            <button className="ep-button secondary" onClick={() => setDraft(null)}>取消</button>
          </div>
        </div>
      )}
      {tree.children.length === 0 && <EmptyLine>尚未建立院系。</EmptyLine>}
    </section>
  );
}
