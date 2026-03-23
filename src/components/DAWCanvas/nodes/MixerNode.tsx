import { NodeProps } from '@xyflow/react';
import { useState, useEffect, useRef } from 'react';
import { BaseDeviceNode } from './BaseDeviceNode';
import { Fader } from '../../Device/Fader';
import { useAudioEngineStore } from '../../../stores/audioEngineStore';

interface MixerNodeProps extends NodeProps {
  onDelete?: (id: string) => void;
}

export const MixerNode = (props: MixerNodeProps) => {
  const context = useAudioEngineStore((state) => state.context);
  const registerDeviceNode = useAudioEngineStore((state) => state.registerDeviceNode);
  const unregisterDeviceNode = useAudioEngineStore((state) => state.unregisterDeviceNode);

  const [volumes, setVolumes] = useState([0.8, 0.8, 0.8, 0.8]);
  const channelsRef = useRef<GainNode[]>([]);
  const mixerOutputRef = useRef<GainNode | null>(null);

  useEffect(() => {
    if (context && channelsRef.current.length === 0) {
      console.log('🎚️ Initializing mixer...');

      // Create mixer output
      mixerOutputRef.current = context.createGain();
      mixerOutputRef.current.gain.value = 1.0;

      // Create 4 channel inputs
      for (let i = 0; i < 4; i++) {
        const channelGain = context.createGain();
        channelGain.gain.value = volumes[i];
        channelGain.connect(mixerOutputRef.current);
        channelsRef.current.push(channelGain);

        // Register each channel as an input
        registerDeviceNode(`${props.id}-ch${i}`, channelGain);
      }

      // Register the mixer output
      registerDeviceNode(props.id, mixerOutputRef.current);

      console.log('✓ Mixer initialized with 4 channels');
    }

    // Don't unregister on unmount - causes issues with React strict mode
  }, [context, props.id, registerDeviceNode]);

  const setChannelVolume = (channel: number, value: number) => {
    const newVolumes = [...volumes];
    newVolumes[channel] = value;
    setVolumes(newVolumes);

    if (channelsRef.current[channel] && context) {
      channelsRef.current[channel].gain.setValueAtTime(value, context.currentTime);
    }
  };

  return (
    <BaseDeviceNode {...props} onDelete={props.onDelete}>
      <div className="flex gap-2 justify-center">
        {volumes.map((vol, i) => (
          <Fader
            key={i}
            label={'CH' + (i + 1)}
            value={vol}
            onChange={(val) => setChannelVolume(i, val)}
          />
        ))}
      </div>
    </BaseDeviceNode>
  );
};
