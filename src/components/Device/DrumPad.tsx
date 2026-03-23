import { useState } from 'react';

interface DrumPadProps {
  label: string;
  color: string;
  keyLabel: string;
  onTrigger: () => void;
}

export const DrumPad = ({ label, color, keyLabel, onTrigger }: DrumPadProps) => {
  const [isActive, setIsActive] = useState(false);

  const handleTrigger = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent React Flow drag
    setIsActive(true);
    onTrigger();
    setTimeout(() => setIsActive(false), 100);
  };

  return (
    <button
      className={
        'relative w-16 h-16 rounded border-2 transition-all font-bold text-white flex flex-col items-center justify-center nodrag ' +
        (isActive
          ? 'border-white shadow-lg scale-95 ' + color
          : 'border-gray-600 ' + color + ' opacity-80 hover:opacity-100')
      }
      onMouseDown={handleTrigger}
    >
      <div className="text-[10px] font-semibold">{label}</div>
      <div className="absolute bottom-1 text-[8px] opacity-60">{keyLabel}</div>
    </button>
  );
};
