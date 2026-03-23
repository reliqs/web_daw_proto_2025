interface StepSequencerProps {
  steps: boolean[];
  onToggleStep: (step: number) => void;
  currentStep?: number;
  labels?: string[];
}

export const StepSequencer = ({ steps, onToggleStep, currentStep = -1, labels }: StepSequencerProps) => {
  return (
    <div className="flex flex-col gap-1">
      {labels && (
        <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}>
          {steps.map((_, i) => (
            <div
              key={i}
              className="text-[7px] text-gray-500 text-center font-mono"
            >
              {(i + 1).toString().padStart(2, '0')}
            </div>
          ))}
        </div>
      )}
      <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${steps.length}, 1fr)` }}>
        {steps.map((active, i) => (
          <button
            key={i}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => onToggleStep(i)}
            className={
              'w-6 h-6 rounded transition-all nodrag ' +
              (active
                ? i === currentStep
                  ? 'bg-green-400 scale-110 shadow-lg'
                  : 'bg-blue-500 hover:bg-blue-400'
                : i === currentStep
                ? 'bg-gray-600 scale-110'
                : 'bg-gray-700 hover:bg-gray-600')
            }
          />
        ))}
      </div>
    </div>
  );
};
