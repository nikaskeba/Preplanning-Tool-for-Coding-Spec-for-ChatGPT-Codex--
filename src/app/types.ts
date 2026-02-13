export type StepStatus = "draft" | "locked";

export interface LlmMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AssistantQuestion {
  id: string;
  question: string;
  choices?: string[];
}

export interface SuggestedOption {
  id: string;
  title: string;
  description: string;
  pros: string[];
  cons: string[];
}

export interface AssistantOutput {
  understanding_summary: string[];
  questions: AssistantQuestion[];
  suggested_options: SuggestedOption[];
  artifact: Record<string, unknown>;
  artifact_human_md: string;
  consistency_warnings?: string[];
}

export interface StepVersion {
  versionId: string;
  createdAt: string;
  messages: LlmMessage[];
  assistantOutput: AssistantOutput;
  artifactJson: Record<string, unknown>;
  artifactHumanMd: string;
  userEdits: {
    artifactJsonPatched?: Record<string, unknown>;
    notes?: string;
  };
}

export interface CompletenessResult {
  score: number;
  missing: string[];
}

export interface StepState {
  stepKey: string;
  status: StepStatus;
  currentVersionId: string;
  lockedVersionId?: string;
  completeness: CompletenessResult;
  versions: StepVersion[];
  guidedInputs: Record<string, unknown>;
  questionAnswers: Record<string, string>;
  selectedOptionIds: string[];
  needsReview?: boolean;
}

export interface Project {
  projectId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  globalContext: Record<string, unknown>;
  stepOrder: string[];
  steps: Record<string, StepState>;
}

export type GuidedFieldType =
  | "text"
  | "textarea"
  | "checkbox_group"
  | "chips"
  | "select"
  | "bullet_list"
  | "persona_list";

export interface GuidedField {
  key: string;
  label: string;
  type: GuidedFieldType;
  required?: boolean;
  options?: string[];
  placeholder?: string;
}

export interface StepConfig {
  stepKey: string;
  title: string;
  goal: string;
  artifactRequiredPaths: string[];
  guidedInputs: GuidedField[];
  artifactSchemaDescription: string;
  llmStepInstructions: string;
  lockCheck?: (artifact: Record<string, unknown>) => string[];
}

export type LlmMode =
  | "questions_first"
  | "draft"
  | "revise"
  | "alternatives"
  | "consistency_check";
