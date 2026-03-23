import { useEffect, useRef, useState } from 'react';
import { NodeProps } from '@xyflow/react';
import { BaseDeviceNode } from './BaseDeviceNode';
import { Knob } from '../../Device/Knob';
import { useAudioEngineStore } from '../../../stores/audioEngineStore';

interface DelayNodeProps extends NodeProps {
  onDelete?: (id: string) => void;
}

export const DelayNode = (props: DelayNodeProps) => {
  const context = useAudioEngineStore((state) => state.context);
  const registerDeviceNode = useAudioEngineStore((state) => state.registerDeviceNode);

  const [mix, setMix] = useState(0.5);
  const [time, setTime] = useState(0.25); // seconds
  const [feedback, setFeedback] = useState(0.3);

  const delayRef = useRef<{
    input: GainNode;
    output: GainNode;
    wet: GainNode;
    dry: GainNode;
    delay: DelayNode;
    feedback: GainNode;
  } | null>(null);

  // Initialize delay
  useEffect(() => {
    if (!context || delayRef.current) return;

    console.log('[Delay] Initializing delay node:', props.id);

    const input = context.createGain();
    const output = context.createGain();
    const delay = context.createDelay(5.0); // Max 5 seconds
    const wet = context.createGain();
    const dry = context.createGain();
    const feedbackGain = context.createGain();

    // Set initial values
    delay.delayTime.value = time;
    feedbackGain.gain.value = feedback;
    wet.gain.value = mix;
    dry.gain.value = 1 - mix;

    // Connect the delay chain
    input.connect(dry);
    input.connect(delay);
    delay.connect(feedbackGain);
    feedbackGain.connect(delay); // Feedback loop
    delay.connect(wet);
    dry.connect(output);
    wet.connect(output);

    delayRef.current = { input, output, wet, dry, delay, feedback: feedbackGain };

    // Register input and output
    registerDeviceNode(`${props.id}-in`, input);
    registerDeviceNode(props.id, output);

    console.log('[Delay] Delay initialized and registered');
  }, [context, props.id, registerDeviceNode]);

  // Update mix when it changes
  useEffect(() => {
    if (!delayRef.current || !context) return;
    delayRef.current.wet.gain.setValueAtTime(mix, context.currentTime);
    delayRef.current.dry.gain.setValueAtTime(1 - mix, context.currentTime);
  }, [mix, context]);

  // Update delay time when it changes
  useEffect(() => {
    if (!delayRef.current || !context) return;
    delayRef.current.delay.delayTime.setValueAtTime(time, context.currentTime);
  }, [time, context]);

  // Update feedback when it changes
  useEffect(() => {
    if (!delayRef.current || !context) return;
    delayRef.current.feedback.gain.setValueAtTime(feedback, context.currentTime);
  }, [feedback, context]);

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
            label="TIME"
            value={time}
            onChange={setTime}
            min={0.01}
            max={2}
            unit="s"
          />
          <Knob
            label="FDBK"
            value={feedback}
            onChange={setFeedback}
            min={0}
            max={0.95}
            unit="%"
          />
        </div>
      </div>
    </BaseDeviceNode>
  );
};
