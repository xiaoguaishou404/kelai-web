import { Link } from "@/components/router/link";
import { HeroScene, type HeroSceneVariant } from "@/components/enterprise/hero-scenes";
import type { ReactNode } from "react";
import {
  Activity,
  ArrowDown,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  GraduationCap,
  Layers,
  Network,
  ShieldCheck,
} from "lucide-react";

export type ChannelHeroVariant = "courses" | "assessment" | "projects" | "employment";

export type ChannelHeroMetric = {
  label: string;
  value: string | number;
};

export type ChannelHeroAction = {
  label: string;
  href?: string;
  onClick?: () => void;
  secondary?: boolean;
};

type ChannelHeroProps = {
  variant: ChannelHeroVariant;
  kicker: string;
  title: string;
  highlight?: string;
  description: string;
  metrics: ChannelHeroMetric[];
  actions?: ChannelHeroAction[];
};

const metricIcons: Record<ChannelHeroVariant, ReactNode[]> = {
  courses: [
    <BookOpen key="courses" size={15} strokeWidth={1.7} />,
    <Layers key="chapters" size={15} strokeWidth={1.7} />,
    <Activity key="scenes" size={15} strokeWidth={1.7} />,
    <GraduationCap key="paths" size={15} strokeWidth={1.7} />,
  ],
  assessment: [
    <ShieldCheck key="assessments" size={15} strokeWidth={1.7} />,
    <Layers key="standards" size={15} strokeWidth={1.7} />,
    <Activity key="questions" size={15} strokeWidth={1.7} />,
    <GraduationCap key="pass" size={15} strokeWidth={1.7} />,
  ],
  projects: [
    <Layers key="projects" size={15} strokeWidth={1.7} />,
    <Building2 key="companies" size={15} strokeWidth={1.7} />,
    <Network key="directions" size={15} strokeWidth={1.7} />,
    <BriefcaseBusiness key="deliverables" size={15} strokeWidth={1.7} />,
  ],
  employment: [
    <BriefcaseBusiness key="postings" size={15} strokeWidth={1.7} />,
    <Building2 key="companies" size={15} strokeWidth={1.7} />,
    <Network key="directions" size={15} strokeWidth={1.7} />,
    <Activity key="dimensions" size={15} strokeWidth={1.7} />,
  ],
};

export function ChannelHero({
  variant,
  kicker,
  title,
  highlight,
  description,
  metrics,
  actions,
}: ChannelHeroProps) {
  const titleId = `channel-hero-${variant}-title`;
  const titleOnly = !highlight?.trim();

  return (
    <section className={`ep-channel-hero ep-full-bleed is-${variant}${titleOnly ? " is-title-only" : ""}`} aria-labelledby={titleId}>
      <div className="ep-channel-hero-grid" aria-hidden="true" />
      <div className="ep-channel-hero-inner">
        <div className="ep-channel-hero-copy">
          <span className="ep-channel-hero-kicker">
            <i aria-hidden="true" />
            {kicker}
          </span>
          <h1 id={titleId}>
            {title}
            {!titleOnly && <span>{highlight}</span>}
          </h1>
          <p>{description}</p>
          {!!actions?.length && <div className="ep-channel-hero-actions">
            {actions.map((action) => {
              const content = (
                <>
                  {action.label}
                  {action.secondary && !action.href ? (
                    <ArrowDown size={15} aria-hidden="true" />
                  ) : (
                    <ArrowUpRight size={16} aria-hidden="true" />
                  )}
                </>
              );
              return action.href ? (
                <Link
                  className={action.secondary ? "ep-channel-hero-secondary" : "ep-channel-hero-primary"}
                  href={action.href}
                  key={action.label}
                >
                  {content}
                </Link>
              ) : (
                <button
                  className={action.secondary ? "ep-channel-hero-secondary" : "ep-channel-hero-primary"}
                  key={action.label}
                  type="button"
                  onClick={action.onClick}
                >
                  {content}
                </button>
              );
            })}
          </div>}
          <ul className="ep-channel-hero-metrics" aria-label="频道概览">
            {metrics.map((metric, index) => (
              <li key={metric.label}>
                <span className="ep-channel-metric-icon">
                  {metricIcons[variant][index] ?? <Network size={15} strokeWidth={1.7} />}
                </span>
                <span className="ep-channel-metric-copy">
                  <small>{metric.label}</small>
                  <strong>{metric.value}</strong>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className={`ep-channel-hero-stage is-${variant}`} aria-hidden="true">
          <HeroScene variant={heroSceneByVariant[variant]} />
        </div>
      </div>
    </section>
  );
}

const heroSceneByVariant: Record<ChannelHeroVariant, HeroSceneVariant> = {
  courses: "factory-line",
  assessment: "inspection",
  projects: "modular-hoist",
  employment: "urban-renewal",
};
