interface FaderProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

export const Fader = ({ label, value, onChange, min = 0, max = 1 }: FaderProps) => {
  return (
    <div
      className="flex flex-col items-center gap-1 nodrag"
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
    >
      <input
        type="range"
        min={min}
        max={max}
        step="0.01"
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-20 w-2 appearance-none bg-gray-700 rounded cursor-pointer nodrag"
        style={{
          writingMode: 'vertical-lr',
          direction: 'rtl',
          WebkitAppearance: 'slider-vertical',
        } as React.CSSProperties}
      />
      <div className="text-[9px] text-gray-300 font-mono">
        {Math.round(value * 100)}%
      </div>
      <div className="text-[8px] text-gray-400 uppercase">{label}</div>
    </div>
  );
};
