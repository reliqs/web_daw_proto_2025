export interface SubtractorVoice {
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  noise: AudioBufferSourceNode | null;
  filter1: BiquadFilterNode;
  filter2: BiquadFilterNode;
  filterEnvGain: GainNode;
  ampEnvGain: GainNode;
  voiceGain: GainNode;
  note: number;
  velocity: number;
  startTime: number;
  filterEnvValue: number;
  ampEnvValue: number;
}

export interface SubtractorParams {
  // Oscillator 1
  osc1Wave: number; // 0-3 (saw, square, tri, sine)
  osc1Octave: number; // -3 to +3
  osc1Semi: number; // -12 to +12
  osc1Cent: number; // -50 to +50
  osc1KbdTrack: boolean;
  osc1Phase: number; // 0-1

  // Oscillator 2
  osc2Wave: number;
  osc2Octave: number;
  osc2Semi: number;
  osc2Cent: number;
  osc2KbdTrack: boolean;
  osc2Phase: number;

  // Mixer
  osc1Level: number; // 0-1
  osc2Level: number; // 0-1
  noiseLevel: number; // 0-1
  ringMod: number; // 0-1
  fmAmount: number; // 0-1

  // Noise
  noiseDecay: number; // 0-2
  noiseColor: number; // 0-1 (low to high pass)

  // Filter 1
  filter1Freq: number; // 20-20000
  filter1Res: number; // 0-30
  filter1Type: number; // 0-4 (Notch, HP12, BP12, LP12, LP24)
  filter1KbdTrack: number; // 0-1

  // Filter 2
  filter2Freq: number;
  filter2Res: number;
  filter2Type: number;
  filter2KbdTrack: number;
  filterLink: boolean;

  // Filter Envelope
  filterEnvAttack: number; // 0-2
  filterEnvDecay: number; // 0-2
  filterEnvSustain: number; // 0-1
  filterEnvRelease: number; // 0-2
  filterEnvAmount: number; // -1 to +1
  filterEnvInvert: boolean;

  // Amp Envelope
  ampEnvAttack: number;
  ampEnvDecay: number;
  ampEnvSustain: number;
  ampEnvRelease: number;

  // Mod Envelope
  modEnvAttack: number;
  modEnvDecay: number;
  modEnvSustain: number;
  modEnvRelease: number;

  // LFO 1
  lfo1Rate: number; // 0-10 Hz
  lfo1Amount: number; // 0-1
  lfo1Waveform: number; // 0-5
  lfo1Dest: number; // 0-7 (Osc1, Osc2, Mix, FM, Phase, Freq, Res, etc)

  // LFO 2
  lfo2Rate: number;
  lfo2Amount: number;
  lfo2Waveform: number;
  lfo2Dest: number;

  // Velocity
  velAmp: number; // 0-1
  velFM: number; // 0-1
  velFilterEnv: number; // 0-1
  velPhase: number; // 0-1

  // Global
  polyphony: number; // 1-32
  portamento: number; // 0-2
}

export class SubtractorSynth {
  private context: AudioContext;
  private output: GainNode;
  private voices: Map<number, SubtractorVoice>;
  private params: SubtractorParams;
  private noiseBuffer: AudioBuffer | null = null;
  private lfo1: OscillatorNode | null = null;
  private lfo2: OscillatorNode | null = null;
  private lfo1Gain: GainNode | null = null;
  private lfo2Gain: GainNode | null = null;

