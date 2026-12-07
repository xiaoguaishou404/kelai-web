import { createContext, useContext, useEffect, useReducer, useState, type ReactNode } from "react";
import {
  WORKSPACE_STORAGE_KEY,
  LEGACY_WORKSPACE_STORAGE_KEY,
  seedWorkspace,
  WORKSPACE_SCHEMA_VERSION,
  type Application,
  type ApplicationStatus,
  type CatalogEntityMap,
  type EnterpriseWorkspaceState,
  type JobLearningPath,
  type JobPosting,
  type MajorGroup,
  type OfflineSession,
  type ProjectPosting,
  type Resource,
  type Resume,
  type Review,
  type Role,
  type TaskAssessmentResult,
  type TaskReview,
  type TaskSubmission,
  type Work,
} from "@/lib/enterprise-workspace";
import {
  type ApprovalIdentity,
  type CertificateEnrollment,
  type PlatformAdminState,
  type PlatformRecord,
} from "@/lib/platform-admin";
import type { AffairsState } from "@/lib/affairs/types";
import { normalizeAffairs } from "@/lib/affairs";
import { reducer } from "./reducer";
import { migrateV2, migrateV3 } from "./migrations";
import { stripTrainingData, type LegacyWorkspaceData } from "./legacy-state";

export { buildApplication, buildWork, canApplyProject, applicationJobScore, jobStatusOptions, projectStatusOptions } from "./factories";

