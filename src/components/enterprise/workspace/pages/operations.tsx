import { Link } from "@/components/router/link";
import { useState } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import {
  effectiveRightsStatus,
  jobLearningReadiness,
  resourceRightsReady,
  rightsSummary,
  type ResourceType,
} from "@/lib/enterprise-workspace";
import { jobStatusOptions, projectStatusOptions } from "@/components/enterprise/workspace-store";
import { useWorkspacePage } from "@/components/enterprise/workspace/page-runtime";
import { useConsoleAccess } from "@/components/enterprise/console-access";
import { Btn, Card, Empty, History, Tag, applicationTone } from "@/components/enterprise/workspace/ui";
import { DashPanel, StatTile, WorkspaceHead } from "@/components/enterprise/workspace/dashboard";

const resourceTypes: ResourceType[] = ["岗位", "场景", "课程", "教材", "测评", "评价标准"];

export function ManageHome() {
  const { state } = useWorkspacePage();
  const pendingResources = state.resources.filter((item) => item.status === "待审核").length;
  const rights = rightsSummary(state);
  const rightsAttention = rights.pending + rights.reviewing + rights.rejected + rights.expired;
  const projectApplications = state.applications.filter((item) => item.kind === "project").length;
  const jobApplications = state.applications.filter((item) => item.kind === "job").length;
  const activeSchools = state.schools.filter((item) => item.status === "服务中").length;
  const pendingSchools = state.schools.filter((item) => item.status !== "服务中");
  const totalResources = state.resources.length;
  const typeCounts = resourceTypes.map((type) => ({
    type,
    count: state.resources.filter((item) => item.type === type).length,
  }));
  const compositionTotal = typeCounts.reduce((sum, item) => sum + item.count, 0) || 1;
  const rightsTotal = rights.confirmed + rights.reviewing + rights.pending + rights.rejected + rights.expired || 1;
  const rightsWatch = state.resources
    .filter((item) => effectiveRightsStatus(item.rights) !== "已确权")
    .slice(0, 4);
  const todos = [
    {
      key: "review",
      label: "资源审核",
      count: pendingResources,
      note: "岗位、场景与课程等待审核",
      href: "/platform/admin/career/approvals",
    },
    {
      key: "rights",
      label: "权属处理",
      count: rightsAttention,
      note: "待确权、审核中或已过期",
      href: "/platform/admin/resource/knowledge",
    },
    {
      key: "project",
      label: "项目验收",
      count: projectApplications,
      note: "产业项目申请与交付",
      href: "/platform/admin/alliance/projects",
    },
    {
      key: "job",
      label: "人才投递",
      count: jobApplications,
      note: "招聘岗位的学生投递",
      href: "/platform/admin/alliance/employment-job",
    },
  ];
  return (
    <div className="ep-dash">
      <WorkspaceHead
        eyebrow="企业服务工作台"
        title="企业看板"
        meta={`科来网络 · 2026 学年 · 服务 ${activeSchools} 所院校`}
        actions={
          <>
            <Link className="ep-button secondary" href="/platform/admin/system/tenant">合作院校 <ArrowRight size={15} /></Link>
            <Link className="ep-button" href="/platform/admin/career/positions">进入业务后台</Link>
          </>
        }
      />

      <div className="ep-kpi-row">
        <StatTile
          label="合作院校"
          value={activeSchools}
          hint={`${pendingSchools.length} 所洽谈中 · 共 ${state.schools.length} 所`}
          href="/platform/admin/system/tenant"
        />
        <StatTile
          label="在库资源"
          value={totalResources}
          hint={`${resourceTypes.length} 类 · ${rights.confirmed} 项已确权`}
          href="/platform/admin/resource/knowledge"
        />
        <StatTile
          label="待办事项"
          value={pendingResources + rightsAttention}
          hint={`审核 ${pendingResources} · 权属 ${rightsAttention}`}
          tone={pendingResources + rightsAttention > 0 ? "warn" : ""}
          href="/platform/admin/career/approvals"
        />
        <StatTile
          label="人才交付"
          value={projectApplications + jobApplications}
          hint={`项目 ${projectApplications} · 岗位 ${jobApplications}`}
          tone="accent"
          href="/platform/admin/alliance/employment-job"
        />
      </div>

      <div className="ep-dash-grid">
        <DashPanel
          className="ep-col-5"
          title="业务待办"
          meta="按处理优先级排列"
          flush
        >
          <div className="ep-todo-list">
            {todos.map((item) => (
              <Link className={"ep-todo" + (item.count > 0 ? " is-active" : "")} href={item.href} key={item.key}>
                <span className="ep-todo-count">{item.count}</span>
                <span className="ep-todo-copy">
                  <b>{item.label}</b>
                  <small>{item.note}</small>
                </span>
                <ChevronRight size={15} />
              </Link>
            ))}
          </div>
        </DashPanel>

        <DashPanel
          className="ep-col-7"
          title="资源构成"
          meta={`${totalResources} 项在库资源`}
          action={<Link className="ep-panel-link" href="/platform/admin/resource/knowledge">资源库 <ArrowRight size={14} /></Link>}
        >
          <div className="ep-composition" aria-hidden="true">
            {typeCounts.map((item, index) => (
              <span
                className={`ep-composition-seg seg-${index + 1}`}
                key={item.type}
                style={{ width: `${(item.count / compositionTotal) * 100}%` }}
                title={`${item.type} ${item.count}`}
              />
            ))}
          </div>
          <div className="ep-composition-legend">
            {typeCounts.map((item, index) => (
              <div className="ep-composition-item" key={item.type}>
                <i className={`seg-${index + 1}`} />
                <span>{item.type}</span>
                <b>{item.count}</b>
                <small>{Math.round((item.count / compositionTotal) * 100)}%</small>
              </div>
            ))}
          </div>
          <div className="ep-resource-status">
            {(["已发布", "待审核", "草稿", "已下线", "已驳回"] as const).map((status) => (
              <div className={`ep-resource-status-item is-${status === "已发布" ? "ok" : status === "待审核" ? "warn" : "muted"}`} key={status}>
                <span>{status}</span>
                <b>{state.resources.filter((item) => item.status === status).length}</b>
              </div>
            ))}
          </div>
        </DashPanel>

        <DashPanel
          className="ep-col-7"
          title="合作院校"
          meta={`${activeSchools} 所服务中 · ${pendingSchools.length} 所推进中`}
          action={<Link className="ep-panel-link" href="/platform/admin/system/tenant">全部院校 <ArrowRight size={14} /></Link>}
          flush
        >
          <div className="ep-density-table">
            <div className="ep-density-row is-head">
              <span>院校</span><span>合作方案</span><span>联系人</span><span>状态</span>
            </div>
            {state.schools.map((school) => (
              <div className="ep-density-row" key={school.id}>
                <span className="ep-density-main">
                  <b>{school.name}</b>
                  <small>{school.college}</small>
                </span>
                <span>{school.plan}</span>
                <span>{school.contact}</span>
                <Tag tone={school.status === "服务中" ? "success" : "warning"}>{school.status}</Tag>
              </div>
            ))}
          </div>
        </DashPanel>

        <DashPanel
          className="ep-col-5"
          title="权属与合规"
          meta={`${rights.confirmed}/${rightsTotal} 项已确权`}
        >
          <div className="ep-rights-meter" aria-hidden="true">
            <span className="is-confirmed" style={{ width: `${(rights.confirmed / rightsTotal) * 100}%` }} />
            <span className="is-reviewing" style={{ width: `${((rights.reviewing + rights.pending) / rightsTotal) * 100}%` }} />
            <span className="is-risk" style={{ width: `${((rights.rejected + rights.expired) / rightsTotal) * 100}%` }} />
          </div>
          <div className="ep-rights-legend">
            <div><i className="is-confirmed" /><span>已确权</span><b>{rights.confirmed}</b></div>
            <div><i className="is-reviewing" /><span>审核中 / 待确权</span><b>{rights.reviewing + rights.pending}</b></div>
            <div><i className="is-risk" /><span>驳回 / 过期</span><b>{rights.rejected + rights.expired}</b></div>
          </div>
          {rightsWatch.length > 0 && (
            <div className="ep-watch-list">
              {rightsWatch.map((resource) => {
                const status = effectiveRightsStatus(resource.rights);
                return (
                  <Link className="ep-watch-item" href={`/platform/resource/${resource.id}`} key={resource.id}>
                    <span className="ep-grow">
                      <b>{resource.name}</b>
                      <small>{resource.type} · {resource.rights.ownership}</small>
                    </span>
                    <Tag tone={status === "已驳回" || status === "已过期" ? "danger" : "warning"}>{status}</Tag>
                  </Link>
                );
              })}
            </div>
          )}
        </DashPanel>

        {state.auditEvents.length > 0 && (
          <DashPanel className="ep-col-12" title="最近操作" meta={`${state.auditEvents.length} 条审计记录`} flush>
            <div className="ep-activity-list">
              {state.auditEvents.slice(0, 6).map((event) => (
                <div className="ep-activity" key={event.id}>
                  <i />
                  <div className="ep-grow"><b>{event.action}</b><small>{event.actor} · {event.target}</small></div>
                  <time>{event.at.slice(5)}</time>
                </div>
              ))}
            </div>
          </DashPanel>
        )}
      </div>
    </div>
  );
}

