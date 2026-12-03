import type { ApprovalIdentity } from "@/lib/platform-admin/types";
import type { AffairsApproval, AffairsState, AffairsWorkflow, ApprovalTargetType } from "./types";

const label: Record<ApprovalIdentity, string> = {
  departmentLead: "院系负责人",
  majorLead: "专业负责人",
  academicAffairs: "教务管理员",
  resourceManager: "资源管理员",
  expert: "行业专家",
  finance: "财务审核",
};

export const identityLabel = (identity: ApprovalIdentity) => label[identity];

/** 审批流程按专业匹配；批次只是分组，不再作为提交前置。 */
function applicableWorkflows(state: AffairsState, majorId: string): AffairsWorkflow[] {
  return state.workflows.filter((workflow) =>
    workflow.status === "启用" &&
    (workflow.majorIds.length === 0 || workflow.majorIds.includes(majorId)),
  );
}

export function submitTarget(input: {
  state: AffairsState;
  targetType: ApprovalTargetType;
  targetId: string;
  targetName: string;
  code: string;
  majorId: string;
  submittedBy: string;
  now: string;
  workflowId?: string;
}): { state: AffairsState; error?: string } {
  const workflows = applicableWorkflows(input.state, input.majorId);
  const workflow = input.workflowId
    ? workflows.find((item) => item.id === input.workflowId)
    : workflows[0];
  if (!workflow) return { state: input.state, error: "没有适用于该专业的启用审批流程" };
  // 批次仅作分组：有同流程的开放批次则带上，没有也不阻断提交。
  const batch = input.state.batches.find((item) => item.status === "开放中" && item.workflowId === workflow.id);
  const approval: AffairsApproval = {
    id: crypto.randomUUID(),
    targetType: input.targetType,
    targetId: input.targetId,
    targetName: input.targetName,
    code: batch ? `${input.code} · ${batch.code}` : input.code,
    batchId: batch?.id,
    workflowId: workflow.id,
    submittedBy: input.submittedBy,
    submittedAt: input.now,
    status: "审批中",
    currentStep: 0,
    steps: workflow.steps.map((step) => ({ ...step, state: "pending" })),
  };
  const next: AffairsState = {
    ...input.state,
    approvals: [approval, ...input.state.approvals.filter((item) => !(item.targetType === input.targetType && item.targetId === input.targetId))],
  };
  if (input.targetType === "program") {
    next.programs = input.state.programs.map((program) =>
      program.id === input.targetId
        ? { ...program, status: "审批中", batchId: program.batchId ?? batch?.id, workflowId: workflow.id, updatedAt: input.now }
        : program,
    );
  } else {
    next.teachingPlans = input.state.teachingPlans.map((plan) =>
      plan.id === input.targetId
        ? { ...plan, status: "审批中", batchId: plan.batchId ?? batch?.id, workflowId: workflow.id }
        : plan,
    );
  }
  return { state: next };
}

export function withdrawTarget(state: AffairsState, targetType: ApprovalTargetType, targetId: string, now: string): AffairsState {
  const next: AffairsState = {
    ...state,
    approvals: state.approvals.filter((item) => !(item.targetType === targetType && item.targetId === targetId && item.status === "审批中")),
  };
  if (targetType === "program") {
    next.programs = state.programs.map((program) =>
      program.id === targetId && program.status === "审批中" ? { ...program, status: "草稿", updatedAt: now } : program,
    );
  } else {
    next.teachingPlans = state.teachingPlans.map((plan) =>
      plan.id === targetId && plan.status === "审批中" ? { ...plan, status: "草稿" } : plan,
    );
  }
  return next;
}

export function reviewApproval(input: {
  state: AffairsState;
  approvalId: string;
  identity: ApprovalIdentity;
  decision: "approve" | "reject";
  reviewer: string;
  remark: string;
  now: string;
}): { state: AffairsState; error?: string; message?: string } {
  const approval = input.state.approvals.find((item) => item.id === input.approvalId);
  if (!approval || approval.status !== "审批中") return { state: input.state, error: "审批单不存在或已处理" };
  const step = approval.steps[approval.currentStep];
  if (!step) return { state: input.state, error: "审批步骤异常" };
  if (step.identity !== input.identity) {
    return { state: input.state, error: `当前步骤需由${identityLabel(step.identity)}处理` };
  }

  const steps = approval.steps.map((item, index) =>
    index === approval.currentStep
      ? {
          ...item,
          state: input.decision === "approve" ? "approved" as const : "rejected" as const,
          actor: input.reviewer,
          note: input.remark,
          at: input.now,
        }
      : item,
  );

  const rejected = input.decision === "reject";
  const finished = !rejected && approval.currentStep >= approval.steps.length - 1;
  const nextApproval: AffairsApproval = {
    ...approval,
    steps,
    status: rejected ? "已驳回" : finished ? "已通过" : "审批中",
    currentStep: finished || rejected ? approval.currentStep : approval.currentStep + 1,
  };

  const next: AffairsState = {
    ...input.state,
    approvals: input.state.approvals.map((item) => item.id === approval.id ? nextApproval : item),
  };

  const targetStatus = rejected ? "已驳回" as const : finished ? "已通过" as const : null;
  if (targetStatus) {
    if (approval.targetType === "program") {
      next.programs = input.state.programs.map((program) =>
        program.id === approval.targetId ? { ...program, status: targetStatus, updatedAt: input.now } : program,
      );
    } else {
      next.teachingPlans = input.state.teachingPlans.map((plan) =>
        plan.id === approval.targetId ? { ...plan, status: targetStatus } : plan,
      );
    }
  }

  const nextStep = nextApproval.steps[nextApproval.currentStep];
  return {
    state: next,
    message: rejected
      ? "已驳回并退回提交人"
      : finished
        ? "审批已通过"
        : `已通过，流转至${nextStep ? identityLabel(nextStep.identity) : "下一节点"}`,
  };
}

export function approvalTone(status: string) {
  if (status === "已通过") return "success";
  if (status === "已驳回") return "danger";
  return "warning";
}
