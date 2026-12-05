import type {
  CompetencyDomain,
  CompetencyModel,
  CompetencyPoint,
  CompetencyUnit,
  KnowledgeLink,
  SkillPoint,
  WorkProcess,
  WorkProject,
  WorkTask,
} from "./types";

/** 与 course-2《钢结构施工与吊装工艺》的章节保持一致 */
export const COURSE_CHAPTERS = [
  "安装顺序与测量",
  "吊装与临时支撑",
  "焊接与合龙",
  "实操与复盘",
];

const domains: CompetencyDomain[] = [
  { id: "cd-measure", name: "测量与安装控制", dimension: 0, description: "把设计标高与轴线转化为现场可复核的测量基准和安装精度判定。" },
  { id: "cd-lift", name: "吊装与临时支撑", dimension: 2, description: "编制吊装顺序，校核吊点荷载与临时支撑，控制高空安装工况。" },
  { id: "cd-weld", name: "焊接与合龙", dimension: 1, description: "执行焊接工艺，处理合龙口偏差并控制焊接变形。" },
  { id: "cd-deliver", name: "质量安全与交付", dimension: 3, description: "守住高空作业与吊装安全边界，组织验收记录和复盘表达。" },
];

const units: CompetencyUnit[] = [
  { id: "cu-measure-baseline", domainId: "cd-measure", name: "控制点与基准", description: "控制点复核、基准移交与温度修正。" },
  { id: "cu-measure-accuracy", domainId: "cd-measure", name: "偏差与精度", description: "合龙口偏差测量与安装精度判定。" },
  { id: "cu-lift-plan", domainId: "cd-lift", name: "吊装组织", description: "吊装顺序、吊点布置与荷载校核。" },
  { id: "cu-lift-support", domainId: "cd-lift", name: "临时支撑", description: "临时支撑布置与卸载条件判断。" },
  { id: "cu-weld-process", domainId: "cd-weld", name: "焊接工艺", description: "工艺评定、预热与层间温度控制。" },
  { id: "cu-weld-closure", domainId: "cd-weld", name: "合龙与变形", description: "合龙口处理与焊接变形控制。" },
  { id: "cu-safety-risk", domainId: "cd-deliver", name: "高空与吊装安全", description: "气象条件、临边防护与警戒区管理。" },
  { id: "cu-deliver-record", domainId: "cd-deliver", name: "验收与复盘", description: "验收记录组织与复盘建议表达。" },
];

