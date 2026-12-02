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

export function ResourceCover({ id, kind }: { id: string; kind: "job" | "scene" }) {
  const known = kind === "job" ? jobIds.has(id) : sceneIds.has(id);
  const src = known ? `resources/covers/zjkg/${kind}-${id}.jpg` : "resources/covers/zjkg/default.jpg";

  return (
    <div className="ep-resource-cover">
      <Image src={asset(src)} alt="" fill sizes="(max-width: 760px) 100vw, (max-width: 1024px) 50vw, 33vw" />
    </div>
  );
}
