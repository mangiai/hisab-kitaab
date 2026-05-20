const STEPS = ["Upload", "Analyzing", "Review", "Done"] as const;

export type UploadStep = 1 | 2 | 3 | 4;

export function UploadStepper({ current }: { current: UploadStep }) {
  return (
    <div className="stepper" aria-label="Upload progress">
      {STEPS.map((label, i) => {
        const n = (i + 1) as UploadStep;
        const done = n < current;
        const active = n === current;
        return (
          <div key={label} className="flex items-center">
            {i > 0 && (
              <div className={`stepper-line ${done || active ? "stepper-line-done" : ""}`} />
            )}
            <div className="stepper-step">
              <div
                className={`stepper-dot ${
                  active ? "stepper-dot-active" : done ? "stepper-dot-done" : ""
                }`}
              >
                {done ? "✓" : n}
              </div>
              <span className="stepper-label">{label}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
