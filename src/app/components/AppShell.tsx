import { useRef } from "react";
import { Link, Outlet, useLocation, useNavigate, useParams } from "react-router-dom";
import { projectStore } from "../storage/projectStore";
import type { Project } from "../types";

const getResumeStepKey = (project: Project): string => {
  const firstDraft = project.stepOrder.find((key) => project.steps[key]?.status !== "locked");
  return firstDraft ?? project.stepOrder[project.stepOrder.length - 1];
};

export const AppShell = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useParams();
  const loadInputRef = useRef<HTMLInputElement | null>(null);
  const project = params.projectId ? projectStore.getProject(params.projectId) : undefined;

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <h1>Spec Builder Wizard</h1>
          <p>LLM-guided artifact locking workflow for non-coders.</p>
        </div>
        <nav>
          <Link to="/">Home</Link>
          <button type="button" onClick={() => loadInputRef.current?.click()}>
            Load Progress
          </button>
          {project && (
            <>
              <button
                type="button"
                onClick={() => {
                  const payload = JSON.stringify(project, null, 2);
                  const blob = new Blob([payload], { type: "application/json" });
                  const url = URL.createObjectURL(blob);
                  const anchor = document.createElement("a");
                  anchor.href = url;
                  anchor.download = `${project.title || "spec-builder"}-progress.json`;
                  document.body.appendChild(anchor);
                  anchor.click();
                  anchor.remove();
                  URL.revokeObjectURL(url);
                }}
              >
                Save Progress
              </button>
            </>
          )}
          <input
            ref={loadInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden-file-input"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) {
                return;
              }
              const text = await file.text();
              try {
                const parsed = JSON.parse(text) as Project;
                if (!parsed.projectId || !parsed.steps || !Array.isArray(parsed.stepOrder)) {
                  throw new Error("Invalid progress file");
                }
                projectStore.saveProject(parsed);
                const stepKey = getResumeStepKey(parsed);
                navigate(`/project/${parsed.projectId}/step/${stepKey}`);
              } catch {
                window.alert("Could not load progress file. Please use a valid exported progress JSON.");
              } finally {
                event.target.value = "";
              }
            }}
          />
          <span className="route-badge">{location.pathname}</span>
        </nav>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
};
