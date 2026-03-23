import { useEffect, useRef, useState } from 'react';
import { NodeProps } from '@xyflow/react';
import { BaseDeviceNode } from './BaseDeviceNode';
import { Knob } from '../../Device/Knob';
import { useAudioEngineStore } from '../../../stores/audioEngineStore';

interface ReverbNodeProps extends NodeProps {
  onDelete?: (id: string) => void;
}

export const ReverbNode = (props: ReverbNodeProps) => {
  const context = useAudioEngineStore((state) => state.context);
  const registerDeviceNode = useAudioEngineStore((state) => state.registerDeviceNode);
  const unregisterDeviceNode = useAudioEngineStore((state) => state.unregisterDeviceNode);

  const [mix, setMix] = useState(0.5); // 0 = dry, 1 = wet
  const [decay, setDecay] = useState(2);
  const [roomSize, setRoomSize] = useState(2);

  const reverbRef = useRef<{
    input: GainNode;
    output: GainNode;
    wet: GainNode;
    dry: GainNode;
    convolver: ConvolverNode;
  } | null>(null);

  // Initialize reverb
  useEffect(() => {
    if (!context || reverbRef.current) return;

    console.log('[Reverb] Initializing reverb node:', props.id);

    // Create reverb nodes
    const input = context.createGain();
    const output = context.createGain();
    const convolver = context.createConvolver();
    const wet = context.createGain();
    const dry = context.createGain();

    // Set initial values
    wet.gain.value = mix;
    dry.gain.value = 1 - mix;

    // Create impulse response
    createImpulseResponse(convolver, roomSize, decay);

    // Connect the reverb chain
    input.connect(dry);
    input.connect(convolver);
    convolver.connect(wet);
    dry.connect(output);
    wet.connect(output);

    reverbRef.current = { input, output, wet, dry, convolver };

    // Register input and output
    registerDeviceNode(`${props.id}-in`, input);
    registerDeviceNode(props.id, output);

    console.log('[Reverb] Reverb initialized and registered');

    // Don't unregister on unmount - causes issues with React strict mode
  }, [context, props.id, registerDeviceNode]);

  // Update mix when it changes
  useEffect(() => {
    if (!reverbRef.current || !context) return;
    reverbRef.current.wet.gain.setValueAtTime(mix, context.currentTime);
    reverbRef.current.dry.gain.setValueAtTime(1 - mix, context.currentTime);
  }, [mix, context]);

  // Update impulse response when decay or room size changes
  useEffect(() => {
    if (!reverbRef.current || !context) return;
    createImpulseResponse(reverbRef.current.convolver, roomSize, decay);
  }, [decay, roomSize, context]);

  const createImpulseResponse = (convolver: ConvolverNode, duration: number, decayValue: number) => {
    if (!context) return;

    const sampleRate = context.sampleRate;
    const length = sampleRate * duration;
    const impulse = context.createBuffer(2, length, sampleRate);
    const impulseL = impulse.getChannelData(0);
    const impulseR = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const n = length - i;
      impulseL[i] = (Math.random() * 2 - 1) * Math.pow(n / length, decayValue);
      impulseR[i] = (Math.random() * 2 - 1) * Math.pow(n / length, decayValue);
    }

    convolver.buffer = impulse;
  };

  return (
    <BaseDeviceNode {...props} onDelete={props.onDelete}>
      <div className="flex flex-col items-center gap-1 py-1">
        <div className="flex gap-2">
          <Knob
            label="MIX"
            value={mix}
            onChange={setMix}
            min={0}
            max={1}
            unit="%"
          />
          <Knob
            label="DECAY"
            value={decay}
            onChange={setDecay}
            min={0.5}
            max={5}
            unit="s"
          />
          <Knob
            label="SIZE"
            value={roomSize}
            onChange={setRoomSize}
            min={0.5}
            max={4}
            unit="s"
          />
        </div>
      </div>
    </BaseDeviceNode>
  );
};
