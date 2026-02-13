import { getStepConfig, stepOrder } from "./stepsConfig";
import type { AssistantOutput, CompletenessResult, Project, StepState, StepVersion } from "../types";

const nowIso = () => new Date().toISOString();

const getByPath = (source: unknown, path: string): unknown => {
  return path.split(".").reduce<unknown>((acc, segment) => {
    if (acc === null || acc === undefined) {
      return undefined;
    }
    const index = Number(segment);
    if (Number.isInteger(index) && Array.isArray(acc)) {
      return acc[index];
    }
    if (typeof acc === "object") {
      return (acc as Record<string, unknown>)[segment];
    }
    return undefined;
  }, source);
};

const isPresent = (value: unknown): boolean => {
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  if (typeof value === "string") {
    return value.trim().length > 0;
  }
  return value !== null && value !== undefined;
};

export const checkCompleteness = (
  stepKey: string,
  artifactJson: Record<string, unknown>,
): CompletenessResult => {
  const config = getStepConfig(stepKey);
  if (!config) {
    return { score: 0, missing: ["unknown_step"] };
  }

  const missing = config.artifactRequiredPaths.filter((path) => !isPresent(getByPath(artifactJson, path)));
  const customMissing = config.lockCheck?.(artifactJson) ?? [];
  const combinedMissing = [...missing, ...customMissing];

  const total = config.artifactRequiredPaths.length + (customMissing.length > 0 ? customMissing.length : 0);
  const present = Math.max(total - combinedMissing.length, 0);
  const score = total === 0 ? 100 : Math.round((present / total) * 100);

  return { score, missing: combinedMissing };
};

const emptyAssistantOutput: AssistantOutput = {
  understanding_summary: [],
  questions: [],
  suggested_options: [],
  artifact: {},
  artifact_human_md: "",
  consistency_warnings: [],
};

export const createEmptyVersion = (): StepVersion => ({
  versionId: crypto.randomUUID(),
  createdAt: nowIso(),
  messages: [],
  assistantOutput: emptyAssistantOutput,
  artifactJson: {},
  artifactHumanMd: "",
  userEdits: {},
});

export const createInitialStepState = (stepKey: string): StepState => {
  const version = createEmptyVersion();
  return {
    stepKey,
    status: "draft",
    currentVersionId: version.versionId,
    completeness: { score: 0, missing: [] },
    versions: [version],
    guidedInputs: {},
    questionAnswers: {},
    selectedOptionIds: [],
  };
};

export const createProject = (title: string): Project => {
  const createdAt = nowIso();
  const steps = Object.fromEntries(stepOrder.map((key) => [key, createInitialStepState(key)]));
  return {
    projectId: crypto.randomUUID(),
    title,
    createdAt,
    updatedAt: createdAt,
    globalContext: {},
    stepOrder,
    steps,
  };
};

export const getVersionById = (step: StepState, versionId: string): StepVersion | undefined =>
  step.versions.find((version) => version.versionId === versionId);

export const deriveLockedContext = (project: Project): Record<string, unknown> => {
  const context: Record<string, unknown> = {
    project: {
      projectId: project.projectId,
      title: project.title,
    },
  };

  for (const stepKey of project.stepOrder) {
    const step = project.steps[stepKey];
    if (!step.lockedVersionId) {
      continue;
    }
    const lockedVersion = getVersionById(step, step.lockedVersionId);
    if (lockedVersion) {
      context[stepKey] = lockedVersion.artifactJson;
    }
  }

  return context;
};

export const markLaterStepsNeedsReview = (
  project: Project,
  unlockedStepKey: string,
): Record<string, StepState> => {
  const idx = project.stepOrder.indexOf(unlockedStepKey);
  const updated = { ...project.steps };
  if (idx < 0) {
    return updated;
  }

  for (let i = idx + 1; i < project.stepOrder.length; i += 1) {
    const key = project.stepOrder[i];
    updated[key] = {
      ...updated[key],
      needsReview: true,
    };
  }

  return updated;
};
