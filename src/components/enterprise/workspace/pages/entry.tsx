import { type ReactNode } from "react";
import { ArrowUpRight, BookOpen, Building2, GraduationCap, ShieldCheck } from "lucide-react";
import { type Role } from "@/lib/enterprise-workspace";
import { useWorkspacePage } from "@/components/enterprise/workspace/page-runtime";
import { Btn, Card, Tag } from "@/components/enterprise/workspace/ui";

export function TeacherGuide({ onClose }: { onClose: () => void }) {
  return (
    <div className="ep-modal-backdrop" role="dialog" aria-modal="true" aria-label="教师产业导览">
      <Card>
        <Tag>教师首次导览</Tag>
        <h1>以岗位标准组织场景教学</h1>
        <h2>岗位 → 学习路径 → 场景 → 任务考核 → 画像</h2>
        <p>学生在真实业务问题中完成任务，教师依据证据、推理和交付维度完成验收。</p>
        <Btn onClick={onClose}>进入教学服务台</Btn>
      </Card>
    </div>
  );
}

export function LoginView() {
  const { switchRole } = useWorkspacePage();
  const roles: { role: Role; name: string; desc: string; icon: ReactNode }[] = [
    { role: "student", name: "学生", desc: "学习、实训与求职", icon: <GraduationCap /> },
    { role: "teacher", name: "院校教职工", desc: "教学、评价与成效", icon: <BookOpen /> },
    { role: "schoolAdmin", name: "院校管理", desc: "资源、教务与合作", icon: <ShieldCheck /> },
    { role: "manage", name: "中建科工管理", desc: "资源、合作与人才", icon: <Building2 /> },
  ];
  return (
    <div className="ep-login">
      <div>
        <Tag>场景化产教融合平台</Tag>
        <h1>让真实工程现场<br />成为人才成长的起点</h1>
        <p>从岗位标准、场景实战，到能力评价与产业交付。</p>
        <div className="ep-login-art" aria-hidden="true">
          <svg viewBox="0 0 440 190" fill="none" xmlns="http://www.w3.org/2000/svg">
            <g stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
              <path d="M28 164h384" opacity=".45" />
              <path d="M72 164V82h96v82" />
              <path d="M72 82l48-26 48 26" />
              <path d="M72 123h96" opacity=".6" />
              <path d="M72 82l96 82M168 82l-96 82" opacity=".32" />
              <path d="M248 164V48h104v116" />
              <path d="M248 48h104" />
              <path d="M248 87h104M248 126h104" opacity=".6" />
              <path d="M248 87l104 39M352 87l-104 39" opacity=".32" />
              <path d="M196 164v-36h24v36" opacity=".45" />
            </g>
            <g stroke="#c2601f" strokeWidth="1.3">
              <path d="M248 34h104" />
              <path d="M248 28v12M352 28v12" />
              <path d="M386 48v116" strokeDasharray="6 6" opacity=".5" />
            </g>
            <circle cx="352" cy="48" r="3.4" fill="#c2601f" />
          </svg>
        </div>
      </div>
      <Card>
        <h2>登录场景化产教融合平台</h2>
        {roles.map((item) => (
          <button
            key={item.role}
            className="ep-role"
            onClick={() => switchRole(item.role, item.role === "student" ? "learning" : item.role === "teacher" ? "teacher" : item.role === "schoolAdmin" ? "admin/system/tenant" : "manage")}
          >
            <span className="ep-icon">{item.icon}</span>
            <span className="ep-grow"><b>{item.name}</b><small>{item.desc}</small></span>
            <ArrowUpRight />
          </button>
        ))}
      </Card>
    </div>
  );
}
