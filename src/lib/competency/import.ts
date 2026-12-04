import {
  dimensions,
  type CourseProfile,
  type JobProfile,
  type SceneProfile,
} from "@/lib/enterprise-workspace";
import { today } from "./store";
import type {
  CompetencyDomain,
  CompetencyModel,
  CompetencyPoint,
  CompetencyUnit,
  SkillPoint,
  WorkProcess,
  WorkTask,
} from "./types";

const uid = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;

interface ImportInput {
  job: JobProfile;
  scene: SceneProfile;
  course: CourseProfile;
}

/**
 * 从现有岗位、场景任务、课程导入一份能力图谱草稿。
 * 导入只生成骨架：能力点来自岗位能力模型，任务/流程/技能点来自场景任务；
 * 知识点与评价细节需要在“图谱建设”里由专业负责人补齐。
 */
export function buildImportedModel({ job, scene, course }: ImportInput): CompetencyModel {
  const chapters = course.chapters.length;

  const sourcePoints = job.abilityPoints?.length
    ? job.abilityPoints
    : dimensions.map((name, index) => ({
        id: `${job.id}-ability-${index + 1}`,
        name,
        domain: name,
        dimension: index,
        level: job.requiredDimensions.includes(index) ? "L4" : "L3",
        weight: 0,
      }));

  const domainNames: string[] = [];
  sourcePoints.forEach((point) => {
    const name = point.domain || dimensions[point.dimension] || "综合能力";
    if (!domainNames.includes(name)) domainNames.push(name);
  });

  const domainByName = new Map<string, CompetencyDomain>();
  const domains: CompetencyDomain[] = domainNames.map((name) => {
    const point = sourcePoints.find((item) => (item.domain || dimensions[item.dimension]) === name);
    const domain: CompetencyDomain = {
      id: uid("cd"),
      name,
      dimension: point?.dimension ?? 0,
      description: `围绕${name}形成的岗位能力领域，来源于岗位能力模型。`,
    };
    domainByName.set(name, domain);
    return domain;
  });

  const units: CompetencyUnit[] = domains.map((domain) => ({
    id: uid("cu"),
    domainId: domain.id,
    name: `${domain.name}核心能力`,
    description: "由导入的能力点归并而来，可在图谱建设中继续细分。",
  }));

  const unitByDomain = new Map(domains.map((domain, index) => [domain.id, units[index]]));
  const points: CompetencyPoint[] = sourcePoints.map((point) => {
    const domain = domainByName.get(point.domain || dimensions[point.dimension] || "综合能力");
    const unit = domain ? unitByDomain.get(domain.id) : units[0];
    return {
      id: uid("cp"),
      unitId: unit?.id ?? units[0]?.id ?? "",
      name: point.name,
      description: `围绕${point.name}形成的可观察能力点，需在真实任务中训练和评价。`,
      level: (point.level as CompetencyPoint["level"]) || "L3",
      weight: point.weight ?? 0,
      assessmentStandard: `能在真实任务中完成“${point.name}”相关判断，并说明依据。`,
    };
  });

  const project = {
    id: uid("proj"),
    name: scene.name,
    sceneId: scene.id,
    description: scene.description,
  };

  const taskSource = scene.taskDetails?.length
    ? scene.taskDetails.map((task, index) => ({
        id: task.id,
        title: task.title,
        description: task.description,
        goal: task.goal,
        chapterIndex: Math.min(index, Math.max(0, chapters - 1)),
        abilityPointIds: task.abilityPointIds,
        assessmentMethod: task.assessmentMethods?.find((item) => item.required)?.type,
      }))
    : scene.tasks.map((title, index) => ({
        id: `${scene.id}-task-${index + 1}`,
        title,
        description: scene.description,
        goal: title,
        chapterIndex: Math.min(index, Math.max(0, chapters - 1)),
        abilityPointIds: scene.abilityPointIds ?? [],
        assessmentMethod: "任务成果评审",
      }));

  const sourceIds = new Map(sourcePoints.map((point, index) => [point.id, points[index]?.id]));
  const tasks: WorkTask[] = [];
  const processes: WorkProcess[] = [];
  const skills: SkillPoint[] = [];

  (taskSource.length ? taskSource : [{
    id: `${scene.id}-task-1`,
    title: `完成${scene.name}`,
    description: scene.description,
    goal: scene.name,
    chapterIndex: 0,
    abilityPointIds: scene.abilityPointIds ?? [],
    assessmentMethod: "任务成果评审",
  }]).forEach((task) => {
    const workTask: WorkTask = {
      id: uid("wt"),
      projectId: project.id,
      sceneId: scene.id,
      sceneTaskId: task.id,
      name: task.title,
      description: task.description,
      courseChapterIndex: task.chapterIndex,
    };
    tasks.push(workTask);

    const process: WorkProcess = {
      id: uid("wp"),
      taskId: workTask.id,
      order: 1,
      name: "执行任务",
      description: task.goal || "按任务要求完成操作与交付。",
    };
    processes.push(process);

    const abilityPointIds = Array.from(new Set(
      task.abilityPointIds
        .map((id) => sourceIds.get(id))
        .filter((id): id is string => Boolean(id)),
    ));
    skills.push({
      id: uid("sp"),
      processId: process.id,
      name: task.title,
      description: task.goal || task.description,
      courseChapterIndex: task.chapterIndex,
      assessmentMethod: task.assessmentMethod || "任务成果评审",
      abilityPointIds,
    });
  });

  return {
    id: uid("cm"),
    name: `${job.name} · ${course.name}能力图谱`,
    jobId: job.id,
    jobName: job.name,
    courseId: course.id,
    courseName: course.name,
    version: "V0.1",
    status: "草稿",
    updatedAt: today(),
    source: "从岗位、场景与课程导入，待补充跟岗挖掘记录",
    domains,
    units,
    points,
    projects: [project],
    tasks,
    processes,
    skills,
    knowledgeLinks: [],
  };
}