export function ManageApplications({ kind, hideTitle = false }: { kind: "project" | "job"; hideTitle?: boolean }) {
  const {
  jobs,
  notify,
  processApplication,
  publishJob,
  publishProject,
  state,
  toggleJob,
  toggleProject,
  } = useWorkspacePage();
  const { readOnly } = useConsoleAccess();
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [name, setName] = useState("");
  const [company, setCompany] = useState("科来网络");
  const [description, setDescription] = useState("");
  const [jobId, setJobId] = useState("");
  const [deliverables, setDeliverables] = useState("分析报告\n证据清单");
  const [acceptance, setAcceptance] = useState("结论有证据支撑\n说明采集边界");
  const [projectCategory, setProjectCategory] = useState("运行分析");
  const [teamSize, setTeamSize] = useState(4);
  const [duration, setDuration] = useState("4 周");
  const [reward, setReward] = useState("3,000 元/组");
  const [deliveryMode, setDeliveryMode] = useState<"远程" | "驻场" | "混合">("远程");
  const [projectOutcome, setProjectOutcome] = useState("形成可复核的分析报告、证据清单和交付建议");
  const [minMatch, setMinMatch] = useState(kind === "job" ? 80 : 60);
  const [industry, setIndustry] = useState("网络与信息安全");
  const [city, setCity] = useState("杭州");
  const [employmentType, setEmploymentType] = useState<"全职" | "实习" | "远程">("全职");
  const [experience, setExperience] = useState("1-3年");
  const [education, setEducation] = useState("大专");
  const [salaryMin, setSalaryMin] = useState(8);
  const [salaryMax, setSalaryMax] = useState(12);
  const [companySize, setCompanySize] = useState("100-500人");
  const [companyType, setCompanyType] = useState("民营");
  const [matchHighlight, setMatchHighlight] = useState("岗位核心能力与学习成果相关");
  const [responsibilities, setResponsibilities] = useState("完成岗位核心工作任务\n记录过程与交付结果");
  const [requirements, setRequirements] = useState("具备相关岗位基础能力\n能够说明工作依据与边界");
  const applications = state.applications.filter((item) => item.kind === kind);
  const requiredScope = kind === "project" ? "项目展示" : "招聘引用";
  const selectableJobs = jobs.filter((job) => jobLearningReadiness(state, job.id).ready && resourceRightsReady(state, job.id, requiredScope));
  const selectedJob = selectableJobs.find((job) => job.id === jobId) ?? selectableJobs[0];
  return (
    <>
      <Card>
        <div className="ep-section-title">{!hideTitle && <div><h1>{kind === "project" ? "项目派单与验收" : "招聘与人才库"}</h1><p>{kind === "project" ? "发布客户课题并跟踪申请、交付和验收" : "发布岗位并跟踪投递、面试和录用"}</p></div>}<Tag>{applications.length} 条记录</Tag></div>
        {!readOnly && <details>
          <summary>发布新的{kind === "project" ? "产业项目" : "招聘岗位"}</summary>
          <label className="ep-form">名称<input value={name} onChange={(event) => setName(event.target.value)} /></label>
          <label className="ep-form">单位<input value={company} onChange={(event) => setCompany(event.target.value)} /></label>
          <label className="ep-form">关联岗位<select value={selectedJob?.id ?? ""} onChange={(event) => setJobId(event.target.value)}><option value="">请选择可培养岗位</option>{selectableJobs.map((job) => <option value={job.id} key={job.id}>{job.name}</option>)}</select></label>
          <label className="ep-form">最低能力匹配<input type="number" min={kind === "job" ? 80 : 0} max="100" value={minMatch} onChange={(event) => setMinMatch(Number(event.target.value))} /></label>
          <label className="ep-form">{kind === "project" ? "业务问题与验收标准" : "岗位职责与任职要求"}<textarea value={description} onChange={(event) => setDescription(event.target.value)} /></label>
          {kind === "job" && (
            <div className="ep-form-grid">
              <label className="ep-form">行业<input value={industry} onChange={(event) => setIndustry(event.target.value)} /></label>
              <label className="ep-form">城市<input value={city} onChange={(event) => setCity(event.target.value)} /></label>
              <label className="ep-form">招聘类型<select value={employmentType} onChange={(event) => setEmploymentType(event.target.value as "全职" | "实习" | "远程")}><option>全职</option><option>实习</option><option>远程</option></select></label>
              <label className="ep-form">经验要求<input value={experience} onChange={(event) => setExperience(event.target.value)} /></label>
              <label className="ep-form">学历要求<input value={education} onChange={(event) => setEducation(event.target.value)} /></label>
              <label className="ep-form">企业规模<input value={companySize} onChange={(event) => setCompanySize(event.target.value)} /></label>
              <label className="ep-form">企业性质<input value={companyType} onChange={(event) => setCompanyType(event.target.value)} /></label>
              <label className="ep-form">最低月薪（K）<input type="number" min="1" value={salaryMin} onChange={(event) => setSalaryMin(Number(event.target.value))} /></label>
              <label className="ep-form">最高月薪（K）<input type="number" min={salaryMin} value={salaryMax} onChange={(event) => setSalaryMax(Number(event.target.value))} /></label>
              <label className="ep-form">匹配亮点<input value={matchHighlight} onChange={(event) => setMatchHighlight(event.target.value)} /></label>
              <label className="ep-form">岗位职责（每行一项）<textarea value={responsibilities} onChange={(event) => setResponsibilities(event.target.value)} /></label>
              <label className="ep-form">任职要求（每行一项）<textarea value={requirements} onChange={(event) => setRequirements(event.target.value)} /></label>
            </div>
          )}
          {kind === "project" && <>
            <div className="ep-form-grid">
              <label className="ep-form">工单分类<select value={projectCategory} onChange={(event) => setProjectCategory(event.target.value)}><option>运行分析</option><option>安全研判</option><option>云网可观测</option><option>安全应急</option><option>采集验收</option><option>项目验证</option></select></label>
              <label className="ep-form">团队规模<input type="number" min="1" max="30" value={teamSize} onChange={(event) => setTeamSize(Number(event.target.value))} /></label>
              <label className="ep-form">项目周期<input value={duration} onChange={(event) => setDuration(event.target.value)} /></label>
              <label className="ep-form">项目激励<input value={reward} onChange={(event) => setReward(event.target.value)} /></label>
              <label className="ep-form">交付方式<select value={deliveryMode} onChange={(event) => setDeliveryMode(event.target.value as "远程" | "驻场" | "混合")}><option>远程</option><option>驻场</option><option>混合</option></select></label>
              <label className="ep-form">预期成果<input value={projectOutcome} onChange={(event) => setProjectOutcome(event.target.value)} /></label>
            </div>
            <label className="ep-form">交付物（每行一项）<textarea value={deliverables} onChange={(event) => setDeliverables(event.target.value)} /></label>
            <label className="ep-form">验收标准（每行一项）<textarea value={acceptance} onChange={(event) => setAcceptance(event.target.value)} /></label>
          </>}
          {selectableJobs.length === 0 && <p className="ep-status warn">暂无可引用岗位。岗位需形成完整学习路径，且权属范围包含{requiredScope}。</p>}
          <Btn disabled={!name.trim() || !company.trim() || !description.trim() || !selectedJob} onClick={() => {
            if (kind === "project") {
              publishProject({
                id: crypto.randomUUID(), name: name.trim(), company: company.trim(), description: description.trim(),
                deliverables: deliverables.split("\n").map((item) => item.trim()).filter(Boolean),
                acceptance: acceptance.split("\n").map((item) => item.trim()).filter(Boolean),
                schoolIds: [state.activeSchoolId], jobId: selectedJob?.id ?? "", minMatch, deadline: "2026-12-31", status: "已发布",
                code: `WO-${String(state.projects.length + 1).padStart(4, "0")}`,
                category: projectCategory,
                workStatus: "待接单",
                teamSize,
                duration,
                reward,
                deliveryMode,
                outcome: projectOutcome.trim(),
              });
            } else {
              publishJob({
                id: crypto.randomUUID(),
                name: name.trim(),
                company: company.trim(),
                description: description.trim(),
                jobId: selectedJob?.id ?? "",
                minMatch,
                industry,
                city,
                employmentType,
                experience,
                education,
                salaryMin,
                salaryMax,
                companySize,
                companyType,
                publishedDaysAgo: 0,
                matchHighlight,
                responsibilities: responsibilities.split("\n").map((item) => item.trim()).filter(Boolean),
                requirements: requirements.split("\n").map((item) => item.trim()).filter(Boolean),
                status: "已发布",
              });
            }
            setName(""); setDescription(""); notify("内容已发布至前台");
          }}>确认发布</Btn>
        </details>}
        <h2>已发布内容</h2>
        {(kind === "project" ? state.projects : state.jobPostings).map((item) => <div className="ep-row" key={item.id}><span className="ep-grow">{item.name} · {item.company}</span><Tag tone={item.status === "已发布" ? "success" : "muted"}>{item.status}</Tag>{!readOnly && <Btn secondary onClick={() => kind === "project" ? toggleProject(item.id) : toggleJob(item.id)}>{item.status === "已发布" ? "下线" : "发布"}</Btn>}</div>)}
      </Card>
      <Card>
        <h2>申请与处理</h2>
        {applications.length === 0 ? <Empty>学生提交申请后会在这里显示。</Empty> : applications.map((application) => {
          const options = kind === "project" ? projectStatusOptions(application) : jobStatusOptions(application);
          return (
            <div className="ep-field" key={application.id}>
              <div className="ep-row"><div className="ep-grow"><h2>{application.studentName} · {application.name}</h2><p>{application.company}</p></div><Tag tone={applicationTone(application.status)}>{application.status}</Tag></div>
              {application.resumeSnapshot && <details><summary>简历快照</summary><p>{application.resumeSnapshot.phone} · {application.resumeSnapshot.education}</p><p>{application.resumeSnapshot.summary}</p></details>}
              {application.deliveryText && <p><b>交付内容</b>{application.deliveryText}</p>}
              {!readOnly && options.length > 0 && <>
                <input value={feedback[application.id] ?? ""} onChange={(event) => setFeedback({ ...feedback, [application.id]: event.target.value })} placeholder="处理意见 / 退回原因" />
                <div className="ep-actions">{options.map((status) => <Btn key={status} secondary onClick={() => {
                  if ((status === "已驳回" || status === "已退回" || status === "未通过") && !(feedback[application.id] ?? "").trim()) return notify("请填写处理原因");
                  processApplication(application.id, status, feedback[application.id]);
                  notify(`申请已更新为${status}`);
                }}>{status}</Btn>)}</div>
              </>}
              <History items={application.history} />
            </div>
          );
        })}
      </Card>
    </>
  );
}
