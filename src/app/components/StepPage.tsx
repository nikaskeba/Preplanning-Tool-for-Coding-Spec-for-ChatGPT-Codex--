import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AssistantPanel } from "./AssistantPanel";
import { ArtifactPanel } from "./ArtifactPanel";
import { GuidedInputsPanel } from "./GuidedInputsPanel";
import { ModalConfirm } from "./ModalConfirm";
import { StepFooterBar } from "./StepFooterBar";
import { BASE_SYSTEM_PROMPT, STRICTER_JSON_APPENDIX, buildUserPrompt } from "../llm/prompts";
import { LlmFormatError, callLlm } from "../llm/llmClient";
import { projectStore } from "../storage/projectStore";
import { checkCompleteness, deriveLockedContext, getVersionById, markLaterStepsNeedsReview } from "../steps/stepUtils";
import { getStepConfig } from "../steps/stepsConfig";
import type { LlmMode, Project, StepState, StepVersion } from "../types";

const serializeJson = (value: Record<string, unknown>) => JSON.stringify(value, null, 2);
const playfulLoadingMessages = [
  "Getting code ready...",
  "Initiating sequences...",
  "Pushing buttons...",
  "Making things function...",
  "Calibrating wizard gears...",
  "Aligning spec atoms...",
  "Finalizing response shape...",
];

