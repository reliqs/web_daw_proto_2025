import { NodeProps } from '@xyflow/react';
import { useEffect, useRef, useState } from 'react';
import { BaseDeviceNode } from './BaseDeviceNode';
import { useAudioEngineStore } from '../../../stores/audioEngineStore';
import { Upload, Play, Square } from 'lucide-react';

interface SamplerNodeProps extends NodeProps {
  onDelete?: (id: string) => void;
}

export const SamplerNode = (props: SamplerNodeProps) => {
  const context = useAudioEngineStore((state) => state.context);
  const registerDeviceNode = useAudioEngineStore((state) => state.registerDeviceNode);
  const samplerOutputRef = useRef<GainNode | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const [fileName, setFileName] = useState<string>('No file loaded');
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [volume, setVolume] = useState(0.8);

  // Initialize sampler output
  useEffect(() => {
    if (context && !samplerOutputRef.current) {
      console.log('🎵 Initializing sampler output...');
      samplerOutputRef.current = context.createGain();
      samplerOutputRef.current.gain.value = volume;

      registerDeviceNode(props.id, samplerOutputRef.current);
      console.log('✓ Sampler output registered');
    }
  }, [context, props.id, registerDeviceNode]);

  // Update volume
  useEffect(() => {
    if (samplerOutputRef.current && context) {
      samplerOutputRef.current.gain.setValueAtTime(volume, context.currentTime);
    }
  }, [volume, context]);

  const loadAudioFile = async (file: File) => {
    if (!context) {
      console.warn('⚠️ Audio context not ready');
      return;
    }

    try {
      console.log('📂 Loading audio file:', file.name);
      const arrayBuffer = await file.arrayBuffer();
      const audioBuffer = await context.decodeAudioData(arrayBuffer);
      audioBufferRef.current = audioBuffer;
      setFileName(file.name);
      console.log('✓ Audio file loaded:', file.name, `(${audioBuffer.duration.toFixed(2)}s)`);
    } catch (error) {
      console.error('✗ Failed to load audio file:', error);
      setFileName('Load failed');
    }
  };

  const handleFileInput = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'audio/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        loadAudioFile(file);
      }
    };
    input.click();
  };

  const playAudio = async () => {
    if (!context || !audioBufferRef.current || !samplerOutputRef.current) {
      console.warn('⚠️ Audio context, buffer, or output not ready');
      return;
    }

    // Resume context if suspended
    if (context.state === 'suspended') {
      console.log('▶️ Resuming audio context...');
      await context.resume();
    }

    // Stop existing playback
    if (sourceRef.current) {
      sourceRef.current.stop();
      sourceRef.current.disconnect();
    }

    // Create new source
    const source = context.createBufferSource();
    source.buffer = audioBufferRef.current;
    source.loop = loop;
    source.connect(samplerOutputRef.current);

    source.onended = () => {
      if (!loop) {
        setIsPlaying(false);
      }
    };

    source.start();
    sourceRef.current = source;
    setIsPlaying(true);
    console.log('▶️ Playing sample:', fileName);
  };

  const stopAudio = () => {
    if (sourceRef.current) {
      sourceRef.current.stop();
      sourceRef.current.disconnect();
      sourceRef.current = null;
      setIsPlaying(false);
      console.log('⏹️ Stopped sample');
    }
  };

  return (
    <BaseDeviceNode {...props} onDelete={props.onDelete}>
      <div className="flex flex-col gap-2 p-2">
        <button
          onMouseDown={(e) => e.stopPropagation()}
          onClick={handleFileInput}
          className="flex items-center justify-center gap-2 w-full py-2 rounded text-[10px] font-bold transition-colors nodrag"
          style={{
            backgroundColor: 'var(--color-button)',
            color: 'var(--color-text)'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-button-hover)'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--color-button)'}
        >
          <Upload size={12} />
          LOAD FILE
        </button>

        <div className="text-[8px] text-gray-400 text-center truncate px-1" title={fileName}>
          {fileName}
        </div>

        {audioBufferRef.current && (
          <>
            <div className="flex gap-1">
              <button
                onMouseDown={(e) => e.stopPropagation()}
                onClick={isPlaying ? stopAudio : playAudio}
                className={
                  'flex items-center justify-center gap-1 flex-1 py-2 rounded text-[10px] font-bold transition-colors nodrag ' +
                  (isPlaying ? 'bg-red-600 hover:bg-red-500' : 'bg-green-600 hover:bg-green-500')
                }
              >
                {isPlaying ? (
                  <>
                    <Square size={12} />
                    STOP
                  </>
                ) : (
                  <>
                    <Play size={12} />
                    PLAY
                  </>
                )}
              </button>
            </div>

            <label className="flex items-center gap-2 text-[9px] text-gray-300 nodrag cursor-pointer">
              <input
                type="checkbox"
                checked={loop}
                onChange={(e) => {
                  e.stopPropagation();
                  setLoop(e.target.checked);
                }}
                onMouseDown={(e) => e.stopPropagation()}
                className="nodrag"
              />
              Loop
            </label>

            <div className="flex flex-col gap-1">
              <label className="text-[8px] text-gray-400">VOLUME</label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                onMouseDown={(e) => e.stopPropagation()}
                className="w-full nodrag"
              />
              <div className="text-[7px] text-gray-500 text-center">
                {Math.round(volume * 100)}%
              </div>
            </div>
          </>
        )}
      </div>
    </BaseDeviceNode>
  );
};
