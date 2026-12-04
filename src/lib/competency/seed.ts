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

export const COURSE_CHAPTERS = [
  "业务问题与学习目标",
  "协议分层与五元组",
  "样本会话核查",
  "实操与复盘",
];

const domains: CompetencyDomain[] = [
  { id: "cd-scope", name: "业务问题界定", dimension: 1, description: "把客户模糊反馈转换为可验证的时间、对象、链路和边界。" },
  { id: "cd-link", name: "链路与流量分析", dimension: 2, description: "识别会话边界、端到端链路和关键传输指标。" },
  { id: "cd-locate", name: "故障定位判断", dimension: 3, description: "区分传输等待与应用等待，并排除替代原因。" },
  { id: "cd-deliver", name: "交付与复盘", dimension: 5, description: "组织证据链，形成客户可读的结论、边界和下一步建议。" },
];

const units: CompetencyUnit[] = [
  { id: "cu-scope-info", domainId: "cd-scope", name: "现场信息采集", description: "从报障描述中提取时间、对象和业务动作。" },
  { id: "cu-scope-boundary", domainId: "cd-scope", name: "问题边界与计划", description: "明确分析范围和首版验证计划。" },
  { id: "cu-link-session", domainId: "cd-link", name: "会话识别", description: "用五元组和会话边界锁定同类通信。" },
  { id: "cu-link-evidence", domainId: "cd-link", name: "链路证据", description: "绘制链路并解读传输指标。" },
  { id: "cu-locate-wait", domainId: "cd-locate", name: "等待环节判断", description: "判断等待发生在网络传输还是应用处理。" },
  { id: "cu-locate-exclude", domainId: "cd-locate", name: "异常排除", description: "用基线和重传统计排除替代原因。" },
  { id: "cu-deliver-evidence", domainId: "cd-deliver", name: "证据组织", description: "让每条结论回指证据，并说明不可见边界。" },
  { id: "cu-deliver-comm", domainId: "cd-deliver", name: "客户沟通", description: "形成复盘摘要和可执行的下一步建议。" },
];

