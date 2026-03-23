import { useEffect, useState } from 'react';

interface KeyboardProps {
  onNoteOn: (note: number, velocity: number) => void;
  onNoteOff: (note: number) => void;
}

const KEYBOARD_MAP: Record<string, number> = {
  'a': 60, 'w': 61, 's': 62, 'e': 63, 'd': 64, 'f': 65, 't': 66,
  'g': 67, 'y': 68, 'h': 69, 'u': 70, 'j': 71, 'k': 72, 'o': 73,
  'l': 74, 'p': 75, ';': 76
};

export const Keyboard = ({ onNoteOn, onNoteOff }: KeyboardProps) => {
  const [activeNotes, setActiveNotes] = useState<Set<number>>(new Set());

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const note = KEYBOARD_MAP[e.key.toLowerCase()];
      if (note && !activeNotes.has(note)) {
        setActiveNotes(prev => new Set(prev).add(note));
        onNoteOn(note, 100);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const note = KEYBOARD_MAP[e.key.toLowerCase()];
      if (note) {
        setActiveNotes(prev => {
          const next = new Set(prev);
          next.delete(note);
          return next;
        });
        onNoteOff(note);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [activeNotes, onNoteOn, onNoteOff]);

  const renderKey = (note: number, isBlack: boolean, keyLabel: string) => {
    const isActive = activeNotes.has(note);
    return (
      <div
        key={note}
        className={
          'relative cursor-pointer select-none transition-colors nodrag ' +
          (isBlack
            ? 'w-5 h-12 bg-gray-900 border border-gray-700 -mx-2.5 z-10 ' +
              (isActive ? 'bg-blue-600' : '')
            : 'w-7 h-20 bg-white border border-gray-400 ' +
              (isActive ? 'bg-blue-200' : ''))
        }
        onMouseDown={(e) => {
          e.stopPropagation(); // Prevent React Flow drag
          setActiveNotes(prev => new Set(prev).add(note));
          onNoteOn(note, 100);
        }}
        onMouseUp={(e) => {
          e.stopPropagation();
          setActiveNotes(prev => {
            const next = new Set(prev);
            next.delete(note);
            return next;
          });
          onNoteOff(note);
        }}
        onMouseLeave={(e) => {
          e.stopPropagation();
          if (activeNotes.has(note)) {
            setActiveNotes(prev => {
              const next = new Set(prev);
              next.delete(note);
              return next;
            });
            onNoteOff(note);
          }
        }}
      >
        <div className="absolute bottom-1 left-0 right-0 text-center text-[8px] text-gray-500">
          {keyLabel}
        </div>
      </div>
    );
  };

  return (
    <div className="flex items-end justify-center py-2 nodrag">
      {renderKey(60, false, 'A')}
      {renderKey(61, true, 'W')}
      {renderKey(62, false, 'S')}
      {renderKey(63, true, 'E')}
      {renderKey(64, false, 'D')}
      {renderKey(65, false, 'F')}
      {renderKey(66, true, 'T')}
      {renderKey(67, false, 'G')}
      {renderKey(68, true, 'Y')}
      {renderKey(69, false, 'H')}
      {renderKey(70, true, 'U')}
      {renderKey(71, false, 'J')}
      {renderKey(72, false, 'K')}
    </div>
  );
};
