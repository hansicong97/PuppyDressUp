import type { Region } from '../data/townMap';
import { Score } from './score';

// Create the local instruments only in response to a user gesture.
export class Sounds {
  private audio?: AudioContext;
  private output?: GainNode;
  private score?: Score;
  private quiet = false;
  constructor(
    public enabled: boolean,
    private music: boolean,
    private region: Region,
  ) {
    document.addEventListener('visibilitychange', () => this.updateScore());
  }
  private updateScore() {
    this.score?.play(this.region, this.music && !this.quiet && !document.hidden);
  }
  setRegion(region: Region) {
    this.region = region;
    this.updateScore();
  }
  setMusic(on: boolean) {
    this.music = on;
    this.unlock();
    this.updateScore();
  }
  listen(quiet: boolean) {
    this.quiet = quiet;
    this.updateScore();
  }
  unlock() {
    if ((!this.enabled && !this.music) || !window.AudioContext) return;
    try {
      if (!this.audio) {
        this.audio = new AudioContext();
        this.output = this.audio.createGain();
        this.output.gain.value = this.enabled ? 0.27 : 0;
        this.output.connect(this.audio.destination);
        this.score = new Score(this.audio);
        this.updateScore();
      }
      if (this.audio.state === 'suspended') void this.audio.resume().catch(() => {});
    } catch {
      /* Play remains available without an audio device. */
    }
  }
  set(on: boolean) {
    this.enabled = on;
    this.unlock();
    if (this.output) this.output.gain.value = on ? 0.27 : 0;
  }
  tone(freq: number, length = 0.19, after = 0, type: OscillatorType = 'sine', end = freq, gain = 0.34) {
    if (!this.enabled || !this.audio || !this.output || this.audio.state !== 'running') return;
    const a = this.audio;
    const t = a.currentTime + after;
    const osc = a.createOscillator(),
      volume = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + length);
    volume.gain.setValueAtTime(0.001, t);
    volume.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(volume);
    volume.connect(this.output);
    osc.start(t);
    osc.stop(t + length + 0.01);
  }
  ding(n = 0) {
    this.tone([523.25, 659.25, 784, 1046.5][n % 4], 0.46);
  }
  win() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.48, i * 0.095));
  }
  water() {
    this.tone(485, 0.14, 0, 'sine', 910);
    this.tone(665, 0.19, 0.075, 'sine', 1260);
  }
  step() {
    this.tone(152, 0.086, 0, 'triangle', 86, 0.085);
  }
  tap() {
    this.tone(556, 0.092, 0, 'sine', 746, 0.25);
  }
  no() {
    this.tone(283, 0.22, 0, 'sine', 192);
  }
  quack(index = 0) {
    const k = [1, 1.26, 1.5][index];
    this.tone(635 * k, 0.14, 0, 'triangle', 352 * k);
    this.tone(545 * k, 0.15, 0.14, 'triangle', 260 * k);
  }
  bark() {
    this.tone(247, 0.1, 0, 'triangle', 636);
    this.tone(518, 0.14, 0.08, 'triangle', 189);
  }
  shutter() {
    this.tone(160, 0.068, 0, 'triangle', 550);
    this.tone(415, 0.082, 0.075, 'triangle', 100);
  }
}
