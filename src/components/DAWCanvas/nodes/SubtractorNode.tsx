import { NodeProps } from '@xyflow/react';
import { useEffect, useState, useRef } from 'react';
import { BaseDeviceNode, BaseDeviceData } from './BaseDeviceNode';
import { Knob } from '../../Device/Knob';
import { Keyboard } from '../../Device/Keyboard';
import { useAudioEngineStore } from '../../../stores/audioEngineStore';
import { MelodySequencer } from '../../Sequencer/MelodySequencer';
import { SubtractorSynth, SubtractorParams } from '../../../audio/SubtractorSynth';

interface SubtractorData extends BaseDeviceData {
  parameters: SubtractorParams;
}

interface SubtractorNodeProps extends NodeProps {
  onDelete?: (id: string) => void;
}

export const SubtractorNode = (props: SubtractorNodeProps) => {
  const data = props.data as any as SubtractorData;
  const context = useAudioEngineStore((state) => state.context);
  const sequencer = useAudioEngineStore((state) => state.sequencer);
  const midiHandler = useAudioEngineStore((state) => state.midiHandler);
  const registerDeviceNode = useAudioEngineStore((state) => state.registerDeviceNode);

  const [parameters, setParameters] = useState<SubtractorParams>(data.parameters);
  const [showSequencer, setShowSequencer] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);
  const [sequenceNotes, setSequenceNotes] = useState<(number | null)[]>(new Array(32).fill(null));

  const synthRef = useRef<SubtractorSynth | null>(null);
  const synthOutputRef = useRef<GainNode | null>(null);
  const activeSequenceNoteRef = useRef<number | null>(null);

  // Initialize synth output
  useEffect(() => {
    if (context && !synthOutputRef.current) {
      console.log('🎹 Initializing Subtractor output...');
      synthOutputRef.current = context.createGain();
      synthOutputRef.current.gain.value = 0.3;

      // Create Subtractor synth engine
      synthRef.current = new SubtractorSynth(context, synthOutputRef.current);

      registerDeviceNode(props.id, synthOutputRef.current);
      console.log('✓ Subtractor output registered');
    }
  }, [context, props.id, registerDeviceNode]);

  // Setup MIDI input
  useEffect(() => {
    if (!midiHandler || !synthRef.current) return;

    const handleNoteOn = (note: number, velocity: number) => {
      synthRef.current?.noteOn(note, velocity);
    };

    const handleNoteOff = (note: number) => {
      synthRef.current?.noteOff(note);
    };

    midiHandler.onNoteOn(handleNoteOn);
    midiHandler.onNoteOff(handleNoteOff);

    return () => {
      midiHandler.offNoteOn(handleNoteOn);
      midiHandler.offNoteOff(handleNoteOff);
    };
  }, [midiHandler]);

  // Register sequencer track (32 steps)
  useEffect(() => {
    if (!sequencer || !context || !synthRef.current) return;

    // Playhead track
    sequencer.addTrack(`${props.id}-playhead`, (step) => {
      setCurrentStep(step);
    }, new Array(32).fill(true));

    // Melody track
    sequencer.addTrack(`${props.id}-melody`, (step) => {
      if (context.state === 'suspended') {
        context.resume();
      }

      // Turn off previous note
      if (activeSequenceNoteRef.current !== null) {
        synthRef.current?.noteOff(activeSequenceNoteRef.current);
      }

      // Turn on new note
      const note = sequenceNotes[step];
      if (note !== null) {
        synthRef.current?.noteOn(note, 100);
        activeSequenceNoteRef.current = note;

        // Schedule note off
        const secondsPerBeat = 60.0 / 120;
        const secondsPerStep = secondsPerBeat / 8; // 32 steps = 8 steps per beat
        setTimeout(() => {
          synthRef.current?.noteOff(note);
          if (activeSequenceNoteRef.current === note) {
            activeSequenceNoteRef.current = null;
          }
        }, (secondsPerStep * 0.9) * 1000);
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

  const handleNoteOn = (note: number, velocity: number) => {
    synthRef.current?.noteOn(note, velocity);
  };

  const handleNoteOff = (note: number) => {
    synthRef.current?.noteOff(note);
  };

  const updateParameter = (param: keyof SubtractorParams, value: number) => {
    setParameters(prev => ({ ...prev, [param]: value }));
    synthRef.current?.updateParameter(param, value);
  };

  return (
    <BaseDeviceNode {...props} onDelete={props.onDelete}>
      <div className="space-y-2">
        {/* Oscillators Section */}
        <div className="grid grid-cols-2 gap-2">
          {/* OSC 1 */}
          <div className="p-2 rounded" style={{ backgroundColor: 'var(--color-device-darker)' }}>
            <div className="text-[8px] font-bold mb-1 text-center" style={{ color: 'var(--color-primary)' }}>OSC 1</div>
            <div className="grid grid-cols-2 gap-1">
              <div className="scale-75 origin-top">
                <Knob
                  label="WAVE"
                  value={parameters.osc1Wave}
                  onChange={(val) => updateParameter('osc1Wave', Math.round(val))}
                  min={0}
                  max={3}
                  options={['SAW', 'SQR', 'TRI', 'SIN']}
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="OCT"
                  value={parameters.osc1Octave}
                  onChange={(val) => updateParameter('osc1Octave', Math.round(val))}
                  min={-3}
                  max={3}
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="SEMI"
                  value={parameters.osc1Semi}
                  onChange={(val) => updateParameter('osc1Semi', Math.round(val))}
                  min={-12}
                  max={12}
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="CENT"
                  value={parameters.osc1Cent}
                  onChange={(val) => updateParameter('osc1Cent', Math.round(val))}
                  min={-50}
                  max={50}
                />
              </div>
            </div>
          </div>

          {/* OSC 2 */}
          <div className="p-2 rounded" style={{ backgroundColor: 'var(--color-device-darker)' }}>
            <div className="text-[8px] font-bold mb-1 text-center" style={{ color: 'var(--color-primary)' }}>OSC 2</div>
            <div className="grid grid-cols-2 gap-1">
              <div className="scale-75 origin-top">
                <Knob
                  label="WAVE"
                  value={parameters.osc2Wave}
                  onChange={(val) => updateParameter('osc2Wave', Math.round(val))}
                  min={0}
                  max={3}
                  options={['SAW', 'SQR', 'TRI', 'SIN']}
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="OCT"
                  value={parameters.osc2Octave}
                  onChange={(val) => updateParameter('osc2Octave', Math.round(val))}
                  min={-3}
                  max={3}
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="SEMI"
                  value={parameters.osc2Semi}
                  onChange={(val) => updateParameter('osc2Semi', Math.round(val))}
                  min={-12}
                  max={12}
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="CENT"
                  value={parameters.osc2Cent}
                  onChange={(val) => updateParameter('osc2Cent', Math.round(val))}
                  min={-50}
                  max={50}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Mixer Section */}
        <div className="p-2 rounded" style={{ backgroundColor: 'var(--color-device-darker)' }}>
          <div className="text-[8px] font-bold mb-1 text-center" style={{ color: 'var(--color-primary)' }}>MIXER</div>
          <div className="grid grid-cols-5 gap-1">
            <div className="scale-75 origin-top">
              <Knob
                label="OSC1"
                value={parameters.osc1Level}
                onChange={(val) => updateParameter('osc1Level', val)}
                min={0}
                max={1}
              />
            </div>
            <div className="scale-75 origin-top">
              <Knob
                label="OSC2"
                value={parameters.osc2Level}
                onChange={(val) => updateParameter('osc2Level', val)}
                min={0}
                max={1}
              />
            </div>
            <div className="scale-75 origin-top">
              <Knob
                label="NOISE"
                value={parameters.noiseLevel}
                onChange={(val) => updateParameter('noiseLevel', val)}
                min={0}
                max={1}
              />
            </div>
            <div className="scale-75 origin-top">
              <Knob
                label="RING"
                value={parameters.ringMod}
                onChange={(val) => updateParameter('ringMod', val)}
                min={0}
                max={1}
              />
            </div>
            <div className="scale-75 origin-top">
              <Knob
                label="FM"
                value={parameters.fmAmount}
                onChange={(val) => updateParameter('fmAmount', val)}
                min={0}
                max={1}
              />
            </div>
          </div>
        </div>

        {/* Filters Section */}
        <div className="grid grid-cols-2 gap-2">
          {/* Filter 1 */}
          <div className="p-2 rounded" style={{ backgroundColor: 'var(--color-device-darker)' }}>
            <div className="text-[8px] font-bold mb-1 text-center" style={{ color: 'var(--color-primary)' }}>FILTER 1</div>
            <div className="grid grid-cols-2 gap-1">
              <div className="scale-75 origin-top">
                <Knob
                  label="FREQ"
                  value={parameters.filter1Freq}
                  onChange={(val) => updateParameter('filter1Freq', val)}
                  min={20}
                  max={20000}
                  unit="Hz"
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="RES"
                  value={parameters.filter1Res}
                  onChange={(val) => updateParameter('filter1Res', val)}
                  min={0}
                  max={30}
                />
              </div>
              <div className="scale-75 origin-top col-span-2">
                <Knob
                  label="TYPE"
                  value={parameters.filter1Type}
                  onChange={(val) => updateParameter('filter1Type', Math.round(val))}
                  min={0}
                  max={4}
                  options={['NOTCH', 'HP12', 'BP12', 'LP12', 'LP24']}
                />
              </div>
            </div>
          </div>

          {/* Filter 2 */}
          <div className="p-2 rounded" style={{ backgroundColor: 'var(--color-device-darker)' }}>
            <div className="text-[8px] font-bold mb-1 text-center" style={{ color: 'var(--color-primary)' }}>FILTER 2</div>
            <div className="grid grid-cols-2 gap-1">
              <div className="scale-75 origin-top">
                <Knob
                  label="FREQ"
                  value={parameters.filter2Freq}
                  onChange={(val) => updateParameter('filter2Freq', val)}
                  min={20}
                  max={20000}
                  unit="Hz"
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="RES"
                  value={parameters.filter2Res}
                  onChange={(val) => updateParameter('filter2Res', val)}
                  min={0}
                  max={30}
                />
              </div>
              <div className="scale-75 origin-top col-span-2">
                <Knob
                  label="TYPE"
                  value={parameters.filter2Type}
                  onChange={(val) => updateParameter('filter2Type', Math.round(val))}
                  min={0}
                  max={4}
                  options={['NOTCH', 'HP12', 'BP12', 'LP12', 'LP24']}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Envelopes Section */}
        <div className="grid grid-cols-3 gap-2">
          {/* Filter Envelope */}
          <div className="p-2 rounded" style={{ backgroundColor: 'var(--color-device-darker)' }}>
            <div className="text-[8px] font-bold mb-1 text-center" style={{ color: 'var(--color-primary)' }}>FILT ENV</div>
            <div className="grid grid-cols-2 gap-1">
              <div className="scale-75 origin-top">
                <Knob
                  label="A"
                  value={parameters.filterEnvAttack}
                  onChange={(val) => updateParameter('filterEnvAttack', val)}
                  min={0.001}
                  max={2}
                  unit="s"
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="D"
                  value={parameters.filterEnvDecay}
                  onChange={(val) => updateParameter('filterEnvDecay', val)}
                  min={0.001}
                  max={2}
                  unit="s"
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="S"
                  value={parameters.filterEnvSustain}
                  onChange={(val) => updateParameter('filterEnvSustain', val)}
                  min={0}
                  max={1}
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="R"
                  value={parameters.filterEnvRelease}
                  onChange={(val) => updateParameter('filterEnvRelease', val)}
                  min={0.001}
                  max={2}
                  unit="s"
                />
              </div>
              <div className="scale-75 origin-top col-span-2">
                <Knob
                  label="AMT"
                  value={parameters.filterEnvAmount}
                  onChange={(val) => updateParameter('filterEnvAmount', val)}
                  min={-1}
                  max={1}
                />
              </div>
            </div>
          </div>

          {/* Amp Envelope */}
          <div className="p-2 rounded" style={{ backgroundColor: 'var(--color-device-darker)' }}>
            <div className="text-[8px] font-bold mb-1 text-center" style={{ color: 'var(--color-primary)' }}>AMP ENV</div>
            <div className="grid grid-cols-2 gap-1">
              <div className="scale-75 origin-top">
                <Knob
                  label="A"
                  value={parameters.ampEnvAttack}
                  onChange={(val) => updateParameter('ampEnvAttack', val)}
                  min={0.001}
                  max={2}
                  unit="s"
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="D"
                  value={parameters.ampEnvDecay}
                  onChange={(val) => updateParameter('ampEnvDecay', val)}
                  min={0.001}
                  max={2}
                  unit="s"
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="S"
                  value={parameters.ampEnvSustain}
                  onChange={(val) => updateParameter('ampEnvSustain', val)}
                  min={0}
                  max={1}
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="R"
                  value={parameters.ampEnvRelease}
                  onChange={(val) => updateParameter('ampEnvRelease', val)}
                  min={0.001}
                  max={2}
                  unit="s"
                />
              </div>
            </div>
          </div>

          {/* Mod Envelope */}
          <div className="p-2 rounded" style={{ backgroundColor: 'var(--color-device-darker)' }}>
            <div className="text-[8px] font-bold mb-1 text-center" style={{ color: 'var(--color-primary)' }}>MOD ENV</div>
            <div className="grid grid-cols-2 gap-1">
              <div className="scale-75 origin-top">
                <Knob
                  label="A"
                  value={parameters.modEnvAttack}
                  onChange={(val) => updateParameter('modEnvAttack', val)}
                  min={0.001}
                  max={2}
                  unit="s"
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="D"
                  value={parameters.modEnvDecay}
                  onChange={(val) => updateParameter('modEnvDecay', val)}
                  min={0.001}
                  max={2}
                  unit="s"
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="S"
                  value={parameters.modEnvSustain}
                  onChange={(val) => updateParameter('modEnvSustain', val)}
                  min={0}
                  max={1}
                />
              </div>
              <div className="scale-75 origin-top">
                <Knob
                  label="R"
                  value={parameters.modEnvRelease}
                  onChange={(val) => updateParameter('modEnvRelease', val)}
                  min={0.001}
                  max={2}
                  unit="s"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Keyboard */}
        <Keyboard onNoteOn={handleNoteOn} onNoteOff={handleNoteOff} />

        {/* Sequencer Toggle */}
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
          {showSequencer ? 'HIDE SEQ (32)' : 'SHOW SEQ (32)'}
        </button>

        {/* 32-Step Sequencer */}
        {showSequencer && (
          <MelodySequencer
            notes={sequenceNotes}
            onUpdateNote={updateNote}
            currentStep={currentStep}
            noteRange={{ min: 36, max: 84 }}
          />
        )}
      </div>
    </BaseDeviceNode>
  );
};
