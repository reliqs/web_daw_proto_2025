import { NodeProps } from '@xyflow/react';
import { useEffect, useState, useRef } from 'react';
import { BaseDeviceNode, BaseDeviceData } from './BaseDeviceNode';
import { Knob } from '../../Device/Knob';
import { Keyboard } from '../../Device/Keyboard';
import { useAudioEngineStore } from '../../../stores/audioEngineStore';
import { MelodySequencer } from '../../Sequencer/MelodySequencer';

interface SynthData extends BaseDeviceData {
  parameters: {
    oscWave: number;
    filterCutoff: number;
    envAttack: number;
    envRelease: number;
  };
}

const WAVE_TYPES: OscillatorType[] = ['sine', 'sawtooth', 'square', 'triangle'];

interface SynthNodeProps extends NodeProps {
  onDelete?: (id: string) => void;
}

export const SynthNode = (props: SynthNodeProps) => {
  const data = props.data as any as SynthData;
  const audioNodeManager = useAudioEngineStore((state) => state.audioNodeManager);
  const context = useAudioEngineStore((state) => state.context);
  const masterGain = useAudioEngineStore((state) => state.masterGain);
  const sequencer = useAudioEngineStore((state) => state.sequencer);
  const midiHandler = useAudioEngineStore((state) => state.midiHandler);

  const [parameters, setParameters] = useState(data.parameters);
  const [showSequencer, setShowSequencer] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [sequenceNotes, setSequenceNotes] = useState<(number | null)[]>(new Array(16).fill(null));
  const oscillatorsRef = useRef<Map<number, { osc: OscillatorNode; gain: GainNode; filter: BiquadFilterNode }>>(new Map());
  const synthOutputRef = useRef<GainNode | null>(null);
  const activeSequenceNoteRef = useRef<number | null>(null);
  const parametersRef = useRef(parameters);

  const registerDeviceNode = useAudioEngineStore((state) => state.registerDeviceNode);
  const unregisterDeviceNode = useAudioEngineStore((state) => state.unregisterDeviceNode);

  // Keep parametersRef in sync with parameters state
  useEffect(() => {
    parametersRef.current = parameters;
  }, [parameters]);

  // Initialize synth output
  useEffect(() => {
    if (context && !synthOutputRef.current) {
      console.log('🎹 Initializing synth output...');
      synthOutputRef.current = context.createGain();
      synthOutputRef.current.gain.value = 0.3;

      // Register this device's output node
      registerDeviceNode(props.id, synthOutputRef.current);
      console.log('✓ Synth output registered');
    }

    // Don't unregister on unmount - causes issues with React strict mode
  }, [context, props.id, registerDeviceNode]);

  // Setup MIDI input
  useEffect(() => {
    if (!midiHandler) return;

    midiHandler.onNoteOn(handleNoteOn);
    midiHandler.onNoteOff(handleNoteOff);

    return () => {
      midiHandler.offNoteOn(handleNoteOn);
      midiHandler.offNoteOff(handleNoteOff);
    };
  }, [midiHandler]);

  // Register sequencer track
  useEffect(() => {
    if (!sequencer || !context) return;

    // Add a playhead track that fires on every step to update UI
    sequencer.addTrack(`${props.id}-playhead`, (step, time) => {
      setCurrentStep(step);
    }, new Array(16).fill(true)); // All steps enabled

    sequencer.addTrack(`${props.id}-melody`, (step, time) => {
      // Resume context if suspended
      if (context.state === 'suspended') {
        context.resume();
      }

      // Turn off previous note
      if (activeSequenceNoteRef.current !== null) {
        handleNoteOff(activeSequenceNoteRef.current);
      }

      // Turn on new note if exists
      const note = sequenceNotes[step];
      if (note !== null) {
        handleNoteOn(note, 100);
        activeSequenceNoteRef.current = note;

        // Schedule note off before next step
        const secondsPerBeat = 60.0 / 120; // TODO: Get tempo from store
        const secondsPerStep = secondsPerBeat / 4;
        setTimeout(() => {
          handleNoteOff(note);
          if (activeSequenceNoteRef.current === note) {
            activeSequenceNoteRef.current = null;
          }
        }, (secondsPerStep * 0.9) * 1000); // Slight gate (90% of step duration)
      } else {
        activeSequenceNoteRef.current = null;
      }
    }, sequenceNotes.map(n => n !== null));

    return () => {
      sequencer.removeTrack(`${props.id}-playhead`);
      sequencer.removeTrack(`${props.id}-melody`);
    };
  }, [sequencer, context, props.id, sequenceNotes]);

  // Update sequencer when notes change
  useEffect(() => {
    if (!sequencer) return;
    sequencer.updateTrackSteps(`${props.id}-melody`, sequenceNotes.map(n => n !== null));
  }, [sequenceNotes, sequencer, props.id]);

  const updateNote = (step: number, note: number | null) => {
    setSequenceNotes((prev) => {
      const newNotes = [...prev];
      newNotes[step] = note;
      return newNotes;
    });
  };

  const midiToFreq = (note: number) => 440 * Math.pow(2, (note - 69) / 12);

  const handleNoteOn = async (note: number, velocity: number) => {
    if (!context || !synthOutputRef.current) {
      console.warn('⚠️ Audio context or synth output not ready');
      return;
    }

    // Resume context if suspended
    if (context.state === 'suspended') {
      console.log('▶️ Resuming audio context...');
      await context.resume();
    }

    console.log('🎵 Note ON:', note, 'Freq:', midiToFreq(note).toFixed(2) + 'Hz');

    const freq = midiToFreq(note);
    const osc = context.createOscillator();
    const gain = context.createGain();
    const filter = context.createBiquadFilter();

    osc.type = WAVE_TYPES[parametersRef.current.oscWave];
    osc.frequency.value = freq;

    filter.type = 'lowpass';
    filter.frequency.value = parametersRef.current.filterCutoff;
    filter.Q.value = 1;

    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(
      velocity / 127,
      context.currentTime + parametersRef.current.envAttack
    );

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(synthOutputRef.current);

    osc.start();

    oscillatorsRef.current.set(note, { osc, gain, filter });
  };

  const handleNoteOff = (note: number) => {
    if (!context) return;

    const voice = oscillatorsRef.current.get(note);
    if (voice) {
      console.log('🎵 Note OFF:', note);
      voice.gain.gain.cancelScheduledValues(context.currentTime);
      voice.gain.gain.setValueAtTime(voice.gain.gain.value, context.currentTime);
      voice.gain.gain.linearRampToValueAtTime(0, context.currentTime + parametersRef.current.envRelease);

      voice.osc.stop(context.currentTime + parametersRef.current.envRelease);
      oscillatorsRef.current.delete(note);
    }
  };

  const updateParameter = (param: keyof typeof parameters, value: number) => {
    setParameters(prev => ({ ...prev, [param]: value }));

    // Update all active voices
    oscillatorsRef.current.forEach(voice => {
      if (param === 'oscWave') {
        // Can't change oscillator type on running oscillator
      } else if (param === 'filterCutoff' && context) {
        voice.filter.frequency.setValueAtTime(value, context.currentTime);
      }
    });
  };

  return (
    <BaseDeviceNode {...props} onDelete={props.onDelete}>
      <div className="space-y-1">
        <div className="grid grid-cols-4 gap-1">
          <div className="scale-75 origin-top">
            <Knob
              label="WAVE"
              value={parameters.oscWave}
              onChange={(val) => updateParameter('oscWave', Math.round(val))}
              min={0}
              max={3}
              options={['SINE', 'SAW', 'SQR', 'TRI']}
            />
          </div>
          <div className="scale-75 origin-top">
            <Knob
              label="CUTOFF"
              value={parameters.filterCutoff}
              onChange={(val) => updateParameter('filterCutoff', val)}
              min={20}
              max={20000}
              unit="Hz"
            />
          </div>
          <div className="scale-75 origin-top">
            <Knob
              label="ATTACK"
              value={parameters.envAttack}
              onChange={(val) => updateParameter('envAttack', val)}
              min={0.001}
              max={2}
              unit="s"
            />
          </div>
          <div className="scale-75 origin-top">
            <Knob
              label="RELEASE"
              value={parameters.envRelease}
              onChange={(val) => updateParameter('envRelease', val)}
              min={0.001}
              max={5}
              unit="s"
            />
          </div>
        </div>

        <Keyboard onNoteOn={handleNoteOn} onNoteOff={handleNoteOff} />

        <button
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setShowSequencer(!showSequencer)}
          className="w-full py-1 rounded text-[8px] font-bold transition-colors nodrag"
          style={{
            backgroundColor: 'var(--color-button)',
            color: 'var(--color-text)'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--color-button-hover)'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--color-button)'}
        >
          {showSequencer ? 'HIDE SEQ' : 'SHOW SEQ'}
        </button>

        {showSequencer && (
          <MelodySequencer
            notes={sequenceNotes}
            onUpdateNote={updateNote}
            currentStep={currentStep}
            noteRange={{ min: 48, max: 72 }}
          />
        )}
      </div>
    </BaseDeviceNode>
  );
};