const points: CompetencyPoint[] = [
  {
    id: "cp-time", unitId: "cu-scope-info", name: "时间窗界定", level: "L3", weight: 30,
    description: "能把客户描述转成可核对的时间范围。",
    assessmentStandard: "能说明异常出现时间、持续时长和正常对照时间窗。",
  },
  {
    id: "cp-object", unitId: "cu-scope-info", name: "影响对象识别", level: "L3", weight: 25,
    description: "能识别受影响网点、业务和终端范围。",
    assessmentStandard: "能列出受影响对象，并说明未受影响对象的对照价值。",
  },
  {
    id: "cp-boundary", unitId: "cu-scope-boundary", name: "采集边界说明", level: "L4", weight: 30,
    description: "能说明当前采集覆盖范围和不可见区域。",
    assessmentStandard: "能在结论中明确数据库、存储或生产控制区等不可见边界。",
  },
  {
    id: "cp-plan", unitId: "cu-scope-boundary", name: "分析计划制定", level: "L3", weight: 20,
    description: "能把问题拆成可执行的验证步骤。",
    assessmentStandard: "能给出至少三步验证计划，并为每步指定证据来源。",
  },
  {
    id: "cp-five-tuple", unitId: "cu-link-session", name: "五元组定位", level: "L3", weight: 30,
    description: "能用源/目的地址、端口和协议锁定同类会话。",
    assessmentStandard: "能从样本中筛出同一业务请求并说明筛选条件。",
  },
  {
    id: "cp-session", unitId: "cu-link-session", name: "会话边界还原", level: "L3", weight: 25,
    description: "能区分请求、响应和连接生命周期。",
    assessmentStandard: "能还原一次业务的完整会话，并标注关键时间点。",
  },
  {
    id: "cp-path", unitId: "cu-link-evidence", name: "端到端链路绘制", level: "L4", weight: 30,
    description: "能画出网点到核心业务区的链路并标注采集点。",
    assessmentStandard: "链路图包含客户端、专线、接入区、核心区，并标出不可见节点。",
  },
  {
    id: "cp-transport", unitId: "cu-link-evidence", name: "传输指标解读", level: "L4", weight: 35,
    description: "能解读 RTT、重传、首字节和窗口等指标。",
    assessmentStandard: "能结合基线判断指标是否足以解释业务异常。",
  },
  {
    id: "cp-wait-transport", unitId: "cu-locate-wait", name: "传输等待判断", level: "L4", weight: 30,
    description: "能判断等待是否发生在网络传输环节。",
    assessmentStandard: "能用 RTT、重传和建连时延说明传输侧是否异常。",
  },
  {
    id: "cp-wait-app", unitId: "cu-locate-wait", name: "应用等待判断", level: "L4", weight: 35,
    description: "能把应用响应等待与网络传输等待分开。",
    assessmentStandard: "能用首字节时间、应用响应耗时和会话证据定位应用等待。",
  },
  {
    id: "cp-retrans", unitId: "cu-locate-exclude", name: "重传与丢包排除", level: "L3", weight: 25,
    description: "能判断重传/丢包是否足以解释异常。",
    assessmentStandard: "能结合重传占比和业务时间窗排除或保留链路原因。",
  },
  {
    id: "cp-baseline", unitId: "cu-locate-exclude", name: "性能基线对比", level: "L3", weight: 25,
    description: "能用正常时段数据建立对照基线。",
    assessmentStandard: "能选取同类业务正常样本并说明基线差异。",
  },
  {
    id: "cp-evidence-chain", unitId: "cu-deliver-evidence", name: "证据链组织", level: "L4", weight: 35,
    description: "能让结论与证据逐条对应。",
    assessmentStandard: "每条结论至少对应一条可追溯证据，且证据时间窗一致。",
  },
  {
    id: "cp-visible-boundary", unitId: "cu-deliver-evidence", name: "不可见边界说明", level: "L4", weight: 25,
    description: "能说明当前证据无法覆盖的范围。",
    assessmentStandard: "能指出至少两个不可见区域，并说明补充验证方式。",
  },
  {
    id: "cp-report", unitId: "cu-deliver-comm", name: "复盘报告撰写", level: "L3", weight: 25,
    description: "能形成客户可读的复盘摘要。",
    assessmentStandard: "报告包含现象、证据、判断、边界和下一步建议。",
  },
  {
    id: "cp-next", unitId: "cu-deliver-comm", name: "下一步建议", level: "L3", weight: 20,
    description: "能提出可执行、可验证的下一步动作。",
    assessmentStandard: "建议明确责任方、验证方式和观察指标。",
  },
];

const projects: WorkProject[] = [
  {
    id: "proj-bank", name: "银行网点交易变慢定位", sceneId: "bank",
    description: "从客户报障到故障定位与复盘交付的完整工作项目。",
  },
];

const tasks: WorkTask[] = [
  {
    id: "wt-scope", projectId: "proj-bank", sceneId: "bank", sceneTaskId: "bank-task-1",
    name: "确认客户报障与时间范围", description: "把模糊反馈转成可验证的问题界定。", courseChapterIndex: 0,
  },
  {
    id: "wt-path", projectId: "proj-bank", sceneId: "bank", sceneTaskId: "bank-task-2",
    name: "绘制网点到核心业务链路", description: "识别链路节点、采集点和业务会话。", courseChapterIndex: 1,
  },
  {
    id: "wt-compare", projectId: "proj-bank", sceneId: "bank", sceneTaskId: "bank-task-3",
    name: "对比正常与异常交易会话", description: "用基线、RTT、重传和应用响应定位等待环节。", courseChapterIndex: 2,
  },
  {
    id: "wt-report", projectId: "proj-bank", sceneId: "bank", sceneTaskId: "bank-task-4",
    name: "提交故障定位与复盘报告", description: "组织证据链、边界说明和下一步建议。", courseChapterIndex: 3,
  },
];

