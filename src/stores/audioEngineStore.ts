import { create } from 'zustand';
import { AudioNodeManager } from '../audio/AudioNodeManager';
import { SequencerEngine } from '../audio/SequencerEngine';
import { MIDIHandler } from '../audio/MIDIHandler';

interface AudioEngineStore {
  context: AudioContext | null;
  isInitialized: boolean;
  masterGain: GainNode | null;
  audioNodeManager: AudioNodeManager | null;
  sequencer: SequencerEngine | null;
  midiHandler: MIDIHandler | null;
  masterVolume: number;
  masterMuted: boolean;
  isPlaying: boolean;
  tempo: number;
  deviceNodes: Map<string, AudioNode>;

  initialize: () => Promise<void>;
  cleanup: () => void;
  setMasterVolume: (volume: number) => void;
  toggleMasterMute: () => void;
  setPlaying: (playing: boolean) => void;
  setTempo: (tempo: number) => void;
  registerDeviceNode: (deviceId: string, node: AudioNode) => void;
  unregisterDeviceNode: (deviceId: string) => void;
  getDeviceNode: (deviceId: string) => AudioNode | undefined;
  connectDevices: (sourceId: string, targetId: string) => void;
  disconnectDevices: (sourceId: string, targetId: string) => void;
}

export const useAudioEngineStore = create<AudioEngineStore>((set, get) => ({
  context: null,
  isInitialized: false,
  masterGain: null,
  audioNodeManager: null,
  sequencer: null,
  midiHandler: null,
  masterVolume: 0.8,
  masterMuted: false,
  isPlaying: false,
  tempo: 120,
  deviceNodes: new Map(),

  initialize: async () => {
    const state = get();
    if (state.isInitialized) return;

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const context = new AudioContextClass();
      const masterGain = context.createGain();
      masterGain.gain.value = state.masterVolume;
      masterGain.connect(context.destination);

      if (context.state === 'suspended') {
        await context.resume();
      }

      const audioNodeManager = new AudioNodeManager(context);
      const sequencer = new SequencerEngine(context, state.tempo);
      const midiHandler = new MIDIHandler();
      await midiHandler.initialize();

      set({ context, masterGain, audioNodeManager, sequencer, midiHandler, isInitialized: true });
      console.log('✓ Audio engine initialized');
    } catch (error) {
      console.error('✗ Failed to initialize audio engine:', error);
    }
  },
  
  cleanup: () => {
    const { context, sequencer, midiHandler } = get();
    if (sequencer) sequencer.stop();
    if (midiHandler) midiHandler.cleanup();
    if (context) context.close();
    set({ context: null, masterGain: null, sequencer: null, midiHandler: null, isInitialized: false });
  },
  
  setMasterVolume: (volume) => {
    const { masterGain, context } = get();
    if (masterGain && context) {
      masterGain.gain.setValueAtTime(volume, context.currentTime);
      set({ masterVolume: volume });
    }
  },
  
  toggleMasterMute: () => {
    const { masterMuted, masterVolume, masterGain, context } = get();
    if (masterGain && context) {
      const newMuted = !masterMuted;
      masterGain.gain.setValueAtTime(
        newMuted ? 0 : masterVolume,
        context.currentTime
      );
      set({ masterMuted: newMuted });
    }
  },
  
  setPlaying: (playing) => {
    const { sequencer } = get();
    if (sequencer) {
      if (playing) {
        sequencer.start();
      } else {
        sequencer.stop();
      }
    }
    set({ isPlaying: playing });
  },

  setTempo: (tempo) => {
    const { sequencer } = get();
    if (sequencer) {
      sequencer.setTempo(tempo);
    }
    set({ tempo });
  },

  registerDeviceNode: (deviceId, node) => {
    const { deviceNodes } = get();
    deviceNodes.set(deviceId, node);
    console.log(`📝 Registered device node: ${deviceId}`);
  },

  unregisterDeviceNode: (deviceId) => {
    const { deviceNodes } = get();
    const node = deviceNodes.get(deviceId);
    if (node) {
      node.disconnect();
      deviceNodes.delete(deviceId);
      console.log(`🗑️ Unregistered device node: ${deviceId}`);
    }
  },

  getDeviceNode: (deviceId) => {
    const { deviceNodes } = get();
    return deviceNodes.get(deviceId);
  },

  connectDevices: (sourceId, targetId) => {
    const { deviceNodes } = get();
    const source = deviceNodes.get(sourceId);
    const target = deviceNodes.get(targetId);

    if (source && target) {
      source.connect(target);
      console.log(`🔗 Connected ${sourceId} -> ${targetId}`);
    } else {
      console.warn(`⚠️ Could not connect ${sourceId} -> ${targetId}`, { source, target });
    }
  },

  disconnectDevices: (sourceId, targetId) => {
    const { deviceNodes } = get();
    const source = deviceNodes.get(sourceId);
    const target = deviceNodes.get(targetId);

    if (source && target) {
      try {
        source.disconnect(target);
        console.log(`🔌 Disconnected ${sourceId} -> ${targetId}`);
      } catch (error) {
        // Ignore "not connected" errors - already disconnected
        if (error instanceof Error && !error.message.includes('not connected')) {
          console.error(`Error disconnecting ${sourceId} -> ${targetId}:`, error);
        }
      }
    }
  },
}));
