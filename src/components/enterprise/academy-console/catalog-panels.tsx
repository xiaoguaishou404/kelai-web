import type { ReactNode } from "react";
import { useWorkspace } from "@/components/enterprise/workspace-store";
import type {
  AbilityPointRecord,
  CodeRule,
  EvaluationMethodRecord,
  KnowledgePoint,
  School,
  TeachingMaterial,
} from "@/lib/enterprise-workspace/types";
import { CatalogPanel, PanelTitle } from "./catalog-panel";

export function AbilityCatalogPanel() {
  const { state } = useWorkspace();
  return (
    <CatalogPanel<AbilityPointRecord>
      entity="abilityCatalog"
      title="能力点库"
      items={state.abilityCatalog}
      columns={[
        { key: "code", label: "编码" },
        { key: "name", label: "名称" },
        { key: "domain", label: "能力领域" },
        { key: "level", label: "等级" },
        { key: "status", label: "状态" },
      ]}
      fields={[
        { key: "code", label: "编码" },
        { key: "name", label: "名称" },
        { key: "domain", label: "能力领域" },
        { key: "dimension", label: "六维维度（0-5）", type: "number" },
        { key: "level", label: "等级", type: "select", options: ["L1", "L2", "L3", "L4", "L5"] },
        { key: "description", label: "说明", type: "textarea", wide: true },
        { key: "status", label: "状态", type: "select", options: ["启用", "停用"] },
      ]}
      blank={() => ({
        id: crypto.randomUUID(),
        code: `ZJKG-AB-${String(state.abilityCatalog.length + 1).padStart(3, "0")}`,
        name: "",
        domain: "",
        dimension: 0,
        level: "L3",
        description: "",
        status: "启用",
      })}
    />
  );
}

export function KnowledgeCatalogPanel() {
  const { state } = useWorkspace();
  return (
    <CatalogPanel<KnowledgePoint>
      entity="knowledgeCatalog"
      title="知识点库"
      items={state.knowledgeCatalog}
      columns={[
        { key: "code", label: "编码" },
        { key: "name", label: "名称" },
        { key: "domain", label: "知识领域" },
        { key: "tags", label: "标签", render: (item) => item.tags.join("、") },
        { key: "status", label: "状态" },
      ]}
      fields={[
        { key: "code", label: "编码" },
        { key: "name", label: "名称" },
        { key: "domain", label: "知识领域" },
        { key: "tags", label: "标签（逗号分隔）", type: "tags" },
        { key: "description", label: "说明", type: "textarea", wide: true },
        { key: "status", label: "状态", type: "select", options: ["启用", "停用"] },
      ]}
      blank={() => ({
        id: crypto.randomUUID(),
        code: `ZJKG-KP-${String(state.knowledgeCatalog.length + 1).padStart(3, "0")}`,
        name: "",
        domain: "",
        description: "",
        tags: [],
        status: "启用",
        updatedAt: new Date().toLocaleString("zh-CN", { hour12: false }),
      })}
    />
  );
}

export function MaterialCatalogPanel({ type }: { type: TeachingMaterial["type"] }) {
  const { state } = useWorkspace();
  const items = state.teachingMaterials.filter((item) => item.type === type);
  const heading = type === "文档" ? "文档资源" : type === "图片" ? "图片资源" : "视频资源";
  return (
    <CatalogPanel<TeachingMaterial>
      entity="teachingMaterials"
      title={heading}
      items={items}
      columns={[
        { key: "code", label: "编码" },
        { key: "title", label: "名称" },
        { key: "owner", label: "维护人" },
        { key: "status", label: "状态" },
        { key: "updatedAt", label: "更新时间" },
      ]}
      fields={[
        { key: "code", label: "编码" },
        { key: "title", label: "名称" },
        { key: "fileName", label: "文件名" },
        { key: "owner", label: "维护人" },
        { key: "description", label: "说明", type: "textarea", wide: true },
        { key: "status", label: "状态", type: "select", options: ["启用", "停用"] },
      ]}
      blank={() => ({
        id: crypto.randomUUID(),
        code: `ZJKG-MT-${String(state.teachingMaterials.length + 1).padStart(3, "0")}`,
        type,
        title: "",
        description: "",
        fileName: "",
        owner: "中建科工产业学院",
        status: "启用",
        updatedAt: new Date().toLocaleString("zh-CN", { hour12: false }),
      })}
    />
  );
}