interface StoreValue {
  state: EnterpriseWorkspaceState;
  hydrated: boolean;
  setRole: (role: Role) => void;
  markGuideSeen: () => void;
  saveResume: (resume: Resume) => void;
  toggleFavorite: (jobId: string) => void;
  submitWork: (work: Work) => void;
  reviewWork: (workId: string, review: Review) => void;
  saveTask: (submission: TaskSubmission) => void;
  submitTask: (submission: TaskSubmission) => void;
  reviewTask: (submissionId: string, review: TaskReview) => void;
  recordAssessment: (sceneId: string, taskId: string, result: TaskAssessmentResult, studentId?: string) => void;
  checkInSession: (sessionId: string) => void;
  updateOfflineSession: (id: string, status: "待开始" | "进行中" | "已结束") => void;
  markAttendance: (sessionId: string, studentId: string, status: "已签到" | "迟到" | "缺席") => void;
  createOfflineSession: (session: OfflineSession) => void;
  submitExam: (
    score: number,
    answers: number[],
    jobId: string,
    assessmentId: string,
    assessmentName: string,
    assessmentKind: "题库" | "试卷",
    passScore: number,
  ) => void;
  issueCertificate: () => void;
  issueCertificateFor: (studentId: string, jobId: string, definitionId: string, number: string) => void;
  createResource: (resource: Resource) => void;
  updateResource: (id: string, patch: Partial<Resource>, actor: string) => void;
  resourceAction: (
    id: string,
    action: "submit" | "publish" | "reject" | "offline" | "revise" | "confirm-rights" | "reject-rights" | "revoke-rights",
    note?: string,
  ) => void;
  updateMajorGroup: (id: string, patch: Pick<MajorGroup, "majors" | "jobIds">) => void;
  saveMajorGroup: (group: MajorGroup) => void;
  saveStandard: (weights: number[]) => void;
  publishProject: (project: ProjectPosting) => void;
  toggleProject: (id: string) => void;
  publishJob: (posting: JobPosting) => void;
  toggleJob: (id: string) => void;
  apply: (application: Application) => void;
  processApplication: (id: string, status: ApplicationStatus, feedback?: string) => void;
  submitDelivery: (id: string, text: string) => void;
  completeChapter: (courseId: string, chapterIndex: number) => void;
  saveLearningPath: (path: JobLearningPath) => void;
  replacePlatformAdmin: (state: PlatformAdminState) => void;
  replaceAffairs: (state: AffairsState) => void;
  setApprovalIdentity: (identity: ApprovalIdentity) => void;
  savePlatformRecord: (record: PlatformRecord) => void;
  enrollCertificate: (enrollment: CertificateEnrollment) => void;
  saveCatalogItem: <K extends keyof CatalogEntityMap>(entity: K, item: CatalogEntityMap[K]) => void;
  removeCatalogItem: <K extends keyof CatalogEntityMap>(entity: K, id: string) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, seedWorkspace);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
      if (saved) {
        const parsed = stripTrainingData(JSON.parse(saved) as LegacyWorkspaceData);
        const savedVersion = Number((parsed as { schemaVersion?: number }).schemaVersion);
        if (savedVersion >= 5 && savedVersion <= WORKSPACE_SCHEMA_VERSION) {
          const base = seedWorkspace();
          const mergingExpandedCatalog = savedVersion < 9;
          const mergingSeedResources = savedVersion < 14;
          const mergingAffairsClasses = savedVersion < WORKSPACE_SCHEMA_VERSION;
          const savedResourceIds = new Set((parsed.resources ?? []).map((item) => item.id));
          const savedPostingIds = new Set((parsed.jobPostings ?? []).map((item) => item.id));
          const savedProjectIds = new Set((parsed.projects ?? []).map((item) => item.id));
          const savedSchoolIds = new Set((parsed.schools ?? []).map((item) => item.id));
          const savedSchedules = parsed.platformAdmin?.examSchedules ?? [];
          const savedScheduleIds = new Set(savedSchedules.map((item) => item.id));
          const savedCertificateIds = new Set((parsed.platformAdmin?.certificates ?? []).map((item) => item.id));
          dispatch({
            type: "hydrate",
            state: {
              ...base,
              ...parsed,
              schemaVersion: WORKSPACE_SCHEMA_VERSION,
              resources: mergingExpandedCatalog || mergingSeedResources
                ? [
                    ...base.resources.filter((item) => !savedResourceIds.has(item.id)),
                    ...(parsed.resources ?? []),
                  ]
                : parsed.resources ?? base.resources,
              jobPostings: mergingExpandedCatalog
                ? [
                    ...base.jobPostings
                      .filter((item) => !savedPostingIds.has(item.id))
                      .map((item) => item),
                    ...(parsed.jobPostings ?? []).map((item) => ({
                      ...base.jobPostings.find((seed) => seed.id === item.id),
                      ...item,
                    })),
                  ]
                : (parsed.jobPostings ?? base.jobPostings).map((item) => ({
                    ...base.jobPostings.find((seed) => seed.id === item.id),
                    ...item,
                  })),
              examAttempts: (parsed.examAttempts ?? []).map((item) => ({
                ...item,
                assessmentId: item.assessmentId ?? "assessment-service",
                assessmentName: item.assessmentName ?? "岗位综合测评",
                assessmentKind: item.assessmentKind ?? "试卷",
                passScore: item.passScore ?? 80,
              })),
              taskSubmissions: (parsed.taskSubmissions ?? []).map((item) => ({
                ...item,
                assessmentResults: item.assessmentResults ?? [],
              })),
              sceneCompletions: parsed.sceneCompletions ?? [],
              studentCourseProgress: parsed.studentCourseProgress ?? (savedVersion < 15
                ? {
                    ...base.studentCourseProgress,
                    ...(parsed.courseProgress ? { [parsed.activeStudentId]: parsed.courseProgress } : {}),
                  }
                : parsed.courseProgress
                  ? { [parsed.activeStudentId]: parsed.courseProgress }
                  : base.studentCourseProgress),
              learningPaths: mergingExpandedCatalog
                ? base.learningPaths
                : parsed.learningPaths ?? base.learningPaths,
              projects: mergingExpandedCatalog
                ? [
                    ...base.projects.filter((item) => !savedProjectIds.has(item.id)),
                    ...(parsed.projects ?? []).map((item) => ({
                      ...base.projects.find((seed) => seed.id === item.id),
                      ...item,
                    })),
                  ]
                : (parsed.projects ?? base.projects).map((item) => ({
                    ...base.projects.find((seed) => seed.id === item.id),
                    ...item,
                  })),
              schools: mergingExpandedCatalog
                ? [
                    ...base.schools.filter((item) => !savedSchoolIds.has(item.id)),
                    ...(parsed.schools ?? []),
                  ]
                : parsed.schools ?? base.schools,
              offlineSessions: parsed.offlineSessions ?? base.offlineSessions,
              attendanceRecords: parsed.attendanceRecords ?? [],
              studentRecords: (parsed.studentRecords ?? base.studentRecords).map((item) => ({
                ...item,
                accountStatus: item.accountStatus ?? "启用",
              })),
              classGroups: (() => {
                const savedGroups = parsed.classGroups ?? base.classGroups;
                if (!mergingAffairsClasses) return savedGroups;
                const savedIds = new Set(savedGroups.map((item) => item.id));
                return [
                  ...base.classGroups.filter((item) => !savedIds.has(item.id)),
                  ...savedGroups,
                ];
              })(),
              affairs: normalizeAffairs(
                base.affairs,
                (parsed as { affairs?: Partial<AffairsState> }).affairs,
              ),
              platformAdmin: parsed.platformAdmin
                ? {
                    ...base.platformAdmin,
                    ...parsed.platformAdmin,
                    examSchedules: [
                      ...base.platformAdmin.examSchedules.filter(
                        (item) => !savedScheduleIds.has(item.id),
                      ),
                      ...savedSchedules,
                    ],
                    certificates: mergingExpandedCatalog
                      ? [
                          ...base.platformAdmin.certificates.filter((item) => !savedCertificateIds.has(item.id)),
                          ...(parsed.platformAdmin?.certificates ?? []),
                        ]
                      : parsed.platformAdmin.certificates ?? base.platformAdmin.certificates,
                  }
                : base.platformAdmin,
            },
          });
        }
      } else {
        const legacyV3 = window.localStorage.getItem(LEGACY_WORKSPACE_STORAGE_KEY);
        if (legacyV3) {
          dispatch({ type: "hydrate", state: migrateV3(JSON.parse(legacyV3)) });
        } else {
          const legacy = window.localStorage.getItem("zjkg-enterprise-legacy-v2");
          if (legacy) dispatch({ type: "hydrate", state: migrateV2(JSON.parse(legacy)) });
        }
      }
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // The UI remains usable when storage is unavailable.
    }
  }, [state, hydrated]);

  const value: StoreValue = {
    state,
    hydrated,
    setRole: (role) => dispatch({ type: "role", role }),
    markGuideSeen: () => dispatch({ type: "guide" }),
    saveResume: (resume) => dispatch({ type: "resume", resume }),
    toggleFavorite: (jobId) => dispatch({ type: "favorite", jobId }),
    submitWork: (work) => dispatch({ type: "submit-work", work }),
    reviewWork: (workId, review) => dispatch({ type: "review-work", workId, review }),
    saveTask: (submission) => dispatch({ type: "task-save", submission }),
    submitTask: (submission) => dispatch({ type: "task-submit", submission }),
    reviewTask: (submissionId, review) => dispatch({ type: "task-review", submissionId, review }),
    recordAssessment: (sceneId, taskId, result, studentId) => dispatch({ type: "assessment-result", sceneId, taskId, result, studentId }),
    checkInSession: (sessionId) => dispatch({ type: "offline-checkin", sessionId }),
    updateOfflineSession: (id, status) => dispatch({ type: "offline-session-status", id, status }),
    markAttendance: (sessionId, studentId, status) => dispatch({ type: "attendance-mark", sessionId, studentId, status }),
    createOfflineSession: (session) => dispatch({ type: "offline-session-create", session }),
    submitExam: (score, answers, jobId, assessmentId, assessmentName, assessmentKind, passScore) =>
      dispatch({
        type: "exam",
        score,
        answers,
        jobId,
        assessmentId,
        assessmentName,
        assessmentKind,
        passScore,
      }),
    issueCertificate: () => dispatch({ type: "certificate" }),
    issueCertificateFor: (studentId, jobId, definitionId, number) => dispatch({ type: "issue-certificate-for", studentId, jobId, definitionId, number }),
    createResource: (resource) => dispatch({ type: "new-resource", resource }),
    updateResource: (id, patch, actor) => dispatch({ type: "update-resource", id, patch, actor }),
    resourceAction: (id, resourceAction, note) => dispatch({ type: "resource-action", id, action: resourceAction, note }),
    updateMajorGroup: (id, patch) => dispatch({ type: "update-major-group", id, patch }),
    saveMajorGroup: (group) => dispatch({ type: "save-major-group", group }),
    saveStandard: (weights) => dispatch({ type: "standard", weights }),
    publishProject: (project) => dispatch({ type: "publish-project", project }),
    toggleProject: (id) => dispatch({ type: "toggle-project", id }),
    publishJob: (posting) => dispatch({ type: "publish-job", posting }),
    toggleJob: (id) => dispatch({ type: "toggle-job", id }),
    apply: (application) => dispatch({ type: "apply", application }),
    processApplication: (id, status, feedback) => dispatch({ type: "process-application", id, status, feedback }),
    submitDelivery: (id, text) => dispatch({ type: "deliver", id, text }),
    completeChapter: (courseId, chapterIndex) => dispatch({ type: "course-progress", courseId, chapterIndex }),
    saveLearningPath: (path) => dispatch({ type: "save-learning-path", path }),
    replacePlatformAdmin: (platformAdmin) => dispatch({ type: "platform-admin", state: platformAdmin }),
    replaceAffairs: (affairs) => dispatch({ type: "affairs", state: affairs }),
    setApprovalIdentity: (identity) => dispatch({ type: "approval-identity", identity }),
    savePlatformRecord: (record) => dispatch({ type: "platform-record", record }),
    enrollCertificate: (enrollment) => dispatch({ type: "certificate-enroll", enrollment }),
    saveCatalogItem: (entity, item) => dispatch({ type: "catalog-item", entity, item }),
    removeCatalogItem: (entity, id) => dispatch({ type: "remove-catalog-item", entity, id }),
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useWorkspace() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return value;
}
