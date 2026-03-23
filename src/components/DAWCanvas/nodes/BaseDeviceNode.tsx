import { Handle, Position } from '@xyflow/react';
import { X } from 'lucide-react';
import { ReactNode } from 'react';

export interface BaseDeviceData {
  label: string;
  minimized?: boolean;
  bypassed?: boolean;
  inputs?: string[];
  outputs?: string[];
  [key: string]: any;
}

interface BaseDeviceNodeProps {
  id?: string;
  data: any;
  selected?: boolean;
  children: ReactNode;
  color?: string;
  onDelete?: (id: string) => void;
}

export const BaseDeviceNode = ({
  id,
  data,
  selected,
  children,
  color = 'bg-theme-surface',
  onDelete,
}: BaseDeviceNodeProps) => {
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (id && onDelete) {
      onDelete(id);
    }
  };

  return (
    <div
      className={'rounded border transition-all min-w-[160px] ' +
        (selected ? 'border-theme-primary shadow-lg' : 'border-theme-border shadow-md')}
      style={{ backgroundColor: 'var(--color-device)' }}
    >
      <div
        className="px-2 py-1 border-b border-theme-border rounded-t flex items-center justify-between"
        style={{ backgroundColor: 'var(--color-device-darker)' }}
      >
        <span className="text-[10px] font-semibold uppercase tracking-tight" style={{ color: 'var(--color-text)' }}>
          {data.label}
        </span>
        <div className="flex gap-1">
          <button
            className="w-4 h-4 rounded flex items-center justify-center transition-colors nodrag"
            style={{
              backgroundColor: 'var(--color-button)',
              color: 'var(--color-text)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#ef4444'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--color-button)'}
            onClick={handleDelete}
          >
            <X size={10} />
          </button>
        </div>
      </div>

      {!data.minimized && (
        <div className="p-2">
          {children}
        </div>
      )}

      {data.inputs?.map((inputId, index) => (
        <Handle
          key={inputId}
          type="target"
          position={Position.Left}
          id={inputId}
          style={{
            top: ((index + 1) / (data.inputs.length + 1) * 100) + '%',
            background: 'var(--color-handle-input)',
            width: 8,
            height: 8,
            border: '1px solid var(--color-border)',
          }}
        />
      ))}

      {data.outputs?.map((outputId, index) => (
        <Handle
          key={outputId}
          type="source"
          position={Position.Right}
          id={outputId}
          style={{
            top: ((index + 1) / (data.outputs.length + 1) * 100) + '%',
            background: 'var(--color-handle-output)',
            width: 8,
            height: 8,
            border: '1px solid var(--color-border)',
          }}
        />
      ))}

      {data.bypassed && (
        <div className="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm rounded flex items-center justify-center pointer-events-none">
          <span className="font-bold text-xs" style={{ color: 'var(--color-text)' }}>BYPASSED</span>
        </div>
      )}
    </div>
  );
};
