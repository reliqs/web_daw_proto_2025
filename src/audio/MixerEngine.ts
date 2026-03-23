export interface ChannelStripParams {
  gain: number; // 0-1
  pan: number; // -1 to 1 (L to R)
  mute: boolean;
  solo: boolean;
  aux1Send: number; // 0-1
  aux2Send: number; // 0-1
  aux3Send: number; // 0-1
  aux4Send: number; // 0-1
  eqHighGain: number; // -12 to 12 dB
  eqLowGain: number; // -12 to 12 dB
}

export interface MixerEngineParams {
  channels: ChannelStripParams[];
  aux1Return: number; // 0-1
  aux2Return: number; // 0-1
  aux3Return: number; // 0-1
  aux4Return: number; // 0-1
  masterGain: number; // 0-1
}

export class MixerEngine {
  private context: AudioContext;
  private channelInputs: GainNode[] = [];
  private channelGains: GainNode[] = [];
  private channelPanners: StereoPannerNode[] = [];
  private channelEQs: { high: BiquadFilterNode; low: BiquadFilterNode }[] = [];
  private auxSendGains: GainNode[][] = []; // [channelIndex][auxIndex]
  private auxBuses: GainNode[] = []; // 4 aux buses (for sends)
  private auxReturns: GainNode[] = []; // 4 aux return gains
  private masterBus: GainNode;
  private output: GainNode;
  private params: MixerEngineParams;
  private numChannels: number = 14;
  private numAuxBuses: number = 4;
  private soloActive: boolean = false;

  constructor(context: AudioContext, output: GainNode) {
    this.context = context;
    this.output = output;
    this.masterBus = context.createGain();
    this.masterBus.gain.value = 0.8;

    // Initialize default parameters
    this.params = {
      channels: Array(this.numChannels).fill(null).map(() => ({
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
      })),
      aux1Return: 0,
      aux2Return: 0,
      aux3Return: 0,
      aux4Return: 0,
      masterGain: 0.8,
    };

    this.initializeChannels();
    this.initializeAuxBuses();

    // Connect master to output
    this.masterBus.connect(this.output);
  }

  private initializeChannels(): void {
    for (let i = 0; i < this.numChannels; i++) {
      // Input gain (pre-fader)
      const input = this.context.createGain();
      input.gain.value = 1.0;
      this.channelInputs.push(input);

      // EQ
      const highShelf = this.context.createBiquadFilter();
      highShelf.type = 'highshelf';
      highShelf.frequency.value = 8000;
      highShelf.gain.value = 0;

      const lowShelf = this.context.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.value = 200;
      lowShelf.gain.value = 0;

      this.channelEQs.push({ high: highShelf, low: lowShelf });

      // Pan
      const panner = this.context.createStereoPanner();
      panner.pan.value = 0;
      this.channelPanners.push(panner);

      // Channel fader (post-EQ, post-pan)
      const gain = this.context.createGain();
      gain.gain.value = 0.8;
      this.channelGains.push(gain);

      // Aux sends (pre-fader taps)
      const auxSends: GainNode[] = [];
      for (let j = 0; j < this.numAuxBuses; j++) {
        const auxSend = this.context.createGain();
        auxSend.gain.value = 0;
        auxSends.push(auxSend);
      }
      this.auxSendGains.push(auxSends);

      // Signal flow: Input -> EQ -> Panner -> Fader -> Master
      input.connect(lowShelf);
      lowShelf.connect(highShelf);
      highShelf.connect(panner);
      panner.connect(gain);
      gain.connect(this.masterBus);

      // Aux sends tap from post-EQ, pre-fader
      for (let j = 0; j < this.numAuxBuses; j++) {
        highShelf.connect(auxSends[j]);
      }
    }
  }

  private initializeAuxBuses(): void {
    for (let i = 0; i < this.numAuxBuses; i++) {
      // Aux bus (collects all sends)
      const auxBus = this.context.createGain();
      auxBus.gain.value = 1.0;
      this.auxBuses.push(auxBus);

      // Aux return (controls how much goes back to master)
      const auxReturn = this.context.createGain();
      auxReturn.gain.value = 0;
      this.auxReturns.push(auxReturn);

      // Connect all channel aux sends to this aux bus
      for (let ch = 0; ch < this.numChannels; ch++) {
        this.auxSendGains[ch][i].connect(auxBus);
      }

      // Aux return -> Master (aux bus will connect to effects, effects connect back to aux return)
      auxReturn.connect(this.masterBus);
    }
  }

