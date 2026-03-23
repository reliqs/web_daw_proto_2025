export interface RedrumChannelParams {
  pitch?: number;
  decay: number;
  tone?: number;
  level: number;
  velocity: number;
  pitchBend?: number;
}

export class RedrumSamples {
  private context: AudioContext;

  constructor(context: AudioContext) {
    this.context = context;
  }

  // Channel 1: Bass Drum
  playBassDrum(output: GainNode, params: RedrumChannelParams): void {
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(params.pitch || 60, now);
    osc.frequency.exponentialRampToValueAtTime(30, now + 0.1);

    const velocity = params.velocity;
    gain.gain.setValueAtTime(params.level * velocity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + params.decay);

    osc.connect(gain);
    gain.connect(output);

    osc.start(now);
    osc.stop(now + params.decay);
  }

  // Channel 2: Snare Drum
  playSnareDrum(output: GainNode, params: RedrumChannelParams): void {
    const now = this.context.currentTime;

    // Tone component (uses pitch parameter)
    const osc1 = this.context.createOscillator();
    const osc2 = this.context.createOscillator();
    osc1.frequency.value = params.pitch || 180;
    osc2.frequency.value = (params.pitch || 180) * 1.5;

    // Noise component
    const bufferSize = this.context.sampleRate * 0.5;
    const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.context.createBufferSource();
    noise.buffer = buffer;

    // High pass for snare snap (uses tone parameter)
    const filter = this.context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = params.tone || 1000;

    const gain = this.context.createGain();
    const velocity = params.velocity;
    gain.gain.setValueAtTime(params.level * velocity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + params.decay);

    osc1.connect(gain);
    osc2.connect(gain);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(output);

    osc1.start(now);
    osc2.start(now);
    noise.start(now);
    osc1.stop(now + params.decay);
    osc2.stop(now + params.decay);
    noise.stop(now + params.decay);
  }

  // Channel 3: Hi-Hat Closed
  playHiHatClosed(output: GainNode, params: RedrumChannelParams): void {
    const now = this.context.currentTime;

    // Create metallic noise
    const bufferSize = this.context.sampleRate * 0.1;
    const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.context.createBufferSource();
    noise.buffer = buffer;

    const filter = this.context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = params.tone || 7000;
    filter.Q.value = 1;

    const gain = this.context.createGain();
    const velocity = params.velocity;
    gain.gain.setValueAtTime(params.level * velocity * 0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + params.decay);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(output);

    noise.start(now);
    noise.stop(now + params.decay);
  }

  // Channel 4: Hi-Hat Open
  playHiHatOpen(output: GainNode, params: RedrumChannelParams): void {
    const now = this.context.currentTime;

    const bufferSize = this.context.sampleRate * 0.5;
    const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.context.createBufferSource();
    noise.buffer = buffer;

    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = params.tone || 6000;
    filter.Q.value = 1;

    const gain = this.context.createGain();
    const velocity = params.velocity;
    gain.gain.setValueAtTime(params.level * velocity * 0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + params.decay);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(output);

    noise.start(now);
    noise.stop(now + params.decay);
  }

  // Channel 5: Low Tom
  playLowTom(output: GainNode, params: RedrumChannelParams): void {
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(params.pitch || 90, now);
    osc.frequency.exponentialRampToValueAtTime((params.pitch || 90) * 0.5, now + params.decay);

    const velocity = params.velocity;
    gain.gain.setValueAtTime(params.level * velocity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + params.decay);

    osc.connect(gain);
    gain.connect(output);

    osc.start(now);
    osc.stop(now + params.decay);
  }

  // Channel 6: Mid Tom
  playMidTom(output: GainNode, params: RedrumChannelParams): void {
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(params.pitch || 140, now);
    osc.frequency.exponentialRampToValueAtTime((params.pitch || 140) * 0.5, now + params.decay);

    const velocity = params.velocity;
    gain.gain.setValueAtTime(params.level * velocity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + params.decay);

    osc.connect(gain);
    gain.connect(output);

    osc.start(now);
    osc.stop(now + params.decay);
  }

  // Channel 7: High Tom
  playHighTom(output: GainNode, params: RedrumChannelParams): void {
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(params.pitch || 200, now);
    osc.frequency.exponentialRampToValueAtTime((params.pitch || 200) * 0.5, now + params.decay);

    const velocity = params.velocity;
    gain.gain.setValueAtTime(params.level * velocity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + params.decay);

    osc.connect(gain);
    gain.connect(output);

    osc.start(now);
    osc.stop(now + params.decay);
  }

  // Channel 8: Clap
  playClap(output: GainNode, params: RedrumChannelParams): void {
    const now = this.context.currentTime;

    // Multiple short bursts for clap effect
    for (let i = 0; i < 3; i++) {
      const bufferSize = this.context.sampleRate * 0.05;
      const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let j = 0; j < bufferSize; j++) {
        data[j] = Math.random() * 2 - 1;
      }
      const noise = this.context.createBufferSource();
      noise.buffer = buffer;

      const filter = this.context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = params.tone || 1500;

      const gain = this.context.createGain();
      const velocity = params.velocity;
      const startTime = now + (i * 0.03);
      gain.gain.setValueAtTime(params.level * velocity * 0.4, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + params.decay * 0.3);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(output);

      noise.start(startTime);
      noise.stop(startTime + params.decay * 0.3);
    }
  }

  // Channel 9: Rimshot
  playRimshot(output: GainNode, params: RedrumChannelParams): void {
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    osc.frequency.value = params.pitch || 400;

    const gain = this.context.createGain();
    const velocity = params.velocity;
    gain.gain.setValueAtTime(params.level * velocity * 0.8, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + params.decay);

    osc.connect(gain);
    gain.connect(output);

    osc.start(now);
    osc.stop(now + params.decay);
  }

  // Channel 10: Cowbell
  playCowbell(output: GainNode, params: RedrumChannelParams): void {
    const now = this.context.currentTime;
    const osc1 = this.context.createOscillator();
    const osc2 = this.context.createOscillator();

    osc1.frequency.value = params.pitch || 800;
    osc2.frequency.value = (params.pitch || 800) * 1.5;

    osc1.type = 'square';
    osc2.type = 'square';

    const gain = this.context.createGain();
    const velocity = params.velocity;
    gain.gain.setValueAtTime(params.level * velocity * 0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + params.decay);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(output);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + params.decay);
    osc2.stop(now + params.decay);
  }
}
