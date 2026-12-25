/**
 * Soft Romantic Web Audio API Soundscape Engine
 * Zero external MP3 dependencies — instant load, seamless stereo convolution hall reverb,
 * warm low-passed felt piano, breathing string pad, music box lullaby, and interactive chimes.
 */

const SCALE_F_MAJ = [
  174.61, 196.00, 220.00, 261.63, 293.66, 329.63, 349.23,
  392.00, 440.00, 523.25, 587.33, 659.25, 698.46, 783.99, 880.00,
];

// Tender romantic progression: Fmaj7 -> Dm9 -> Bbmaj7 -> C6/9
const CHORDS = [
  { root: 87.31, pad: [174.61, 220.00, 261.63, 329.63], arp: [349.23, 440.00, 523.25, 659.25, 523.25, 440.00] },
  { root: 73.42, pad: [146.83, 220.00, 261.63, 329.63], arp: [293.66, 440.00, 523.25, 659.25, 587.33, 440.00] },
  { root: 116.54, pad: [116.54, 174.61, 220.00, 293.66], arp: [349.23, 440.00, 587.33, 698.46, 587.33, 440.00] },
  { root: 130.81, pad: [130.81, 196.00, 220.00, 293.66], arp: [329.63, 392.00, 523.25, 587.33, 523.25, 392.00] },
];

// Gentle melody phrases (indices into SCALE_F_MAJ, null = rest)
const MELODY_SEQ = [
  [8, null, 9, 10, null, 9],
  [8, null, 6, 8, null, 5],
  [7, null, 8, 9, null, 11],
  [9, null, 8, 7, null, null],
  [10, null, 9, 8, 6, null],
  [8, null, 9, 11, null, 10],
  [9, null, 8, 7, 5, null],
  [6, null, null, 8, null, null],
];

export const TRACKS = [
  { id: 'piano', label: 'Felt Piano' },
  { id: 'musicbox', label: 'Music Box' },
  { id: 'pad', label: 'Starlight' },
];

