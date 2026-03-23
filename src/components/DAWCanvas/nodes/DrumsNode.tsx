import { NodeProps } from '@xyflow/react';
import { useEffect, useRef, useState } from 'react';
import { BaseDeviceNode } from './BaseDeviceNode';
import { DrumPad } from '../../Device/DrumPad';
import { DrumSamples, DrumParams } from '../../../audio/DrumSamples';
import { useAudioEngineStore } from '../../../stores/audioEngineStore';
import { DrumSequencer } from '../../Sequencer/DrumSequencer';
import { Knob } from '../../Device/Knob';

interface DrumTrack {
  id: string;
  label: string;
  steps: boolean[];
  color: string;
  params: DrumParams;
}

interface DrumsNodeProps extends NodeProps {
  onDelete?: (id: string) => void;
}

export const DrumsNode = (props: DrumsNodeProps) => {
  const context = useAudioEngineStore((state) => state.context);
  const sequencer = useAudioEngineStore((state) => state.sequencer);
  const registerDeviceNode = useAudioEngineStore((state) => state.registerDeviceNode);
  const unregisterDeviceNode = useAudioEngineStore((state) => state.unregisterDeviceNode);
  const drumsOutputRef = useRef<GainNode | null>(null);
  const drumSamplesRef = useRef<DrumSamples | null>(null);

  const [showSequencer, setShowSequencer] = useState(false);
  const [showParams, setShowParams] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [tracks, setTracks] = useState<DrumTrack[]>([
    { id: 'kick', label: 'KICK', steps: new Array(16).fill(false), color: 'text-red-400', params: { pitch: 150, decay: 0.5 } },
    { id: 'snare', label: 'SNARE', steps: new Array(16).fill(false), color: 'text-orange-400', params: { pitch: 200, decay: 0.2, tone: 1000 } },
    { id: 'hihat', label: 'HIHAT', steps: new Array(16).fill(false), color: 'text-yellow-400', params: { decay: 0.1, tone: 7000 } },
    { id: 'clap', label: 'CLAP', steps: new Array(16).fill(false), color: 'text-pink-400', params: { decay: 0.15, tone: 1500 } },
    { id: 'openhat', label: 'OPHAT', steps: new Array(16).fill(false), color: 'text-lime-400', params: { decay: 0.5, tone: 6000 } },
    { id: 'tom', label: 'TOM', steps: new Array(16).fill(false), color: 'text-cyan-400', params: { pitch: 120, decay: 0.3 } },
    { id: 'rim', label: 'RIM', steps: new Array(16).fill(false), color: 'text-purple-400', params: { pitch: 400, decay: 0.05 } },
    { id: 'cowbell', label: 'COWBEL', steps: new Array(16).fill(false), color: 'text-green-400', params: { pitch: 800, decay: 0.5 } },
  ]);

  useEffect(() => {
    if (context && !drumsOutputRef.current) {
      console.log('🥁 Initializing drums output...');
      drumsOutputRef.current = context.createGain();
      drumsOutputRef.current.gain.value = 0.6;
      drumSamplesRef.current = new DrumSamples(context);

      // Register this device's output node
      registerDeviceNode(props.id, drumsOutputRef.current);
      console.log('✓ Drums output registered');
    }

    // Don't unregister on unmount - causes issues with React strict mode
  }, [context, props.id, registerDeviceNode]);

  // Register sequencer tracks
  useEffect(() => {
    if (!sequencer || !drumSamplesRef.current || !drumsOutputRef.current || !context) return;

    const drumSamples = drumSamplesRef.current;
    const output = drumsOutputRef.current;

    // Add a playhead track that fires on every step to update UI
    sequencer.addTrack(`${props.id}-playhead`, (step, time) => {
      setCurrentStep(step);
    }, new Array(16).fill(true)); // All steps enabled

    tracks.forEach((track) => {
      sequencer.addTrack(`${props.id}-${track.id}`, (step, time) => {
        // Resume context if suspended
        if (context.state === 'suspended') {
          context.resume();
        }
        playDrumWithParams(track.id, track.params);
      }, track.steps);
    });

    return () => {
      sequencer.removeTrack(`${props.id}-playhead`);
      tracks.forEach((track) => {
        sequencer.removeTrack(`${props.id}-${track.id}`);
      });
    };
  }, [sequencer, context, props.id, tracks]);

  // Update sequencer when tracks change
  useEffect(() => {
    if (!sequencer) return;
    tracks.forEach((track) => {
      sequencer.updateTrackSteps(`${props.id}-${track.id}`, track.steps);
    });
  }, [tracks, sequencer, props.id]);

  const updateTrack = (trackId: string, steps: boolean[]) => {
    setTracks((prev) =>
      prev.map((track) => (track.id === trackId ? { ...track, steps } : track))
    );
  };

  const updateDrumParam = (drumId: string, param: keyof DrumParams, value: number) => {
    setTracks((prev) =>
      prev.map((track) =>
        track.id === drumId
          ? { ...track, params: { ...track.params, [param]: value } }
          : track
      )
    );
  };

  const playDrumWithParams = (drumId: string, params: DrumParams) => {
    if (!drumsOutputRef.current || !drumSamplesRef.current) return;

    const drumSamples = drumSamplesRef.current;
    const output = drumsOutputRef.current;

    switch (drumId) {
      case 'kick':
        drumSamples.playKick(output, params);
        break;
      case 'snare':
        drumSamples.playSnare(output, params);
        break;
      case 'hihat':
        drumSamples.playHihat(output, params);
        break;
      case 'clap':
        drumSamples.playClap(output, params);
        break;
      case 'openhat':
        drumSamples.playOpenHat(output, params);
        break;
      case 'tom':
        drumSamples.playTom(output, params);
        break;
      case 'rim':
        drumSamples.playRim(output, params);
        break;
      case 'cowbell':
        drumSamples.playCowbell(output, params);
        break;
    }
  };

  useEffect(() => {
    const handleKeyPress = async (e: KeyboardEvent) => {
      if (!drumsOutputRef.current || !drumSamplesRef.current || !context) return;

      // Resume context if suspended
      if (context.state === 'suspended') {
        console.log('▶️ Resuming audio context...');
        await context.resume();
      }

      const keyMap: { [key: string]: string } = {
        z: 'kick',
        x: 'snare',
        c: 'hihat',
        v: 'clap',
        b: 'openhat',
        n: 'tom',
        m: 'rim',
        ',': 'cowbell',
      };

      const key = e.key.toLowerCase();
      const drumId = keyMap[key];
      if (drumId) {
        const track = tracks.find((t) => t.id === drumId);
        if (track) {
          console.log('🥁 Playing', drumId.toUpperCase());
          playDrumWithParams(drumId, track.params);
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [context, tracks]);

  const playDrum = async (drumId: string) => {
    if (!drumsOutputRef.current || !drumSamplesRef.current || !context) {
      console.warn('⚠️ Drums not ready');
      return;
    }

    // Resume context if suspended
    if (context.state === 'suspended') {
      console.log('▶️ Resuming audio context...');
      await context.resume();
    }

    console.log('🥁 Playing', drumId.toUpperCase());
    const track = tracks.find((t) => t.id === drumId);
    if (track) {
      playDrumWithParams(drumId, track.params);
    }
  };

  return (
    <BaseDeviceNode {...props} onDelete={props.onDelete}>
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-4 gap-1">
          <DrumPad label="KICK" color="bg-red-600" keyLabel="Z" onTrigger={() => playDrum('kick')} />
          <DrumPad label="SNARE" color="bg-orange-600" keyLabel="X" onTrigger={() => playDrum('snare')} />
          <DrumPad label="HIHAT" color="bg-yellow-600" keyLabel="C" onTrigger={() => playDrum('hihat')} />
          <DrumPad label="CLAP" color="bg-pink-600" keyLabel="V" onTrigger={() => playDrum('clap')} />
          <DrumPad label="OPHAT" color="bg-lime-600" keyLabel="B" onTrigger={() => playDrum('openhat')} />
          <DrumPad label="TOM" color="bg-cyan-600" keyLabel="N" onTrigger={() => playDrum('tom')} />
          <DrumPad label="RIM" color="bg-purple-600" keyLabel="M" onTrigger={() => playDrum('rim')} />
          <DrumPad label="COWBEL" color="bg-green-600" keyLabel="," onTrigger={() => playDrum('cowbell')} />
        </div>

        <div className="flex gap-1">
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => setShowParams(!showParams)}
            className="flex-1 py-1 rounded text-[8px] font-bold transition-colors nodrag"
            style={{
              backgroundColor: 'var(--color-button)',
              color: 'var(--color-text)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-button-hover)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--color-button)'}
          >
            {showParams ? 'HIDE PARAMS' : 'SHOW PARAMS'}
          </button>
          <button
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => setShowSequencer(!showSequencer)}
            className="flex-1 py-1 rounded text-[8px] font-bold transition-colors nodrag"
            style={{
              backgroundColor: 'var(--color-button)',
              color: 'var(--color-text)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-button-hover)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--color-button)'}
          >
            {showSequencer ? 'HIDE SEQ' : 'SHOW SEQ'}
          </button>
        </div>

        {showParams && (
          <div className="rounded p-1 grid grid-cols-4 gap-1" style={{ backgroundColor: 'var(--color-device-darker)' }}>
            {tracks.map((track) => (
              <div key={track.id} className="rounded p-1" style={{ backgroundColor: 'var(--color-device)' }}>
                <div className="text-[6px] font-bold mb-0.5 text-center" style={{ color: 'var(--color-text)' }}>{track.label}</div>
                <div className="flex flex-col gap-0">
                  {track.params.pitch !== undefined && (
                    <div className="scale-75 origin-top">
                      <Knob
                        label="PITCH"
                        value={track.params.pitch}
                        onChange={(val) => updateDrumParam(track.id, 'pitch', val)}
                        min={20}
                        max={800}
                        unit="Hz"
                      />
                    </div>
                  )}
                  <div className="scale-75 origin-top">
                    <Knob
                      label="DECAY"
                      value={track.params.decay ?? 0.1}
                      onChange={(val) => updateDrumParam(track.id, 'decay', val)}
                      min={0.01}
                      max={2}
                      unit="s"
                    />
                  </div>
                  {track.params.tone !== undefined && (
                    <div className="scale-75 origin-top">
                      <Knob
                        label="TONE"
                        value={track.params.tone}
                        onChange={(val) => updateDrumParam(track.id, 'tone', val)}
                        min={500}
                        max={12000}
                        unit="Hz"
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {showSequencer && (
          <DrumSequencer
            tracks={tracks}
            onUpdateTrack={updateTrack}
            currentStep={currentStep}
          />
        )}
      </div>
    </BaseDeviceNode>
  );
};
