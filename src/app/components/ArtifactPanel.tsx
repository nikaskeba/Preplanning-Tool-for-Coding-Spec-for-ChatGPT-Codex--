import { useState } from "react";
import type { StepVersion } from "../types";

interface ArtifactPanelProps {
  artifactHumanMd: string;
  artifactJsonText: string;
  onEditJson: (jsonText: string) => void;
  onEditHumanMd: (md: string) => void;
  versions: StepVersion[];
  currentVersionId: string;
  onSelectVersion: (id: string) => void;
  jsonError?: string;
}

export const ArtifactPanel = ({
  artifactHumanMd,
  artifactJsonText,
  onEditJson,
  onEditHumanMd,
  versions,
  currentVersionId,
  onSelectVersion,
  jsonError,
}: ArtifactPanelProps) => {
  const [mode, setMode] = useState<"read" | "edit">("read");

  return (
    <section className="panel artifact-panel">
      <div className="panel-head">
        <h2>Artifact</h2>
        <div className="inline-form">
          <button type="button" onClick={() => setMode("read")}>
            Read
          </button>
          <button type="button" onClick={() => setMode("edit")}>
            Edit
          </button>
          <select value={currentVersionId} onChange={(e) => onSelectVersion(e.target.value)}>
            {versions
              .slice()
              .reverse()
              .map((version) => (
                <option key={version.versionId} value={version.versionId}>
                  {new Date(version.createdAt).toLocaleString()}
                </option>
              ))}
          </select>
        </div>
      </div>

      {mode === "read" ? (
        <div className="artifact-read-view">
          <pre>{artifactHumanMd || "No artifact markdown yet."}</pre>
          <h3>Artifact JSON</h3>
          <pre>{artifactJsonText || "{}"}</pre>
        </div>
      ) : (
        <div className="artifact-edit-view">
          <label>
            <span>Artifact JSON</span>
            <textarea
              rows={16}
              value={artifactJsonText}
              onChange={(e) => onEditJson(e.target.value)}
            />
          </label>
          {jsonError && <p className="error-text">{jsonError}</p>}
          <label>
            <span>Artifact Markdown</span>
            <textarea
              rows={12}
              value={artifactHumanMd}
              onChange={(e) => onEditHumanMd(e.target.value)}
            />
          </label>
        </div>
      )}
    </section>
  );
};