  constructor(context: AudioContext, output: GainNode) {
    this.context = context;
    this.output = output;
    this.voices = new Map();

    // Default parameters
    this.params = {
      // Osc 1
      osc1Wave: 1, // Saw
      osc1Octave: 0,
      osc1Semi: 0,
      osc1Cent: 0,
      osc1KbdTrack: true,
      osc1Phase: 0,

      // Osc 2
      osc2Wave: 1,
      osc2Octave: 0,
      osc2Semi: -7,
      osc2Cent: 0,
      osc2KbdTrack: true,
      osc2Phase: 0,

      // Mixer
      osc1Level: 0.7,
      osc2Level: 0.5,
      noiseLevel: 0,
      ringMod: 0,
      fmAmount: 0,

      // Noise
      noiseDecay: 0.5,
      noiseColor: 0.5,

      // Filter 1
      filter1Freq: 2000,
      filter1Res: 1,
      filter1Type: 3, // LP12
      filter1KbdTrack: 0,

      // Filter 2
      filter2Freq: 8000,
      filter2Res: 1,
      filter2Type: 4, // LP24
      filter2KbdTrack: 0,
      filterLink: false,

      // Filter Env
      filterEnvAttack: 0.01,
      filterEnvDecay: 0.3,
      filterEnvSustain: 0.5,
      filterEnvRelease: 0.5,
      filterEnvAmount: 0.5,
      filterEnvInvert: false,

      // Amp Env
      ampEnvAttack: 0.01,
      ampEnvDecay: 0.3,
      ampEnvSustain: 0.7,
      ampEnvRelease: 0.5,

      // Mod Env
      modEnvAttack: 0.01,
      modEnvDecay: 0.3,
      modEnvSustain: 0.5,
      modEnvRelease: 0.5,

      // LFO
      lfo1Rate: 2,
      lfo1Amount: 0,
      lfo1Waveform: 0,
      lfo1Dest: 0,
      lfo2Rate: 4,
      lfo2Amount: 0,
      lfo2Waveform: 0,
      lfo2Dest: 0,

      // Velocity
      velAmp: 0.5,
      velFM: 0,
      velFilterEnv: 0,
      velPhase: 0,

      // Global
      polyphony: 8,
      portamento: 0,
    };

    this.initializeNoise();
    this.initializeLFOs();
  }

  private initializeNoise(): void {
    const bufferSize = this.context.sampleRate * 2;
    this.noiseBuffer = this.context.createBuffer(1, bufferSize, this.context.sampleRate);
    const output = this.noiseBuffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
  }

  private initializeLFOs(): void {
    // We'll create LFOs when needed
  }

  private midiToFreq(note: number, octave: number = 0, semi: number = 0, cent: number = 0): number {
    return 440 * Math.pow(2, (note - 69 + octave * 12 + semi + cent / 100) / 12);
  }

  private getOscillatorType(wave: number): OscillatorType {
    const types: OscillatorType[] = ['sawtooth', 'square', 'triangle', 'sine'];
    return types[wave] || 'sawtooth';
  }

  private getFilterType(type: number): BiquadFilterType {
    const types: BiquadFilterType[] = ['notch', 'highpass', 'bandpass', 'lowpass', 'lowpass'];
    return types[type] || 'lowpass';
  }

  updateParameter(param: keyof SubtractorParams, value: any): void {
    (this.params as any)[param] = value;

    // Update active voices if needed
    this.voices.forEach(voice => {
      // Update filter frequencies
      if (param === 'filter1Freq' || param === 'filter1Res' || param === 'filter1Type') {
        voice.filter1.frequency.setValueAtTime(this.params.filter1Freq, this.context.currentTime);
        voice.filter1.Q.setValueAtTime(this.params.filter1Res, this.context.currentTime);
        voice.filter1.type = this.getFilterType(this.params.filter1Type);
      }
      if (param === 'filter2Freq' || param === 'filter2Res' || param === 'filter2Type') {
        voice.filter2.frequency.setValueAtTime(this.params.filter2Freq, this.context.currentTime);
        voice.filter2.Q.setValueAtTime(this.params.filter2Res, this.context.currentTime);
        voice.filter2.type = this.getFilterType(this.params.filter2Type);
      }
    });
  }

