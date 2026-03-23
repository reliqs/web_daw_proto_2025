// Generate simple drum sounds using Web Audio API
export interface DrumParams {
  pitch?: number;
  decay?: number;
  tone?: number;
}

export class DrumSamples {
  private context: AudioContext;

  constructor(context: AudioContext) {
    this.context = context;
  }

  // Kick drum
  playKick(destination: AudioNode, params: DrumParams = {}) {
    const now = this.context.currentTime;
    const pitch = params.pitch ?? 150;
    const decay = params.decay ?? 0.5;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(0.01, now + decay);

    gain.gain.setValueAtTime(1, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + decay);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + decay);
  }

  // Snare drum
  playSnare(destination: AudioNode, params: DrumParams = {}) {
    const now = this.context.currentTime;
    const pitch = params.pitch ?? 200;
    const decay = params.decay ?? 0.2;
    const tone = params.tone ?? 1000;

    // Tone component
    const osc = this.context.createOscillator();
    const oscGain = this.context.createGain();
    osc.type = 'triangle';
    osc.frequency.value = pitch;

    oscGain.gain.setValueAtTime(0.7, now);
    oscGain.gain.exponentialRampToValueAtTime(0.01, now + decay);

    osc.connect(oscGain);
    oscGain.connect(destination);

    // Noise component
    const bufferSize = this.context.sampleRate * decay;
    const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.context.createBufferSource();
    const noiseGain = this.context.createGain();
    const noiseFilter = this.context.createBiquadFilter();

    noise.buffer = buffer;
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.value = tone;

    noiseGain.gain.setValueAtTime(1, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, now + decay);

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(destination);

    osc.start(now);
    osc.stop(now + decay);
    noise.start(now);
    noise.stop(now + decay);
  }

  // Hi-hat (closed)
  playHihat(destination: AudioNode, params: DrumParams = {}) {
    const now = this.context.currentTime;
    const decay = params.decay ?? 0.1;
    const tone = params.tone ?? 7000;

    const bufferSize = this.context.sampleRate * decay;
    const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();

    noise.buffer = buffer;
    filter.type = 'highpass';
    filter.frequency.value = tone;

    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + decay);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    noise.start(now);
    noise.stop(now + decay);
  }

  // Open Hi-hat
  playOpenHat(destination: AudioNode, params: DrumParams = {}) {
    const now = this.context.currentTime;
    const decay = params.decay ?? 0.5;
    const tone = params.tone ?? 6000;

    const bufferSize = this.context.sampleRate * decay;
    const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();

    noise.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = tone;
    filter.Q.value = 1;

    gain.gain.setValueAtTime(0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + decay);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    noise.start(now);
    noise.stop(now + decay);
  }

  // Clap
  playClap(destination: AudioNode, params: DrumParams = {}) {
    const now = this.context.currentTime;
    const decay = params.decay ?? 0.15;
    const tone = params.tone ?? 1500;

    for (let i = 0; i < 3; i++) {
      const delay = i * 0.03;
      const bufferSize = this.context.sampleRate * decay;
      const buffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
      const data = buffer.getChannelData(0);

      for (let j = 0; j < bufferSize; j++) {
        data[j] = Math.random() * 2 - 1;
      }

      const noise = this.context.createBufferSource();
      const filter = this.context.createBiquadFilter();
      const gain = this.context.createGain();

      noise.buffer = buffer;
      filter.type = 'bandpass';
      filter.frequency.value = tone;
      filter.Q.value = 1;

      gain.gain.setValueAtTime(0.7 - i * 0.2, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.01, now + delay + decay);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(destination);

      noise.start(now + delay);
      noise.stop(now + delay + decay);
    }
  }

  // Tom
  playTom(destination: AudioNode, params: DrumParams = {}) {
    const now = this.context.currentTime;
    const pitch = params.pitch ?? 120;
    const decay = params.decay ?? 0.3;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.5, now + decay);

    gain.gain.setValueAtTime(0.8, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + decay);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + decay);
  }

  // Rim shot
  playRim(destination: AudioNode, params: DrumParams = {}) {
    const now = this.context.currentTime;
    const pitch = params.pitch ?? 400;
    const decay = params.decay ?? 0.05;

    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();

    osc.type = 'square';
    osc.frequency.value = pitch;

    filter.type = 'bandpass';
    filter.frequency.value = 1000;
    filter.Q.value = 10;

    gain.gain.setValueAtTime(0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + decay);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + decay);
  }

  // Cowbell
  playCowbell(destination: AudioNode, params: DrumParams = {}) {
    const now = this.context.currentTime;
    const pitch = params.pitch ?? 800;
    const decay = params.decay ?? 0.5;

    const osc1 = this.context.createOscillator();
    const osc2 = this.context.createOscillator();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();

    osc1.type = 'square';
    osc1.frequency.value = pitch;
    osc2.type = 'square';
    osc2.frequency.value = pitch * 1.5;

    filter.type = 'bandpass';
    filter.frequency.value = pitch * 1.2;
    filter.Q.value = 2;

    gain.gain.setValueAtTime(0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + decay);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + decay);
    osc2.stop(now + decay);
  }
}