const points: CompetencyPoint[] = [
  {
    id: "cp-baseline", unitId: "cu-measure-baseline", name: "控制点复核", level: "L3", weight: 30,
    description: "能核对控制点移交记录并完成现场复测。",
    assessmentStandard: "能说明控制点来源、复测结果和基准差异的处理方式。",
  },
  {
    id: "cp-temp", unitId: "cu-measure-baseline", name: "温度修正", level: "L4", weight: 25,
    description: "能根据构件温度与日照条件修正测量结果。",
    assessmentStandard: "能给出温度修正依据，并说明未修正时对合龙口的影响。",
  },
  {
    id: "cp-deviation", unitId: "cu-measure-accuracy", name: "偏差测量", level: "L3", weight: 25,
    description: "能按规范测出合龙口高差、错边与轴线偏差。",
    assessmentStandard: "测量记录包含测点、读数、时间与允许偏差对照。",
  },
  {
    id: "cp-tolerance", unitId: "cu-measure-accuracy", name: "安装精度判定", level: "L4", weight: 30,
    description: "能依据规范判断偏差是否可以调整或需要返工。",
    assessmentStandard: "能引用允许偏差条款，并说明调整顺序与复核方式。",
  },
  {
    id: "cp-lift-sequence", unitId: "cu-lift-plan", name: "吊装顺序编排", level: "L4", weight: 35,
    description: "能结合结构受力与风速窗口编排吊装顺序。",
    assessmentStandard: "顺序说明包含吊装单元、时间窗口、临时连接和卸载条件。",
  },
  {
    id: "cp-lift-point", unitId: "cu-lift-plan", name: "吊点与荷载校核", level: "L4", weight: 30,
    description: "能校核吊点位置、构件重量与吊装工况。",
    assessmentStandard: "能说明吊索夹角、重心位置和超载风险的排除依据。",
  },
  {
    id: "cp-support", unitId: "cu-lift-support", name: "临时支撑布置", level: "L3", weight: 25,
    description: "能根据构件状态布置临时支撑和缆风绳。",
    assessmentStandard: "支撑布置满足稳定性要求，并说明与消防通道等现场条件的冲突处理。",
  },
  {
    id: "cp-unload", unitId: "cu-lift-support", name: "卸载条件判断", level: "L4", weight: 30,
    description: "能判断何时具备卸载条件。",
    assessmentStandard: "卸载前完成焊缝检测与结构复核，并保留监测数据。",
  },
  {
    id: "cp-wps", unitId: "cu-weld-process", name: "焊接工艺执行", level: "L3", weight: 25,
    description: "能按 WPS 核对母材、焊材与焊工资质。",
    assessmentStandard: "工艺覆盖范围与实际板厚、材质一致，记录可追溯。",
  },
  {
    id: "cp-preheat", unitId: "cu-weld-process", name: "预热与层温控制", level: "L4", weight: 30,
    description: "能控制预热温度、层间温度和焊接环境。",
    assessmentStandard: "能说明低温、大风条件下的预热调整和停止焊接条件。",
  },
  {
    id: "cp-closure", unitId: "cu-weld-closure", name: "合龙口处理", level: "L4", weight: 35,
    description: "能在偏差消除前禁止强行焊接并选择调整方案。",
    assessmentStandard: "合龙顺序调整有测量依据，焊接前完成高差复核。",
  },
  {
    id: "cp-deform", unitId: "cu-weld-closure", name: "焊接变形控制", level: "L4", weight: 30,
    description: "能通过焊接顺序和约束控制变形。",
    assessmentStandard: "能说明对称焊接、分段退焊等控制措施及其适用条件。",
  },
  {
    id: "cp-wind", unitId: "cu-safety-risk", name: "风速窗口判断", level: "L3", weight: 25,
    description: "能根据构件尺寸和吊装高度判断风速停止条件。",
    assessmentStandard: "交底中明确风速阈值、测风位置和停钩指令发出人。",
  },
  {
    id: "cp-edge", unitId: "cu-safety-risk", name: "高空临边防护", level: "L3", weight: 25,
    description: "能识别高空作业的临边、洞口与坠落风险。",
    assessmentStandard: "交底覆盖安全带挂设、临边围护和吊装警戒区。",
  },
  {
    id: "cp-accept", unitId: "cu-deliver-record", name: "验收记录组织", level: "L3", weight: 25,
    description: "能把测量、焊接、探伤记录组织成可追溯的验收资料。",
    assessmentStandard: "每条验收结论都能回指对应记录和时间窗。",
  },
  {
    id: "cp-review", unitId: "cu-deliver-record", name: "复盘与下一步建议", level: "L3", weight: 20,
    description: "能总结合龙过程的问题、边界和下一步控制措施。",
    assessmentStandard: "复盘包含现象、证据、判断、未验证事项和改进动作。",
  },
];

const projects: WorkProject[] = [
  {
    id: "proj-bank", name: "超高层伸臂桁架高空合龙", sceneId: "bank",
    description: "从合龙口测量复核到吊装、焊接与验收交付的完整工作项目。",
  },
];

const tasks: WorkTask[] = [
  {
    id: "wt-survey", projectId: "proj-bank", sceneId: "bank", sceneTaskId: "bank-task-1",
    name: "核对合龙口测量数据", description: "复核控制点、温度与合龙口偏差。", courseChapterIndex: 0,
  },
  {
    id: "wt-lift", projectId: "proj-bank", sceneId: "bank", sceneTaskId: "bank-task-2",
    name: "编排吊装与焊接顺序", description: "结合风速窗口确定吊装单元与焊接次序。", courseChapterIndex: 1,
  },
  {
    id: "wt-safety", projectId: "proj-bank", sceneId: "bank", sceneTaskId: "bank-task-3",
    name: "组织高空作业安全交底", description: "明确临边防护、警戒区与停钩条件。", courseChapterIndex: 2,
  },
  {
    id: "wt-accept", projectId: "proj-bank", sceneId: "bank", sceneTaskId: "bank-task-4",
    name: "提交合龙验收记录", description: "汇总测量、焊接与监测资料并形成结论。", courseChapterIndex: 3,
  },
];