  // Get input node for a specific channel (connect devices here)
  getChannelInput(channelIndex: number): GainNode | null {
    if (channelIndex < 0 || channelIndex >= this.numChannels) return null;
    return this.channelInputs[channelIndex];
  }

  // Get aux send bus (for connecting to effect input)
  getAuxSendBus(auxIndex: number): GainNode | null {
    if (auxIndex < 0 || auxIndex >= this.numAuxBuses) return null;
    return this.auxBuses[auxIndex];
  }

  // Get aux return input (for connecting from effect output)
  getAuxReturnInput(auxIndex: number): GainNode | null {
    if (auxIndex < 0 || auxIndex >= this.numAuxBuses) return null;
    return this.auxReturns[auxIndex];
  }

  // Update channel parameters
  updateChannel(channelIndex: number, param: keyof ChannelStripParams, value: any): void {
    if (channelIndex < 0 || channelIndex >= this.numChannels) return;

    (this.params.channels[channelIndex][param] as any) = value;

    switch (param) {
      case 'gain':
        this.channelGains[channelIndex].gain.setValueAtTime(value, this.context.currentTime);
        break;
      case 'pan':
        this.channelPanners[channelIndex].pan.setValueAtTime(value, this.context.currentTime);
        break;
      case 'mute':
        this.updateMuteSolo();
        break;
      case 'solo':
        this.updateMuteSolo();
        break;
      case 'aux1Send':
        this.auxSendGains[channelIndex][0].gain.setValueAtTime(value, this.context.currentTime);
        break;
      case 'aux2Send':
        this.auxSendGains[channelIndex][1].gain.setValueAtTime(value, this.context.currentTime);
        break;
      case 'aux3Send':
        this.auxSendGains[channelIndex][2].gain.setValueAtTime(value, this.context.currentTime);
        break;
      case 'aux4Send':
        this.auxSendGains[channelIndex][3].gain.setValueAtTime(value, this.context.currentTime);
        break;
      case 'eqHighGain':
        this.channelEQs[channelIndex].high.gain.setValueAtTime(value, this.context.currentTime);
        break;
      case 'eqLowGain':
        this.channelEQs[channelIndex].low.gain.setValueAtTime(value, this.context.currentTime);
        break;
    }
  }

  private updateMuteSolo(): void {
    // Check if any channel is soloed
    this.soloActive = this.params.channels.some(ch => ch.solo);

    for (let i = 0; i < this.numChannels; i++) {
      const ch = this.params.channels[i];

      if (this.soloActive) {
        // If solo is active, only play soloed channels
        if (ch.solo) {
          this.channelGains[i].gain.setValueAtTime(ch.gain, this.context.currentTime);
        } else {
          this.channelGains[i].gain.setValueAtTime(0, this.context.currentTime);
        }
      } else {
        // Normal operation - respect mute
        if (ch.mute) {
          this.channelGains[i].gain.setValueAtTime(0, this.context.currentTime);
        } else {
          this.channelGains[i].gain.setValueAtTime(ch.gain, this.context.currentTime);
        }
      }
    }
  }

  // Update aux return levels
  updateAuxReturn(auxIndex: number, value: number): void {
    if (auxIndex < 0 || auxIndex >= this.numAuxBuses) return;

    const paramKey = `aux${auxIndex + 1}Return` as keyof MixerEngineParams;
    (this.params as any)[paramKey] = value;
    this.auxReturns[auxIndex].gain.setValueAtTime(value, this.context.currentTime);
  }

  // Update master gain
  updateMasterGain(value: number): void {
    this.params.masterGain = value;
    this.masterBus.gain.setValueAtTime(value, this.context.currentTime);
  }

  getParameters(): MixerEngineParams {
    return { ...this.params, channels: this.params.channels.map(ch => ({ ...ch })) };
  }

  cleanup(): void {
    // Disconnect all nodes
    this.channelInputs.forEach(node => node.disconnect());
    this.channelGains.forEach(node => node.disconnect());
    this.channelPanners.forEach(node => node.disconnect());
    this.channelEQs.forEach(eq => {
      eq.high.disconnect();
      eq.low.disconnect();
    });
    this.auxSendGains.forEach(sends => sends.forEach(node => node.disconnect()));
    this.auxBuses.forEach(node => node.disconnect());
    this.auxReturns.forEach(node => node.disconnect());
    this.masterBus.disconnect();
  }
}
