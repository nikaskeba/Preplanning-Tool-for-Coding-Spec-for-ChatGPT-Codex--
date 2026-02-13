import type { StepConfig } from "../types";
import { ARTIFACT_SCHEMAS } from "./schemas";

const hasArrayItems = (value: unknown, min: number): boolean =>
  Array.isArray(value) && value.length >= min;

export const stepsConfig: StepConfig[] = [
  {
    stepKey: "app_snapshot",
    title: "App Snapshot",
    goal: "Define what we're building at a high level.",
    guidedInputs: [
      {
        key: "project_goal",
        label: "1. What should your project do?",
        type: "textarea",
        required: true,
      },
      { key: "target_users", label: "2. Who does it target?", type: "text", required: true },
      {
        key: "core_functions",
        label: "3. What functions should it perform?",
        type: "textarea",
        required: true,
      },
      {
        key: "login_security",
        label: "4. Will it require login and security?",
        type: "select",
        options: ["yes", "no", "unsure"],
      },
      {
        key: "known_codebase",
        label: "5. Do you know what codebase it will use? (Python, React, etc. or 'no' for suggestion)",
        type: "select",
        options: ["no", "React", "Python", "Node.js", "Next.js", "Django", "Flask", "Other"],
      },
    ],
    artifactRequiredPaths: ["problem", "target_users.0", "value_proposition", "constraints.0"],
    artifactSchemaDescription: ARTIFACT_SCHEMAS.app_snapshot,
    llmStepInstructions:
      "Focus on problem framing and target user clarity. Keep outputs practical and concise.",
  },
  {
    stepKey: "users_use_cases",
    title: "Users & Use Cases",
    goal: "Define who uses the app and what they need most.",
    guidedInputs: [
      { key: "personas", label: "Add persona", type: "persona_list" },
      {
        key: "top_tasks",
        label: "Top things users want to do",
        type: "bullet_list",
      },
      {
        key: "skill_level",
        label: "Skill level",
        type: "select",
        options: ["Beginner", "Mixed", "Power users"],
      },
    ],
    artifactRequiredPaths: ["personas.0.name", "primary_use_cases.0.title"],
    artifactSchemaDescription: ARTIFACT_SCHEMAS.users_use_cases,
    llmStepInstructions:
      "Capture concrete personas and prioritize use cases with must/should/could labels.",
  },
  {
    stepKey: "user_flows",
    title: "User Flow / Journey",
    goal: "Define the end-to-end happy path and edge cases.",
    guidedInputs: [
      {
        key: "primary_use_case",
        label: "Choose primary use case",
        type: "text",
      },
      {
        key: "today_process",
        label: "How users complete this today",
        type: "textarea",
      },
      { key: "known_edge_cases", label: "Known edge cases", type: "textarea" },
    ],
    artifactRequiredPaths: ["happy_path_steps.4"],
    artifactSchemaDescription: ARTIFACT_SCHEMAS.user_flows,
    llmStepInstructions: "Ensure happy path is specific and at least five steps.",
    lockCheck: (artifact) => {
      if (!hasArrayItems(artifact.happy_path_steps, 5)) {
        return ["happy_path_steps must include at least 5 items"];
      }
      return [];
    },
  },
  {
    stepKey: "screens",
    title: "Screens & Navigation",
    goal: "Define platform, navigation pattern, and key screens.",
    guidedInputs: [
      {
        key: "platform",
        label: "Platform",
        type: "select",
        options: ["web", "mobile", "both"],
      },
      {
        key: "navigation_style",
        label: "Navigation style",
        type: "select",
        options: ["Sidebar", "Tabs", "Wizard", "Mixed"],
      },
      { key: "must_have_screens", label: "Must-have screens", type: "chips" },
    ],
    artifactRequiredPaths: ["screens.4.name"],
    artifactSchemaDescription: ARTIFACT_SCHEMAS.screens,
    llmStepInstructions: "Output at least five screens with states and navigation links.",
    lockCheck: (artifact) => {
      if (!hasArrayItems(artifact.screens, 5)) {
        return ["screens must include at least 5 items"];
      }
      return [];
    },
  },
  {
    stepKey: "data_model",
    title: "Data & Entities",
    goal: "Define persistent entities, fields, and privacy constraints.",
    guidedInputs: [
      { key: "saved_info", label: "What info must be saved?", type: "bullet_list" },
      {
        key: "sensitive_data",
        label: "Sensitive data",
        type: "checkbox_group",
        options: ["personal_data", "payment_data", "health_data", "government_id", "none"],
      },
    ],
    artifactRequiredPaths: ["entities.2.name"],
    artifactSchemaDescription: ARTIFACT_SCHEMAS.data_model,
    llmStepInstructions: "Define at least three entities and each entity needs at least three fields.",
    lockCheck: (artifact) => {
      if (!hasArrayItems(artifact.entities, 3)) {
        return ["entities must include at least 3 items"];
      }
      const entities = artifact.entities as Array<{ fields?: unknown[] }>;
      if (entities.some((entity) => !hasArrayItems(entity.fields, 3))) {
        return ["each entity must include at least 3 fields"];
      }
      return [];
    },
  },
  {
    stepKey: "business_rules",
    title: "Rules & Permissions",
    goal: "Define roles, permission model, and validation behavior.",
    guidedInputs: [
      { key: "roles", label: "Roles", type: "chips", options: ["Admin", "User", "Guest"] },
      { key: "plain_rules", label: "Plain-English rules", type: "textarea" },
    ],
    artifactRequiredPaths: ["roles.1", "permissions.4.role"],
    artifactSchemaDescription: ARTIFACT_SCHEMAS.business_rules,
    llmStepInstructions: "Produce practical permissions and user-friendly validation/error tone.",
    lockCheck: (artifact) => {
      if (!hasArrayItems(artifact.roles, 2)) {
        return ["roles must include at least 2 items"];
      }
      if (!hasArrayItems(artifact.permissions, 5)) {
        return ["permissions must include at least 5 items"];
      }
      return [];
    },
  },
  {
    stepKey: "integrations_nfr",
    title: "Integrations & Non-Functional",
    goal: "Define integrations and non-functional requirements.",
    guidedInputs: [
      {
        key: "integrations",
        label: "Integrations",
        type: "chips",
        options: ["Email", "Payments", "Calendar", "Slack", "Analytics"],
      },
      {
        key: "reliability_target",
        label: "Reliability target",
        type: "select",
        options: ["Basic", "Standard", "High"],
      },
      {
        key: "logging_analytics",
        label: "Enable logging and analytics",
        type: "select",
        options: ["yes", "no"],
      },
    ],
    artifactRequiredPaths: ["nfr.security", "nfr.logging"],
    artifactSchemaDescription: ARTIFACT_SCHEMAS.integrations_nfr,
    llmStepInstructions:
      "Include concrete security/logging expectations and practical performance constraints.",
  },
  {
    stepKey: "build_pack",
    title: "Build Pack Export",
    goal: "Compile a Codex-ready build pack from all locked steps.",
    guidedInputs: [
      {
        key: "target_stack",
        label: "Target stack",
        type: "select",
        options: ["Suggest", "React+Node", "Next.js", "React+Supabase"],
      },
      {
        key: "scope",
        label: "Scope",
        type: "select",
        options: ["MVP only", "MVP+v1"],
      },
    ],
    artifactRequiredPaths: ["build_pack_human_md", "build_pack_json.project.title"],
    artifactSchemaDescription: ARTIFACT_SCHEMAS.build_pack,
    llmStepInstructions:
      "Only use locked artifacts. Explicitly call out missing locked steps. Ensure strict and coherent build_pack_json.",
  },
];

export const stepOrder = stepsConfig.map((step) => step.stepKey);

export const getStepConfig = (stepKey: string): StepConfig | undefined =>
  stepsConfig.find((step) => step.stepKey === stepKey);
