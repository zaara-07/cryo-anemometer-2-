/* ==========================================================================
   Cryo Anemometer — Procedural Web Audio Synthesizer
   Generates dynamic polar wind ambiance + crystalline meteorological foley.
   Zero external audio assets required.
   ========================================================================== */
(function (global) {
  "use strict";

  const Cryo = (global.Cryo = global.Cryo || {});

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.windGain = null;
      this.windFilter = null;
      this.windOscGain = null;
      this.tetherOsc = null;
      this.tetherGain = null;
      this.muted = false;
      this.volume = 0.85;
      this.initialized = false;
      this.unlocked = false;
    }

    init() {
      if (this.initialized) return;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.55;
        this.masterGain.connect(this.ctx.destination);

        // Continuous filtered noise buffer for wind bed
        const bufferSize = this.ctx.sampleRate * 2;
        const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          // Soft pink-ish noise
          data[i] = (lastOut + 0.04 * white) / 1.04;
          lastOut = data[i];
          data[i] *= 2.4;
        }

        const noiseSource = this.ctx.createBufferSource();
        noiseSource.buffer = noiseBuffer;
        noiseSource.loop = true;

        this.windFilter = this.ctx.createBiquadFilter();
        this.windFilter.type = "bandpass";
        this.windFilter.frequency.value = 320;
        this.windFilter.Q.value = 1.8;

        this.windGain = this.ctx.createGain();
        this.windGain.gain.value = 0.04;

        noiseSource.connect(this.windFilter);
        this.windFilter.connect(this.windGain);
        this.windGain.connect(this.masterGain);
        noiseSource.start();

        // Subtle howling harmonic tone on strong gusts
        const whistle = this.ctx.createOscillator();
        whistle.type = "sine";
        whistle.frequency.value = 260;
        this.windOscGain = this.ctx.createGain();
        this.windOscGain.gain.value = 0;
        this.windWhistle = whistle;
        whistle.connect(this.windOscGain);
        this.windOscGain.connect(this.masterGain);
        whistle.start();

        // Relay calibration tether hum
        this.tetherOsc = this.ctx.createOscillator();
        this.tetherOsc.type = "triangle";
        this.tetherOsc.frequency.value = 220;
        this.tetherGain = this.ctx.createGain();
        this.tetherGain.gain.value = 0;
        this.tetherOsc.connect(this.tetherGain);
        this.tetherGain.connect(this.masterGain);
        this.tetherOsc.start();

        this.initialized = true;
      } catch (_err) {
        this.initialized = false;
      }
    }

    unlock() {
      if (!this.initialized) this.init();
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      this.unlocked = true;
    }

    setVolume(val) {
      this.volume = Math.max(0, Math.min(1, val));
      if (this.masterGain && this.ctx && !this.muted) {
        this.masterGain.gain.setTargetAtTime(this.volume * 0.55, this.ctx.currentTime, 0.04);
      }
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume * 0.55, this.ctx.currentTime, 0.04);
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    updateWind(windSpeedNorm, sailActive, tetherProgress) {
      if (!this.initialized || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const clamped = Math.max(0, Math.min(1.6, windSpeedNorm));

      const targetFreq = 220 + clamped * 560 + (sailActive ? 190 : 0);
      const targetVol = 0.03 + clamped * 0.16 + (sailActive ? clamped * 0.07 : 0);
      this.windFilter.frequency.setTargetAtTime(targetFreq, now, 0.09);
      this.windGain.gain.setTargetAtTime(targetVol, now, 0.09);

      const whistleVol = clamped > 0.65 ? (clamped - 0.65) * 0.035 : 0;
      this.windWhistle.frequency.setTargetAtTime(340 + clamped * 240, now, 0.14);
      this.windOscGain.gain.setTargetAtTime(whistleVol, now, 0.12);

      if (tetherProgress > 0 && tetherProgress < 1) {
        this.tetherOsc.frequency.setTargetAtTime(260 + tetherProgress * 460, now, 0.05);
        this.tetherGain.gain.setTargetAtTime(0.065, now, 0.04);
      } else {
        this.tetherGain.gain.setTargetAtTime(0, now, 0.06);
      }
    }

    _playTone(freq, duration, type = "sine", volume = 0.16, slideTo = null, delay = 0) {
      if (!this.initialized || !this.ctx || this.muted || this.ctx.state !== "running") return;
      const start = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      if (slideTo !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), start + duration);
      }
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    }

    playJump() {
      this._playTone(230, 0.14, "triangle", 0.13, 440);
      this._playTone(460, 0.09, "sine", 0.06, 620, 0.02);
    }

    playLand(strength = 0.5) {
      const vol = Math.min(0.18, 0.05 + strength * 0.1);
      this._playTone(130, 0.08, "sine", vol, 58);
    }

    playSailToggle(active) {
      if (active) {
        this._playTone(300, 0.12, "sine", 0.07, 520);
      } else {
        this._playTone(420, 0.09, "sine", 0.05, 240);
      }
    }

    playPulse() {
      this._playTone(580, 0.28, "triangle", 0.16, 180);
      this._playTone(880, 0.36, "sine", 0.12, 1320, 0.02);
      this._playTone(1174, 0.26, "sine", 0.08, 1760, 0.05);
    }

    playCore() {
      const notes = [587.33, 880, 1174.66];
      notes.forEach((n, idx) => this._playTone(n, 0.35, "sine", 0.14, null, idx * 0.065));
    }

    playRelayComplete() {
      const notes = [392.0, 493.88, 587.33, 783.99];
      notes.forEach((n, idx) => this._playTone(n, 0.45, "triangle", 0.12, null, idx * 0.06));
    }

    playGateReady() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => this._playTone(n, 0.55, "sine", 0.13, null, idx * 0.08));
    }

    playSwitch() {
      this._playTone(340, 0.12, "square", 0.07, 510);
      this._playTone(680, 0.16, "triangle", 0.09, 680, 0.04);
    }

    playRotorTick(norm = 0.5) {
      const f = 360 + Math.max(0, Math.min(1, norm)) * 420;
      this._playTone(f, 0.055, "triangle", 0.055, f * 1.12);
    }

    playValveTurn(norm = 0.5) {
      const f = 190 + Math.max(0, Math.min(1, norm)) * 220;
      this._playTone(f, 0.07, "sine", 0.07, f * 0.92);
      this._playTone(f * 2, 0.05, "triangle", 0.035);
    }

    playAlignedChime() {
      this._playTone(659.25, 0.12, "sine", 0.09);
      this._playTone(987.77, 0.18, "triangle", 0.08, null, 0.04);
    }

    playAllTargetsReached() {
      const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      chord.forEach((n, idx) =>
        this._playTone(n, 0.52, "triangle", 0.11, null, idx * 0.055)
      );
    }

    playEmpWarning() {
      this._playTone(880, 0.12, "sawtooth", 0.045, 620);
      this._playTone(620, 0.12, "square", 0.03, 880, 0.12);
    }

    playEmpPulse() {
      this._playTone(420, 0.42, "sawtooth", 0.13, 62);
      this._playTone(1240, 0.24, "square", 0.06, 180, 0.02);
    }

    playEmpBlocked() {
      this._playTone(155, 0.08, "sawtooth", 0.08, 110);
      this._playTone(120, 0.09, "square", 0.06, 95, 0.07);
    }

    playFrostHazard() {
      this._playTone(320, 0.22, "sawtooth", 0.12, 85);
      this._playTone(980, 0.14, "triangle", 0.09, 260, 0.015);
    }

    playFrostWarn() {
      this._playTone(620, 0.08, "triangle", 0.04, 740);
    }

    playFailure() {
      const notes = [330, 261.63, 196, 130.81];
      notes.forEach((n, idx) =>
        this._playTone(n, 0.36, "sawtooth", 0.09, n * 0.88, idx * 0.09)
      );
    }

    playBarrierBounce() {
      this._playTone(260, 0.12, "triangle", 0.11, 140);
      this._playTone(540, 0.09, "sine", 0.08, 360, 0.015);
    }

    playValveAutoReverse() {
      this._playTone(460, 0.14, "sine", 0.08, 280);
      this._playTone(300, 0.16, "triangle", 0.07, 520, 0.08);
    }

    playPressureSurge() {
      this._playTone(150, 0.32, "sawtooth", 0.07, 92);
      this._playTone(720, 0.18, "sine", 0.04, 480, 0.04);
    }

    playEnvWarning(isHigh) {
      const f1 = isHigh ? 520 : 420;
      const f2 = isHigh ? 780 : 310;
      this._playTone(f1, 0.12, "sine", 0.06, f2);
      this._playTone(f2, 0.12, "triangle", 0.045, f1, 0.12);
    }

    playPressureShift(isHigh) {
      if (isHigh) {
        this._playTone(260, 0.28, "triangle", 0.08, 520);
      } else {
        this._playTone(440, 0.32, "triangle", 0.08, 195);
      }
    }

    playValveWarn() {
      this._playTone(740, 0.07, "square", 0.045, 580);
    }

    playReactorActivate() {
      // Deep ignition bass swell + shimmering aurora chord
      this._playTone(98, 0.95, "sawtooth", 0.14, 196);
      this._playTone(196, 0.85, "triangle", 0.12, 392, 0.05);
      const chord = [523.25, 659.25, 783.99, 987.77, 1318.5, 1567.98];
      chord.forEach((n, idx) =>
        this._playTone(n, 0.88, "triangle", 0.1, null, 0.08 + idx * 0.065)
      );
    }

    playCrack() {
      this._playTone(420, 0.07, "sawtooth", 0.06, 180);
      this._playTone(260, 0.09, "triangle", 0.07, 120, 0.03);
    }

    playHazard() {
      this._playTone(210, 0.28, "sawtooth", 0.14, 72);
      this._playTone(540, 0.18, "triangle", 0.09, 160, 0.02);
    }

    playWindShift() {
      this._playTone(196, 0.35, "sine", 0.09, 261.63);
    }

    playLevelComplete() {
      const chord = [392.0, 493.88, 587.33, 783.99, 987.77];
      chord.forEach((n, idx) => this._playTone(n, 0.72, "triangle", 0.13, null, idx * 0.075));
    }
  }

  Cryo.Audio = new AudioEngine();
})(window);