const processes: WorkProcess[] = [
  { id: "wp-survey-check", taskId: "wt-survey", order: 1, name: "复核控制点与基准", description: "核对控制点移交记录并完成现场复测。" },
  { id: "wp-survey-data", taskId: "wt-survey", order: 2, name: "采集温度与偏差数据", description: "记录构件温度、合龙口高差与轴线偏差。" },
  { id: "wp-lift-sequence", taskId: "wt-lift", order: 1, name: "编排吊装顺序", description: "按结构受力和风速窗口确定吊装单元顺序。" },
  { id: "wp-lift-weld", taskId: "wt-lift", order: 2, name: "确定焊接与合龙顺序", description: "设计合龙口调整和对称焊接次序。" },
  { id: "wp-safety-brief", taskId: "wt-safety", order: 1, name: "明确临边与警戒", description: "交底安全带挂设、临边围护和吊装警戒区。" },
  { id: "wp-safety-window", taskId: "wt-safety", order: 2, name: "判断风速与停钩条件", description: "明确测风位置、阈值和停钩指令。" },
  { id: "wp-accept-record", taskId: "wt-accept", order: 1, name: "汇总验收记录", description: "整理测量、焊接、探伤和监测资料。" },
  { id: "wp-accept-review", taskId: "wt-accept", order: 2, name: "形成复盘与建议", description: "写清现象、证据、边界和下一步控制措施。" },
];

const skills: SkillPoint[] = [
  {
    id: "sp-survey-baseline", processId: "wp-survey-check", name: "复核控制点",
    description: "能核对控制点移交并完成复测，说明基准差异。",
    courseChapterIndex: 0, assessmentMethod: "测量复核记录",
    abilityPointIds: ["cp-baseline", "cp-temp"],
  },
  {
    id: "sp-survey-deviation", processId: "wp-survey-data", name: "测量合龙口偏差",
    description: "能按规范测量高差、错边与轴线偏差，并做温度修正。",
    courseChapterIndex: 0, assessmentMethod: "偏差测量表",
    abilityPointIds: ["cp-deviation", "cp-tolerance"],
  },
  {
    id: "sp-lift-sequence", processId: "wp-lift-sequence", name: "编排吊装顺序",
    description: "能结合结构受力和风速窗口编排吊装单元顺序。",
    courseChapterIndex: 1, assessmentMethod: "吊装顺序评审",
    abilityPointIds: ["cp-lift-sequence", "cp-wind"],
  },
  {
    id: "sp-lift-load", processId: "wp-lift-sequence", name: "校核吊点与荷载",
    description: "能校核吊点位置、吊索夹角和构件重心。",
    courseChapterIndex: 1, assessmentMethod: "吊装工况校核",
    abilityPointIds: ["cp-lift-point", "cp-support"],
  },
  {
    id: "sp-support-unload", processId: "wp-lift-sequence", name: "布置临时支撑与卸载",
    description: "能布置临时支撑并判断卸载条件。",
    courseChapterIndex: 1, assessmentMethod: "支撑与卸载方案",
    abilityPointIds: ["cp-support", "cp-unload"],
  },
  {
    id: "sp-weld-wps", processId: "wp-lift-weld", name: "执行焊接工艺",
    description: "能按 WPS 核对母材、焊材与焊工资质。",
    courseChapterIndex: 2, assessmentMethod: "工艺执行记录",
    abilityPointIds: ["cp-wps", "cp-preheat"],
  },
  {
    id: "sp-weld-closure", processId: "wp-lift-weld", name: "处理合龙口",
    description: "能在偏差消除前禁止强行焊接并选择调整方案。",
    courseChapterIndex: 2, assessmentMethod: "合龙顺序说明",
    abilityPointIds: ["cp-closure", "cp-deform"],
  },
  {
    id: "sp-weld-deform", processId: "wp-lift-weld", name: "控制焊接变形",
    description: "能用对称焊接和分段退焊控制变形。",
    courseChapterIndex: 2, assessmentMethod: "焊接过程记录",
    abilityPointIds: ["cp-deform", "cp-tolerance"],
  },
  {
    id: "sp-safety-wind", processId: "wp-safety-window", name: "判断风速窗口",
    description: "能根据构件尺寸和吊装高度判断停钩条件。",
    courseChapterIndex: 2, assessmentMethod: "停钩条件说明",
    abilityPointIds: ["cp-wind", "cp-edge"],
  },
  {
    id: "sp-safety-edge", processId: "wp-safety-brief", name: "组织高空安全交底",
    description: "能覆盖安全带挂设、临边围护和吊装警戒区。",
    courseChapterIndex: 2, assessmentMethod: "安全交底记录",
    abilityPointIds: ["cp-edge", "cp-wind"],
  },
  {
    id: "sp-accept-record", processId: "wp-accept-record", name: "组织验收记录",
    description: "能让每条验收结论回指测量、焊接和监测记录。",
    courseChapterIndex: 3, assessmentMethod: "验收资料评审",
    abilityPointIds: ["cp-accept", "cp-review"],
  },
  {
    id: "sp-accept-review", processId: "wp-accept-review", name: "形成复盘建议",
    description: "能总结现象、证据、边界和下一步控制措施。",
    courseChapterIndex: 3, assessmentMethod: "",
    abilityPointIds: ["cp-review", "cp-accept"],
  },
];

