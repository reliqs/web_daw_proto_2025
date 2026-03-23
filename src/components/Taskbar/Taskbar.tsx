import React from 'react';
import { Volume2, VolumeX, Palette, Cable } from 'lucide-react';
import { useAudioEngineStore } from '../../stores/audioEngineStore';
import { useSettingsStore } from '../../stores/settingsStore';

export const Taskbar: React.FC = () => {
  const masterMuted = useAudioEngineStore((state) => state.masterMuted);
  const masterVolume = useAudioEngineStore((state) => state.masterVolume);
  const toggleMasterMute = useAudioEngineStore((state) => state.toggleMasterMute);
  const setMasterVolume = useAudioEngineStore((state) => state.setMasterVolume);

  const colorScheme = useSettingsStore((state) => state.colorScheme);
  const cableStyle = useSettingsStore((state) => state.cableStyle);
  const setColorScheme = useSettingsStore((state) => state.setColorScheme);
  const setCableStyle = useSettingsStore((state) => state.setCableStyle);

  const colorSchemes = [
    { value: 'dark', label: 'Dark' },
    { value: 'nord', label: 'Nord' },
    { value: 'synthwave', label: 'Synthwave' },
    { value: 'light', label: 'Light' },
    { value: 'monochrome', label: 'Mono' },
    { value: 'minimal', label: 'Minimal' },
  ] as const;

  const cableStyles = [
    { value: 'smooth', label: 'Smooth' },
    { value: 'angular', label: 'Angular' },
    { value: 'straight', label: 'Straight' },
  ] as const;

  return (
    <div className="h-8 bg-gray-900 border-t border-gray-700 flex items-center justify-between px-2 z-50">
      <div className="text-white text-[10px] font-medium">
        Web DAW v1.0
      </div>

      <div className="flex items-center gap-4">
        {/* Color Scheme */}
        <div className="flex items-center gap-1">
          <Palette size={12} className="text-gray-400" />
          <select
            value={colorScheme}
            onChange={(e) => setColorScheme(e.target.value as any)}
            className="bg-gray-800 text-white text-[9px] px-1 py-0.5 rounded border border-gray-700 focus:outline-none focus:border-blue-500"
          >
            {colorSchemes.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>

        {/* Cable Style */}
        <div className="flex items-center gap-1">
          <Cable size={12} className="text-gray-400" />
          <select
            value={cableStyle}
            onChange={(e) => setCableStyle(e.target.value as any)}
            className="bg-gray-800 text-white text-[9px] px-1 py-0.5 rounded border border-gray-700 focus:outline-none focus:border-blue-500"
          >
            {cableStyles.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>

        {/* Master Volume */}
        <div className="flex items-center gap-2">
          <button
            className={'w-6 h-6 rounded flex items-center justify-center transition-colors ' +
              (masterMuted ? 'bg-red-600 hover:bg-red-500' : 'bg-gray-700 hover:bg-gray-600')}
            onClick={toggleMasterMute}
          >
            {masterMuted ? <VolumeX size={12} className="text-white" /> : <Volume2 size={12} className="text-white" />}
          </button>

          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={masterVolume}
            onChange={(e) => setMasterVolume(Number(e.target.value))}
            className="w-20 h-1"
          />

          <div className="text-white text-[9px] font-mono w-8">
            {Math.round(masterVolume * 100)}%
          </div>
        </div>
      </div>
    </div>
  );
};
