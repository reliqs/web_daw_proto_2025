import { NodeProps } from '@xyflow/react';
import { useEffect, useRef, useState, useCallback } from 'react';
import { BaseDeviceNode } from './BaseDeviceNode';
import { RedrumSamples, RedrumChannelParams } from '../../../audio/RedrumSamples';
import { useAudioEngineStore } from '../../../stores/audioEngineStore';
import { Knob } from '../../Device/Knob';

interface RedrumChannel {
  id: number;
  label: string;
  color: string;
  params: RedrumChannelParams;
}

interface RedrumPattern {
  [channelId: number]: boolean[];
}

interface RedrumNodeProps extends NodeProps {
  onDelete?: (id: string) => void;
}

const CHANNELS: RedrumChannel[] = [
  { id: 1, label: 'BD', color: 'text-red-400', params: { pitch: 60, decay: 0.5, level: 0.8, velocity: 1.0 } },
  { id: 2, label: 'SD', color: 'text-orange-400', params: { pitch: 180, decay: 0.2, tone: 1000, level: 0.7, velocity: 1.0 } },
  { id: 3, label: 'CH', color: 'text-yellow-400', params: { decay: 0.05, tone: 7000, level: 0.5, velocity: 1.0 } },
  { id: 4, label: 'OH', color: 'text-lime-400', params: { decay: 0.3, tone: 6000, level: 0.6, velocity: 1.0 } },
  { id: 5, label: 'LT', color: 'text-green-400', params: { pitch: 90, decay: 0.4, level: 0.7, velocity: 1.0 } },
  { id: 6, label: 'MT', color: 'text-cyan-400', params: { pitch: 140, decay: 0.3, level: 0.7, velocity: 1.0 } },
  { id: 7, label: 'HT', color: 'text-blue-400', params: { pitch: 200, decay: 0.25, level: 0.7, velocity: 1.0 } },
  { id: 8, label: 'CP', color: 'text-purple-400', params: { decay: 0.15, tone: 1500, level: 0.6, velocity: 1.0 } },
  { id: 9, label: 'RS', color: 'text-pink-400', params: { pitch: 400, decay: 0.05, level: 0.7, velocity: 1.0 } },
  { id: 10, label: 'CB', color: 'text-violet-400', params: { pitch: 800, decay: 0.5, level: 0.6, velocity: 1.0 } },
];

