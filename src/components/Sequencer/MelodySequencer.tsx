import { useAudioEngineStore } from '../../stores/audioEngineStore';

interface MelodySequencerProps {
  notes: (number | null)[]; // MIDI note numbers or null
  onUpdateNote: (step: number, note: number | null) => void;
  currentStep?: number;
  noteRange?: { min: number; max: number };
}

export const MelodySequencer = ({
  notes,
  onUpdateNote,
  currentStep = -1,
  noteRange = { min: 48, max: 72 } // C3 to C5
}: MelodySequencerProps) => {
  const isPlaying = useAudioEngineStore((state) => state.isPlaying);
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  const getNoteRows = () => {
    const rows = [];
    for (let note = noteRange.max; note >= noteRange.min; note--) {
      const noteName = noteNames[note % 12];
      const octave = Math.floor(note / 12) - 1;
      const isWhiteKey = !noteName.includes('#');
      rows.push({ note, label: `${noteName}${octave}`, isWhiteKey });
    }
    return rows;
  };

  const noteRows = getNoteRows();

  const toggleNote = (step: number, note: number) => {
    if (notes[step] === note) {
      onUpdateNote(step, null);
    } else {
      onUpdateNote(step, note);
    }
  };

  return (
    <div className="flex flex-col gap-0 p-2 bg-gray-900 rounded overflow-auto max-h-64">
      <div className="text-[8px] text-center text-gray-500 mb-1">
        {isPlaying ? '▶ Playing (use transport controls)' : '⏸ Paused (use transport controls)'}
      </div>
      <div className="flex">
        <div className="w-8 flex-shrink-0" />
        <div className="grid gap-0.5" style={{ gridTemplateColumns: 'repeat(16, 1fr)' }}>
          {Array.from({ length: 16 }).map((_, i) => (
            <div
              key={i}
              className={
                'text-[7px] text-center font-mono w-5 transition-all ' +
                (i === currentStep ? 'text-green-400 font-bold' : 'text-gray-500')
              }
            >
              {(i + 1).toString().padStart(2, '0')}
            </div>
          ))}
        </div>
      </div>
      {noteRows.map((row) => (
        <div key={row.note} className="flex items-center">
          <div className={`text-[7px] font-mono w-8 text-right pr-1 ${row.isWhiteKey ? 'text-gray-400' : 'text-gray-600'}`}>
            {row.label}
          </div>
          <div className="grid gap-0.5" style={{ gridTemplateColumns: 'repeat(16, 1fr)' }}>
            {notes.map((activeNote, step) => {
              const isActive = activeNote === row.note;
              const isCurrent = step === currentStep;
              return (
                <button
                  key={step}
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => toggleNote(step, row.note)}
                  className={
                    'w-5 h-4 transition-all nodrag relative ' +
                    (row.isWhiteKey ? '' : 'opacity-50 ') +
                    (isActive
                      ? isCurrent
                        ? 'bg-green-400 scale-110 shadow-lg rounded ring-2 ring-green-300'
                        : 'bg-blue-500 hover:bg-blue-400 rounded'
                      : isCurrent
                      ? 'bg-gray-600 scale-105 rounded-sm ring-2 ring-gray-400'
                      : 'bg-gray-800 hover:bg-gray-700 rounded-sm') +
                    (step % 4 === 0 ? ' border-l border-gray-700' : '')
                  }
                />
              );
            })}
          </div>
        </div>
      ))}
      <div className="flex mt-1">
        <div className="w-8 flex-shrink-0" />
        <div className="grid gap-0.5" style={{ gridTemplateColumns: 'repeat(16, 1fr)' }}>
          {Array.from({ length: 16 }).map((_, i) => (
            <div
              key={i}
              className="text-[7px] text-gray-600 text-center font-mono w-5"
            >
              {i % 4 === 0 ? ((i / 4) + 1).toString() : ''}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
