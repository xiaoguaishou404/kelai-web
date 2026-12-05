import {
  dimensions,
  type JobProfile,
  type Resource,
  type SceneProfile,
} from "@/lib/enterprise-workspace";
import type { KgGraphData, KgGraphLink, KgGraphNode, NodeTypeMeta } from "./types";

/** 岗位图谱：岗位 → 岗位能力 → 工作任务 / 岗位知识 */
const JOB_NODE_TYPES: NodeTypeMeta[] = [
  { key: "JOB", label: "岗位", color: "#12496f", val: 36, rank: 0, shape: "icosahedron" },
  { key: "JOB_ABILITY", label: "岗位能力", color: "#1f6b5e", val: 22, rank: 1, shape: "sphere" },
  { key: "JOB_TASK", label: "工作任务", color: "#b3611f", val: 14, rank: 2, shape: "octahedron" },
  { key: "JOB_KNOWLEDGE", label: "知识点", color: "#5b6b78", val: 14, rank: 2, shape: "octahedron" },
];

/** 场景图谱：场景 → 任务 → 考查能力点 */
export const SCENE_NODE_TYPES: NodeTypeMeta[] = [
  { key: "SCENE", label: "场景", color: "#12496f", val: 36, rank: 0, shape: "icosahedron" },
  { key: "SCENE_TASK", label: "任务", color: "#1f6b5e", val: 22, rank: 1, shape: "sphere" },
  { key: "SCENE_ABILITY", label: "能力点", color: "#b3611f", val: 14, rank: 2, shape: "octahedron" },
];

/** 资源图谱：岗位、场景、课程与评价标准之间的关系网络 */
export const RESOURCE_NODE_TYPES: NodeTypeMeta[] = [
  { key: "RESOURCE_JOB", label: "岗位", color: "#12496f", val: 32, rank: 0, shape: "icosahedron" },
  { key: "RESOURCE_SCENE", label: "场景", color: "#1f6b5e", val: 24, rank: 1, shape: "sphere" },
  { key: "RESOURCE_COURSE", label: "课程", color: "#b3611f", val: 18, rank: 2, shape: "octahedron" },
  { key: "RESOURCE_EVAL", label: "评价", color: "#5b6b78", val: 16, rank: 2, shape: "octahedron" },
];

const dimensionName = (index: number) => dimensions[index] ?? `能力 ${index + 1}`;

/** 从任务 id 中识别所属场景，用于把工作任务挂回真实场景 */
function resolveTaskSceneId(job: JobProfile, taskId: string, scenes: SceneProfile[]) {
  return scenes.find((scene) => scene.jobId === job.id && taskId.startsWith(`${job.id}-${scene.id}-task-`))?.id;
}

/**
 * 岗位知识图谱：岗位 → 岗位能力 → 工作任务。
 * 任务按 abilityPointIds 挂到对应能力点下，形成“能力要求—工作任务”的双向可读关系。
 */
export function buildJobKnowledgeGraph(job: JobProfile, scenes: SceneProfile[] = []): KgGraphData {
  const rootId = `job:${job.id}`;
  const abilities = job.abilityPoints?.length
    ? job.abilityPoints
    : dimensions.map((name, index) => ({
        id: `${job.id}-ability-${index + 1}`,
        name,
        domain: name,
        dimension: index,
        level: job.requiredDimensions.includes(index) ? "L4" : "L3",
        weight: 0,
      }));
  const tasks = job.tasks ?? [];
  const useTasks = tasks.length > 0;
  const abilityIdSet = new Set(abilities.map((point) => point.id));

  const nodes: KgGraphNode[] = [
    {
      id: rootId,
      name: job.name,
      nodeType: "JOB",
      payload: { jobId: job.id, description: job.description },
    },
    ...abilities.map((point) => ({
      id: `ability:${point.id}`,
      name: point.name,
      nodeType: "JOB_ABILITY",
      payload: {
        abilityId: point.id,
        domain: point.domain,
        level: point.level,
        weight: point.weight,
      },
    })),
  ];
  const links: KgGraphLink[] = abilities.map((point) => ({
    source: rootId,
    target: `ability:${point.id}`,
    value: "能力要求",
  }));

  if (useTasks) {
    const sceneById = new Map(scenes.map((scene) => [scene.id, scene]));
    tasks.forEach((task) => {
      const taskNodeId = `task:${task.id}`;
      const sceneId = resolveTaskSceneId(job, task.id, scenes);
      const scene = sceneId ? sceneById.get(sceneId) : undefined;
      nodes.push({
        id: taskNodeId,
        name: task.name,
        nodeType: "JOB_TASK",
        payload: {
          taskId: task.id,
          sceneId,
          sceneName: scene?.name,
          description: task.description,
        },
      });

      const abilityIds = task.abilityPointIds.filter((id) => abilityIdSet.has(id));
      if (!abilityIds.length) {
        links.push({ source: rootId, target: taskNodeId, value: "所属任务" });
        return;
      }
      abilityIds.forEach((abilityId) => {
        links.push({ source: `ability:${abilityId}`, target: taskNodeId, value: "支撑任务" });
      });
    });
  } else {
    (job.skills ?? []).forEach((skill, index) => {
      const knowledgeId = `knowledge:${job.id}:${index + 1}`;
      nodes.push({
        id: knowledgeId,
        name: skill,
        nodeType: "JOB_KNOWLEDGE",
        payload: { jobId: job.id },
      });
      links.push({ source: rootId, target: knowledgeId, value: "岗位知识" });
    });
  }

  return { nodes, links };
}

