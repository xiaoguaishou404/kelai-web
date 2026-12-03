import { platformDefinitions } from "./definitions";
import {
  ApprovalBatch,
  ApprovalRequest,
  ApprovalWorkflow,
  CertificateDefinition,
  PlatformAdminState,
  PlatformDefinition,
  PlatformGroupDefinition,
  PlatformPageDefinition,
  PlatformRecord,
} from "./types";

const seededUpdatedAt = "2026-11-18 16:40";

const demoRecordNames: Record<string, string> = {
  "career:positions": "钢结构深化设计工程师",
  tenant: "华南建筑职业技术大学",
  package: "岗位培养专业版",
  codes: "资源编码规范",
  industries: "建筑与工程服务",
  majors: "智能建造技术",
  backgrounds: "产业链分析首页",
  mallpush: "年度场景更新包",
  org: "智能建造学院",
  students: "林知远",
  teachers: "周启明",
  accounts: "院校管理员账号",
  roles: "资源建设专家",
  positions: "专业负责人",
  relations: "智能建造 2401 班主任",
  loglogin: "教师端登录记录",
  logoperation: "资源审核操作记录",
  positionsCareer: "钢结构深化设计工程师",
  archiveCareer: "历史岗位版本",
  recommend: "推荐岗位配置",
  "learn-roads": "钢结构深化设计学习路径",
  scenarios: "超高层伸臂桁架高空合龙",
  archiveScene: "历史场景版本",
  batches: "2026 秋季资源建设批次",
  workflows: "资源三级审批",
  approvals: "资源审批待办",
  system: "钢结构识图与深化设计基础",
  granular: "焊接工艺与质量检验",
  hybrid: "工程复盘与交付表达",
  textbooks: "智能建造概论",
  culture: "工程建设职业规范与安全合规",
  "question-banks": "钢结构深化设计岗位题库",
  exams: "钢结构深化设计岗位综合测评",
  "exam-usage": "钢结构深化设计岗位综合测评 · 第 1 场",
  methods: "场景实操评价",
  "scene-results": "超高层合龙场景成果",
  "lesson-results": "钢结构识图课程节点",
  "daily-exams": "钢结构深化设计综合测评",
  "job-ability": "钢结构深化设计岗位能力认定",
  "job-ability-results": "林知远岗位能力认定",
  knowledge: "节点构造与构件清单",
  ability: "识图建模",
  certificates: "岗位实战结业凭证",
  doc: "工程复盘报告模板",
  image: "构件节点示意图",
  video: "超高层施工演示",
  questions: "如何确认检测边界",
  mine: "我的智能建造案例",
  tags: "重点资源",
  programs: "智能建造技术人才培养方案",
  "teaching-plans": "2026 秋季教学计划",
  scheduling: "智能建造 2401 排课",
  portraits: "智能建造 2401 能力画像",
  school: "华南建筑职业技术大学",
  enterprises: "中建科工",
  projects: "超高层钢结构智慧建造实践",
  agreements: "校企合作框架协议",
  achievements: "岗位场景课程共建成果",
  experts: "周明",
  permissions: "专家资源评审权限",
  dictionaries: "行业分类字典",
  brands: "品牌运营概览",
  "brands-talent": "优秀学员成长档案",
  "brands-employer": "中建科工雇主品牌",
  "brands-job": "钢结构深化设计岗位品牌",
  "brands-major": "智能建造技术专业品牌",
  "brands-teacher": "双师型教师案例",
  "brands-culture": "工程安全与职业责任",
  "employment-project": "2027 届智能建造实习项目",
  "employment-job": "钢结构深化设计实习",
  chat: "资源知识助手",
  reviews: "场景资源上架审核",
  kbs: "岗位与场景教学知识库",
  agents: "教学资源推荐助手",
  integrations: "本地知识检索服务",
};

const seedName = (
  definition: PlatformDefinition,
  group: PlatformGroupDefinition,
  pageDefinition: PlatformPageDefinition,
) =>
  demoRecordNames[`${definition.id}:${pageDefinition.id}`] ??
  demoRecordNames[pageDefinition.id] ??
  `${definition.short}${group.label}${pageDefinition.entity}`;

