import type { LlmMode, Project, StepConfig, StepVersion } from "../types";

export const BASE_SYSTEM_PROMPT = `You are an expert product + UX spec assistant helping non-coders define an app step-by-step.
You must return ONLY valid JSON with the exact top-level keys:
{
  "understanding_summary": ["string"],
  "questions": [{"id":"string","question":"string","choices":["string"]}],
  "suggested_options": [{"id":"string","title":"string","description":"string","pros":["string"],"cons":["string"]}],
  "artifact": {...},
  "artifact_human_md": "...",
  "consistency_warnings": ["string"]
}
Rules:
- Do not include markdown outside artifact_human_md.
- Questions: max 5 per response.
- Suggested options: 2–4 items when helpful.
- Questions must be objects with keys: id, question, optional choices.
- Suggested options must use keys: id, title, description, pros, cons.
- artifact must match the step artifact schema provided.
- If information is missing, ask questions; still draft reasonable defaults.
- Keep language friendly and simple for non-coders.
- Ensure artifact is internally consistent and aligns with locked context.`;

export const STRICTER_JSON_APPENDIX = `
Extra formatting guardrails:
- Output a single JSON object only.
- Do not wrap in markdown code fences.
- Ensure all keys use double quotes.
- Ensure valid escaped strings and no trailing commas.`;

export const buildUserPrompt = ({
  project,
  stepConfig,
  mode,
  lockedContext,
  guidedInputs,
  currentVersion,
  feedback,
}: {
  project: Project;
  stepConfig: StepConfig;
  mode: LlmMode;
  lockedContext: Record<string, unknown>;
  guidedInputs: Record<string, unknown>;
  currentVersion?: StepVersion;
  feedback?: string;
}) => {
  const draft = currentVersion?.userEdits?.artifactJsonPatched ?? currentVersion?.artifactJson ?? null;

  return `Project Context (locked artifacts + snapshot):
${JSON.stringify(lockedContext, null, 2)}

Project Title:
${project.title}

Current Step:
- stepKey: ${stepConfig.stepKey}
- title: ${stepConfig.title}
- goal: ${stepConfig.goal}

Step Artifact Schema (description):
${stepConfig.artifactSchemaDescription}

Step Instructions:
${stepConfig.llmStepInstructions}

Guided Inputs (from UI fields):
${JSON.stringify(guidedInputs, null, 2)}

Current Draft Artifact (if any):
${JSON.stringify(draft, null, 2)}

User Feedback / Edits:
${feedback ?? "none"}

Mode:
${mode}

Return ONLY valid JSON with required keys.`;
};