const processes: WorkProcess[] = [
  { id: "wp-scope-collect", taskId: "wt-scope", order: 1, name: "收集原始描述与影响对象", description: "记录客户原话、时间、网点和业务动作。" },
  { id: "wp-scope-align", taskId: "wt-scope", order: 2, name: "对齐业务时间窗", description: "把异常时段与正常时段对齐到同一业务。" },
  { id: "wp-path-topology", taskId: "wt-path", order: 1, name: "识别链路节点", description: "标出客户端、专线、接入区、核心区和采集点。" },
  { id: "wp-path-session", taskId: "wt-path", order: 2, name: "关联业务会话", description: "用五元组把业务请求与流量会话对应起来。" },
  { id: "wp-compare-baseline", taskId: "wt-compare", order: 1, name: "选取正常基线", description: "选择同类业务的正常样本作为对照。" },
  { id: "wp-compare-metrics", taskId: "wt-compare", order: 2, name: "对比关键指标", description: "比较 RTT、重传、首字节和应用响应。" },
  { id: "wp-report-evidence", taskId: "wt-report", order: 1, name: "组织证据链", description: "把结论、证据和时间窗逐条对应。" },
  { id: "wp-report-deliver", taskId: "wt-report", order: 2, name: "形成结论与建议", description: "写清判断、不可见边界和下一步验证。" },
];

const skills: SkillPoint[] = [
  {
    id: "sp-scope-question", processId: "wp-scope-collect", name: "提取报障要素",
    description: "能从客户描述中提取时间、对象和业务动作。",
    courseChapterIndex: 0, assessmentMethod: "任务过程记录",
    abilityPointIds: ["cp-time", "cp-object"],
  },
  {
    id: "sp-scope-window", processId: "wp-scope-align", name: "圈定同类交易时间窗",
    description: "能用异常/正常时间窗圈定同类交易会话。",
    courseChapterIndex: 0, assessmentMethod: "时间窗说明",
    abilityPointIds: ["cp-time", "cp-session"],
  },
  {
    id: "sp-scope-plan", processId: "wp-scope-align", name: "制定首版验证计划",
    description: "能把问题拆成可执行的验证步骤，并指定每步的证据来源。",
    courseChapterIndex: 0, assessmentMethod: "分析计划评审",
    abilityPointIds: [],
  },
  {
    id: "sp-path-map", processId: "wp-path-topology", name: "绘制链路与采集点",
    description: "能画出网点到核心区的链路并标注采集覆盖。",
    courseChapterIndex: 1, assessmentMethod: "链路图评审",
    abilityPointIds: ["cp-path", "cp-boundary"],
  },
  {
    id: "sp-path-five-tuple", processId: "wp-path-session", name: "五元组锁定业务会话",
    description: "能用五元组筛选同一业务的请求与响应。",
    courseChapterIndex: 1, assessmentMethod: "会话清单",
    abilityPointIds: ["cp-five-tuple", "cp-session"],
  },
  {
    id: "sp-compare-rtt", processId: "wp-compare-baseline", name: "基线对比与 RTT 解读",
    description: "能选取正常基线并对比 RTT、建连时延。",
    courseChapterIndex: 2, assessmentMethod: "基线对比表",
    abilityPointIds: ["cp-baseline", "cp-transport", "cp-wait-transport"],
  },
  {
    id: "sp-compare-app", processId: "wp-compare-metrics", name: "区分传输等待与应用等待",
    description: "能用首字节、应用响应和会话证据判断等待环节。",
    courseChapterIndex: 2, assessmentMethod: "一页式判断",
    abilityPointIds: ["cp-transport", "cp-wait-app", "cp-wait-transport"],
  },
  {
    id: "sp-compare-retrans", processId: "wp-compare-metrics", name: "重传与丢包排除",
    description: "能判断重传/丢包是否足以解释业务异常。",
    courseChapterIndex: 2, assessmentMethod: "排除说明",
    abilityPointIds: ["cp-retrans", "cp-baseline"],
  },
  {
    id: "sp-report-evidence", processId: "wp-report-evidence", name: "结论回指证据",
    description: "能让每条结论对应可追溯证据。",
    courseChapterIndex: 3, assessmentMethod: "复盘报告评审",
    abilityPointIds: ["cp-evidence-chain", "cp-wait-app"],
  },
  {
    id: "sp-report-boundary", processId: "wp-report-evidence", name: "说明采集边界",
    description: "能说明当前证据无法覆盖的区域。",
    courseChapterIndex: 3, assessmentMethod: "边界说明",
    abilityPointIds: ["cp-visible-boundary", "cp-boundary"],
  },
  {
    id: "sp-report-deliver", processId: "wp-report-deliver", name: "形成客户复盘摘要",
    description: "能形成包含现象、证据、判断和建议的摘要。",
    courseChapterIndex: 3, assessmentMethod: "报告评审",
    abilityPointIds: ["cp-report", "cp-evidence-chain"],
  },
  {
    id: "sp-report-next", processId: "wp-report-deliver", name: "提出下一步验证建议",
    description: "能给出责任方、验证方式和观察指标明确的建议。",
    courseChapterIndex: 3, assessmentMethod: "",
    abilityPointIds: ["cp-next"],
  },
];

