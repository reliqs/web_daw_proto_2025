import { useState, useEffect, useCallback } from 'react';
import { useAudioEngineStore } from '../../stores/audioEngineStore';

interface DrumTrack {
  id: string;
  label: string;
  steps: boolean[];
  color: string;
}

interface DrumSequencerProps {
  tracks: DrumTrack[];
  onUpdateTrack: (trackId: string, steps: boolean[]) => void;
  currentStep?: number;
}

export const DrumSequencer = ({ tracks, onUpdateTrack, currentStep = -1 }: DrumSequencerProps) => {
  const isPlaying = useAudioEngineStore((state) => state.isPlaying);
  const toggleStep = (trackId: string, step: number) => {
    const track = tracks.find((t) => t.id === trackId);
    if (track) {
      const newSteps = [...track.steps];
      newSteps[step] = !newSteps[step];
      onUpdateTrack(trackId, newSteps);
    }
  };

  return (
    <div className="flex flex-col gap-1.5 p-2 bg-gray-900 rounded">
      <div className="text-[8px] text-center text-gray-500 mb-1">
        {isPlaying ? '▶ Playing (use transport controls)' : '⏸ Paused (use transport controls)'}
      </div>
      {tracks.map((track) => (
        <div key={track.id} className="flex items-center gap-2">
          <div className={`text-[8px] font-bold w-12 ${track.color}`}>
            {track.label}
          </div>
          <div className="grid gap-0.5" style={{ gridTemplateColumns: 'repeat(16, 1fr)' }}>
            {track.steps.map((active, i) => (
              <button
                key={i}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => toggleStep(track.id, i)}
                className={
                  'w-5 h-5 rounded transition-all nodrag ' +
                  (active
                    ? i === currentStep
                      ? `${track.color.replace('text-', 'bg-')} scale-110 shadow-lg brightness-125 ring-2 ring-white`
                      : `${track.color.replace('text-', 'bg-')} hover:brightness-110`
                    : i === currentStep
                    ? 'bg-gray-600 scale-110 ring-2 ring-gray-400'
                    : 'bg-gray-800 hover:bg-gray-700') +
                  (i % 4 === 0 ? ' border-l border-gray-600' : '')
                }
              />
            ))}
          </div>
        </div>
      ))}
      <div className="grid gap-0.5 ml-14" style={{ gridTemplateColumns: 'repeat(16, 1fr)' }}>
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
  );
};
