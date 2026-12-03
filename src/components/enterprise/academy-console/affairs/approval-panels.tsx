import { useState } from "react";
import { Check, Plus, Send, Trash2, X } from "lucide-react";
import { useWorkspace } from "@/components/enterprise/workspace-store";
import { approvalIdentityLabels, type ApprovalIdentity } from "@/lib/platform-admin";
import {
  approvalTone,
  identityLabel,
  reviewApproval,
  type AffairsBatch,
  type AffairsWorkflow,
} from "@/lib/affairs";
import { EmptyLine, Field, PanelHead, Segmented, StatRow, type Notify } from "./shared";

const nameOf = (list: { id: string; name: string }[], id: string) => list.find((item) => item.id === id)?.name ?? id;

export function AffairsBatchesPanel({ notify, readOnly }: { notify: Notify; readOnly: boolean }) {
  const { state, replaceAffairs } = useWorkspace();
  const affairs = state.affairs;
  const [draft, setDraft] = useState<AffairsBatch | null>(null);

  const save = () => {
    if (!draft) return;
    if (!draft.name.trim()) return notify("请填写批次名称");
    if (!draft.workflowId) return notify("请选择审批流程");
    const exists = affairs.batches.some((item) => item.id === draft.id);
    replaceAffairs({
      ...affairs,
      batches: exists ? affairs.batches.map((item) => item.id === draft.id ? draft : item) : [draft, ...affairs.batches],
    });
    notify("批次已保存");
    setDraft(null);
  };

  return (
    <section className="affairs-panel">
      <PanelHead
        title="批次分组管理"
        meta="批次用于资源分组与归档；审批由工作流决定，不再要求先绑定批次。"
        actions={!readOnly && (
          <button className="ep-button" onClick={() => setDraft({
            id: crypto.randomUUID(),
            name: "",
            code: `BG-${new Date().getFullYear()}-${String(affairs.batches.length + 3).padStart(3, "0")}`,
            workflowId: affairs.workflows.find((workflow) => workflow.status === "启用")?.id ?? "",
            status: "开放中",
            createdAt: new Date().toLocaleString("zh-CN", { hour12: false }),
          })}>
            <Plus size={15} />新建批次
          </button>
        )}
      />
      <div className="ep-tablewrap ep-academy-table affairs-table">
        <table>
          <thead><tr><th>分组名称</th><th>批次编号</th><th>审批流程</th><th>方案 / 计划</th><th>状态</th><th>创建时间</th><th>操作</th></tr></thead>
          <tbody>
            {affairs.batches.map((batch) => {
              const programs = affairs.programs.filter((program) => program.batchId === batch.id).length;
              const plans = affairs.teachingPlans.filter((plan) => plan.batchId === batch.id).length;
              return (
                <tr key={batch.id}>
                  <td><b>{batch.name}</b></td>
                  <td><span className="affairs-code">{batch.code}</span></td>
                  <td>{nameOf(affairs.workflows, batch.workflowId)}</td>
                  <td>{programs} 方案 · {plans} 计划</td>
                  <td><span className={`ep-tag is-${batch.status === "开放中" ? "success" : "muted"}`}>{batch.status}</span></td>
                  <td><small>{batch.createdAt}</small></td>
                  <td>
                    {!readOnly && (
                      <div className="ep-actions">
                        <button onClick={() => setDraft({ ...batch })}>编辑</button>
                        <button onClick={() => {
                          replaceAffairs({
                            ...affairs,
                            batches: affairs.batches.map((item) => item.id === batch.id
                              ? { ...item, status: item.status === "开放中" ? "已截止" : "开放中" }
                              : item),
                          });
                          notify(batch.status === "开放中" ? "批次已截止" : "批次已重新开放");
                        }}>{batch.status === "开放中" ? "截止" : "开放"}</button>
                        <button onClick={() => {
                          if (programs > 0 || plans > 0) return notify("批次已关联方案或计划，无法删除");
                          replaceAffairs({ ...affairs, batches: affairs.batches.filter((item) => item.id !== batch.id) });
                          notify("批次已删除");
                        }}><Trash2 size={13} /></button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {affairs.batches.length === 0 && <EmptyLine>尚未创建批次。</EmptyLine>}
      </div>
      {draft && (
        <div className="ep-catalog-form affairs-form">
          <div className="ep-catalog-form-head">
            <h3>{affairs.batches.some((item) => item.id === draft.id) ? "编辑批次" : "新建批次"}</h3>
            <button onClick={() => setDraft(null)}>关闭</button>
          </div>
          <div className="ep-form-grid">
            <Field label="批次名称"><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
            <Field label="批次编号"><input value={draft.code} onChange={(event) => setDraft({ ...draft, code: event.target.value })} /></Field>
            <Field label="审批流程">
              <select value={draft.workflowId} onChange={(event) => setDraft({ ...draft, workflowId: event.target.value })}>
                {affairs.workflows.filter((workflow) => workflow.status === "启用").map((workflow) => (
                  <option value={workflow.id} key={workflow.id}>{workflow.name}</option>
                ))}
              </select>
            </Field>
            <Field label="状态">
              <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as AffairsBatch["status"] })}>
                <option>开放中</option><option>已截止</option>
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

export function AffairsWorkflowsPanel({ notify, readOnly }: { notify: Notify; readOnly: boolean }) {
  const { state, replaceAffairs } = useWorkspace();
  const affairs = state.affairs;
  const [draft, setDraft] = useState<AffairsWorkflow | null>(null);
  const identities = Object.entries(approvalIdentityLabels) as [ApprovalIdentity, string][];

  const save = () => {
    if (!draft) return;
    if (!draft.name.trim()) return notify("请填写流程名称");
    if (draft.steps.length === 0) return notify("至少配置一个审批节点");
    const exists = affairs.workflows.some((item) => item.id === draft.id);
    replaceAffairs({
      ...affairs,
      workflows: exists ? affairs.workflows.map((item) => item.id === draft.id ? draft : item) : [draft, ...affairs.workflows],
    });
    notify("审批流程已保存");
    setDraft(null);
  };

  return (
    <section className="affairs-panel">
      <PanelHead
        title="审批流程配置"
        meta="按专业配置审批节点；方案与计划提交时自动匹配启用流程，批次只作分组。"
        actions={!readOnly && (
          <button className="ep-button" onClick={() => setDraft({
            id: crypto.randomUUID(),
            name: "",
            description: "",
            steps: [{ name: "院系初审", identity: "departmentLead" }],
            majorIds: [],
            status: "启用",
            createdAt: new Date().toLocaleString("zh-CN", { hour12: false }),
          })}>
            <Plus size={15} />新建审批流程
          </button>
        )}
      />
      <div className="ep-config-list">
        {affairs.workflows.map((workflow) => {
          const used = affairs.batches.filter((batch) => batch.workflowId === workflow.id).length;
          return (
            <article key={workflow.id}>
              <header>
                <div>
                  <h3>{workflow.name}</h3>
                  <p>{workflow.description || "未填写流程说明"} · 适用{docMajorLabel(state.schoolMajors, workflow.majorIds)}</p>
                </div>
                <div className="ep-actions">
                  <span className={`ep-tag is-${workflow.status === "启用" ? "success" : "muted"}`}>{workflow.status}</span>
                  {!readOnly && <button className="ep-button secondary" onClick={() => setDraft({ ...workflow, steps: workflow.steps.map((step) => ({ ...step })) })}>编辑</button>}
                  {!readOnly && (
                    <button className="ep-button secondary" onClick={() => {
                      if (used > 0) return notify("流程已被批次引用，无法删除");
                      replaceAffairs({ ...affairs, workflows: affairs.workflows.filter((item) => item.id !== workflow.id) });
                      notify("流程已删除");
                    }}>删除</button>
                  )}
                </div>
              </header>
              <div className="ep-flow-steps">
                {workflow.steps.map((step, index) => (
                  <div key={`${workflow.id}-${step.identity}-${index}`}>
                    <i>{index + 1}</i><b>{step.name}</b><small>{identityLabel(step.identity)}</small>
                  </div>
                ))}
              </div>
              <footer><span>被 {used} 个批次引用</span><span>创建于 {workflow.createdAt}</span></footer>
            </article>
          );
        })}
        {affairs.workflows.length === 0 && <EmptyLine>尚未配置审批流程。</EmptyLine>}
      </div>
      {draft && (
        <div className="ep-catalog-form affairs-form">
          <div className="ep-catalog-form-head">
            <h3>{affairs.workflows.some((item) => item.id === draft.id) ? "编辑审批流程" : "新建审批流程"}</h3>
            <button onClick={() => setDraft(null)}>关闭</button>
          </div>
          <div className="ep-form-grid">
            <Field label="流程名称"><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
            <Field label="状态">
              <select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as AffairsWorkflow["status"] })}>
                <option>启用</option><option>停用</option>
              </select>
            </Field>
            <Field label="流程说明" wide><input value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Field>
            <Field label="适用专业" wide>
              <div className="affairs-check-list">
                <label><input type="checkbox" checked={draft.majorIds.length === 0} onChange={() => setDraft({ ...draft, majorIds: [] })} />全部专业</label>
                {state.schoolMajors.map((major) => (
                  <label key={major.id}>
                    <input
                      type="checkbox"
                      checked={draft.majorIds.includes(major.id)}
                      onChange={(event) => setDraft({
                        ...draft,
                        majorIds: event.target.checked
                          ? [...draft.majorIds, major.id]
                          : draft.majorIds.filter((id) => id !== major.id),
                      })}
                    />
                    {major.name}
                  </label>
                ))}
              </div>
            </Field>
          </div>
          <div className="affairs-steps-editor">
            <header>
              <b>审批节点</b>
              <button className="ep-button secondary" onClick={() => setDraft({
                ...draft,
                steps: [...draft.steps, { name: `节点 ${draft.steps.length + 1}`, identity: "majorLead" }],
              })}><Plus size={14} />添加节点</button>
            </header>
            {draft.steps.map((step, index) => (
              <div className="affairs-step-row" key={index}>
                <span className="ep-number">{index + 1}</span>
                <input value={step.name} aria-label="节点名称" onChange={(event) => setDraft({
                  ...draft,
                  steps: draft.steps.map((item, itemIndex) => itemIndex === index ? { ...item, name: event.target.value } : item),
                })} />
                <select value={step.identity} aria-label="审批身份" onChange={(event) => setDraft({
                  ...draft,
                  steps: draft.steps.map((item, itemIndex) => itemIndex === index ? { ...item, identity: event.target.value as ApprovalIdentity } : item),
                })}>
                  {identities.map(([key, label]) => <option value={key} key={key}>{label}</option>)}
                </select>
                <button type="button" disabled={draft.steps.length <= 1} onClick={() => setDraft({ ...draft, steps: draft.steps.filter((_, itemIndex) => itemIndex !== index) })}><Trash2 size={14} /></button>
              </div>
            ))}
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

function docMajorLabel(majors: { id: string; name: string }[], majorIds: string[]) {
  if (majorIds.length === 0) return "全部专业";
  return majorIds.map((id) => nameOf(majors, id)).join("、");
}

export function AffairsApprovalsPanel({ notify, readOnly }: { notify: Notify; readOnly: boolean }) {
  const { state, replaceAffairs } = useWorkspace();
  const affairs = state.affairs;
  const identity = state.platformAdmin.reviewerIdentity;
  const [tab, setTab] = useState<"pending" | "done">("pending");
  const [selectedId, setSelectedId] = useState("");
  const [remark, setRemark] = useState("");
  const rows = affairs.approvals.filter((item) => tab === "pending" ? item.status === "审批中" : item.status !== "审批中");
  const selected = affairs.approvals.find((item) => item.id === selectedId) ?? rows[0] ?? null;

  const review = (decision: "approve" | "reject") => {
    if (!selected) return;
    const result = reviewApproval({
      state: affairs,
      approvalId: selected.id,
      identity,
      decision,
      reviewer: `陈疏影（${approvalIdentityLabels[identity]}）`,
      remark: remark.trim() || (decision === "approve" ? "同意进入下一环节" : "材料需补充后重新提交"),
      now: new Date().toLocaleString("zh-CN", { hour12: false }),
    });
    if (result.error) return notify(result.error);
    replaceAffairs(result.state);
    setRemark("");
    notify(result.message ?? "审批已处理");
  };

  return (
    <section className="affairs-panel">
      <PanelHead
        title="审批中心"
        meta={`当前审批身份：${approvalIdentityLabels[identity]} · 审核人才培养方案与教学计划，终审通过后回到资源页发布。`}
      />
      <StatRow
        items={[
          { label: "待审批", value: affairs.approvals.filter((item) => item.status === "审批中").length },
          { label: "已通过", value: affairs.approvals.filter((item) => item.status === "已通过").length },
          { label: "已驳回", value: affairs.approvals.filter((item) => item.status === "已驳回").length },
          { label: "审批流程", value: affairs.workflows.filter((item) => item.status === "启用").length },
        ]}
      />
      <Segmented
        value={tab}
        onChange={(value) => { setTab(value as typeof tab); setSelectedId(""); }}
        options={[
          { value: "pending", label: "待审批", count: affairs.approvals.filter((item) => item.status === "审批中").length },
          { value: "done", label: "已审批", count: affairs.approvals.filter((item) => item.status !== "审批中").length },
        ]}
      />
      <div className="affairs-approval-layout">
        <div className="ep-tablewrap ep-academy-table affairs-table">
          <table>
            <thead><tr><th>审核对象</th><th>提交人</th><th>提交时间</th><th>当前节点</th><th>状态</th></tr></thead>
            <tbody>
              {rows.map((approval) => {
                const step = approval.steps[approval.status === "审批中" ? approval.currentStep : approval.steps.length - 1];
                return (
                  <tr key={approval.id} className={selected?.id === approval.id ? "is-selected" : ""} onClick={() => setSelectedId(approval.id)}>
                    <td>
                      <b>{approval.targetName}</b>
                      <small className="affairs-code">{approval.targetType === "program" ? "人才培养方案" : "教学计划"} · {approval.code}</small>
                    </td>
                    <td>{approval.submittedBy}</td>
                    <td><small>{approval.submittedAt}</small></td>
                    <td>{step?.name ?? "-"}</td>
                    <td><span className={`ep-tag is-${approvalTone(approval.status)}`}>{approval.status}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 && <EmptyLine>{tab === "pending" ? "暂无待审批项。" : "暂无已审批记录。"}</EmptyLine>}
        </div>
        {selected && (
          <aside className="affairs-approval-detail">
            <header>
              <div>
                <h3>{selected.targetName}</h3>
                <small>{selected.code}</small>
              </div>
              <span className={`ep-tag is-${approvalTone(selected.status)}`}>{selected.status}</span>
            </header>
            <div className="affairs-approval-steps">
              {selected.steps.map((step, index) => (
                <div key={`${selected.id}-${index}`} className={`is-${step.state}`}>
                  <i>{step.state === "approved" ? <Check size={13} /> : step.state === "rejected" ? <X size={13} /> : index + 1}</i>
                  <div>
                    <b>{step.name}</b>
                    <small>{identityLabel(step.identity)}{step.actor ? ` · ${step.actor}` : ""}</small>
                    {step.note && <p>{step.note}</p>}
                  </div>
                  {step.at && <time>{step.at}</time>}
                </div>
              ))}
            </div>
            {!readOnly && selected.status === "审批中" && (
              <div className="affairs-approval-actions">
                <textarea value={remark} onChange={(event) => setRemark(event.target.value)} placeholder="审批意见（可选）" />
                <div className="ep-actions">
                  <button className="ep-button" onClick={() => review("approve")} disabled={selected.steps[selected.currentStep]?.identity !== identity}>
                    <Check size={15} />通过
                  </button>
                  <button className="ep-button secondary" onClick={() => review("reject")} disabled={selected.steps[selected.currentStep]?.identity !== identity}>
                    <X size={15} />驳回
                  </button>
                </div>
                {selected.steps[selected.currentStep]?.identity !== identity && (
                  <p className="affairs-note">当前节点需由{identityLabel(selected.steps[selected.currentStep]?.identity ?? "academicAffairs")}处理。</p>
                )}
              </div>
            )}
            <footer>
              <Send size={13} />提交人 {selected.submittedBy} · {selected.submittedAt}
            </footer>
          </aside>
        )}
      </div>
    </section>
  );
}
