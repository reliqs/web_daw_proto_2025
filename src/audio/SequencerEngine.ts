export type SequencerCallback = (step: number, time: number) => void;

export interface SequencerTrack {
  id: string;
  enabled: boolean;
  steps: boolean[];
  callback: SequencerCallback;
}

export class SequencerEngine {
  private context: AudioContext;
  private tracks: Map<string, SequencerTrack>;
  private isPlaying: boolean;
  private tempo: number;
  private currentStep: number;
  private stepCount: number;
  private lookahead: number; // How far ahead to schedule (ms)
  private scheduleAheadTime: number; // How far ahead to schedule (s)
  private nextStepTime: number;
  private timerID: number | null;

  constructor(context: AudioContext, tempo: number = 120, stepCount: number = 16) {
    this.context = context;
    this.tracks = new Map();
    this.isPlaying = false;
    this.tempo = tempo;
    this.currentStep = 0;
    this.stepCount = stepCount;
    this.lookahead = 25.0; // ms
    this.scheduleAheadTime = 0.1; // s
    this.nextStepTime = 0.0;
    this.timerID = null;
  }

  addTrack(id: string, callback: SequencerCallback, steps?: boolean[]): void {
    this.tracks.set(id, {
      id,
      enabled: true,
      steps: steps || new Array(this.stepCount).fill(false),
      callback,
    });
    console.log(`📊 Added sequencer track: ${id}`);
  }

  removeTrack(id: string): void {
    this.tracks.delete(id);
    console.log(`📊 Removed sequencer track: ${id}`);
  }

  updateTrackSteps(id: string, steps: boolean[]): void {
    const track = this.tracks.get(id);
    if (track) {
      track.steps = steps;
    }
  }

  toggleStep(trackId: string, step: number): void {
    const track = this.tracks.get(trackId);
    if (track && step >= 0 && step < track.steps.length) {
      track.steps[step] = !track.steps[step];
    }
  }

  setTrackEnabled(id: string, enabled: boolean): void {
    const track = this.tracks.get(id);
    if (track) {
      track.enabled = enabled;
    }
  }

  setTempo(tempo: number): void {
    this.tempo = tempo;
  }

  setStepCount(stepCount: number): void {
    this.stepCount = stepCount;
    // Update all tracks to new step count
    this.tracks.forEach((track) => {
      if (track.steps.length < stepCount) {
        // Extend with false values
        track.steps = [...track.steps, ...new Array(stepCount - track.steps.length).fill(false)];
      } else if (track.steps.length > stepCount) {
        // Truncate
        track.steps = track.steps.slice(0, stepCount);
      }
    });
  }

  start(): void {
    if (this.isPlaying) return;

    this.isPlaying = true;
    this.currentStep = 0;
    this.nextStepTime = this.context.currentTime;
    this.scheduler();
    console.log('▶️ Sequencer started');
  }

  stop(): void {
    this.isPlaying = false;
    if (this.timerID) {
      clearTimeout(this.timerID);
      this.timerID = null;
    }
    this.currentStep = 0;
    console.log('⏹️ Sequencer stopped');
  }

  private scheduler(): void {
    // Schedule all steps that need to play before the next interval
    while (this.nextStepTime < this.context.currentTime + this.scheduleAheadTime) {
      this.scheduleStep(this.currentStep, this.nextStepTime);
      this.nextStep();
    }

    if (this.isPlaying) {
      this.timerID = window.setTimeout(() => this.scheduler(), this.lookahead);
    }
  }

  private scheduleStep(step: number, time: number): void {
    // Trigger all enabled tracks for this step
    this.tracks.forEach((track) => {
      if (track.enabled && track.steps[step]) {
        track.callback(step, time);
      }
    });
  }

  private nextStep(): void {
    // Calculate step duration in seconds (60s / tempo = quarter note, divide by 4 for 16th notes)
    const secondsPerBeat = 60.0 / this.tempo;
    const secondsPerStep = secondsPerBeat / 4; // 16th notes

    this.nextStepTime += secondsPerStep;
    this.currentStep = (this.currentStep + 1) % this.stepCount;
  }

  getCurrentStep(): number {
    return this.currentStep;
  }

  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  getTrack(id: string): SequencerTrack | undefined {
    return this.tracks.get(id);
  }

  getAllTracks(): SequencerTrack[] {
    return Array.from(this.tracks.values());
  }
}
