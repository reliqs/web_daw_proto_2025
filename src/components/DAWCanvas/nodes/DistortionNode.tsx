import { useEffect, useRef, useState } from 'react';
import { NodeProps } from '@xyflow/react';
import { BaseDeviceNode } from './BaseDeviceNode';
import { Knob } from '../../Device/Knob';
import { useAudioEngineStore } from '../../../stores/audioEngineStore';

interface DistortionNodeProps extends NodeProps {
  onDelete?: (id: string) => void;
}

export const DistortionNode = (props: DistortionNodeProps) => {
  const context = useAudioEngineStore((state) => state.context);
  const registerDeviceNode = useAudioEngineStore((state) => state.registerDeviceNode);

  const [drive, setDrive] = useState(10);
  const [mix, setMix] = useState(0.5);
  const [tone, setTone] = useState(2000);

  const distortionRef = useRef<{
    input: GainNode;
    output: GainNode;
    wet: GainNode;
    dry: GainNode;
    waveshaper: WaveShaperNode;
    filter: BiquadFilterNode;
    preGain: GainNode;
    postGain: GainNode;
  } | null>(null);

  // Create distortion curve
  const makeDistortionCurve = (amount: number) => {
    const samples = 44100;
    const curve = new Float32Array(samples);
    const deg = Math.PI / 180;

    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  };

  // Initialize distortion
  useEffect(() => {
    if (!context || distortionRef.current) return;

    console.log('[Distortion] Initializing distortion node:', props.id);

    const input = context.createGain();
    const output = context.createGain();
    const waveshaper = context.createWaveShaper();
    const wet = context.createGain();
    const dry = context.createGain();
    const preGain = context.createGain();
    const postGain = context.createGain();
    const filter = context.createBiquadFilter();

    // Set initial values
    waveshaper.curve = makeDistortionCurve(drive);
    waveshaper.oversample = '4x';
    preGain.gain.value = drive / 50;
    postGain.gain.value = 1 / (drive / 10);
    filter.type = 'lowpass';
    filter.frequency.value = tone;
    wet.gain.value = mix;
    dry.gain.value = 1 - mix;

    // Connect the distortion chain
    input.connect(dry);
    input.connect(preGain);
    preGain.connect(waveshaper);
    waveshaper.connect(filter);
    filter.connect(postGain);
    postGain.connect(wet);
    dry.connect(output);
    wet.connect(output);

    distortionRef.current = { input, output, wet, dry, waveshaper, filter, preGain, postGain };

    // Register input and output
    registerDeviceNode(`${props.id}-in`, input);
    registerDeviceNode(props.id, output);

    console.log('[Distortion] Distortion initialized and registered');
  }, [context, props.id, registerDeviceNode]);

  // Update drive when it changes
  useEffect(() => {
    if (!distortionRef.current || !context) return;
    distortionRef.current.waveshaper.curve = makeDistortionCurve(drive);
    distortionRef.current.preGain.gain.setValueAtTime(drive / 50, context.currentTime);
    distortionRef.current.postGain.gain.setValueAtTime(1 / (drive / 10), context.currentTime);
  }, [drive, context]);

  // Update mix when it changes
  useEffect(() => {
    if (!distortionRef.current || !context) return;
    distortionRef.current.wet.gain.setValueAtTime(mix, context.currentTime);
    distortionRef.current.dry.gain.setValueAtTime(1 - mix, context.currentTime);
  }, [mix, context]);

  // Update tone when it changes
  useEffect(() => {
    if (!distortionRef.current || !context) return;
    distortionRef.current.filter.frequency.setValueAtTime(tone, context.currentTime);
  }, [tone, context]);

  return (
    <BaseDeviceNode {...props} onDelete={props.onDelete}>
      <div className="flex flex-col items-center gap-1 py-1">
        <div className="flex gap-2">
          <Knob
            label="DRIVE"
            value={drive}
            onChange={setDrive}
            min={1}
            max={100}
            unit=""
          />
          <Knob
            label="TONE"
            value={tone}
            onChange={setTone}
            min={200}
            max={8000}
            unit="Hz"
          />
          <Knob
            label="MIX"
            value={mix}
            onChange={setMix}
            min={0}
            max={1}
            unit="%"
          />
        </div>
      </div>
    </BaseDeviceNode>
  );
};
