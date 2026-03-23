import { useEffect, useRef, useState } from 'react';
import { NodeProps } from '@xyflow/react';
import { BaseDeviceNode } from './BaseDeviceNode';
import { Knob } from '../../Device/Knob';
import { useAudioEngineStore } from '../../../stores/audioEngineStore';

interface CompressorNodeProps extends NodeProps {
  onDelete?: (id: string) => void;
}

export const CompressorNode = (props: CompressorNodeProps) => {
  const context = useAudioEngineStore((state) => state.context);
  const registerDeviceNode = useAudioEngineStore((state) => state.registerDeviceNode);

  const [threshold, setThreshold] = useState(-24);
  const [ratio, setRatio] = useState(4);
  const [attack, setAttack] = useState(0.003);
  const [release, setRelease] = useState(0.25);

  const compressorRef = useRef<DynamicsCompressorNode | null>(null);

  // Initialize compressor
  useEffect(() => {
    if (!context || compressorRef.current) return;

    console.log('[Compressor] Initializing compressor node:', props.id);

    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = threshold;
    compressor.ratio.value = ratio;
    compressor.attack.value = attack;
    compressor.release.value = release;
    compressor.knee.value = 30; // Soft knee

    compressorRef.current = compressor;

    // Register as both input and output
    registerDeviceNode(`${props.id}-in`, compressor);
    registerDeviceNode(props.id, compressor);

    console.log('[Compressor] Compressor initialized and registered');
  }, [context, props.id, registerDeviceNode]);

  // Update threshold when it changes
  useEffect(() => {
    if (!compressorRef.current || !context) return;
    compressorRef.current.threshold.setValueAtTime(threshold, context.currentTime);
  }, [threshold, context]);

  // Update ratio when it changes
  useEffect(() => {
    if (!compressorRef.current || !context) return;
    compressorRef.current.ratio.setValueAtTime(ratio, context.currentTime);
  }, [ratio, context]);

  // Update attack when it changes
  useEffect(() => {
    if (!compressorRef.current || !context) return;
    compressorRef.current.attack.setValueAtTime(attack, context.currentTime);
  }, [attack, context]);

  // Update release when it changes
  useEffect(() => {
    if (!compressorRef.current || !context) return;
    compressorRef.current.release.setValueAtTime(release, context.currentTime);
  }, [release, context]);

  return (
    <BaseDeviceNode {...props} onDelete={props.onDelete}>
      <div className="flex flex-col items-center gap-1 py-1">
        <div className="grid grid-cols-2 gap-2">
          <Knob
            label="THRSH"
            value={threshold}
            onChange={setThreshold}
            min={-100}
            max={0}
            unit="dB"
          />
          <Knob
            label="RATIO"
            value={ratio}
            onChange={setRatio}
            min={1}
            max={20}
            unit=":1"
          />
          <Knob
            label="ATK"
            value={attack}
            onChange={setAttack}
            min={0}
            max={1}
            unit="s"
          />
          <Knob
            label="REL"
            value={release}
            onChange={setRelease}
            min={0}
            max={1}
            unit="s"
          />
        </div>
      </div>
    </BaseDeviceNode>
  );
};