export const RedrumNode = (props: RedrumNodeProps) => {
  const context = useAudioEngineStore((state) => state.context);
  const sequencer = useAudioEngineStore((state) => state.sequencer);
  const registerDeviceNode = useAudioEngineStore((state) => state.registerDeviceNode);
  const redrumOutputRef = useRef<GainNode | null>(null);
  const redrumSamplesRef = useRef<RedrumSamples | null>(null);

  const [selectedChannel, setSelectedChannel] = useState(1);
  const [currentPattern, setCurrentPattern] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [currentStep, setCurrentStep] = useState(-1);
  const [channels, setChannels] = useState<RedrumChannel[]>(CHANNELS);

  // 4 patterns, each with 10 channels, each with 16 steps
  const [patterns, setPatterns] = useState<{ A: RedrumPattern; B: RedrumPattern; C: RedrumPattern; D: RedrumPattern }>({
    A: Object.fromEntries(CHANNELS.map(ch => [ch.id, new Array(16).fill(false)])),
    B: Object.fromEntries(CHANNELS.map(ch => [ch.id, new Array(16).fill(false)])),
    C: Object.fromEntries(CHANNELS.map(ch => [ch.id, new Array(16).fill(false)])),
    D: Object.fromEntries(CHANNELS.map(ch => [ch.id, new Array(16).fill(false)])),
  });

  useEffect(() => {
    if (context && !redrumOutputRef.current) {
      console.log('🥁 Initializing Redrum output...');
      redrumOutputRef.current = context.createGain();
      redrumOutputRef.current.gain.value = 0.7;
      redrumSamplesRef.current = new RedrumSamples(context);

      registerDeviceNode(props.id, redrumOutputRef.current);
      console.log('✓ Redrum output registered');
    }
  }, [context, props.id, registerDeviceNode]);

  const playChannel = useCallback((channelId: number) => {
    if (!redrumOutputRef.current || !redrumSamplesRef.current) return;

    const channel = channels.find(ch => ch.id === channelId);
    if (!channel) return;

    const samples = redrumSamplesRef.current;
    const output = redrumOutputRef.current;

    switch (channelId) {
      case 1: samples.playBassDrum(output, channel.params); break;
      case 2: samples.playSnareDrum(output, channel.params); break;
      case 3: samples.playHiHatClosed(output, channel.params); break;
      case 4: samples.playHiHatOpen(output, channel.params); break;
      case 5: samples.playLowTom(output, channel.params); break;
      case 6: samples.playMidTom(output, channel.params); break;
      case 7: samples.playHighTom(output, channel.params); break;
      case 8: samples.playClap(output, channel.params); break;
      case 9: samples.playRimshot(output, channel.params); break;
      case 10: samples.playCowbell(output, channel.params); break;
    }
  }, [channels]);

  // Register sequencer tracks for current pattern
  useEffect(() => {
    if (!sequencer || !redrumSamplesRef.current || !redrumOutputRef.current || !context) return;

    const redrumSamples = redrumSamplesRef.current;
    const output = redrumOutputRef.current;
    const pattern = patterns[currentPattern];

    // Playhead track
    sequencer.addTrack(`${props.id}-playhead`, (step) => {
      setCurrentStep(step);
    }, new Array(16).fill(true));

    // Add track for each channel
    channels.forEach((channel) => {
      sequencer.addTrack(`${props.id}-ch${channel.id}`, (step, time) => {
        if (context.state === 'suspended') {
          context.resume();
        }
        playChannel(channel.id);
      }, pattern[channel.id] || new Array(16).fill(false));
    });

    return () => {
      sequencer.removeTrack(`${props.id}-playhead`);
      channels.forEach((channel) => {
        sequencer.removeTrack(`${props.id}-ch${channel.id}`);
      });
    };
  }, [sequencer, context, props.id, patterns, currentPattern, channels, playChannel]);

  // Update sequencer when pattern changes
  useEffect(() => {
    if (!sequencer) return;
    const pattern = patterns[currentPattern];
    channels.forEach((channel) => {
      sequencer.updateTrackSteps(`${props.id}-ch${channel.id}`, pattern[channel.id] || new Array(16).fill(false));
    });
  }, [patterns, currentPattern, sequencer, props.id]);

  const toggleStep = (channelId: number, step: number) => {
    setPatterns(prev => ({
      ...prev,
      [currentPattern]: {
        ...prev[currentPattern],
        [channelId]: prev[currentPattern][channelId].map((val, idx) =>
          idx === step ? !val : val
        ),
      },
    }));
  };

  const updateChannelParam = (channelId: number, param: keyof RedrumChannelParams, value: number) => {
    setChannels(prev =>
      prev.map(ch =>
        ch.id === channelId
          ? { ...ch, params: { ...ch.params, [param]: value } }
          : ch
      )
    );
  };

  return (
    <BaseDeviceNode {...props} onDelete={props.onDelete}>
      <div className="flex flex-col gap-2 p-2">
        {/* Top Section: Pattern Selector */}
        <div className="flex gap-1 justify-center">
          {(['A', 'B', 'C', 'D'] as const).map((pattern) => (
            <button
              key={pattern}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => setCurrentPattern(pattern)}
              className={`px-3 py-1 rounded text-[10px] font-bold transition-colors nodrag ${
                currentPattern === pattern
                  ? 'bg-orange-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              {pattern}
            </button>
          ))}
        </div>

        {/* Channel Strips - Horizontal Layout */}
        <div className="grid grid-cols-10 gap-1">
          {channels.map((channel) => (
            <div
              key={channel.id}
              className="flex flex-col items-center rounded p-1"
              style={{ backgroundColor: 'var(--color-device-darker)' }}
            >
              {/* Channel Label & Select Button */}
              <button
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => {
                  setSelectedChannel(channel.id);
                  playChannel(channel.id);
                }}
                className={`w-full py-1 mb-1 rounded text-[8px] font-bold transition-colors nodrag ${
                  selectedChannel === channel.id
                    ? 'bg-orange-600 text-white'
                    : 'bg-gray-700 hover:bg-gray-600'
                }`}
              >
                <div className={selectedChannel === channel.id ? 'text-white' : channel.color}>
                  {channel.label}
                </div>
              </button>

              {/* Channel Controls */}
              <div className="flex flex-col gap-0.5 w-full">
                {channel.params.pitch !== undefined && (
                  <div className="scale-[0.6] origin-top">
                    <Knob
                      label="PITCH"
                      value={channel.params.pitch}
                      onChange={(val) => updateChannelParam(channel.id, 'pitch', val)}
                      min={20}
                      max={800}
                      unit="Hz"
                    />
                  </div>
                )}
                <div className="scale-[0.6] origin-top">
                  <Knob
                    label="DECAY"
                    value={channel.params.decay}
                    onChange={(val) => updateChannelParam(channel.id, 'decay', val)}
                    min={0.01}
                    max={2}
                    unit="s"
                  />
                </div>
                {channel.params.tone !== undefined && (
                  <div className="scale-[0.6] origin-top">
                    <Knob
                      label="TONE"
                      value={channel.params.tone}
                      onChange={(val) => updateChannelParam(channel.id, 'tone', val)}
                      min={500}
                      max={12000}
                      unit="Hz"
                    />
                  </div>
                )}
                <div className="scale-[0.6] origin-top">
                  <Knob
                    label="LEVEL"
                    value={channel.params.level}
                    onChange={(val) => updateChannelParam(channel.id, 'level', val)}
                    min={0}
                    max={1}
                    unit=""
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pattern Section - Bottom */}
        <div className="rounded p-2" style={{ backgroundColor: 'var(--color-device-darker)' }}>
          <div className="text-[8px] font-bold mb-2 text-center" style={{ color: 'var(--color-text)' }}>
            PATTERN {currentPattern}
          </div>

          {/* All 10 channels as rows */}
          <div className="flex flex-col gap-1">
            {channels.map((channel) => {
              const channelSteps = patterns[currentPattern][channel.id] || new Array(16).fill(false);
              return (
                <div key={channel.id} className="flex gap-1 items-center">
                  {/* Channel label */}
                  <div className={`text-[7px] font-bold w-6 ${channel.color}`}>
                    {channel.label}
                  </div>

                  {/* 16 steps for this channel */}
                  <div className="flex gap-0.5 flex-1">
                    {channelSteps.map((active, step) => (
                      <button
                        key={step}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => toggleStep(channel.id, step)}
                        className={`flex-1 aspect-square rounded-sm text-[6px] font-bold transition-all nodrag ${
                          currentStep === step
                            ? active
                              ? 'bg-orange-500 text-white'
                              : 'bg-gray-500 text-white'
                            : active
                            ? 'bg-orange-700 hover:bg-orange-600'
                            : 'bg-gray-800 hover:bg-gray-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </BaseDeviceNode>
  );
};
