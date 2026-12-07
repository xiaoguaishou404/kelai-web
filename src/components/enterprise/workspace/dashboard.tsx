import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/router/link";

export function WorkspaceHead({
  eyebrow,
  title,
  meta,
  actions,
}: {
  eyebrow: string;
  title: string;
  meta: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="ep-workspace-head">
      <div className="ep-workspace-head-copy">
        <span className="ep-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{meta}</p>
      </div>
      {actions && <div className="ep-workspace-head-actions">{actions}</div>}
    </header>
  );
}

export function StatTile({
  label,
  value,
  hint,
  tone = "",
  href,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "" | "warn" | "ok" | "accent";
  href?: string;
}) {
  const inner = (
    <>
      <span className="ep-stat-label">{label}</span>
      <strong className={"ep-stat-value" + (tone ? ` is-${tone}` : "")}>{value}</strong>
      {hint && <span className="ep-stat-hint">{hint}</span>}
      {href && <ArrowUpRight className="ep-stat-arrow" size={15} />}
    </>
  );
  return href
    ? <Link className="ep-stat" href={href}>{inner}</Link>
    : <div className="ep-stat">{inner}</div>;
}

export function DashPanel({
  title,
  meta,
  action,
  children,
  className = "",
  flush = false,
}: {
  title: string;
  meta?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  flush?: boolean;
}) {
  return (
    <section className={"ep-panel " + className}>
      <header className="ep-panel-head">
        <div>
          <h2>{title}</h2>
          {meta && <span>{meta}</span>}
        </div>
        {action}
      </header>
      <div className={"ep-panel-body" + (flush ? " is-flush" : "")}>{children}</div>
    </section>
  );
}