const knowledgeLinks: KnowledgeLink[] = [
  { id: "kl-scope-question-1", skillId: "sp-scope-question", name: "业务时间窗", strength: "strong" },
  { id: "kl-scope-question-2", skillId: "sp-scope-question", name: "影响对象与业务动作", strength: "medium" },
  { id: "kl-scope-window-1", skillId: "sp-scope-window", name: "会话边界", strength: "medium" },
  { id: "kl-scope-plan-1", skillId: "sp-scope-plan", name: "验证计划", strength: "strong" },
  { id: "kl-path-map-1", skillId: "sp-path-map", name: "采集点与链路拓扑", strength: "strong" },
  { id: "kl-path-map-2", skillId: "sp-path-map", name: "采集边界", strength: "medium" },
  { id: "kl-path-five-tuple-1", skillId: "sp-path-five-tuple", name: "五元组", strength: "strong" },
  { id: "kl-compare-rtt-1", skillId: "sp-compare-rtt", name: "RTT 往返时延", strength: "strong" },
  { id: "kl-compare-rtt-2", skillId: "sp-compare-rtt", name: "性能基线", strength: "medium" },
  { id: "kl-compare-app-1", skillId: "sp-compare-app", name: "应用响应时间", strength: "strong" },
  { id: "kl-compare-app-2", skillId: "sp-compare-app", name: "首字节时间", strength: "medium" },
  { id: "kl-compare-retrans-1", skillId: "sp-compare-retrans", name: "重传率", strength: "strong" },
  { id: "kl-compare-retrans-2", skillId: "sp-compare-retrans", name: "性能基线", strength: "weak" },
  { id: "kl-report-evidence-1", skillId: "sp-report-evidence", name: "证据链", strength: "strong" },
  { id: "kl-report-boundary-1", skillId: "sp-report-boundary", name: "采集边界", strength: "strong" },
  { id: "kl-report-deliver-1", skillId: "sp-report-deliver", name: "复盘报告结构", strength: "medium" },
];

export const COMPETENCY_MODEL: CompetencyModel = {
  id: "cm-service-course-0",
  name: "技术服务工程师 · 网络协议与流量分析基础",
  jobId: "service",
  jobName: "技术服务工程师",
  courseId: "course-0",
  courseName: "网络协议与流量分析基础",
  version: "V1.0",
  status: "已发布",
  updatedAt: "2026-11-20",
  source: "2026-11 科来网络 · 银行网点跟岗记录（脱敏）",
  domains,
  units,
  points,
  projects,
  tasks,
  processes,
  skills,
  knowledgeLinks,
};
