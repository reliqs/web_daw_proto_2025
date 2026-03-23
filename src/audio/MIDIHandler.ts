export type MIDINoteCallback = (note: number, velocity: number) => void;
export type MIDINoteOffCallback = (note: number) => void;
export type MIDICCCallback = (controller: number, value: number) => void;

export class MIDIHandler {
  private midiAccess: MIDIAccess | null = null;
  private noteOnCallbacks: Set<MIDINoteCallback> = new Set();
  private noteOffCallbacks: Set<MIDINoteOffCallback> = new Set();
  private ccCallbacks: Set<MIDICCCallback> = new Set();

  async initialize(): Promise<boolean> {
    if (!navigator.requestMIDIAccess) {
      console.warn('⚠️ Web MIDI API not supported');
      return false;
    }

    try {
      this.midiAccess = await navigator.requestMIDIAccess();
      console.log('✓ MIDI Access granted');

      this.setupInputListeners();
      this.midiAccess.onstatechange = () => this.setupInputListeners();

      return true;
    } catch (error) {
      console.error('✗ Failed to get MIDI access:', error);
      return false;
    }
  }

  private setupInputListeners() {
    if (!this.midiAccess) return;

    this.midiAccess.inputs.forEach((input) => {
      console.log(`🎹 MIDI Input: ${input.name}`);
      input.onmidimessage = (event) => this.handleMIDIMessage(event);
    });
  }

  private handleMIDIMessage(event: MIDIMessageEvent) {
    const [status, data1, data2] = event.data;
    const command = status & 0xf0;
    const channel = status & 0x0f;

    switch (command) {
      case 0x90: // Note On
        if (data2 > 0) {
          console.log(`🎵 MIDI Note ON: ${data1} velocity: ${data2}`);
          this.noteOnCallbacks.forEach((cb) => cb(data1, data2));
        } else {
          // Note on with velocity 0 is actually note off
          console.log(`🎵 MIDI Note OFF: ${data1}`);
          this.noteOffCallbacks.forEach((cb) => cb(data1));
        }
        break;
      case 0x80: // Note Off
        console.log(`🎵 MIDI Note OFF: ${data1}`);
        this.noteOffCallbacks.forEach((cb) => cb(data1));
        break;
      case 0xb0: // Control Change
        console.log(`🎛️ MIDI CC: ${data1} value: ${data2}`);
        this.ccCallbacks.forEach((cb) => cb(data1, data2));
        break;
    }
  }

  onNoteOn(callback: MIDINoteCallback) {
    this.noteOnCallbacks.add(callback);
  }

  offNoteOn(callback: MIDINoteCallback) {
    this.noteOnCallbacks.delete(callback);
  }

  onNoteOff(callback: MIDINoteOffCallback) {
    this.noteOffCallbacks.add(callback);
  }

  offNoteOff(callback: MIDINoteOffCallback) {
    this.noteOffCallbacks.delete(callback);
  }

  onCC(callback: MIDICCCallback) {
    this.ccCallbacks.add(callback);
  }

  offCC(callback: MIDICCCallback) {
    this.ccCallbacks.delete(callback);
  }

  getInputs(): MIDIInput[] {
    if (!this.midiAccess) return [];
    return Array.from(this.midiAccess.inputs.values());
  }

  cleanup() {
    if (this.midiAccess) {
      this.midiAccess.inputs.forEach((input) => {
        input.onmidimessage = null;
      });
    }
    this.noteOnCallbacks.clear();
    this.noteOffCallbacks.clear();
    this.ccCallbacks.clear();
  }
}
