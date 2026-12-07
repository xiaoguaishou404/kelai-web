import { ArrowRight, Check, Clock3 } from "lucide-react";
import { Link } from "@/components/router/link";

type Tone = "done" | "review" | "active" | "pending";

export type LearningPathRailNode = {
  node: { id: string; phase: string; required?: boolean };
  scene: { id: string; name: string };
  progress: {
    status: string;
    taskCount: number;
    completedCount: number;
  };
};

const STATUS_TEXT: Record<Tone, string> = {
  done: "已完成",
  review: "待评价",
  active: "学习中",
  pending: "未开始",
};

function toneOf(status: string): Tone {
  if (status === "已完成") return "done";
  if (status === "待评价") return "review";
  if (status === "学习中") return "active";
  return "pending";
}

export function LearningPathRail({
  nodes,
  variant = "full",
  title,
  id,
  className = "",
}: {
  nodes: LearningPathRailNode[];
  variant?: "full" | "compact";
  title?: string;
  id?: string;
  className?: string;
}) {
  if (!nodes.length) return null;
  const completed = nodes.filter((item) => toneOf(item.progress.status) === "done").length;
  const total = nodes.length;
  const percent = Math.round((completed / total) * 100);
  const taskTotal = nodes.reduce((sum, item) => sum + item.progress.taskCount, 0);
  const lastReached = nodes.reduce(
    (last, item, index) => (toneOf(item.progress.status) === "pending" ? last : index),
    -1,
  );
  const currentIndex = nodes.findIndex((item) => ["active", "review"].includes(toneOf(item.progress.status)));

  const track = (
    <div className="ep-lp-track">
      {nodes.map((item, index) => {
        const tone = toneOf(item.progress.status);
        const isCurrent = index === currentIndex;
        const stepClass = [
          "ep-lp-step",
          `is-${tone}`,
          index <= lastReached ? "is-reached" : "",
          isCurrent ? "is-current" : "",
        ].filter(Boolean).join(" ");
        const content = (
          <>
            <span className="ep-lp-phase">{item.node.phase}</span>
            <span className="ep-lp-node">
              <i>
                {tone === "done"
                  ? <Check size={16} />
                  : tone === "review"
                    ? <Clock3 size={14} />
                    : String(index + 1).padStart(2, "0")}
              </i>
            </span>
            <span className="ep-lp-card">
              <b>{item.scene.name}</b>
              <small>{item.progress.completedCount}/{item.progress.taskCount} 任务</small>
              <span className="ep-lp-status">
                <em>{STATUS_TEXT[tone]}</em>
                {tone !== "done" && <ArrowRight size={13} />}
              </span>
            </span>
          </>
        );
        if (variant === "compact") {
          return (
            <span
              className={stepClass}
              key={item.node.id}
              aria-current={isCurrent ? "step" : undefined}
              title={`${item.scene.name} · ${STATUS_TEXT[tone]}`}
            >
              {content}
            </span>
          );
        }
        return (
          <Link
            className={stepClass}
            href={`/platform/scene/${item.scene.id}`}
            key={item.node.id}
            aria-current={isCurrent ? "step" : undefined}
          >
            {content}
          </Link>
        );
      })}
    </div>
  );

  if (variant === "compact") {
    return <div className={`ep-lp ep-lp-compact ${className}`}>{track}</div>;
  }

  return (
    <div className={`ep-lp ep-lp-full ${className}`} id={id}>
      {title !== undefined && (
        <div className="ep-lp-head">
          <div className="ep-lp-heading">
            <span className="ep-lp-kicker">LEARNING PATH</span>
            <h3>{title || "场景学习路径"}</h3>
          </div>
          <div className="ep-lp-summary">
            <span className="ep-lp-percent">{percent}<small>%</small></span>
            <span className="ep-lp-bar"><i style={{ width: `${percent}%` }} /></span>
            <small>{completed}/{total} 场景 · {taskTotal} 项任务</small>
          </div>
        </div>
      )}
      {track}
    </div>
  );
}

export function PathStructureDots({
  nodes,
}: {
  nodes: { id: string; phase: string; required: boolean }[];
}) {
  return (
    <span className="ep-lp-dots" role="img" aria-label={`${nodes.length} 个场景节点`}>
      {nodes.map((node) => (
        <i className={node.required ? "is-required" : ""} title={node.phase} key={node.id} />
      ))}
    </span>
  );
}
