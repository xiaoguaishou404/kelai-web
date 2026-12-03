import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { useConsoleAccess } from "@/components/enterprise/console-access";
import { statusTone } from "@/lib/affairs";

export type Notify = (message: string) => void;

const weekdays = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

export const dayLabel = (day: number) => weekdays[day - 1] ?? `第 ${day} 天`;

export function StatusTag({ status }: { status: string }) {
  return <span className={`ep-tag is-${statusTone(status)}`}>{status}</span>;
}

export function StatRow({ items }: { items: { label: string; value: ReactNode; hint?: string }[] }) {
  return (
    <div className="affairs-stats">
      {items.map((item) => (
        <div className="affairs-stat" key={item.label}>
          <small>{item.label}</small>
          <strong>{item.value}</strong>
          {item.hint && <span>{item.hint}</span>}
        </div>
      ))}
    </div>
  );
}

export function PanelHead({
  title,
  meta,
  actions,
}: {
  title: string;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  const { pageTitle } = useConsoleAccess();
  const showTitle = title !== pageTitle;
  if (!showTitle && !meta && !actions) return null;
  return (
    <header className="affairs-panel-head">
      <div>
        {showTitle && <h3>{title}</h3>}
        {meta && <p>{meta}</p>}
      </div>
      {actions && <div className="affairs-panel-actions">{actions}</div>}
    </header>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="ep-search affairs-search">
      <Search size={15} />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}

export function Field({
  label,
  wide = false,
  children,
}: {
  label: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <label className={"ep-form" + (wide ? " wide" : "")}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function EmptyLine({ children }: { children: ReactNode }) {
  return <div className="ep-empty">{children}</div>;
}

export function Segmented({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { value: string; label: string; count?: number }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="affairs-segmented" role="tablist">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          className={value === option.value ? "is-active" : ""}
          onClick={() => onChange(option.value)}
        >
          {option.label}
          {typeof option.count === "number" && <span>{option.count}</span>}
        </button>
      ))}
    </div>
  );
}