export const StepPage = () => {
  const navigate = useNavigate();
  const { projectId = "", stepKey = "" } = useParams();

  const [project, setProject] = useState<Project | null>(null);
  const [artifactJsonText, setArtifactJsonText] = useState("{}");
  const [artifactHumanMd, setArtifactHumanMd] = useState("");
  const [jsonError, setJsonError] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>("");
  const [llmRaw, setLlmRaw] = useState<string>("");
  const [showRaw, setShowRaw] = useState(false);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"guided" | "assistant">("guided");
  const [loadingFeed, setLoadingFeed] = useState<string[]>([]);

  useEffect(() => {
    const loaded = projectStore.getProject(projectId);
    if (!loaded) {
      navigate("/");
      return;
    }
    setProject(loaded);
  }, [navigate, projectId]);

  const stepConfig = useMemo(() => getStepConfig(stepKey), [stepKey]);

  const stepState: StepState | undefined = useMemo(() => {
    if (!project) {
      return undefined;
    }
    return project.steps[stepKey];
  }, [project, stepKey]);

  const currentVersion: StepVersion | undefined = useMemo(() => {
    if (!stepState) {
      return undefined;
    }
    return getVersionById(stepState, stepState.currentVersionId);
  }, [stepState]);

  useEffect(() => {
    if (!currentVersion) {
      return;
    }
    setArtifactJsonText(serializeJson(currentVersion.userEdits.artifactJsonPatched ?? currentVersion.artifactJson));
    setArtifactHumanMd(currentVersion.artifactHumanMd ?? "");
    setNotes(currentVersion.userEdits.notes ?? "");
    setJsonError("");
  }, [currentVersion]);

  const hasAssistantOutput = useMemo(() => {
    if (!currentVersion) {
      return false;
    }
    return (
      currentVersion.messages.length > 0 ||
      currentVersion.assistantOutput.understanding_summary.length > 0 ||
      currentVersion.assistantOutput.questions.length > 0 ||
      currentVersion.assistantOutput.suggested_options.length > 0 ||
      currentVersion.artifactHumanMd.trim().length > 0 ||
      Object.keys(currentVersion.artifactJson).length > 0
    );
  }, [currentVersion]);

  useEffect(() => {
    setViewMode(hasAssistantOutput ? "assistant" : "guided");
  }, [hasAssistantOutput, stepKey]);

  useEffect(() => {
    if (!busy) {
      setLoadingFeed([]);
      return;
    }
    let idx = 0;
    setLoadingFeed([playfulLoadingMessages[0]]);
    const timer = window.setInterval(() => {
      idx = (idx + 1) % playfulLoadingMessages.length;
      setLoadingFeed((previous) => [...previous, playfulLoadingMessages[idx]].slice(-6));
    }, 750);
    return () => window.clearInterval(timer);
  }, [busy]);

  if (!project || !stepConfig || !stepState || !currentVersion) {
    return <section className="panel">Loading...</section>;
  }

  const stepIndex = project.stepOrder.indexOf(stepKey);
  const total = project.stepOrder.length;
  const isFinalStep = stepIndex === total - 1;

  const saveProject = (next: Project) => {
    const updated = {
      ...next,
      updatedAt: new Date().toISOString(),
    };
    projectStore.saveProject(updated);
    setProject(updated);
  };

  const updateStepState = (updater: (current: StepState) => StepState) => {
    const nextStep = updater(project.steps[stepKey]);
    const nextProject = {
      ...project,
      steps: {
        ...project.steps,
        [stepKey]: nextStep,
      },
    };
    saveProject(nextProject);
  };

  const parseArtifactJson = (): Record<string, unknown> | null => {
    try {
      const parsed = JSON.parse(artifactJsonText) as Record<string, unknown>;
      setJsonError("");
      return parsed;
    } catch {
      setJsonError("Artifact JSON is invalid. Fix JSON before saving or locking.");
      return null;
    }
  };

  const saveDraft = (): Record<string, unknown> | null => {
    const parsedArtifact = parseArtifactJson();
    if (!parsedArtifact) {
      return null;
    }

    const completeness = checkCompleteness(stepKey, parsedArtifact);
    updateStepState((current) => ({
      ...current,
      completeness,
      versions: current.versions.map((version) =>
        version.versionId === current.currentVersionId
          ? {
              ...version,
              artifactJson: parsedArtifact,
              artifactHumanMd,
              userEdits: {
                ...version.userEdits,
                artifactJsonPatched: parsedArtifact,
                notes,
              },
            }
          : version,
      ),
    }));

    return parsedArtifact;
  };

  const appendVersion = ({
    artifact,
    artifactHuman,
    assistantOutput,
    mode,
    messages,
  }: {
    artifact: Record<string, unknown>;
    artifactHuman: string;
    assistantOutput: StepVersion["assistantOutput"];
    mode: LlmMode;
    messages: StepVersion["messages"];
  }) => {
    const version: StepVersion = {
      versionId: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      messages,
      assistantOutput,
      artifactJson: artifact,
      artifactHumanMd: artifactHuman,
      userEdits: {
        artifactJsonPatched: artifact,
        notes: `Created from ${mode}`,
      },
    };

    updateStepState((current) => {
      const completeness = checkCompleteness(stepKey, artifact);
      return {
        ...current,
        currentVersionId: version.versionId,
        versions: [...current.versions, version],
        completeness,
      };
    });

    setArtifactJsonText(serializeJson(artifact));
    setArtifactHumanMd(artifactHuman);
    setNotes(`Created from ${mode}`);
  };

  const runLlm = async (mode: LlmMode, stricter = false, extraFeedback?: string) => {
    setBusy(true);
    setError("");
    setLlmRaw("");

    const lockedContext = deriveLockedContext(project);
    const prompt = buildUserPrompt({
      project,
      stepConfig,
      mode,
      lockedContext,
      guidedInputs: {
        ...stepState.guidedInputs,
        question_answers: stepState.questionAnswers,
        selected_options: stepState.selectedOptionIds,
      },
      currentVersion,
      feedback: JSON.stringify(
        {
          notes,
          current_artifact_json: parseArtifactJson(),
          extra_feedback: extraFeedback ?? null,
        },
        null,
        2,
      ),
    });

    const systemPrompt = stricter ? `${BASE_SYSTEM_PROMPT}${STRICTER_JSON_APPENDIX}` : BASE_SYSTEM_PROMPT;

    const messages = [
      { role: "system" as const, content: systemPrompt },
      { role: "user" as const, content: prompt },
    ];

    try {
      const response = await callLlm({
        messages,
      });

      appendVersion({
        artifact: response.parsed.artifact,
        artifactHuman: response.parsed.artifact_human_md,
        assistantOutput: response.parsed,
        mode,
        messages: [
          ...messages,
          {
            role: "assistant",
            content: response.raw,
          },
        ],
      });
      setViewMode("assistant");
    } catch (err) {
      if (err instanceof LlmFormatError) {
        setError("LLM returned invalid format.");
        setLlmRaw(err.rawContent);
        setShowRaw(true);
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Unknown LLM error.");
      }
    } finally {
      setBusy(false);
    }
  };

  const requestCompletenessRefine = (missingItems: string[]) => {
    void runLlm(
      "revise",
      false,
      [
        "This step is not complete yet.",
        "You must return an artifact that satisfies all lock requirements in this response.",
        `Internal missing checks: ${missingItems.join(", ") || "none"}.`,
        "Do not mention schema paths or internal checks to the user.",
        "If details are unknown, choose sensible defaults and ask up to 3 concise follow-up questions.",
      ].join(" "),
    );
  };

  const lockStep = () => {
    const parsed = saveDraft();
    if (!parsed) {
      return;
    }
    const completeness = checkCompleteness(stepKey, parsed);
    if (completeness.missing.length > 0) {
      setError("Need a bit more detail before locking. Please answer follow-up questions.");
      requestCompletenessRefine(completeness.missing);
      return;
    }

    const lockedVersionId = stepState.currentVersionId;
    const nextProject = {
      ...project,
      steps: {
        ...project.steps,
        [stepKey]: {
          ...stepState,
          status: "locked" as const,
          lockedVersionId,
          needsReview: false,
          completeness,
        },
      },
    };

    nextProject.globalContext = deriveLockedContext(nextProject);
    saveProject(nextProject);
    setError("");
  };

  const unlockStep = () => {
    const steps = markLaterStepsNeedsReview(project, stepKey);
    const nextProject = {
      ...project,
      steps: {
        ...steps,
        [stepKey]: {
          ...stepState,
          status: "draft" as const,
          lockedVersionId: undefined,
        },
      },
    };
    nextProject.globalContext = deriveLockedContext(nextProject);
    saveProject(nextProject);
    setUnlockOpen(false);
  };

  const next = () => {
    if (isFinalStep) {
      navigate(`/project/${projectId}/export`);
      return;
    }
    const nextStepKey = project.stepOrder[stepIndex + 1];
    navigate(`/project/${projectId}/step/${nextStepKey}`);
  };

  const acceptAndMoveNext = () => {
    const parsed = saveDraft();
    if (!parsed) {
      return;
    }
    const completeness = checkCompleteness(stepKey, parsed);
    if (completeness.missing.length > 0) {
      setError("Need a bit more detail before moving on. Please answer follow-up questions.");
      requestCompletenessRefine(completeness.missing);
      return;
    }

    const lockedVersionId = stepState.currentVersionId;
    const nextProject = {
      ...project,
      steps: {
        ...project.steps,
        [stepKey]: {
          ...stepState,
          status: "locked" as const,
          lockedVersionId,
          needsReview: false,
          completeness,
        },
      },
    };
    nextProject.globalContext = deriveLockedContext(nextProject);
    saveProject(nextProject);
    setError("");

    if (isFinalStep) {
      navigate(`/project/${projectId}/export`);
      return;
    }
    const nextStepKey = project.stepOrder[stepIndex + 1];
    navigate(`/project/${projectId}/step/${nextStepKey}`);
  };

  const allQuestionsAnswered = (currentVersion.assistantOutput.questions ?? []).every(
    (question) => (stepState.questionAnswers[question.id] ?? "").trim().length > 0,
  );
  const nextStepTitle = isFinalStep
    ? "Export"
    : (getStepConfig(project.stepOrder[stepIndex + 1])?.title ?? "Next Step");
  const acceptLabel = isFinalStep
    ? "Accept setup and move to Export"
    : `Accept setup and move to ${nextStepTitle}`;
  const readyToAccept = stepState.completeness.missing.length === 0 && !busy;

  return (
    <section className="grid-single step-page">
      <div className="panel step-header-row">
        <div>
          <h2>{project.title}</h2>
          <p>
            Step {stepIndex + 1} of {total}: {stepConfig.title}
          </p>
        </div>
        <div className="inline-form">
          <span className={stepState.status === "locked" ? "status-badge locked" : "status-badge draft"}>
            {stepState.status}
          </span>
          {hasAssistantOutput && (
            <button
              type="button"
              onClick={() => setViewMode((current) => (current === "guided" ? "assistant" : "guided"))}
            >
              {viewMode === "guided" ? "Show Assistant" : "Edit Inputs"}
            </button>
          )}
          <button type="button" onClick={() => navigate(stepIndex > 0 ? `/project/${projectId}/step/${project.stepOrder[stepIndex - 1]}` : "/")}>
            Back
          </button>
          <button type="button" disabled={stepState.status !== "locked"} onClick={next}>
            Next
          </button>
        </div>
      </div>

      {stepState.needsReview && (
        <p className="warning-banner">
          This step may be invalid because an earlier locked step was changed. Run consistency check.
        </p>
      )}

      {viewMode === "assistant" && (
        <StepFooterBar
          isLocked={stepState.status === "locked"}
          canGoNext={stepState.status === "locked"}
          isBusy={busy}
          onRefine={() => void runLlm("revise")}
          onRegenerate={() => void runLlm("alternatives")}
          onSaveDraft={() => {
            saveDraft();
          }}
          onLock={lockStep}
          onUnlock={() => setUnlockOpen(true)}
          onNext={next}
          onConsistencyCheck={() => void runLlm("consistency_check")}
        />
      )}

      {viewMode === "guided" ? (
        <GuidedInputsPanel
          stepConfig={stepConfig}
          guidedInputs={stepState.guidedInputs}
          onChange={(field, value) => {
            updateStepState((current) => ({
              ...current,
              guidedInputs: {
                ...current.guidedInputs,
                [field]: value,
              },
            }));
          }}
          onGenerate={() => {
            void runLlm("questions_first");
          }}
          isSubmitting={busy}
        />
      ) : (
        <>
          {isFinalStep && (
            <section className="panel final-export-cta">
              <h3>Final Step Complete</h3>
              <p>When you are done reviewing, open the export page to copy or download your build pack.</p>
              <button type="button" onClick={() => navigate(`/project/${projectId}/export`)}>
                Open Final Export
              </button>
            </section>
          )}
          <div className="grid-single">
            <AssistantPanel
              assistantOutput={currentVersion.assistantOutput}
              questionAnswers={stepState.questionAnswers}
              onAnswer={(questionId, answer) => {
                updateStepState((current) => ({
                  ...current,
                  questionAnswers: {
                    ...current.questionAnswers,
                    [questionId]: answer,
                  },
                }));
              }}
              onSubmitAllAnswers={() => {
                const questions = currentVersion.assistantOutput.questions ?? [];
                if (questions.length === 0) {
                  return;
                }
                if (!allQuestionsAnswered) {
                  setError("Please answer every question before submitting.");
                  return;
                }
                setError("");
                void runLlm("revise");
              }}
              canSubmitAllAnswers={allQuestionsAnswered}
              onAcceptAndMoveNext={acceptAndMoveNext}
              acceptLabel={acceptLabel}
              canAcceptAndMoveNext={readyToAccept}
              onImproveCompleteness={() => requestCompletenessRefine(stepState.completeness.missing)}
              canImproveCompleteness={!busy}
              completenessScore={stepState.completeness.score}
              remainingItems={stepState.completeness.missing.length}
            />
          </div>

          <ArtifactPanel
            artifactHumanMd={artifactHumanMd}
            artifactJsonText={artifactJsonText}
            onEditJson={setArtifactJsonText}
            onEditHumanMd={setArtifactHumanMd}
            versions={stepState.versions}
            currentVersionId={stepState.currentVersionId}
            onSelectVersion={(id) => {
              updateStepState((current) => ({ ...current, currentVersionId: id }));
            }}
            jsonError={jsonError}
          />

          <section className="panel">
            <label>
              <span>User Notes / Edits</span>
              <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </label>
          </section>
        </>
      )}

      {error && <p className="error-text">{error}</p>}

      {llmRaw && (
        <section className="panel">
          <button type="button" onClick={() => setShowRaw((value) => !value)}>
            {showRaw ? "Hide" : "Show"} Raw LLM Response
          </button>
          {showRaw && <pre>{llmRaw}</pre>}
          <button type="button" onClick={() => void runLlm("draft", true)}>
            Retry with stricter formatting
          </button>
        </section>
      )}

      {busy && (
        <div className="loading-overlay" role="status" aria-live="polite">
          <div className="loading-card">
            <h3>Working on your spec...</h3>
            <div className="loading-feed">
              {loadingFeed.map((message, index) => (
                <p key={`${message}-${index}`} className="loading-line">
                  {message}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      <ModalConfirm
        open={unlockOpen}
        title="Unlock this step?"
        body="This may invalidate later steps. Later steps will be marked as needs review."
        onCancel={() => setUnlockOpen(false)}
        onConfirm={unlockStep}
      />
    </section>
  );
};
