import { useEffect } from 'react';
import { NodeProps } from '@xyflow/react';
import { BaseDeviceNode } from './BaseDeviceNode';
import { Fader } from '../../Device/Fader';
import { useAudioEngineStore } from '../../../stores/audioEngineStore';

interface MasterNodeProps extends NodeProps {
  onDelete?: (id: string) => void;
}

export const MasterNode = (props: MasterNodeProps) => {
  const masterVolume = useAudioEngineStore((state) => state.masterVolume);
  const setMasterVolume = useAudioEngineStore((state) => state.setMasterVolume);
  const masterMuted = useAudioEngineStore((state) => state.masterMuted);
  const toggleMasterMute = useAudioEngineStore((state) => state.toggleMasterMute);
  const masterGain = useAudioEngineStore((state) => state.masterGain);
  const registerDeviceNode = useAudioEngineStore((state) => state.registerDeviceNode);
  const unregisterDeviceNode = useAudioEngineStore((state) => state.unregisterDeviceNode);

  // Register master input
  useEffect(() => {
    if (masterGain) {
      registerDeviceNode(props.id, masterGain);
      console.log('✓ Master input registered');
    }

    // Don't unregister on unmount - causes issues with React strict mode
  }, [masterGain, props.id, registerDeviceNode]);

  return (
    <BaseDeviceNode {...props} onDelete={props.onDelete}>
      <div className="flex flex-col items-center gap-2">
        <Fader
          label="MASTER"
          value={masterVolume}
          onChange={setMasterVolume}
        />
        <button
          onClick={toggleMasterMute}
          onMouseDown={(e) => e.stopPropagation()}
          className="w-full py-1 rounded text-[9px] font-bold transition-colors nodrag"
          style={{
            backgroundColor: masterMuted ? '#dc2626' : 'var(--color-button)',
            color: 'var(--color-text)'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = masterMuted ? '#ef4444' : 'var(--color-button-hover)'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = masterMuted ? '#dc2626' : 'var(--color-button)'}
        >
          {masterMuted ? 'UNMUTE' : 'MUTE'}
        </button>
      </div>
    </BaseDeviceNode>
  );
};
