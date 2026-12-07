import { Image } from "@/components/router/image";
import { asset } from "@/lib/asset";

const jobIds = new Set([
  "service",
  "security",
  "presales",
  "observability",
  "deployment",
  "operations",
  "nfr",
  "incident",
  "delivery",
  "solution",
]);

const sceneIds = new Set([
  "bank",
  "energy",
  "hospital",
  "factory",
  "payment-peak",
  "cloud-migration",
  "ranch-encryption",
  "branch-cutover",
  "poc-value",
  "dc-change",
  "tap-quality",
  "trace-degradation",
  "incident-handoff",
  "customer-scope",
  "delivery-defense",
  "asset-baseline",
  "dns-investigation",
  "security-defense",
  "baseline-analysis",
  "joint-troubleshooting",
  "observability-defense",
]);

const jobCoverByCategory = new Map([
  ["数字设计", "service"],
  ["智能建造", "security"],
  ["模块化建筑", "presales"],
  ["城市更新", "observability"],
  ["装配式建筑", "deployment"],
  ["钢结构施工", "operations"],
  ["数字建造", "nfr"],
  ["工程管理", "delivery"],
]);

const jobCoverByIndustry = new Map([
  ["超高层", "operations"],
  ["智慧工地", "security"],
  ["模块化", "presales"],
  ["城市更新", "observability"],
  ["智能工厂", "deployment"],
  ["建筑数字化", "nfr"],
  ["既有建筑", "incident"],
  ["基础设施", "delivery"],
]);

export function ResourceCover({
  id,
  kind,
  category = "",
  industry = "",
}: {
  id: string;
  kind: "job" | "scene";
  category?: string;
  industry?: string;
}) {
  if (kind === "job") {
    const fallbackId = jobCoverByCategory.get(category) ?? jobCoverByIndustry.get(industry) ?? "service";
    const coverId = jobIds.has(id) ? id : fallbackId;
    return (
      <div className="ep-resource-cover">
        <Image
          src={asset(`resources/covers/zjkg/job-${coverId}.jpg`)}
          alt=""
          fill
          sizes="(max-width: 760px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
      </div>
    );
  }

  const src = sceneIds.has(id)
    ? `resources/covers/zjkg/scene-${id}.jpg`
    : "resources/covers/zjkg/default.jpg";
  return (
    <div className="ep-resource-cover">
      <Image src={asset(src)} alt="" fill sizes="(max-width: 760px) 100vw, (max-width: 1024px) 50vw, 33vw" />
    </div>
  );
}