  noteOn(note: number, velocity: number = 100): void {
    // Voice stealing if we exceed polyphony
    if (this.voices.size >= this.params.polyphony) {
      const oldestVoice = Array.from(this.voices.entries()).sort((a, b) => a[1].startTime - b[1].startTime)[0];
      this.noteOff(oldestVoice[0]);
    }

    const now = this.context.currentTime;
    const vel = velocity / 127;

    // Create oscillators
    const osc1 = this.context.createOscillator();
    const osc2 = this.context.createOscillator();

    osc1.type = this.getOscillatorType(this.params.osc1Wave);
    osc2.type = this.getOscillatorType(this.params.osc2Wave);

    osc1.frequency.value = this.midiToFreq(
      note,
      this.params.osc1Octave,
      this.params.osc1Semi,
      this.params.osc1Cent
    );
    osc2.frequency.value = this.midiToFreq(
      note,
      this.params.osc2Octave,
      this.params.osc2Semi,
      this.params.osc2Cent
    );

    // Create gains
    const osc1Gain = this.context.createGain();
    const osc2Gain = this.context.createGain();
    const mixGain = this.context.createGain();

    osc1Gain.gain.value = this.params.osc1Level;
    osc2Gain.gain.value = this.params.osc2Level;

    // Create filters
    const filter1 = this.context.createBiquadFilter();
    const filter2 = this.context.createBiquadFilter();

    filter1.type = this.getFilterType(this.params.filter1Type);
    filter1.frequency.value = this.params.filter1Freq;
    filter1.Q.value = this.params.filter1Res;

    filter2.type = this.getFilterType(this.params.filter2Type);
    filter2.frequency.value = this.params.filter2Freq;
    filter2.Q.value = this.params.filter2Res;

    // Create envelope gains
    const filterEnvGain = this.context.createGain();
    const ampEnvGain = this.context.createGain();
    const voiceGain = this.context.createGain();

    // Apply velocity sensitivity
    const velAmpMod = 1 - this.params.velAmp + (this.params.velAmp * vel);
    voiceGain.gain.value = velAmpMod;

    // Connect: Oscillators -> Mix -> Filters -> Amp Envelope -> Output
    osc1.connect(osc1Gain);
    osc2.connect(osc2Gain);
    osc1Gain.connect(mixGain);
    osc2Gain.connect(mixGain);
    mixGain.connect(filter1);
    filter1.connect(filter2);
    filter2.connect(filterEnvGain);
    filterEnvGain.connect(ampEnvGain);
    ampEnvGain.connect(voiceGain);
    voiceGain.connect(this.output);

    // Start oscillators
    osc1.start(now);
    osc2.start(now);

    // Apply amp envelope
    ampEnvGain.gain.setValueAtTime(0, now);
    ampEnvGain.gain.linearRampToValueAtTime(1, now + this.params.ampEnvAttack);
    ampEnvGain.gain.linearRampToValueAtTime(
      this.params.ampEnvSustain,
      now + this.params.ampEnvAttack + this.params.ampEnvDecay
    );

    // Apply filter envelope
    const filterEnvAmt = this.params.filterEnvAmount * (1 - this.params.velFilterEnv + this.params.velFilterEnv * vel);
    filterEnvGain.gain.setValueAtTime(1, now);
    filterEnvGain.gain.linearRampToValueAtTime(1 + filterEnvAmt, now + this.params.filterEnvAttack);
    filterEnvGain.gain.linearRampToValueAtTime(
      1 + filterEnvAmt * this.params.filterEnvSustain,
      now + this.params.filterEnvAttack + this.params.filterEnvDecay
    );

    // Store voice
    const voice: SubtractorVoice = {
      osc1,
      osc2,
      noise: null,
      filter1,
      filter2,
      filterEnvGain,
      ampEnvGain,
      voiceGain,
      note,
      velocity: vel,
      startTime: now,
      filterEnvValue: 0,
      ampEnvValue: 0,
    };

    this.voices.set(note, voice);
  }

  noteOff(note: number): void {
    const voice = this.voices.get(note);
    if (!voice) return;

    const now = this.context.currentTime;

    // Apply release
    voice.ampEnvGain.gain.cancelScheduledValues(now);
    voice.ampEnvGain.gain.setValueAtTime(voice.ampEnvGain.gain.value, now);
    voice.ampEnvGain.gain.linearRampToValueAtTime(0, now + this.params.ampEnvRelease);

    voice.filterEnvGain.gain.cancelScheduledValues(now);
    voice.filterEnvGain.gain.setValueAtTime(voice.filterEnvGain.gain.value, now);
    voice.filterEnvGain.gain.linearRampToValueAtTime(1, now + this.params.filterEnvRelease);

    // Stop oscillators after release
    voice.osc1.stop(now + this.params.ampEnvRelease);
    voice.osc2.stop(now + this.params.ampEnvRelease);

    this.voices.delete(note);
  }

  getParameters(): SubtractorParams {
    return { ...this.params };
  }

  cleanup(): void {
    this.voices.forEach((_, note) => this.noteOff(note));
    this.voices.clear();
  }
}
