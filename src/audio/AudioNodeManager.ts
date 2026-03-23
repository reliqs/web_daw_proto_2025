// Manages Web Audio API nodes for each device in the DAW
export class AudioNodeManager {
  private audioNodes: Map<string, AudioNode> = new Map();
  private context: AudioContext;

  constructor(context: AudioContext) {
    this.context = context;
  }

  // Create a synthesizer voice
  createSynth(nodeId: string): { oscillator: OscillatorNode; gain: GainNode; filter: BiquadFilterNode } {
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();

    oscillator.type = 'sawtooth';
    oscillator.frequency.value = 440;
    filter.type = 'lowpass';
    filter.frequency.value = 1000;
    filter.Q.value = 1;
    gain.gain.value = 0;

    oscillator.connect(filter);
    filter.connect(gain);

    this.audioNodes.set(nodeId, gain);

    return { oscillator, gain, filter };
  }

  // Create a gain node for mixer channels
  createMixerChannel(nodeId: string, channelIndex: number): GainNode {
    const gain = this.context.createGain();
    gain.gain.value = 0.8;
    this.audioNodes.set(`${nodeId}-ch${channelIndex}`, gain);
    return gain;
  }

  // Create a reverb effect using ConvolverNode
  createReverb(nodeId: string): { input: GainNode; output: GainNode; wet: GainNode; dry: GainNode } {
    const input = this.context.createGain();
    const output = this.context.createGain();
    const convolver = this.context.createConvolver();
    const wet = this.context.createGain();
    const dry = this.context.createGain();

    wet.gain.value = 0.5;
    dry.gain.value = 0.5;

    // Create simple impulse response
    this.createImpulseResponse(convolver, 2, 2);

    input.connect(dry);
    input.connect(convolver);
    convolver.connect(wet);
    dry.connect(output);
    wet.connect(output);

    this.audioNodes.set(nodeId, output);

    return { input, output, wet, dry };
  }

  // Create simple impulse response for reverb
  private createImpulseResponse(convolver: ConvolverNode, duration: number, decay: number) {
    const sampleRate = this.context.sampleRate;
    const length = sampleRate * duration;
    const impulse = this.context.createBuffer(2, length, sampleRate);
    const impulseL = impulse.getChannelData(0);
    const impulseR = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const n = length - i;
      impulseL[i] = (Math.random() * 2 - 1) * Math.pow(n / length, decay);
      impulseR[i] = (Math.random() * 2 - 1) * Math.pow(n / length, decay);
    }

    convolver.buffer = impulse;
  }

  // Get an audio node by device ID
  getNode(nodeId: string): AudioNode | undefined {
    return this.audioNodes.get(nodeId);
  }

  // Connect two audio nodes
  connect(sourceId: string, targetId: string) {
    const source = this.audioNodes.get(sourceId);
    const target = this.audioNodes.get(targetId);

    if (source && target) {
      source.connect(target);
      console.log(`Connected ${sourceId} -> ${targetId}`);
    }
  }

  // Disconnect two audio nodes
  disconnect(sourceId: string, targetId?: string) {
    const source = this.audioNodes.get(sourceId);

    if (source) {
      if (targetId) {
        const target = this.audioNodes.get(targetId);
        if (target) {
          source.disconnect(target);
          console.log(`Disconnected ${sourceId} -> ${targetId}`);
        }
      } else {
        source.disconnect();
        console.log(`Disconnected ${sourceId}`);
      }
    }
  }

  // Remove a node
  removeNode(nodeId: string) {
    const node = this.audioNodes.get(nodeId);
    if (node) {
      node.disconnect();
      this.audioNodes.delete(nodeId);
    }
  }

  // Get the audio context
  getContext(): AudioContext {
    return this.context;
  }
}