const knowledgeLinks: KnowledgeLink[] = [
  { id: "kl-survey-baseline-1", skillId: "sp-survey-baseline", name: "控制点移交与复测", strength: "strong" },
  { id: "kl-survey-baseline-2", skillId: "sp-survey-baseline", name: "测量基准统一", strength: "medium" },
  { id: "kl-survey-deviation-1", skillId: "sp-survey-deviation", name: "合龙口允许偏差", strength: "strong" },
  { id: "kl-survey-deviation-2", skillId: "sp-survey-deviation", name: "温度变形影响", strength: "medium" },
  { id: "kl-lift-sequence-1", skillId: "sp-lift-sequence", name: "吊装工况与顺序", strength: "strong" },
  { id: "kl-lift-sequence-2", skillId: "sp-lift-sequence", name: "高空作业风速窗口", strength: "medium" },
  { id: "kl-lift-load-1", skillId: "sp-lift-load", name: "吊点布置与荷载", strength: "strong" },
  { id: "kl-lift-load-2", skillId: "sp-lift-load", name: "吊索夹角与重心", strength: "medium" },
  { id: "kl-support-unload-1", skillId: "sp-support-unload", name: "临时支撑体系", strength: "strong" },
  { id: "kl-support-unload-2", skillId: "sp-support-unload", name: "卸载条件", strength: "medium" },
  { id: "kl-weld-wps-1", skillId: "sp-weld-wps", name: "焊接工艺评定", strength: "strong" },
  { id: "kl-weld-wps-2", skillId: "sp-weld-wps", name: "预热与层间温度", strength: "medium" },
  { id: "kl-weld-closure-1", skillId: "sp-weld-closure", name: "合龙口调整", strength: "strong" },
  { id: "kl-weld-closure-2", skillId: "sp-weld-closure", name: "焊接顺序", strength: "medium" },
  { id: "kl-weld-deform-1", skillId: "sp-weld-deform", name: "焊接变形控制", strength: "strong" },
  { id: "kl-weld-deform-2", skillId: "sp-weld-deform", name: "焊接残余应力", strength: "weak" },
  { id: "kl-safety-wind-1", skillId: "sp-safety-wind", name: "高空作业气象条件", strength: "strong" },
  { id: "kl-safety-wind-2", skillId: "sp-safety-wind", name: "吊装警戒区", strength: "medium" },
  { id: "kl-accept-record-1", skillId: "sp-accept-record", name: "验收记录要素", strength: "strong" },
  { id: "kl-accept-record-2", skillId: "sp-accept-record", name: "隐蔽工程留痕", strength: "medium" },
  { id: "kl-accept-review-1", skillId: "sp-accept-review", name: "复盘报告结构", strength: "medium" },
  { id: "kl-accept-review-2", skillId: "sp-accept-review", name: "下一步验证", strength: "weak" },
];

export const COMPETENCY_MODEL: CompetencyModel = {
  id: "cm-steel-erection",
  name: "钢结构安装工程师 · 钢结构施工与吊装工艺",
  jobId: "operations",
  jobName: "钢结构安装工程师",
  courseId: "course-2",
  courseName: "钢结构施工与吊装工艺",
  version: "V1.0",
  status: "已发布",
  updatedAt: "2026-11-28",
  source: "2026-11 中建科工 · 超高层伸臂桁架合龙跟岗记录（脱敏）",
  domains,
  units,
  points,
  projects,
  tasks,
  processes,
  skills,
  knowledgeLinks,
};
