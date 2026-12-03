import type { ReactNode } from "react";
import { StudentPortrait } from "@/components/enterprise/workspace/student-portrait";
import { AffairsOrgPanel } from "./org-panel";
import {
  AffairsMajorsPanel,
  AffairsPositionsPanel,
  AffairsRelationsPanel,
  AffairsStudentsPanel,
  AffairsTeachersPanel,
} from "./people-panels";
import { AffairsConfigPanel } from "./config-panels";
import { AffairsProgramsPanel } from "./program-panels";
import { AffairsTeachingPlansPanel } from "./plan-panels";
import { AffairsSchedulingPanel } from "./schedule-panels";
import { AffairsApprovalsPanel, AffairsBatchesPanel, AffairsWorkflowsPanel } from "./approval-panels";
import type { Notify } from "./shared";

export function renderAffairsPage(
  platformId: string,
  pageId: string,
  notify: Notify,
  readOnly: boolean,
): ReactNode | null {
  if (platformId !== "affairs") return null;
  switch (pageId) {
    case "org": return <AffairsOrgPanel notify={notify} readOnly={readOnly} />;
    case "majors": return <AffairsMajorsPanel notify={notify} readOnly={readOnly} />;
    case "students": return <AffairsStudentsPanel notify={notify} readOnly={readOnly} />;
    case "teachers": return <AffairsTeachersPanel notify={notify} readOnly={readOnly} />;
    case "relations": return <AffairsRelationsPanel notify={notify} readOnly={readOnly} />;
    case "positions": return <AffairsPositionsPanel notify={notify} readOnly={readOnly} />;
    case "config": return <AffairsConfigPanel notify={notify} readOnly={readOnly} />;
    case "programs": return <AffairsProgramsPanel notify={notify} readOnly={readOnly} />;
    case "teaching-plans": return <AffairsTeachingPlansPanel notify={notify} readOnly={readOnly} />;
    case "scheduling": return <AffairsSchedulingPanel notify={notify} readOnly={readOnly} />;
    case "portraits": return <StudentPortrait admin />;
    case "batches": return <AffairsBatchesPanel notify={notify} readOnly={readOnly} />;
    case "workflows": return <AffairsWorkflowsPanel notify={notify} readOnly={readOnly} />;
    case "approvals": return <AffairsApprovalsPanel notify={notify} readOnly={readOnly} />;
    default: return null;
  }
}