export class RomanticAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.dryGain = null;
    this.reverbGain = null;
    this.reverb = null;
    this.isPlaying = false;
    this.isMuted = false;
    this.volume = 0.55;
    this.track = 'piano';
    this.stepIdx = 0;
    this.chordIdx = 0;
    this.melPhraseIdx = 0;
    this.timerId = null;
    this.padNodes = [];
    this.initialized = false;
    this.chimeCursor = 0;
  }

  _ensureContext() {
    if (this.initialized) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Gentle mastering chain: warm low-shelf + soft limiter/compressor
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.02;
    comp.release.value = 0.25;

    const master = ctx.createGain();
    master.gain.value = 0.0001;

    const warmLP = ctx.createBiquadFilter();
    warmLP.type = 'lowpass';
    warmLP.frequency.value = 3200;
    warmLP.Q.value = 0.55;

    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.62;

    const reverb = this._createLushReverb(ctx, 4.4, 2.7);
    const reverbGain = ctx.createGain();
    reverbGain.gain.value = 0.58;

    dryGain.connect(warmLP);
    reverb.connect(reverbGain);
    reverbGain.connect(warmLP);
    warmLP.connect(comp);
    comp.connect(master);
    master.connect(ctx.destination);

    this.master = master;
    this.dryGain = dryGain;
    this.reverb = reverb;
    this.reverbGain = reverbGain;
    this.initialized = true;
    return true;
  }

  _createLushReverb(ctx, duration, decay) {
    const conv = ctx.createConvolver();
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buf = ctx.createBuffer(2, len, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay) * (1 - Math.exp(-i / (rate * 0.035)));
        const white = (Math.random() * 2 - 1);
        // Smooth velvet hall damping
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * env * 0.7;
      }
    }
    conv.buffer = buf;
    return conv;
  }

  _connectVoice(node) {
    node.connect(this.dryGain);
    node.connect(this.reverb);
  }

  _stopPads() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.padNodes.forEach(({ osc, gain }) => {
      try {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0.0001, now, 0.35);
        osc.stop(now + 2.2);
      } catch { /* already stopped */ }
    });
    this.padNodes = [];
  }

  _playPadChord(chord, durSec) {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const level = this.track === 'pad' ? 0.055 : 0.032;

    // Gentle soft cello root + warm detuned breathing voices
    const notes = [chord.root, ...chord.pad];
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc2.type = 'sine';
      osc.frequency.value = freq;
      osc2.frequency.value = freq * (idx === 0 ? 1.0 : 1.0032);

      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(idx === 0 ? 320 : 620, now);
      flt.frequency.linearRampToValueAtTime(idx === 0 ? 400 : 1020, now + durSec * 0.45);
      flt.frequency.linearRampToValueAtTime(idx === 0 ? 300 : 540, now + durSec);

      const vGain = idx === 0 ? level * 1.15 : level * 0.72;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vGain, now + 1.85);
      gain.gain.setValueAtTime(vGain * 0.92, now + durSec - 1.6);
      gain.gain.linearRampToValueAtTime(0.0001, now + durSec + 0.9);

      osc.connect(flt);
      osc2.connect(flt);
      flt.connect(gain);
      this._connectVoice(gain);

      osc.start(now);
      osc2.start(now);
      osc.stop(now + durSec + 1.1);
      osc2.stop(now + durSec + 1.1);

      this.padNodes.push({ osc, gain });
      this.padNodes.push({ osc: osc2, gain });
    });

    if (this.padNodes.length > 28) {
      this.padNodes.splice(0, 10);
    }
  }

  _playFeltPianoNote(freq, velocity = 0.14, duration = 2.6, timeOffset = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + timeOffset;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const osc3 = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    // Warm upright felt piano harmonic blend
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc3.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2.0, t);
    osc3.frequency.setValueAtTime(freq * 1.0018, t);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.16;
    const g3 = this.ctx.createGain();
    g3.gain.value = 0.25;

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(2600, freq * 5.2), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(280, freq * 1.35), t + duration * 0.72);
    lp.Q.value = 0.6;

    // Soft felt hammer onset (no harsh click)
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(velocity, t + 0.022);
    gain.gain.exponentialRampToValueAtTime(velocity * 0.42, t + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc1.connect(lp);
    osc2.connect(g2); g2.connect(lp);
    osc3.connect(g3); g3.connect(lp);
    lp.connect(gain);
    this._connectVoice(gain);

    osc1.start(t); osc2.start(t); osc3.start(t);
    osc1.stop(t + duration + 0.12);
    osc2.stop(t + duration + 0.12);
    osc3.stop(t + duration + 0.12);
  }

  _playMusicBoxNote(freq, velocity = 0.095, duration = 2.4, timeOffset = 0) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + timeOffset;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    overtone.type = 'sine';
    osc.frequency.setValueAtTime(freq * 2.0, t);
    overtone.frequency.setValueAtTime(freq * 6.0, t);

    oGain.gain.setValueAtTime(0.18, t);
    oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(velocity, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(gain);
    overtone.connect(oGain);
    oGain.connect(gain);
    this._connectVoice(gain);

    osc.start(t);
    overtone.start(t);
    osc.stop(t + duration + 0.1);
    overtone.stop(t + 0.4);
  }

  _tick() {
    if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running') return;

    const chord = CHORDS[this.chordIdx];
    const barBeat = this.stepIdx % 6;
    const beatDurSec = this.track === 'pad' ? 1.35 : 0.88;

    if (barBeat === 0) {
      this._playPadChord(chord, beatDurSec * 6.4);
    }

    const jitter = (Math.random() - 0.5) * 0.045; // tender human rubato

    if (this.track === 'piano') {
      // Soft rolling left-hand arpeggio
      const arpFreq = chord.arp[barBeat];
      if (arpFreq) {
        this._playFeltPianoNote(
          arpFreq * 0.5,
          barBeat === 0 ? 0.095 : 0.068,
          2.6,
          Math.max(0, jitter)
        );
      }
      // Singing upper melody line
      const phrase = MELODY_SEQ[this.melPhraseIdx % MELODY_SEQ.length];
      const mIdx = phrase[barBeat];
      if (mIdx !== null && mIdx !== undefined) {
        this._playFeltPianoNote(
          SCALE_F_MAJ[mIdx],
          0.11 + (barBeat === 0 ? 0.025 : 0),
          3.4,
          Math.max(0, jitter + 0.06)
        );
      }
    } else if (this.track === 'musicbox') {
      const arpFreq = chord.arp[barBeat];
      if (arpFreq) {
        this._playMusicBoxNote(arpFreq * 0.5, 0.068, 2.2, Math.max(0, jitter));
      }
      const phrase = MELODY_SEQ[this.melPhraseIdx % MELODY_SEQ.length];
      const mIdx = phrase[barBeat];
      if (mIdx !== null && mIdx !== undefined) {
        this._playMusicBoxNote(SCALE_F_MAJ[mIdx], 0.088, 2.9, Math.max(0, jitter + 0.04));
      }
    } else if (this.track === 'pad') {
      // Dreamy sparse harp drops over lush evolving pad
      if (barBeat === 0 || barBeat === 3 || barBeat === 5) {
        const idx = (this.chordIdx * 3 + barBeat) % SCALE_F_MAJ.length;
        this._playMusicBoxNote(SCALE_F_MAJ[Math.min(idx + 5, SCALE_F_MAJ.length - 1)] * 0.5, 0.055, 3.8, 0.05);
      }
    }

    this.stepIdx += 1;
    if (barBeat === 5) {
      this.chordIdx = (this.chordIdx + 1) % CHORDS.length;
      this.melPhraseIdx = (this.melPhraseIdx + 1) % MELODY_SEQ.length;
    }

    this.timerId = window.setTimeout(() => this._tick(), beatDurSec * 1000);
  }

  async start() {
    if (!this._ensureContext()) return false;
    if (this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch { return false; }
    }
    this.isPlaying = true;
    this.isMuted = false;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.volume * 0.9, now, 0.55);

    if (!this.timerId) {
      this._tick();
    }
    return true;
  }

  pause() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.ctx && this.master) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0.0001, now, 0.25);
    }
    this._stopPads();
  }

  toggle() {
    if (this.isPlaying) {
      this.pause();
      return false;
    }
    return this.start();
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.ctx && this.master && this.isPlaying && !this.isMuted) {
      this.master.gain.setTargetAtTime(this.volume * 0.9, this.ctx.currentTime, 0.12);
    }
  }

  setTrack(id) {
    if (!TRACKS.some((t) => t.id === id)) return;
    this.track = id;
    if (this.isPlaying) {
      this._stopPads();
      if (this.timerId) {
        clearTimeout(this.timerId);
        this.timerId = null;
      }
      this.stepIdx = 0;
      this._tick();
    }
  }

  // Delicate interactive chimes (triggered gently when audio is unlocked)
  playFlowerChime() {
    if (!this.ctx || this.ctx.state !== 'running' || !this.isPlaying) return;
    const notes = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0];
    const f = notes[this.chimeCursor % notes.length];
    this.chimeCursor += 1;
    this._playMusicBoxNote(f * 0.5, 0.10, 2.2, 0.0);
    this._playFeltPianoNote(f, 0.06, 2.4, 0.09);
  }

  playBloomArpeggio() {
    if (!this.ctx || this.ctx.state !== 'running' || !this.isPlaying) return;
    const harp = [174.61, 261.63, 329.63, 349.23, 440.0, 523.25, 659.25, 698.46];
    harp.forEach((f, i) => {
      this._playMusicBoxNote(f * 0.5, 0.065, 3.0, i * 0.16);
    });
  }

  playSwirlWhoosh() {
    if (!this.ctx || this.ctx.state !== 'running' || !this.isPlaying) return;
    const notes = [349.23, 440.0, 523.25, 587.33, 698.46, 783.99, 880.0, 1046.5];
    notes.forEach((f, i) => {
      this._playMusicBoxNote(f * 0.5, 0.048, 1.9, i * 0.09);
    });
  }

  playHeartbeatChord() {
    if (!this.ctx || this.ctx.state !== 'running' || !this.isPlaying) return;
    this._playFeltPianoNote(174.61, 0.11, 2.8, 0.0);
    this._playFeltPianoNote(261.63, 0.08, 2.8, 0.04);
    this._playFeltPianoNote(329.63, 0.07, 2.8, 0.08);
    this._playFeltPianoNote(440.00, 0.06, 2.8, 0.14);
  }

  dispose() {
    this.pause();
    if (this.ctx) {
      try { this.ctx.close(); } catch { /* noop */ }
      this.ctx = null;
    }
  }
}
