import { NodeProps, Handle, Position } from '@xyflow/react';
import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { MixerEngine, ChannelStripParams } from '../../../audio/MixerEngine';
import { useAudioEngineStore } from '../../../stores/audioEngineStore';
// Advanced 14-channel mixer with aux sends/returns

interface AdvancedMixerNodeProps extends NodeProps {
  onDelete?: (id: string) => void;
}

export const AdvancedMixerNode = (props: AdvancedMixerNodeProps) => {
  const context = useAudioEngineStore((state) => state.context);
  const registerDeviceNode = useAudioEngineStore((state) => state.registerDeviceNode);
  const mixerEngineRef = useRef<MixerEngine | null>(null);
  const masterOutputRef = useRef<GainNode | null>(null);

  const [channels, setChannels] = useState<ChannelStripParams[]>(
    Array(14).fill(null).map(() => ({
      gain: 0.8,
      pan: 0,
      mute: false,
      solo: false,
      aux1Send: 0,
      aux2Send: 0,
      aux3Send: 0,
      aux4Send: 0,
      eqHighGain: 0,
      eqLowGain: 0,
    }))
  );

  const [auxReturns, setAuxReturns] = useState([0, 0, 0, 0]);
  const [masterGain, setMasterGain] = useState(0.8);

  useEffect(() => {
    if (context && !mixerEngineRef.current) {
      console.log('🎚️ Initializing advanced mixer...');
      masterOutputRef.current = context.createGain();
      masterOutputRef.current.gain.value = 1.0;

      mixerEngineRef.current = new MixerEngine(context, masterOutputRef.current);

      // Register all channel inputs and aux sends/returns
      for (let i = 0; i < 14; i++) {
        const channelInput = mixerEngineRef.current.getChannelInput(i);
        if (channelInput) {
          registerDeviceNode(`${props.id}-ch${i}`, channelInput);
        }
      }

      // Register aux send buses and return inputs
      for (let i = 0; i < 4; i++) {
        const auxSend = mixerEngineRef.current.getAuxSendBus(i);
        const auxReturn = mixerEngineRef.current.getAuxReturnInput(i);
        if (auxSend) {
          registerDeviceNode(`${props.id}-aux${i + 1}-send`, auxSend);
        }
        if (auxReturn) {
          registerDeviceNode(`${props.id}-aux${i + 1}-return`, auxReturn);
        }
      }

      // Register master output
      registerDeviceNode(props.id, masterOutputRef.current);
      console.log('✓ Advanced mixer initialized');
    }
  }, [context, props.id, registerDeviceNode]);

  const updateChannel = (channelIndex: number, param: keyof ChannelStripParams, value: any) => {
    if (!mixerEngineRef.current) return;

    setChannels(prev => {
      const updated = [...prev];
      updated[channelIndex] = { ...updated[channelIndex], [param]: value };
      return updated;
    });

    mixerEngineRef.current.updateChannel(channelIndex, param, value);
  };

  const updateAuxReturn = (auxIndex: number, value: number) => {
    if (!mixerEngineRef.current) return;

    setAuxReturns(prev => {
      const updated = [...prev];
      updated[auxIndex] = value;
      return updated;
    });

    mixerEngineRef.current.updateAuxReturn(auxIndex, value);
  };

  const updateMasterGain = (value: number) => {
    if (!mixerEngineRef.current) return;
    setMasterGain(value);
    mixerEngineRef.current.updateMasterGain(value);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (props.id && props.onDelete) {
      props.onDelete(props.id);
    }
  };

  return (
    <div
      className={'rounded border transition-all ' +
        (props.selected ? 'border-theme-primary shadow-lg' : 'border-theme-border shadow-md')}
      style={{ backgroundColor: 'var(--color-device)', position: 'relative' }}
    >
      {/* Title Bar */}
      <div
        className="px-2 py-1 border-b border-theme-border rounded-t flex items-center justify-between"
        style={{ backgroundColor: 'var(--color-device-darker)' }}
      >
        <span className="text-[10px] font-semibold uppercase tracking-tight" style={{ color: 'var(--color-text)' }}>
          14-CHANNEL MIXER
        </span>
        <button
          className="w-4 h-4 rounded flex items-center justify-center transition-colors nodrag"
          style={{
            backgroundColor: 'var(--color-button)',
            color: 'var(--color-text)'
          }}
          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#ef4444'}
          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'var(--color-button)'}
          onClick={handleDelete}
        >
          <X size={10} />
        </button>
      </div>

      {/* Mixer Content */}
      <div className="flex gap-1 p-2" style={{ backgroundColor: 'var(--color-device-bg)' }}>
        {/* 14 Channel Strips */}
        {channels.map((channel, idx) => (
          <div
            key={idx}
            className="flex flex-col items-center gap-1 p-1 rounded"
            style={{
              backgroundColor: 'var(--color-device-darker)',
              width: '60px',
              position: 'relative'
            }}
          >
            {/* Channel Number */}
            <div className="text-[8px] font-bold text-gray-400">
              {idx + 1}
            </div>

            {/* Aux Sends */}
            <div className="flex flex-col gap-0.5 w-full">
              {[0, 1, 2, 3].map(auxIdx => (
                <div key={auxIdx} className="flex items-center gap-1">
                  <div className="text-[6px] text-gray-500 w-4">A{auxIdx + 1}</div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={channel[`aux${auxIdx + 1}Send` as keyof ChannelStripParams] as number}
                    onChange={(e) => updateChannel(idx, `aux${auxIdx + 1}Send` as keyof ChannelStripParams, parseFloat(e.target.value))}
                    onMouseDown={(e) => e.stopPropagation()}
                    className="nodrag w-full h-1"
                    style={{
                      appearance: 'none',
                      background: `linear-gradient(to right, #f97316 0%, #f97316 ${(channel[`aux${auxIdx + 1}Send` as keyof ChannelStripParams] as number) * 100}%, #4b5563 ${(channel[`aux${auxIdx + 1}Send` as keyof ChannelStripParams] as number) * 100}%)`,
                      borderRadius: '2px'
                    }}
                  />
                </div>
              ))}
            </div>

            {/* EQ */}
            <div className="flex flex-col gap-0.5 w-full mt-1">
              <div className="text-[6px] text-center text-gray-500">EQ</div>
              {/* Treble */}
              <div className="flex items-center gap-1">
                <div className="text-[6px] text-gray-500 w-4">T</div>
                <input
                  type="range"
                  min="-12"
                  max="12"
                  step="0.5"
                  value={channel.eqHighGain}
                  onChange={(e) => updateChannel(idx, 'eqHighGain', parseFloat(e.target.value))}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="nodrag w-full h-1"
                />
              </div>
              {/* Bass */}
              <div className="flex items-center gap-1">
                <div className="text-[6px] text-gray-500 w-4">B</div>
                <input
                  type="range"
                  min="-12"
                  max="12"
                  step="0.5"
                  value={channel.eqLowGain}
                  onChange={(e) => updateChannel(idx, 'eqLowGain', parseFloat(e.target.value))}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="nodrag w-full h-1"
                />
              </div>
            </div>

            {/* Pan */}
            <div className="flex flex-col items-center gap-0.5 w-full mt-1">
              <div className="text-[6px] text-gray-500">PAN</div>
              <input
                type="range"
                min="-1"
                max="1"
                step="0.01"
                value={channel.pan}
                onChange={(e) => updateChannel(idx, 'pan', parseFloat(e.target.value))}
                onMouseDown={(e) => e.stopPropagation()}
                className="nodrag w-full h-1"
              />
              <div className="text-[6px] text-gray-400">
                {channel.pan === 0 ? 'C' : channel.pan < 0 ? `L${Math.abs(Math.round(channel.pan * 100))}` : `R${Math.round(channel.pan * 100)}`}
              </div>
            </div>

            {/* Mute/Solo */}
            <div className="flex gap-1 mt-1">
              <button
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => updateChannel(idx, 'mute', !channel.mute)}
                className={`nodrag px-1 py-0.5 rounded text-[7px] font-bold ${
                  channel.mute ? 'bg-red-600 text-white' : 'bg-gray-700 text-gray-400'
                }`}
              >
                M
              </button>
              <button
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => updateChannel(idx, 'solo', !channel.solo)}
                className={`nodrag px-1 py-0.5 rounded text-[7px] font-bold ${
                  channel.solo ? 'bg-yellow-600 text-white' : 'bg-gray-700 text-gray-400'
                }`}
              >
                S
              </button>
            </div>

            {/* Fader */}
            <div className="flex flex-col items-center gap-1 mt-2 flex-1">
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={channel.gain}
                onChange={(e) => updateChannel(idx, 'gain', parseFloat(e.target.value))}
                onMouseDown={(e) => e.stopPropagation()}
                className="nodrag h-24"
                style={{ writingMode: 'vertical-lr', direction: 'rtl', width: '20px' }}
              />
              <div className="text-[7px] text-gray-400">{Math.round(channel.gain * 100)}</div>
            </div>
          </div>
        ))}

        {/* Master Section */}
        <div
          className="flex flex-col items-center gap-2 p-2 rounded ml-2"
          style={{
            backgroundColor: 'var(--color-device-darker)',
            width: '80px'
          }}
        >
          <div className="text-[9px] font-bold text-gray-300">MASTER</div>

          {/* Aux Returns */}
          <div className="flex flex-col gap-1 w-full">
            <div className="text-[7px] text-gray-500 text-center">RETURNS</div>
            {auxReturns.map((level, idx) => (
              <div key={idx} className="flex items-center gap-1">
                <div className="text-[7px] text-gray-500 w-6">A{idx + 1}</div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={level}
                  onChange={(e) => updateAuxReturn(idx, parseFloat(e.target.value))}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="nodrag w-full h-1"
                />
              </div>
            ))}
          </div>

          {/* Master Fader */}
          <div className="flex flex-col items-center gap-1 mt-4 flex-1">
            <div className="text-[7px] text-gray-500">LEVEL</div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={masterGain}
              onChange={(e) => updateMasterGain(parseFloat(e.target.value))}
              onMouseDown={(e) => e.stopPropagation()}
              className="nodrag h-32"
              style={{ writingMode: 'vertical-lr', direction: 'rtl', width: '24px' }}
            />
            <div className="text-[8px] text-gray-300 font-bold">{Math.round(masterGain * 100)}</div>
          </div>
        </div>
      </div>

      {/* Channel Input Handles (bottom of each channel strip) */}
      {channels.map((_, idx) => (
        <Handle
          key={`ch${idx}`}
          type="target"
          position={Position.Bottom}
          id={`ch${idx}`}
          style={{
            background: '#3b82f6',
            width: '8px',
            height: '8px',
            left: `${((idx + 0.5) / 14) * 90}%`, // Distribute across first 90% (14 channels)
            bottom: '-4px'
          }}
        />
      ))}

      {/* Aux Send Handles (right side, orange) */}
      {[0, 1, 2, 3].map(auxIdx => (
        <Handle
          key={`send-${auxIdx}`}
          type="source"
          position={Position.Right}
          id={`aux${auxIdx + 1}-send`}
          style={{
            background: '#f97316',
            width: '10px',
            height: '10px',
            top: `${60 + auxIdx * 30}px`,
            right: '-5px'
          }}
        />
      ))}

      {/* Aux Return Handles (right side, green, below sends) */}
      {[0, 1, 2, 3].map(auxIdx => (
        <Handle
          key={`return-${auxIdx}`}
          type="target"
          position={Position.Right}
          id={`aux${auxIdx + 1}-return`}
          style={{
            background: '#10b981',
            width: '10px',
            height: '10px',
            top: `${200 + auxIdx * 30}px`,
            right: '-5px'
          }}
        />
      ))}

      {/* Master Output Handle (top) */}
      <Handle
        type="source"
        position={Position.Top}
        id="output"
        style={{
          background: '#ef4444',
          width: '12px',
          height: '12px',
          top: '-6px',
          right: '40px'
        }}
      />
    </div>
  );
};
