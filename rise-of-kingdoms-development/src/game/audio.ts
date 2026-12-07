// Procedural WebAudio sound: music, sfx, ambience (no external assets, tiny download)
export interface Volumes { master: number; music: number; sfx: number; amb: number }
export type Sfx = "click" | "build" | "collect" | "correct" | "wrong" | "levelup" | "coin" | "open" | "error";

class AudioEngine {
  ctx: AudioContext | null = null;
  gains!: { master: GainNode; music: GainNode; sfx: GainNode; amb: GainNode };
  vols: Volumes = { master: 0.7, music: 0.45, sfx: 0.8, amb: 0.5 };
  musicOn = false;
  private musicTimer: ReturnType<typeof setTimeout> | null = null;
  private nextTime = 0;
  private step = 0;
  private ambStarted = false;
  private birdTimer: ReturnType<typeof setTimeout> | null = null;

  init() {
    if (this.ctx || typeof window === "undefined") return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const c = this.ctx;
    const master = c.createGain(), music = c.createGain(), sfx = c.createGain(), amb = c.createGain();
    music.connect(master); sfx.connect(master); amb.connect(master); master.connect(c.destination);
    this.gains = { master, music, sfx, amb };
    this.apply();
  }
  resume() { this.init(); if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume(); }
  setVolumes(v: Volumes) { this.vols = v; this.apply(); }
  private apply() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.gains.master.gain.setTargetAtTime(this.vols.master, t, 0.05);
    this.gains.music.gain.setTargetAtTime(this.vols.music * 0.5, t, 0.05);
    this.gains.sfx.gain.setTargetAtTime(this.vols.sfx, t, 0.05);
    this.gains.amb.gain.setTargetAtTime(this.vols.amb * 0.6, t, 0.05);
  }
  private tone(freq: number, start: number, dur: number, type: OscillatorType, vol: number, dest: AudioNode, endFreq?: number) {
    const c = this.ctx!;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, start);
    if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(dest);
    o.start(start); o.stop(start + dur + 0.05);
  }
  private noise(start: number, dur: number, vol: number, freq: number, dest: AudioNode) {
    const c = this.ctx!;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = freq;
    const g = c.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(start);
  }
  play(name: Sfx) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime, d = this.gains.sfx;
    switch (name) {
      case "click": this.tone(660, t, 0.07, "sine", 0.25, d, 520); break;
      case "open": this.tone(440, t, 0.09, "triangle", 0.2, d, 660); this.tone(660, t + 0.06, 0.1, "triangle", 0.15, d, 880); break;
      case "build":
        for (let i = 0; i < 3; i++) { this.noise(t + i * 0.14, 0.1, 0.6, 900, d); this.tone(140, t + i * 0.14, 0.09, "square", 0.12, d, 80); }
        this.tone(523, t + 0.5, 0.2, "triangle", 0.18, d); this.tone(784, t + 0.6, 0.25, "triangle", 0.18, d);
        break;
      case "collect": case "coin": this.tone(988, t, 0.1, "sine", 0.22, d); this.tone(1480, t + 0.07, 0.18, "sine", 0.2, d); break;
      case "correct": [523, 659, 784, 1047].forEach((f, i) => this.tone(f, t + i * 0.09, 0.28, "triangle", 0.25, d)); break;
      case "wrong": this.tone(294, t, 0.25, "sine", 0.22, d, 247); this.tone(247, t + 0.2, 0.3, "sine", 0.18, d, 220); break;
      case "error": this.tone(200, t, 0.12, "sine", 0.18, d, 160); break;
      case "levelup": [392, 523, 659, 784, 1047].forEach((f, i) => { this.tone(f, t + i * 0.12, 0.4, "triangle", 0.25, d); this.tone(f / 2, t + i * 0.12, 0.4, "sine", 0.12, d); }); break;
    }
  }
  // ---- music: calm medieval (D dorian lute + pad) ----
  startMusic() {
    this.init();
    if (!this.ctx || this.musicOn) return;
    this.musicOn = true;
    this.nextTime = this.ctx.currentTime + 0.2;
    const loop = () => {
      if (!this.musicOn || !this.ctx) return;
      while (this.nextTime < this.ctx.currentTime + 1.2) this.scheduleStep();
      this.musicTimer = setTimeout(loop, 400);
    };
    loop();
  }
  stopMusic() { this.musicOn = false; if (this.musicTimer) clearTimeout(this.musicTimer); }
  private scheduleStep() {
    const c = this.ctx!, d = this.gains.music;
    const scale = [293.66, 329.63, 349.23, 392, 440, 493.88, 523.25, 587.33, 659.25];
    const chords = [[0, 2, 4], [6 - 7, -1, 1], [3 - 7, 0, 2], [4 - 7, -3, 0]]; // approximate roots in scale degrees
    const beat = 60 / 76;
    const bar = Math.floor(this.step / 8) % 4;
    const inBar = this.step % 8;
    const t = this.nextTime;
    const deg = (n: number) => scale[Math.max(0, Math.min(scale.length - 1, n + 2))] / (n < -2 ? 2 : 1);
    const ch = chords[bar];
    if (inBar === 0) {
      ch.forEach((n) => { this.tone(deg(n) / 2, t, beat * 4, "sine", 0.1, d); });
    }
    // arpeggio
    const arp = [0, 1, 2, 1, 2, 1, 0, 1];
    this.tone(deg(ch[arp[inBar]]), t, beat * 0.9, "triangle", 0.16, d);
    // melody
    if (inBar % 2 === 0 && Math.random() < 0.65) {
      const n = ch[Math.floor(Math.random() * 3)] + (Math.random() < 0.5 ? 2 : 0) + 2;
      this.tone(deg(n) * 1, t, beat * 1.4, "sine", 0.13, d);
    }
    this.nextTime += beat / 2;
    this.step++;
    void c;
  }
  // ---- ambience ----
  startAmbient() {
    this.init();
    if (!this.ctx || this.ambStarted) return;
    this.ambStarted = true;
    const c = this.ctx;
    const len = c.sampleRate * 3;
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.5; }
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 500; f.Q.value = 0.6;
    const g = c.createGain(); g.gain.value = 0.35;
    const lfo = c.createOscillator(), lg = c.createGain();
    lfo.frequency.value = 0.12; lg.gain.value = 0.15;
    lfo.connect(lg); lg.connect(g.gain); lfo.start();
    src.connect(f); f.connect(g); g.connect(this.gains.amb); src.start();
    const bird = () => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      const base = 2200 + Math.random() * 1800;
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) this.tone(base, t + i * 0.13, 0.1, "sine", 0.1, this.gains.amb, base * (1.2 + Math.random() * 0.3));
      this.birdTimer = setTimeout(bird, 3000 + Math.random() * 7000);
    };
    this.birdTimer = setTimeout(bird, 2500);
  }
}
export const audio = new AudioEngine();
