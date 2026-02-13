interface StepFooterBarProps {
  isLocked: boolean;
  canGoNext: boolean;
  isBusy: boolean;
  onRefine: () => void;
  onRegenerate: () => void;
  onSaveDraft: () => void;
  onLock: () => void;
  onUnlock: () => void;
  onNext: () => void;
  onConsistencyCheck: () => void;
}

export const StepFooterBar = ({
  isLocked,
  canGoNext,
  isBusy,
  onRefine,
  onRegenerate,
  onSaveDraft,
  onLock,
  onUnlock,
  onNext,
  onConsistencyCheck,
}: StepFooterBarProps) => {
  return (
    <footer className="step-footer">
      <button type="button" disabled={isBusy} onClick={onRefine}>
        Refine
      </button>
      <button type="button" disabled={isBusy} onClick={onRegenerate}>
        Regenerate Alternatives
      </button>
      <button type="button" disabled={isBusy} onClick={onSaveDraft}>
        Save Draft
      </button>
      {!isLocked ? (
        <button type="button" disabled={isBusy} onClick={onLock}>
          Lock Step
        </button>
      ) : (
        <button type="button" disabled={isBusy} onClick={onUnlock}>
          Unlock Step
        </button>
      )}
      <button type="button" disabled={isBusy} onClick={onConsistencyCheck}>
        Run Consistency Check
      </button>
      <button type="button" disabled={!canGoNext || isBusy} onClick={onNext}>
        Next
      </button>
    </footer>
  );
};