export function EvaluationMethodPanel() {
  const { state } = useWorkspace();
  return (
    <CatalogPanel<EvaluationMethodRecord>
      entity="evaluationMethodCatalog"
      title="测评方式"
      items={state.evaluationMethodCatalog}
      columns={[
        { key: "code", label: "编码" },
        { key: "name", label: "名称" },
        { key: "form", label: "形式" },
        { key: "duration", label: "时长" },
        { key: "status", label: "状态" },
      ]}
      fields={[
        { key: "code", label: "编码" },
        { key: "name", label: "名称" },
        { key: "form", label: "形式" },
        { key: "duration", label: "时长" },
        { key: "use", label: "适用场景", wide: true },
        { key: "description", label: "说明", type: "textarea", wide: true },
        { key: "passScore", label: "合格线", type: "number" },
        { key: "status", label: "状态", type: "select", options: ["启用", "停用"] },
      ]}
      blank={() => ({
        id: crypto.randomUUID(),
        code: `ZJKG-EM-${String(state.evaluationMethodCatalog.length + 1).padStart(3, "0")}`,
        name: "",
        form: "",
        duration: "",
        use: "",
        description: "",
        passScore: 60,
        status: "启用",
      })}
    />
  );
}

export function CodeRulePanel() {
  const { state } = useWorkspace();
  return (
    <CatalogPanel<CodeRule>
      entity="codeRules"
      title="资源编码"
      items={state.codeRules}
      columns={[
        { key: "resourceType", label: "资源类型" },
        { key: "prefix", label: "前缀" },
        { key: "pattern", label: "规则" },
        { key: "nextNumber", label: "下一个序号" },
        { key: "status", label: "状态" },
      ]}
      fields={[
        { key: "resourceType", label: "资源类型" },
        { key: "prefix", label: "前缀" },
        { key: "pattern", label: "编码规则" },
        { key: "nextNumber", label: "下一个序号", type: "number" },
        { key: "status", label: "状态", type: "select", options: ["启用", "停用"] },
      ]}
      blank={() => ({
        id: crypto.randomUUID(),
        resourceType: "岗位",
        prefix: "ZJKG-NEW",
        pattern: "ZJKG-NEW-{0000}",
        nextNumber: 1,
        status: "启用",
      })}
    />
  );
}

export function TenantPanel({ heading = "租户信息" }: { heading?: string } = {}) {
  const { state } = useWorkspace();
  return (
    <CatalogPanel<School>
      entity="schools"
      title={heading}
      items={state.schools}
      columns={[
        { key: "name", label: "院校" },
        { key: "college", label: "院系" },
        { key: "plan", label: "套餐" },
        { key: "contact", label: "联系人" },
        { key: "status", label: "状态" },
      ]}
      fields={[
        { key: "name", label: "院校名称" },
        { key: "college", label: "院系" },
        { key: "plan", label: "套餐" },
        { key: "contact", label: "联系人" },
        { key: "contactPhone", label: "联系电话" },
        { key: "address", label: "地址", wide: true },
        { key: "validFrom", label: "生效日期", type: "date" },
        { key: "validUntil", label: "有效期至", type: "date" },
        { key: "status", label: "状态", type: "select", options: ["服务中", "试用", "合作洽谈", "方案确认", "已停用"] },
      ]}
      blank={() => ({
        id: `school-${crypto.randomUUID().slice(0, 8)}`,
        name: "",
        college: "",
        plan: "岗位培养专业版",
        contact: "",
        contactPhone: "",
        address: "",
        validFrom: "2026-01-01",
        validUntil: "2027-12-31",
        status: "服务中",
      })}
    />
  );
}

export function AuditLogPanel() {
  const { state } = useWorkspace();
  const events = state.auditEvents;
  return (
    <section className="ep-catalog-panel">
      <div className="ep-catalog-head">
        <PanelTitle title="操作日志" />
        <div className="ep-catalog-head-actions"><span>{events.length} 条</span></div>
      </div>
      <div className="ep-tablewrap ep-academy-table">
        <table>
          <thead><tr><th>时间</th><th>操作人</th><th>动作</th><th>对象</th><th>说明</th></tr></thead>
          <tbody>
            {events.slice(0, 100).map((event) => (
              <tr key={event.id}>
                <td>{event.at}</td>
                <td>{event.actor}</td>
                <td>{event.action}</td>
                <td>{event.target}</td>
                <td>{event.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {events.length === 0 && <div className="ep-empty">暂无操作记录。</div>}
      </div>
    </section>
  );
}

export function renderCatalogPage(platformId: string, pageId: string): ReactNode | null {
  if (platformId === "resource" && pageId === "ability") return <AbilityCatalogPanel />;
  if (platformId === "resource" && pageId === "knowledge") return <KnowledgeCatalogPanel />;
  if (platformId === "resource" && pageId === "doc") return <MaterialCatalogPanel type="文档" />;
  if (platformId === "resource" && pageId === "image") return <MaterialCatalogPanel type="图片" />;
  if (platformId === "resource" && pageId === "video") return <MaterialCatalogPanel type="视频" />;
  if (platformId === "ability" && pageId === "methods") return <EvaluationMethodPanel />;
  if (platformId === "system" && pageId === "codes") return <CodeRulePanel />;
  if (platformId === "system" && pageId === "tenant") return <TenantPanel />;
  if (platformId === "system" && pageId === "logoperation") return <AuditLogPanel />;
  return null;
}
