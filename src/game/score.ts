import type { Region } from '../data/townMap';

// An original music-box waltz. Six eighth-notes per bar. Notes are MIDI pitches,
// with a separate bass and three chord tones for the accompaniment.
const phrases = [
  [
    [48, 55, 64, 69],
    [76, 0, 74, 72, 0, 67],
  ],
  [
    [47, 55, 62, 67],
    [71, 0, 72, 74, 0, 0],
  ],
  [
    [45, 52, 60, 67],
    [72, 0, 0, 69, 71, 72],
  ],
  [
    [43, 50, 59, 64],
    [67, 0, 0, 0, 0, 0],
  ],
  [
    [41, 48, 57, 64],
    [69, 0, 72, 76, 0, 0],
  ],
  [
    [40, 48, 55, 62],
    [74, 0, 69, 67, 0, 0],
  ],
  [
    [38, 45, 53, 60],
    [65, 0, 67, 69, 0, 72],
  ],
  [
    [43, 50, 57, 62],
    [71, 0, 0, 0, 67, 0],
  ],
  [
    [48, 55, 64, 69],
    [76, 0, 74, 72, 0, 79],
  ],
  [
    [47, 55, 62, 67],
    [74, 0, 76, 71, 0, 0],
  ],
  [
    [45, 52, 60, 67],
    [72, 0, 71, 69, 0, 64],
  ],
  [
    [43, 52, 59, 64],
    [67, 0, 0, 0, 0, 0],
  ],
  [
    [41, 48, 57, 64],
    [65, 67, 69, 72, 0, 0],
  ],
  [
    [43, 50, 59, 65],
    [74, 0, 69, 71, 0, 67],
  ],
  [
    [48, 55, 62, 64],
    [72, 0, 0, 0, 0, 0],
  ],
  [
    [48, 55, 60, 64],
    [0, 0, 0, 0, 0, 0],
  ],
];
// Use the same tune at a different pace and pitch when walking into a new area.
const settings: Record<Region, [number, number]> = {
  rain: [84, 0],
  creek: [77, -2],
  forest: [64, -5],
  plaza: [92, 2],
  harbor: [75, -3],
  orchard: [96, 0],
  hill: [81, 3],
};

export class Score {
  private bus: GainNode;
  private timer?: number;
  private next = 0;
  private tick = 0;
  private region: Region = 'rain';
  constructor(private ctx: AudioContext) {
    this.bus = ctx.createGain();
    this.bus.gain.value = 0;
    this.bus.connect(ctx.destination);
    const echo = ctx.createDelay();
    const wet = ctx.createGain();
    echo.delayTime.value = 0.27;
    wet.gain.value = 0.19;
    this.bus.connect(echo).connect(wet).connect(ctx.destination);
  }
  play(region: Region, enabled: boolean) {
    if (region !== this.region) {
      this.region = region;
      this.tick = 0;
      this.next = this.ctx.currentTime + 0.28;
    }
    if (enabled === (this.timer !== undefined)) return;
    const t = this.ctx.currentTime;
    this.bus.gain.setTargetAtTime(enabled ? 0.11 : 0, t, enabled ? 0.35 : 0.065);
    if (enabled) {
      this.next = t + 0.08;
      this.schedule();
      this.timer = window.setInterval(() => this.schedule(), 120);
    } else {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }
  private note(pitch: number, time: number, level: number, duration: number, attack = 0.018) {
    const tone = this.ctx.createOscillator();
    const envelope = this.ctx.createGain();
    tone.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(level, time + attack);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    tone.connect(envelope).connect(this.bus);
    tone.start(time);
    tone.stop(time + duration + 0.01);
  }
  private schedule() {
    const t = this.ctx.currentTime;
    if (this.next < t) this.next = t + 0.03;
    const [tempo, key] = settings[this.region];
    const interval = 30 / tempo;
    while (this.next < t + 0.28) {
      const bar = Math.floor(this.tick / 6) % phrases.length,
        beat = this.tick % 6;
      const [chord, notes] = phrases[bar];
      const second = Math.floor(this.tick / (6 * phrases.length)) % 2;
      const when = this.next;
      if (!beat) this.note(chord[0] + key, when, 0.23, 2.7, 0.045);
      if (beat === 2 || beat === 4 || (beat === 5 && second)) {
        this.note(chord[beat === 2 ? 1 : beat === 4 ? 2 : 3] + key, when, 0.115, 1.8);
      }
      if (notes[beat]) {
        const pitch = notes[beat] + key - 12 * second;
        this.note(pitch, when, 0.25, 1.94);
        this.note(pitch + 12, when, 0.046, 0.73, 0.008);
        this.note(pitch + 19, when, 0.019, 0.34, 0.007);
      }
      this.next += interval;
      this.tick++;
    }
  }
}
