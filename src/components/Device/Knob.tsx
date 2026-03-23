import React, { useState, useRef, useEffect } from 'react';

interface KnobProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  unit?: string;
  options?: string[];
}

export const Knob: React.FC<KnobProps> = ({
  label,
  value,
  onChange,
  min,
  max,
  unit = '',
  options = [],
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef(0);
  const startValueRef = useRef(0);

  const normalizedValue = (value - min) / (max - min);
  const rotation = -140 + normalizedValue * 280;

  const formatValue = (val: number): string => {
    if (options.length > 0) {
      const index = Math.round(val);
      return options[index] || '';
    }
    if (Math.abs(val) >= 1000) {
      return (val / 1000).toFixed(1) + 'k' + unit;
    }
    return val.toFixed(2) + unit;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent React Flow from dragging the node
    setIsDragging(true);
    startYRef.current = e.clientY;
    startValueRef.current = value;
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      
      const delta = startYRef.current - e.clientY;
      const range = max - min;
      const sensitivity = range / 200;
      const newValue = Math.max(min, Math.min(max, startValueRef.current + delta * sensitivity));
      
      onChange(newValue);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, min, max, onChange]);

  return (
    <div className="flex flex-col items-center gap-0.5 nodrag">
      <div
        className="relative w-8 h-8 rounded-full bg-gray-800 border border-gray-600 cursor-ns-resize select-none nodrag"
        onMouseDown={handleMouseDown}
      >
        <div
          className="absolute inset-1 rounded-full bg-gradient-to-br from-gray-700 to-gray-900"
          style={{ transform: 'rotate(' + rotation + 'deg)' }}
        >
          <div className="absolute top-0.5 left-1/2 w-0.5 h-2 bg-blue-500 -translate-x-1/2" />
        </div>
      </div>
      <div className="text-[9px] font-medium text-gray-400 uppercase tracking-tight">{label}</div>
      <div className="text-[8px] text-gray-300 font-mono">{formatValue(value)}</div>
    </div>
  );
};
