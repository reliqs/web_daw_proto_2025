import { useEffect, useRef, useState } from 'react';
import { NodeProps } from '@xyflow/react';
import { BaseDeviceNode } from './BaseDeviceNode';
import { Knob } from '../../Device/Knob';
import { useAudioEngineStore } from '../../../stores/audioEngineStore';

interface FilterNodeProps extends NodeProps {
  onDelete?: (id: string) => void;
}

export const FilterNode = (props: FilterNodeProps) => {
  const context = useAudioEngineStore((state) => state.context);
  const registerDeviceNode = useAudioEngineStore((state) => state.registerDeviceNode);

  const [type, setType] = useState(0); // 0=lowpass, 1=highpass, 2=bandpass
  const [frequency, setFrequency] = useState(1000);
  const [resonance, setResonance] = useState(1);

  const filterRef = useRef<BiquadFilterNode | null>(null);

  const FILTER_TYPES: BiquadFilterType[] = ['lowpass', 'highpass', 'bandpass'];

  // Initialize filter
  useEffect(() => {
    if (!context || filterRef.current) return;

    console.log('[Filter] Initializing filter node:', props.id);

    const filter = context.createBiquadFilter();
    filter.type = FILTER_TYPES[type];
    filter.frequency.value = frequency;
    filter.Q.value = resonance;

    filterRef.current = filter;

    // Register as both input and output
    registerDeviceNode(`${props.id}-in`, filter);
    registerDeviceNode(props.id, filter);

    console.log('[Filter] Filter initialized and registered');
  }, [context, props.id, registerDeviceNode]);

  // Update filter type when it changes
  useEffect(() => {
    if (!filterRef.current) return;
    filterRef.current.type = FILTER_TYPES[type];
  }, [type]);

  // Update frequency when it changes
  useEffect(() => {
    if (!filterRef.current || !context) return;
    filterRef.current.frequency.setValueAtTime(frequency, context.currentTime);
  }, [frequency, context]);

  // Update resonance when it changes
  useEffect(() => {
    if (!filterRef.current || !context) return;
    filterRef.current.Q.setValueAtTime(resonance, context.currentTime);
  }, [resonance, context]);

  return (
    <BaseDeviceNode {...props} onDelete={props.onDelete}>
      <div className="flex flex-col items-center gap-1 py-1">
        <div className="flex gap-2">
          <Knob
            label="TYPE"
            value={type}
            onChange={(val) => setType(Math.round(val))}
            min={0}
            max={2}
            options={['LPF', 'HPF', 'BPF']}
          />
          <Knob
            label="FREQ"
            value={frequency}
            onChange={setFrequency}
            min={20}
            max={20000}
            unit="Hz"
          />
          <Knob
            label="Q"
            value={resonance}
            onChange={setResonance}
            min={0.001}
            max={30}
            unit=""
          />
        </div>
      </div>
    </BaseDeviceNode>
  );
};
