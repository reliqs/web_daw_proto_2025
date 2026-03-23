import React from 'react';
import { Play, Pause, Square, Volume2 } from 'lucide-react';
import { useAudioEngineStore } from '../../stores/audioEngineStore';

export const Transport: React.FC = () => {
  const isPlaying = useAudioEngineStore((state) => state.isPlaying);
  const tempo = useAudioEngineStore((state) => state.tempo);
  const setPlaying = useAudioEngineStore((state) => state.setPlaying);
  const setTempo = useAudioEngineStore((state) => state.setTempo);
  const context = useAudioEngineStore((state) => state.context);
  const masterGain = useAudioEngineStore((state) => state.masterGain);

  const testAudio = async () => {
    if (!context || !masterGain) {
      console.error('❌ No audio context or master gain!');
      return;
    }

    if (context.state === 'suspended') {
      console.log('▶️ Resuming audio context...');
      await context.resume();
    }

    console.log('🔊 Testing audio... Context state:', context.state);
    const osc = context.createOscillator();
    const gain = context.createGain();

    osc.frequency.value = 440;
    osc.type = 'sine';
    gain.gain.value = 0.3;

    osc.connect(gain);
    gain.connect(masterGain);

    console.log('✓ Test tone connected to master gain');
    osc.start();
    setTimeout(() => {
      osc.stop();
      console.log('✓ Test tone stopped');
    }, 500);
  };

  return (
    <div className="h-9 bg-gray-900 border-b border-gray-700 flex items-center px-2 gap-2 z-50">
      <div className="flex gap-1">
        <button
          className={'w-7 h-7 rounded flex items-center justify-center transition-colors ' +
            (isPlaying ? 'bg-blue-600 hover:bg-blue-500' : 'bg-gray-700 hover:bg-gray-600')}
          onClick={() => setPlaying(!isPlaying)}
        >
          {isPlaying ? <Pause size={14} className="text-white" /> : <Play size={14} className="text-white" />}
        </button>

        <button
          className="w-7 h-7 bg-gray-700 hover:bg-gray-600 rounded flex items-center justify-center transition-colors"
          onClick={() => setPlaying(false)}
        >
          <Square size={14} className="text-white" />
        </button>

        <button
          className="w-7 h-7 bg-green-700 hover:bg-green-600 rounded flex items-center justify-center transition-colors"
          onClick={testAudio}
          title="Test Audio (440Hz sine wave)"
        >
          <Volume2 size={14} className="text-white" />
        </button>
      </div>

      <div className="flex items-center gap-1 px-2 border-l border-gray-700">
        <label className="text-white text-[10px] font-semibold">BPM</label>
        <input
          type="number"
          value={tempo}
          onChange={(e) => setTempo(Number(e.target.value))}
          className="w-12 px-1 py-0.5 bg-gray-800 border border-gray-600 rounded text-white text-[10px] text-center"
          min={20}
          max={300}
        />
      </div>

      <div className="flex-1 text-center">
        <h1 className="text-white font-bold text-xs">MODULAR WEB DAW</h1>
      </div>
    </div>
  );
};