/** 岗位图谱实际使用的节点类型（无任务时回退为知识点） */
export function jobKnowledgeTypes(job: JobProfile): NodeTypeMeta[] {
  return job.tasks?.length
    ? JOB_NODE_TYPES.filter((type) => type.key !== "JOB_KNOWLEDGE")
    : JOB_NODE_TYPES.filter((type) => type.key !== "JOB_TASK");
}

/**
 * 场景知识图谱：场景 → 任务 → 能力点。
 * 任务与能力点通过 abilityPointIds 关联，能力名称取自所属岗位的能力模型。
 */
export function buildSceneKnowledgeGraph(scene: SceneProfile, job?: JobProfile): KgGraphData {
  const rootId = `scene:${scene.id}`;
  const abilityById = new Map((job?.abilityPoints ?? []).map((point) => [point.id, point]));

  const taskList = scene.taskDetails?.length
    ? scene.taskDetails.map((task, index) => ({
        id: task.id,
        name: task.title,
        abilityPointIds: task.abilityPointIds,
        payload: {
          taskId: task.id,
          sceneId: scene.id,
          index,
          minutes: task.minutes,
          weight: task.weight,
          type: task.type,
          deliverable: task.deliverable,
        },
      }))
    : scene.tasks.map((title, index) => ({
        id: `${scene.id}-task-${index + 1}`,
        name: title,
        abilityPointIds: [] as string[],
        payload: { sceneId: scene.id, index },
      }));

  const abilityIds = Array.from(
    new Set([
      ...(scene.abilityPointIds ?? []),
      ...taskList.flatMap((task) => task.abilityPointIds),
    ]),
  );
  const abilityIdSet = new Set(abilityIds);

  const nodes: KgGraphNode[] = [
    {
      id: rootId,
      name: scene.name,
      nodeType: "SCENE",
      payload: {
        sceneId: scene.id,
        jobId: scene.jobId,
        description: scene.description,
        difficulty: scene.difficulty,
      },
    },
    ...taskList.map((task) => ({
      id: `task:${task.id}`,
      name: task.name,
      nodeType: "SCENE_TASK",
      payload: task.payload,
    })),
    ...abilityIds.map((abilityId) => {
      const point = abilityById.get(abilityId);
      const dimension = Number(abilityId.split("-").pop());
      const fallbackIndex = Number.isFinite(dimension) ? dimension - 1 : -1;
      return {
        id: `ability:${abilityId}`,
        name: point?.name ?? (fallbackIndex >= 0 ? dimensionName(fallbackIndex) : "未命名能力"),
        nodeType: "SCENE_ABILITY",
        payload: {
          abilityId,
          level: point?.level,
          weight: scene.abilityWeights?.[point?.dimension ?? fallbackIndex],
        },
      };
    }),
  ];

  const links: KgGraphLink[] = taskList.map((task) => ({
    source: rootId,
    target: `task:${task.id}`,
    value: "包含任务",
  }));

  taskList.forEach((task) => {
    task.abilityPointIds
      .filter((abilityId) => abilityIdSet.has(abilityId))
      .forEach((abilityId) => {
        links.push({ source: `task:${task.id}`, target: `ability:${abilityId}`, value: "考查能力" });
      });
  });

  return { nodes, links };
}

const resourceTypeMeta: Record<
  Resource["type"],
  { nodeType: string; rank: number } | undefined
> = {
  岗位: { nodeType: "RESOURCE_JOB", rank: 0 },
  场景: { nodeType: "RESOURCE_SCENE", rank: 1 },
  课程: { nodeType: "RESOURCE_COURSE", rank: 2 },
  测评: { nodeType: "RESOURCE_EVAL", rank: 2 },
  评价标准: { nodeType: "RESOURCE_EVAL", rank: 2 },
  教材: undefined,
};

/** 资源图谱：岗位、场景、课程与评价标准之间的关系网络 */
export function buildResourceKnowledgeGraph(resources: Resource[]): KgGraphData {
  const nodeIds = new Set<string>();
  const nodes: KgGraphNode[] = [];

  resources.forEach((resource) => {
    const meta = resourceTypeMeta[resource.type];
    if (!meta) return;
    nodeIds.add(resource.id);
    nodes.push({
      id: resource.id,
      name: resource.name,
      nodeType: meta.nodeType,
      payload: {
        resourceId: resource.id,
        resourceType: resource.type,
        status: resource.status,
        description: resource.description,
      },
    });
  });

  const seen = new Set<string>();
  const links: KgGraphLink[] = [];
  const resourceById = new Map(resources.map((item) => [item.id, item]));
  resources.forEach((resource) => {
    const sourceRank = resourceTypeMeta[resource.type]?.rank;
    if (sourceRank === undefined) return;
    resource.relatedIds.forEach((relatedId) => {
      if (!nodeIds.has(relatedId)) return;
      const relatedRank = resourceTypeMeta[resourceById.get(relatedId)?.type ?? "教材"]?.rank;
      const forward = relatedRank === undefined || sourceRank <= relatedRank;
      const source = forward ? resource.id : relatedId;
      const target = forward ? relatedId : resource.id;
      const key = `${source}__${target}`;
      if (seen.has(key)) return;
      seen.add(key);
      links.push({ source, target });
    });
  });

  return { nodes, links };
}

export function resourceHref(type: Resource["type"], id: string) {
  switch (type) {
    case "岗位":
      return `/platform/job/${id}`;
    case "场景":
      return `/platform/scene/${id}`;
    case "课程":
      return `/platform/course/${id}`;
    case "测评":
      return `/platform/assessment/${id}`;
    case "评价标准":
      return `/platform/standard/${id}`;
    default:
      return `/platform/resource/${id}`;
  }
}