export function createPlatformAdminSeed(): PlatformAdminState {
  const records: PlatformRecord[] = [];
  const codePrefixes: Record<string, string> = {
    system: "SYS",
    career: "JOB",
    scene: "SCN",
    course: "CRS",
    ability: "ASM",
    resource: "RES",
    affairs: "ACA",
    alliance: "ALN",
    ai: "AIS",
  };
  platformDefinitions.forEach((definition, platformIndex) => {
    if (definition.id === "affairs") return;
    definition.groups.forEach((group, groupIndex) => {
      group.pages.slice(0, 2).forEach((pageDefinition, pageIndex) => {
        const index = platformIndex * 10 + groupIndex * 2 + pageIndex + 1;
        records.push({
          id: `${definition.id}-${pageDefinition.id}-${index}`,
          platformId: definition.id,
          pageId: pageDefinition.id,
          name: pageDefinition.entity === "审批" ? `${group.label}待办事项` : seedName(definition, group, pageDefinition),
          code: `${codePrefixes[definition.id] ?? "KL"}-${String(index).padStart(4, "0")}`,
          status: pageDefinition.capabilities.includes("approve") ? "待审批" : index % 5 === 0 ? "草稿" : "已发布",
          owner: ["王明", "李静", "周启明", "陈晨"][index % 4],
          updatedAt: seededUpdatedAt,
          data: {
            所属模块: group.label,
            说明: pageDefinition.description,
            关联院校: "华南建筑职业技术大学",
            适用范围: "智能建造技术、土木工程专业群",
          },
        });
      });
    });
  });

  platformDefinitions.forEach((definition, platformIndex) => {
    if (definition.id === "affairs") return;
    definition.groups.forEach((group, groupIndex) => {
      group.pages.forEach((pageDefinition, pageIndex) => {
        const existing = records.filter(
          (item) => item.platformId === definition.id && item.pageId === pageDefinition.id,
        );
        for (let index = existing.length; index < 5; index += 1) {
          records.push({
            id: `${definition.id}-${pageDefinition.id}-extra-${index + 1}`,
            platformId: definition.id,
            pageId: pageDefinition.id,
            name:
              pageDefinition.entity === "审批"
                ? `${group.label}审批记录 ${index + 1}`
                : `${seedName(definition, group, pageDefinition)} · ${["基础版", "行业版", "综合版", "扩展版"][index - 1] ?? `版本 ${index + 1}`}`,
            code: `${codePrefixes[definition.id] ?? "KL"}-${String(platformIndex * 100 + groupIndex * 10 + pageIndex * 5 + index + 1).padStart(4, "0")}`,
            status: pageDefinition.capabilities.includes("approve") ? ["待审批", "已通过", "已驳回"][index % 3] : index % 4 === 0 ? "草稿" : "已发布",
            owner: ["王明", "李静", "周启明", "陈晨"][index % 4],
            updatedAt: seededUpdatedAt,
            data: {
              所属模块: group.label,
              说明: pageDefinition.description,
              关联院校: index % 2 === 0 ? "华南建筑职业技术大学" : "江南应用技术大学",
              适用范围: "智能建造技术、土木工程专业群",
            },
          });
        }
      });
    });
  });

  const workflows: ApprovalWorkflow[] = platformDefinitions
    .filter((definition) => ["career", "scene", "course", "ability"].includes(definition.id))
    .map((definition) => ({
      id: `flow-${definition.id}`,
      platformId: definition.id,
      name: `${definition.short}资源三级审批`,
      description: "院系初审、专业复核、教务终审",
      steps: [
        { name: "院系初审", identity: "departmentLead" },
        { name: "专业复核", identity: "majorLead" },
        { name: "教务终审", identity: "academicAffairs" },
      ],
    }));

  const batches: ApprovalBatch[] = workflows.map((flow, index) => ({
    id: `batch-${flow.platformId}`,
    platformId: flow.platformId,
    name: `2026 秋季${platformDefinitions.find((item) => item.id === flow.platformId)?.short}资源建设批次`,
    code: `BATCH-2026-${String(index + 1).padStart(3, "0")}`,
    flowId: flow.id,
    status: "开放中",
    createdAt: "2026-09-01 09:00",
  }));

  const pendingApproval: ApprovalRequest = {
    id: "approval-bank-scene",
    resourceId: "bank",
    platformId: "scene",
    title: "超高层伸臂桁架高空合龙",
    code: "ZJKG-CJ-001",
    batchId: "batch-scene",
    flowId: "flow-scene",
    submittedBy: "周启明",
    submittedAt: "2026-11-18 15:20",
    status: "审批中",
    currentStep: 0,
    steps: workflows.find((item) => item.id === "flow-scene")!.steps.map((step, index) => ({
      id: `approval-bank-scene-${index}`,
      ...step,
      state: "pending",
    })),
  };

  const certificates: CertificateDefinition[] = [
    {
      id: "cert-platform",
      name: "岗位实战结业凭证",
      category: "平台认证",
      issuer: "中建科工场景化产教融合平台",
      level: "岗位达标",
      jobIds: ["service"],
      abilityCount: 6,
      condition: "完成岗位学习路径、通过必选场景任务和综合测评",
      format: "学习记录 + 实操成果 + 综合测评",
      examDate: "随到随测",
      status: "报名中",
      sample: false,
    },
    {
      id: "cert-csna",
      name: "智能建造岗位能力认证",
      category: "行业认证",
      issuer: "行业能力认证机构（示例）",
      level: "中级",
      jobIds: ["security", "operations"],
      abilityCount: 18,
      condition: "完成规定训练并通过理论与实操考核",
      format: "线上理论 + 场景实操",
      examDate: "2026-12-18",
      status: "报名中",
      sample: true,
    },
    {
      id: "cert-keli",
      name: "钢结构深化设计工程师能力认证",
      category: "企业认证",
      issuer: "中建科工（演示）",
      level: "中级",
      jobIds: ["service", "nfr"],
      abilityCount: 22,
      condition: "岗位能力达到中级，并提交完整实训成果",
      format: "在线测评 + 案例答辩",
      examDate: "2026-12-08",
      status: "报名中",
      sample: true,
    },
    {
      id: "cert-vocational",
      name: "建筑信息模型（BIM）职业技能等级证书",
      category: "职业技能等级",
      issuer: "职业技能等级评价机构（示例）",
      level: "四级",
      jobIds: ["nfr", "service"],
      abilityCount: 26,
      condition: "完成规定学时并通过理论与技能考核",
      format: "理论机考 + 技能考核",
      examDate: "2026-12-28",
      status: "即将开放",
      sample: true,
    },
    {
      id: "cert-incident",
      name: "既有建筑检测加固专项能力认证",
      category: "企业认证",
      issuer: "中建科工（演示）",
      level: "中级",
      jobIds: ["incident", "security"],
      abilityCount: 20,
      condition: "完成检测鉴定场景并通过报告答辩",
      format: "现场检测 + 报告答辩",
      examDate: "2027-01-06",
      status: "报名中",
      sample: true,
    },
    {
      id: "cert-observability",
      name: "城市更新项目策划认证",
      category: "行业认证",
      issuer: "行业能力认证机构（示例）",
      level: "中级",
      jobIds: ["observability", "delivery"],
      abilityCount: 24,
      condition: "完成片区体检与更新策划方案答辩",
      format: "案例分析 + 方案汇报",
      examDate: "2027-01-12",
      status: "报名中",
      sample: true,
    },
    {
      id: "cert-delivery",
      name: "装配式构件工艺能力认证",
      category: "企业认证",
      issuer: "中建科工（演示）",
      level: "初级",
      jobIds: ["deployment", "presales"],
      abilityCount: 16,
      condition: "完成构件工艺与质量验收任务",
      format: "现场实操 + 验收记录",
      examDate: "2027-01-18",
      status: "报名中",
      sample: true,
    },
    {
      id: "cert-solution",
      name: "智能建造解决方案顾问认证",
      category: "平台认证",
      issuer: "中建科工场景化产教融合平台",
      level: "高级",
      jobIds: ["presales", "solution"],
      abilityCount: 22,
      condition: "完成客户 PoC 和方案答辩",
      format: "PoC 成果 + 方案汇报",
      examDate: "2027-02-02",
      status: "即将开放",
      sample: true,
    },
  ];

  return {
    reviewerIdentity: "departmentLead",
    records,
    workflows,
    batches,
    approvals: [pendingApproval],
    certificates,
    enrollments: [],
    examSchedules: [
      {
        id: "exam-schedule-1",
        assessmentId: "assessment-service",
        name: "钢结构深化设计岗位综合测评 · 第 1 场",
        classId: "class-1",
        openAt: "2026-11-19 09:00",
        closeAt: "2026-11-20 18:00",
        durationMinutes: 30,
        status: "进行中",
      },
      {
        id: "exam-schedule-security",
        assessmentId: "assessment-security",
        name: "智能建造实施岗位综合测评 · 第 1 场",
        classId: "class-1",
        openAt: "2026-11-21 09:00",
        closeAt: "2026-11-21 18:00",
        durationMinutes: 45,
        status: "待开始",
      },
      {
        id: "exam-schedule-observability",
        assessmentId: "assessment-observability",
        name: "城市更新策划岗位综合测评 · 第 1 场",
        classId: "class-1",
        openAt: "2026-11-22 09:00",
        closeAt: "2026-11-22 18:00",
        durationMinutes: 40,
        status: "待开始",
      },
    ],
  };
}
