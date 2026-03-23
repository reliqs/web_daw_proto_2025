import React, { useEffect, useState } from 'react';
import { useAudioEngineStore } from '../../stores/audioEngineStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { DAWCanvas } from '../DAWCanvas/DAWCanvas';
import { Transport } from '../Transport/Transport';
import { Taskbar } from '../Taskbar/Taskbar';
import { Volume2 } from 'lucide-react';

export const Desktop: React.FC = () => {
  const wallpaper = useSettingsStore((state) => state.wallpaper);
  const colorScheme = useSettingsStore((state) => state.colorScheme);
  const initializeAudio = useAudioEngineStore((state) => state.initialize);
  const isInitialized = useAudioEngineStore((state) => state.isInitialized);
  const context = useAudioEngineStore((state) => state.context);
  const [showStartButton, setShowStartButton] = useState(true);

  const handleStart = async () => {
    await initializeAudio();
    if (context && context.state === 'suspended') {
      await context.resume();
    }
    setShowStartButton(false);
  };

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden flex flex-col theme-${colorScheme}`}
      style={{
        backgroundImage: wallpaper ? 'url(' + wallpaper + ')' : undefined,
        backgroundColor: wallpaper ? undefined : 'var(--color-background)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {showStartButton && !isInitialized && (
        <div className="absolute inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center">
          <button
            onClick={handleStart}
            className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-4 px-8 rounded-lg text-lg flex items-center gap-3 transition-all transform hover:scale-105 shadow-xl"
          >
            <Volume2 size={24} />
            Click to Start Audio
          </button>
        </div>
      )}

      <Transport />

      <div className="flex-1 relative">
        <DAWCanvas />
      </div>

      <Taskbar />
    </div>
  );
};
