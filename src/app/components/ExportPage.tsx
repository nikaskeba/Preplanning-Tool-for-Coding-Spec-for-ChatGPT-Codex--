import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { projectStore } from "../storage/projectStore";
import { getVersionById } from "../steps/stepUtils";

const downloadText = (filename: string, content: string, mime: string) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

export const ExportPage = () => {
  const { projectId = "" } = useParams();

  const project = useMemo(() => projectStore.getProject(projectId), [projectId]);

  const lockedArtifacts = useMemo(() => {
    if (!project) {
      return {} as Record<string, unknown>;
    }

    const result: Record<string, unknown> = {};
    for (const stepKey of project.stepOrder) {
      const step = project.steps[stepKey];
      if (!step.lockedVersionId) {
        continue;
      }
      const version = getVersionById(step, step.lockedVersionId);
      if (version) {
        result[stepKey] = version.artifactJson;
      }
    }
    return result;
  }, [project]);

  if (!project) {
    return <section className="panel">Project not found.</section>;
  }

  const step8 = project.steps.build_pack;
  const step8Version = step8.lockedVersionId ? getVersionById(step8, step8.lockedVersionId) : undefined;

  const fallbackBuildPackJson = {
    project: { title: project.title },
    app_snapshot: lockedArtifacts.app_snapshot ?? { missing: true },
    users_use_cases: lockedArtifacts.users_use_cases ?? { missing: true },
    user_flows: lockedArtifacts.user_flows ?? { missing: true },
    screens: lockedArtifacts.screens ?? { missing: true },
    data_model: lockedArtifacts.data_model ?? { missing: true },
    business_rules: lockedArtifacts.business_rules ?? { missing: true },
    integrations_nfr: lockedArtifacts.integrations_nfr ?? { missing: true },
    implementation_notes: {
      recommended_stack: "TBD",
      repo_structure: ["src/app", "src/app/components", "src/app/steps", "src/app/llm"],
      testing: ["Unit tests for utilities", "E2E flow for step locking"],
      deployment: ["Build static assets", "Deploy to static hosting"],
    },
    acceptance_tests: [
      "User can complete all steps and lock each artifact",
      "Step 8 export includes all locked artifacts",
      "Data persists after refresh",
    ],
  };

  const step8Artifact = (step8Version?.artifactJson as Record<string, unknown>) ?? {};
  const buildPackJsonCandidate = step8Artifact.build_pack_json;
  const buildPackJson =
    buildPackJsonCandidate && typeof buildPackJsonCandidate === "object"
      ? (buildPackJsonCandidate as Record<string, unknown>)
      : fallbackBuildPackJson;

  const buildPackHumanCandidate = step8Artifact.build_pack_human_md;
  const buildPackHuman =
    typeof buildPackHumanCandidate === "string"
      ? buildPackHumanCandidate
      : `# Build Pack\n\nGenerated from locked artifacts for ${project.title}.`;

  const checklistCandidate = step8Artifact.acceptance_checklist;
  const acceptanceChecklist =
    Array.isArray(checklistCandidate) && checklistCandidate.every((item) => typeof item === "string")
      ? (checklistCandidate as string[])
      : [
          "Review all locked artifacts for consistency",
          "Confirm stack and deployment choices",
          "Run acceptance tests",
        ];

  const jsonText = JSON.stringify(buildPackJson, null, 2);
  const checklistText = acceptanceChecklist.map((item) => `- [ ] ${item}`).join("\n");

  return (
    <section className="grid-single">
      <article className="panel">
        <h2>Build Pack Export</h2>
        <p>Only locked artifacts are included. Missing steps are marked in JSON.</p>
        <div className="inline-form">
          <button type="button" onClick={() => void navigator.clipboard.writeText(jsonText)}>
            Copy JSON
          </button>
          <button type="button" onClick={() => void navigator.clipboard.writeText(buildPackHuman)}>
            Copy Markdown
          </button>
          <button
            type="button"
            onClick={() => downloadText(`${project.title}-build-pack.json`, jsonText, "application/json")}
          >
            Download JSON
          </button>
          <button
            type="button"
            onClick={() =>
              downloadText(`${project.title}-build-pack.md`, `${buildPackHuman}\n\n## Acceptance Checklist\n${checklistText}`, "text/markdown")
            }
          >
            Download Markdown
          </button>
        </div>
      </article>

      <article className="panel">
        <h3>Human Build Pack</h3>
        <pre>{buildPackHuman}</pre>
      </article>

      <article className="panel">
        <h3>Build Pack JSON</h3>
        <pre>{jsonText}</pre>
      </article>

      <article className="panel">
        <h3>Acceptance Checklist</h3>
        <ul>
          {acceptanceChecklist.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </article>
    </section>
  );
};
