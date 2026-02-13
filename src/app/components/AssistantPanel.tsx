import type { AssistantOutput } from "../types";

interface AssistantPanelProps {
  assistantOutput: AssistantOutput;
  questionAnswers: Record<string, string>;
  onAnswer: (questionId: string, answer: string) => void;
  onSubmitAllAnswers: () => void;
  canSubmitAllAnswers: boolean;
  onAcceptAndMoveNext: () => void;
  acceptLabel: string;
  canAcceptAndMoveNext: boolean;
  onImproveCompleteness: () => void;
  canImproveCompleteness: boolean;
  completenessScore: number;
  remainingItems: number;
}

export const AssistantPanel = ({
  assistantOutput,
  questionAnswers,
  onAnswer,
  onSubmitAllAnswers,
  canSubmitAllAnswers,
  onAcceptAndMoveNext,
  acceptLabel,
  canAcceptAndMoveNext,
  onImproveCompleteness,
  canImproveCompleteness,
  completenessScore,
  remainingItems,
}: AssistantPanelProps) => {
  return (
    <section className="panel">
      <h2>Assistant</h2>
      <div className="assistant-grid">
        <div>
          <h3>Questions</h3>
          <div className="stack-gap">
            {(assistantOutput.questions ?? []).map((question) => (
              <div key={question.id} className="question-card">
                <p>{question.question}</p>
                {question.choices && question.choices.length > 0 && (
                  <div className="chip-list">
                    {question.choices.map((choice) => (
                      <button
                        key={`${question.id}-${choice}`}
                        type="button"
                        className={questionAnswers[question.id] === choice ? "chip selected" : "chip"}
                        onClick={() => onAnswer(question.id, choice)}
                      >
                        {choice}
                      </button>
                    ))}
                  </div>
                )}
                <textarea
                  rows={3}
                  placeholder="Write your answer"
                  value={questionAnswers[question.id] ?? ""}
                  onChange={(e) => onAnswer(question.id, e.target.value)}
                />
              </div>
            ))}
            {assistantOutput.questions.length > 0 && (
              <button type="button" onClick={onSubmitAllAnswers} disabled={!canSubmitAllAnswers}>
                Submit All Answers and Refine
              </button>
            )}
          </div>
        </div>

        <div>
          <h3>Current Summary</h3>
          <ul>
            {(assistantOutput.understanding_summary ?? []).map((line, idx) => (
              <li key={`summary-${idx}`}>{line}</li>
            ))}
          </ul>
          {canAcceptAndMoveNext && (
            <button type="button" onClick={onAcceptAndMoveNext}>
              {acceptLabel}
            </button>
          )}
          <div className="summary-completeness">
            <p>
              <strong>Completeness:</strong> {completenessScore}%
            </p>
            <progress max={100} value={completenessScore} />
            {remainingItems > 0 && (
              <>
                <p>We need a little more detail before moving on. Submit answers to continue.</p>
                <button type="button" onClick={onImproveCompleteness} disabled={!canImproveCompleteness}>
                  Improve completeness
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
