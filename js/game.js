/* ==========================================================================
   Cryo Anemometer — Core Game Loop, State Machine & Progression Logic
   ========================================================================== */
(function (global) {
  "use strict";

  const Cryo = (global.Cryo = global.Cryo || {});

  function createEmptySave() {
    return {
      muted: false,
      volume: 0.85,
      particles: "standard",
      shake: true,
      showHints: true,
      unlockedMaxId: 1,
      levels: {}
    };
  }

  function loadSave() {
    try {
      const raw = global.localStorage.getItem(Cryo.Config.STORAGE_KEY);
      if (!raw) return createEmptySave();
      const parsed = JSON.parse(raw);
      const validIds = new Set(Cryo.Levels.all.map((l) => String(l.id)));
      const cleanLevels = {};
      if (parsed.levels && typeof parsed.levels === "object") {
        Object.keys(parsed.levels).forEach((k) => {
          if (validIds.has(k)) {
            cleanLevels[k] = parsed.levels[k];
          }
        });
      }
      const maxMainId = Cryo.Levels.all.reduce(
        (m, l) => (!l.isTutorial && l.id > m ? l.id : m),
        1
      );
      return Object.assign(createEmptySave(), parsed, {
        unlockedMaxId: Math.max(1, Math.min(maxMainId, parsed.unlockedMaxId || 1)),
        levels: cleanLevels
      });
    } catch (_err) {
      return createEmptySave();
    }
  }

  function persistSave(save) {
    try {
      global.localStorage.setItem(Cryo.Config.STORAGE_KEY, JSON.stringify(save));
    } catch (_err) {
      // Ignore storage quota errors in restricted sandboxes
    }
  }

  class GameController {
    constructor() {
      this.canvas = null;
      this.renderer = null;
      this.state = Cryo.Config.STATE.TITLE;
      this._returnState = Cryo.Config.STATE.TITLE;
      this.save = loadSave();

      this.currentLevelIndex = 0;
      this.levelState = null;
      this.player = null;
      this.camera = { x: 0, y: 0 };

      this.elapsedTime = 0;
      this.worldTime = 0;
      this.hitStopTimer = 0;
      this.shakeMag = 0;
      this.respawnLockTimer = 0;
      this._dragTarget = null;
      this.coachVisible = true;
      this.hasRotatedRotor = false;
      this.hasAlignedRotor = false;
      this._tutorialFinishTimer = 0;
      this.activeInteraction = {
        label: "",
        angleText: "",
        status: "",
        color: "#67e8f9",
        timer: 0
      };
      this.sessionStats = {
        totalTime: 0,
        totalCores: 0,
        peakRpm: 0,
        totalScore: 0
      };

      this._rafId = null;
      this._lastTimestamp = 0;
      this._accumulator = 0;
    }

    init() {
      this.canvas = document.getElementById("game-canvas");
      this.renderer = new Cryo.Renderer(this.canvas);
      this.renderer.resize();

      global.addEventListener("resize", () => this.renderer.resize());

      Cryo.Controls.attach(this.canvas);
      Cryo.Audio.setVolume(this.save.volume !== undefined ? this.save.volume : 0.85);
      Cryo.Audio.setMuted(this.save.muted);
      Cryo.Particles.setDensity(this.save.particles || "standard");

      Cryo.UI.init({
        onPlay: () => this.startExpedition(),
        onOpenLevels: () => this.openLevelSelect(),
        onOpenInstructions: () => this.openInstructions(),
        onOpenSettings: () => this.openSettings(),
        onBackFromModal: () => this.backFromModal(),
        onSelectLevel: (idx) => this.loadLevel(idx, true),
        onBackToTitle: () => this.goToTitle(),
        onResetProgress: () => this.resetProgress(),
        onToggleMute: () => this.toggleMute(),
        onToggleCoach: () => this.toggleCoach(),
        onSetVolume: (v) => this.setVolume(v),
        onSetParticles: (d) => this.setParticles(d),
        onToggleShake: () => this.toggleShake(),
        onToggleHints: () => this.toggleHints(),
        onRestartLevel: () => this.restartLevel(),
        onTogglePause: () => this.togglePause(),
        onResume: () => this.resume(),
        onNextLevel: () => this.nextLevel(),
        onReplayExpedition: () => this.startExpedition(0)
      });
      Cryo.UI.syncSettingsUI(this.save);
      Cryo.UI.updateMenuMeta(this.save);

      // Prepare live animated frozen vault title scene
      this.loadLevel(0, false);
      this.state = Cryo.Config.STATE.TITLE;
      Cryo.UI.showScreen(this.state);

      this._lastTimestamp = performance.now();
      this._loop(this._lastTimestamp);
    }

    _createPlayer(spawn) {
      const P = Cryo.Config.PLAYER;
      return {
        x: spawn.x,
        y: spawn.y,
        w: P.WIDTH,
        h: P.HEIGHT,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: false,
        onIce: false,
        standingMover: null,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        sailOpen: false,
        anchorActive: false,
        pulseCooldown: 0,
        pulseFlash: 0,
        invulnTimer: 0,
        squashX: 1,
        squashY: 1,
        walkPhase: 0,
        rotorAngle: 0,
        rpm: 0,
        peakRpm: 0,
        windMs: 0,
        localWind: { wx: 45, wy: 0, speed: 45, angle: 0 }
      };
    }

    startExpedition(fromIndex) {
      Cryo.Audio.unlock();
      let startIdx = fromIndex !== undefined ? fromIndex : 0;
      if (fromIndex === undefined) {
        // Resume at first uncompleted sector if player already started
        const firstOpen = Cryo.Levels.all.findIndex(
          (l) => !this.save.levels[l.id] || !this.save.levels[l.id].completed
        );
        startIdx = firstOpen >= 0 ? firstOpen : 0;
      }
      this.loadLevel(startIdx, true);
    }

    loadLevel(index, enterPlay) {
      const targetIdx = Math.max(0, Math.min(Cryo.Levels.count - 1, index));
      const targetLvl = Cryo.Levels.get(targetIdx);
      if (enterPlay && !Cryo.UI.isLevelUnlocked(targetLvl, this.save)) {
        Cryo.UI.showToast(
          `COMPLETE SECTOR ${String(targetLvl.id - 1).padStart(2, "0")} TO UNLOCK ${targetLvl.code}`,
          2200
        );
        return;
      }
      this.currentLevelIndex = targetIdx;
      this.levelState = Cryo.Levels.createRuntimeState(this.currentLevelIndex);
      this.player = this._createPlayer(this.levelState.level.spawn);
      this.elapsedTime = 0;
      this.penaltyPoints = 0;
      this.hull = 3;
      this.maxHull = 3;
      this.empLockCount = 0;
      this.hazardHitCount = 0;
      this.hitStopTimer = 0;
      this.shakeMag = 0;
      this.respawnLockTimer = 0;
      this._dragTarget = null;
      this._tutorialFinishTimer = 0;
      this.hasRotatedRotor = false;
      this.hasAlignedRotor = false;
      this.coachVisible = !!this.levelState.level.isTutorial;
      this.activeInteraction.timer = 0;

      Cryo.Particles.resetForLevel(this.levelState, this.player);
      Cryo.Controls.clearAll();
      this._snapCamera();

      Cryo.UI.setupLevelHud(this.levelState);

      if (enterPlay) {
        this.state = Cryo.Config.STATE.PLAYING;
        Cryo.Audio.setMusicMood(this.levelState.reactor ? "reactor" : "play");
        Cryo.UI.showScreen(this.state);
        if (this.levelState.level.isTutorial) {
          Cryo.UI.showToast(
            "TUTORIAL BAY — FRACTURES & EMP INACTIVE",
            2800
          );
        } else {
          Cryo.UI.showToast(
            `${this.levelState.level.code} · ${this.levelState.level.name}`,
            2400
          );
        }
      }
    }

    restartLevel() {
      Cryo.Audio.unlock();
      this.loadLevel(this.currentLevelIndex, true);
    }

    openLevelSelect() {
      const S = Cryo.Config.STATE;
      this._returnState = this.state === S.PAUSED ? S.PAUSED : S.TITLE;
      Cryo.UI.renderLevelSelect(this.save);
      this.state = S.LEVEL_SELECT;
      Cryo.UI.showScreen(this.state);
    }

    openInstructions() {
      const S = Cryo.Config.STATE;
      this._returnState = this.state === S.PAUSED ? S.PAUSED : S.TITLE;
      this.state = S.INSTRUCTIONS;
      Cryo.UI.showScreen(this.state);
    }

    openSettings() {
      const S = Cryo.Config.STATE;
      this._returnState = this.state === S.PAUSED ? S.PAUSED : S.TITLE;
      Cryo.UI.syncSettingsUI(this.save);
      this.state = S.SETTINGS;
      Cryo.UI.showScreen(this.state);
    }

    backFromModal() {
      const target =
        this._returnState === Cryo.Config.STATE.PAUSED
          ? Cryo.Config.STATE.PAUSED
          : Cryo.Config.STATE.TITLE;
      this.state = target;
      if (target === Cryo.Config.STATE.TITLE) {
        Cryo.UI.updateMenuMeta(this.save);
      }
      Cryo.UI.showScreen(this.state);
    }

    goToTitle() {
      Cryo.UI.updateMenuMeta(this.save);
      this.state = Cryo.Config.STATE.TITLE;
      Cryo.Audio.setMusicMood("menu");
      Cryo.Audio.updateRotorWhir(0, false);
      Cryo.UI.showScreen(this.state);
    }

    togglePause() {
      const S = Cryo.Config.STATE;
      if (this.state === S.PLAYING) {
        this.state = S.PAUSED;
        Cryo.Audio.setMusicMood("paused");
        Cryo.Audio.updateRotorWhir(0, false);
        Cryo.UI.showScreen(this.state);
        Cryo.Audio.updateWind(0.12, false, 0);
      } else if (this.state === S.PAUSED) {
        this.resume();
      }
    }

    resume() {
      if (this.state === Cryo.Config.STATE.PAUSED) {
        this.state = Cryo.Config.STATE.PLAYING;
        Cryo.Audio.setMusicMood(this.levelState.reactor ? "reactor" : "play");
        Cryo.UI.showScreen(this.state);
        Cryo.Controls.clearAll();
      }
    }

    toggleMute() {
      Cryo.Audio.unlock();
      const muted = Cryo.Audio.toggleMute();
      this.save.muted = muted;
      persistSave(this.save);
      Cryo.UI.syncSettingsUI(this.save);
    }

    setVolume(val) {
      Cryo.Audio.unlock();
      const clamped = Math.max(0, Math.min(1, val));
      this.save.volume = clamped;
      Cryo.Audio.setVolume(clamped);
      if (clamped > 0 && this.save.muted) {
        this.save.muted = false;
        Cryo.Audio.setMuted(false);
      }
      persistSave(this.save);
      Cryo.UI.syncSettingsUI(this.save);
    }

    setParticles(density) {
      this.save.particles = density;
      Cryo.Particles.setDensity(density);
      persistSave(this.save);
      Cryo.UI.syncSettingsUI(this.save);
    }

    toggleShake() {
      this.save.shake = this.save.shake === false;
      persistSave(this.save);
      Cryo.UI.syncSettingsUI(this.save);
    }

    toggleHints() {
      this.save.showHints = this.save.showHints === false;
      persistSave(this.save);
      Cryo.UI.syncSettingsUI(this.save);
    }

    toggleCoach() {
      this.coachVisible = !this.coachVisible;
    }

    resetProgress() {
      // Preserve audio/visual preferences while re-locking sequential sectors
      this.save.levels = {};
      this.save.unlockedMaxId = 1;
      persistSave(this.save);
      Cryo.UI.renderLevelSelect(this.save);
      Cryo.UI.updateMenuMeta(this.save);
      Cryo.UI.showToast("Progress reset — SECTOR 01 & Tutorial ready", 2000);
    }

    nextLevel() {
      // If advancing directly from the All-Balanced banner, save completion & unlock next bay first!
      if (
        this.state === Cryo.Config.STATE.PLAYING &&
        this.levelState &&
        this.levelState.allTargetsAnnounced
      ) {
        const lvl = this.levelState.level;
        const coresCollected = this.levelState.cores.filter((c) => c.collected).length;
        const timeBonus = Math.max(0, Math.round((lvl.parTime * 1.9 - this.elapsedTime) * 18));
        const score = Math.max(
          0,
          1000 + coresCollected * 450 + timeBonus + Math.min(500, this.player.peakRpm) - (this.penaltyPoints || 0)
        );
        const prev = this.save.levels[lvl.id];
        this.save.levels[lvl.id] = {
          completed: true,
          bestTime: prev && prev.bestTime ? Math.min(prev.bestTime, this.elapsedTime) : this.elapsedTime,
          bestCores: Math.max(prev ? prev.bestCores || 0 : 0, coresCollected),
          bestRpm: Math.max(prev ? prev.bestRpm || 0 : 0, this.player.peakRpm),
          bestScore: Math.max(prev ? prev.bestScore || 0 : 0, score)
        };
        const nextLvl = Cryo.Levels.all.find((l) => l.id === lvl.id + 1);
        if (nextLvl) {
          this.save.unlockedMaxId = Math.max(this.save.unlockedMaxId || 1, nextLvl.id);
        }
        persistSave(this.save);
      }

      if (this.currentLevelIndex >= Cryo.Levels.count - 1) {
        this._showGrandVictory();
      } else {
        this.loadLevel(this.currentLevelIndex + 1, true);
      }
    }

    _showGrandVictory() {
      let totalTime = 0;
      let totalCores = 0;
      let maxCores = 0;
      let peakRpm = 0;
      let totalScore = 0;

      Cryo.Levels.all.forEach((lvl) => {
        if (lvl.isTutorial) return;
        maxCores += lvl.cores.length;
        const rec = this.save.levels[lvl.id];
        if (rec) {
          totalTime += rec.bestTime || 0;
          totalCores += rec.bestCores || 0;
          peakRpm = Math.max(peakRpm, rec.bestRpm || 0);
          totalScore += rec.bestScore || 0;
        }
      });

      Cryo.UI.showVictory({ totalTime, totalCores, maxCores, peakRpm, totalScore });
      this.state = Cryo.Config.STATE.VICTORY;
      Cryo.Audio.setMusicMood("victory");
      Cryo.Particles.spawnVictoryShower(
        this.camera.x + this.renderer.width * 0.5,
        this.camera.y + this.renderer.height * 0.45
      );
      Cryo.UI.showScreen(this.state);
    }

    _snapCamera() {
      const vw = this.renderer.width;
      const vh = this.renderer.height;
      const lvl = this.levelState.level;
      const targetX = this.player.x + this.player.w * 0.5 - vw * 0.45;
      const targetY = this.player.y + this.player.h * 0.5 - vh * 0.56;
      this.camera.x = Cryo.Physics.clamp(targetX, 0, Math.max(0, lvl.width - vw));
      this.camera.y = Cryo.Physics.clamp(targetY, -40, Math.max(0, lvl.height - vh));
    }

    _updateCamera(dt) {
      const vw = this.renderer.width;
      const vh = this.renderer.height;
      const lvl = this.levelState.level;
      const C = Cryo.Config.CAMERA;

      const S = Cryo.Config.STATE;
      const onMenuPan =
        this.state === S.TITLE ||
        ((this.state === S.LEVEL_SELECT ||
          this.state === S.INSTRUCTIONS ||
          this.state === S.SETTINGS) &&
          this._returnState !== S.PAUSED);

      if (onMenuPan) {
        // Gentle scenic pan across the cryogenic vault behind menus
        const panSpan = Math.max(0, lvl.width - vw);
        const tx = panSpan * (0.14 + (Math.sin(this.worldTime * 0.14) + 1) * 0.25);
        const ty = Cryo.Physics.clamp(lvl.height - vh - 40, 0, Math.max(0, lvl.height - vh));
        this.camera.x += (tx - this.camera.x) * Math.min(1, dt * 1.4);
        this.camera.y += (ty - this.camera.y) * Math.min(1, dt * 1.4);
        return;
      }

      const lookX = this.player.facing * C.LOOKAHEAD_X + this.player.vx * 0.18;
      const lookY = this.player.vy * 0.08 - C.LOOKAHEAD_Y;
      const tx = this.player.x + this.player.w * 0.5 + lookX - vw * 0.5;
      const ty = this.player.y + this.player.h * 0.5 + lookY - vh * 0.54;

      const clampedX = Cryo.Physics.clamp(tx, 0, Math.max(0, lvl.width - vw));
      const clampedY = Cryo.Physics.clamp(ty, -60, Math.max(0, lvl.height - vh));

      const k = 1 - Math.exp(-C.SMOOTH * dt);
      this.camera.x += (clampedX - this.camera.x) * k;
      this.camera.y += (clampedY - this.camera.y) * k;
    }

    _triggerCryoPulse(player) {
      const cx = player.x + player.w * 0.5;
      const cy = player.y + player.h * 0.5;
      const R = Cryo.Config.PLAYER.PULSE_RADIUS;

      Cryo.Audio.playPulse();
      Cryo.Particles.spawnRing(cx, cy, R, "#67e8f9", 0.44, 4);
      Cryo.Particles.spawnRing(cx, cy, R * 0.65, "#ccfbf1", 0.3, 2.5);
      Cryo.Particles.spawnBurst(cx, cy, 22, {
        color: "#a5f3fc",
        minSpeed: 90,
        maxSpeed: 290,
        gravity: 60,
        life: 0.48
      });
      this.shakeMag = Math.max(this.shakeMag, 5.5);

      // Freeze nearby mist platforms into solid ice!
      for (let i = 0; i < this.levelState.mists.length; i++) {
        const m = this.levelState.mists[i];
        const mx = m.x + m.w * 0.5;
        const my = m.y + m.h * 0.5;
        const dist = Math.hypot(mx - cx, my - cy);
        if (dist <= R + m.w * 0.45) {
          m.freezeTimer = Cryo.Config.PLAYER.MIST_FREEZE_DURATION;
          Cryo.Particles.spawnBurst(mx, my, 12, {
            color: "#e0f7ff",
            minSpeed: 40,
            maxSpeed: 130,
            gravity: 40
          });
        }
      }

      // Flip nearby wind vane switches!
      for (let i = 0; i < this.levelState.switches.length; i++) {
        const sw = this.levelState.switches[i];
        if (Math.hypot(sw.x - cx, sw.y - 46 - cy) <= R) {
          this._toggleSwitch(sw);
        }
      }

      // Supercharge nearby relays!
      for (let i = 0; i < this.levelState.relays.length; i++) {
        const r = this.levelState.relays[i];
        if (r.completed) continue;
        if (Math.hypot(r.x - cx, r.y - 74 - cy) <= R) {
          r.progress = Math.min(1, r.progress + Cryo.Config.PLAYER.PULSE_RELAY_BOOST);
          if (r.progress >= 1) {
            this._completeRelay(r);
          }
        }
      }
    }

    _normalizeDeg(deg) {
      return ((deg % 360) + 360) % 360;
    }

    _shortestAngleDiffRad(a, b) {
      let diff = b - a;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return diff;
    }

    _shortestAngleDiffDeg(a, b) {
      let diff = ((b - a + 540) % 360) - 180;
      return diff;
    }

    _recordInteraction(label, angleText, status, color) {
      this.activeInteraction.label = label;
      this.activeInteraction.angleText = angleText;
      this.activeInteraction.status = status;
      this.activeInteraction.color = color || "#67e8f9";
      this.activeInteraction.timer = 1.65;
    }

    _getSwitchByRef(ref) {
      if (!ref || !this.levelState) return null;
      if (ref.type === "valve") {
        return this.levelState.switches.find((s) => s.id === ref.id) || null;
      }
      if (ref.type === "rotor") {
        return this.levelState.relays.find((r) => r.id === ref.id) || null;
      }
      return null;
    }

    _recordLastUsedSwitch(type, obj) {
      this.levelState.lastUsedSwitch = {
        type,
        id: obj.id,
        label: type === "rotor" ? `ROTOR ${obj.label}` : obj.label
      };
    }

    _notifyEmpBlocked(type, obj) {
      if ((obj.empShake || 0) > 0.12) return;
      const label = type === "rotor" ? `ROTOR ${obj.label}` : obj.label;
      obj.empShake = 0.4;
      obj.feedbackTimer = 1.0;
      obj.feedbackText = `LOCKED ${obj.empLockTimer.toFixed(1)}s`;
      Cryo.Audio.playEmpBlocked();
      const hx = obj.x;
      const hy = type === "rotor" ? obj.y - 74 : obj.y - 52;
      Cryo.Particles.spawnBurst(hx, hy, 5, {
        color: "#e879f9",
        minSpeed: 35,
        maxSpeed: 105,
        size: 2.5,
        life: 0.28,
        gravity: 60
      });
      this._recordInteraction(
        label,
        `${obj.empLockTimer.toFixed(1)}s`,
        "EMP LOCKED",
        "#e879f9"
      );
    }

    _updateEmpSystem(dt) {
      const emp = this.levelState.emp;
      if (!emp) return;

      // Decay per-switch lock timers & jitters
      for (let i = 0; i < this.levelState.switches.length; i++) {
        const sw = this.levelState.switches[i];
        sw.empShake = Math.max(0, (sw.empShake || 0) - dt);
        if (sw.empLockTimer > 0) {
          sw.empLockTimer = Math.max(0, sw.empLockTimer - dt);
          if (sw.empLockTimer === 0) {
            Cryo.Particles.spawnRing(sw.x, sw.y - 52, 48, "#5eead4", 0.34, 2.4);
          }
        }
        // Periodic auto-reversing frost valve logic with 3.0s pre-reversal warnings!
        if (sw.autoReverseInterval && !this.levelState.allTargetsAnnounced) {
          sw.autoReverseTimer = (sw.autoReverseTimer || sw.autoReverseInterval) - dt;
          if (sw.autoReverseTimer <= 2.6 && sw.autoReverseTimer > 1.1 && sw.warnStage < 1) {
            sw.warnStage = 1;
            Cryo.Audio.playValveWarn();
            Cryo.Particles.spawnBurst(sw.x, sw.y - 52, 5, {
              color: "#fde68a",
              minSpeed: 28,
              maxSpeed: 80,
              size: 2.2,
              life: 0.28,
              gravity: 30
            });
          } else if (sw.autoReverseTimer <= 1.1 && sw.autoReverseTimer > 0 && sw.warnStage < 2) {
            sw.warnStage = 2;
            Cryo.Audio.playValveWarn();
          }
          if (sw.autoReverseTimer <= 0) {
            sw.autoReverseTimer = sw.autoReverseInterval;
            sw.warnStage = 0;
            this.levelState.switchStates[sw.id] = !this.levelState.switchStates[sw.id];
            const reversed = this.levelState.switchStates[sw.id];
            sw.targetAngleDeg = reversed ? 60 : -60;
            sw.feedbackTimer = 1.4;
            sw.feedbackText = reversed ? "AUTO-REV +" : "AUTO-REV -";
            Cryo.Audio.playValveAutoReverse();
            Cryo.Particles.spawnRing(sw.x, sw.y - 52, 62, "#f0abfc", 0.38, 3);
            Cryo.UI.showToast(`${sw.label} AUTO-REVERSED AIRFLOW`, 1800);
          }
        }
      }
      for (let i = 0; i < this.levelState.relays.length; i++) {
        const r = this.levelState.relays[i];
        r.empShake = Math.max(0, (r.empShake || 0) - dt);
        if (r.empLockTimer > 0) {
          r.empLockTimer = Math.max(0, r.empLockTimer - dt);
          if (r.empLockTimer === 0) {
            Cryo.Particles.spawnRing(r.x, r.y - 74, 52, "#5eead4", 0.34, 2.4);
          }
        }
      }

      emp.flash = Math.max(0, emp.flash - dt * 2.2);
      if (!emp.enabled || this.levelState.allTargetsAnnounced) {
        emp.phase = "idle";
        emp.activeTarget = null;
        return;
      }

      // Track whether any switch is currently locked
      let activeLockObj = null;
      if (emp.activeTarget) {
        const t = this._getSwitchByRef(emp.activeTarget);
        if (t && t.empLockTimer > 0) {
          activeLockObj = t;
        } else {
          emp.activeTarget = null;
        }
      }

      emp.countdown -= dt;

      if (emp.countdown > emp.warningTime) {
        emp.phase = activeLockObj ? "locked" : "idle";
        emp.warnTick = 0;
      } else if (emp.countdown > 0) {
        emp.phase = "warning";
        emp.warnTick -= dt;
        if (emp.warnTick <= 0) {
          emp.warnTick = emp.countdown < 1.2 ? 0.36 : 0.72;
          Cryo.Audio.playEmpWarning(emp.countdown < 1.2);
        }
      } else {
        // Trigger EMP strike!
        emp.countdown = emp.interval;
        emp.flash = 1.0;
        emp.phase = "locked";
        this.shakeMag = Math.max(this.shakeMag, 6.5);
        Cryo.Audio.playEmpPulse();

        const ref = this.levelState.lastUsedSwitch;
        const target = this._getSwitchByRef(ref);
        if (target && !(ref.type === "rotor" && target.completed)) {
          target.empLockTimer = emp.lockDuration;
          target.empLockMax = emp.lockDuration;
          target.empShake = 0.55;
          target.dragging = false;
          if (this._dragTarget && this._dragTarget.type === (ref.type === "rotor" ? "relay" : "valve")) {
            this._dragTarget = null;
          }
          emp.activeTarget = ref;
          this.empLockCount = (this.empLockCount || 0) + 1;

          const hx = target.x;
          const hy = ref.type === "rotor" ? target.y - 74 : target.y - 52;
          Cryo.Particles.spawnRing(hx, hy, 165, "#e879f9", 0.55, 5);
          Cryo.Particles.spawnRing(hx, hy, 96, "#c084fc", 0.38, 3);
          Cryo.Particles.spawnBurst(hx, hy, 20, {
            color: "#f0abfc",
            minSpeed: 80,
            maxSpeed: 240,
            gravity: 50,
            life: 0.45
          });
          Cryo.UI.showToast(
            `EMP LOCKED ${ref.label} (${emp.lockDuration.toFixed(1)}s) — USE OTHER SWITCHES`,
            2600
          );
        } else {
          emp.activeTarget = null;
          Cryo.UI.showToast("EMP SURGE — NO ACTIVE SWITCH LOCKED", 1800);
        }
      }
    }

    _applyRotorRotation(r, deltaRad, sourceLabel) {
      if (r.empLockTimer > 0) {
        this._notifyEmpBlocked("rotor", r);
        return;
      }
      this._recordLastUsedSwitch("rotor", r);
      const prevAligned = r.aligned;
      this.hasRotatedRotor = true;
      r.rotorAngle += deltaRad;
      r.angleDeg = this._normalizeDeg((r.rotorAngle * 180) / Math.PI);
      r.manualSpinVel = Math.max(-14, Math.min(14, deltaRad * 26));
      r.spinBoost = Math.min(0.35, (r.spinBoost || 0) + Math.abs(deltaRad) * 0.2);
      r.feedbackTimer = 1.25;

      // Single source of truth for alignment & flow multiplier
      const af = Cryo.Physics.computeRotorAirflow(r);
      r.aligned = af.aligned;
      const flowPct = Math.round(af.speedMult * 100);

      // Spawn immediate visual spark at rotating cup tip
      const hubX = r.x;
      const hubY = r.y - 74;
      const tipX = hubX + Math.cos(r.rotorAngle - Math.PI * 0.5) * 19;
      const tipY = hubY + Math.sin(r.rotorAngle - Math.PI * 0.5) * 19;
      Cryo.Particles.spawnBurst(tipX, tipY, 2, {
        color: r.aligned ? "#5eead4" : "#67e8f9",
        minSpeed: 28,
        maxSpeed: 88,
        size: 2.4,
        life: 0.25,
        gravity: 40
      });

      // Detent chime every ~20° rotated
      const tickStep = Math.floor(r.angleDeg / 20);
      if (tickStep !== r.lastTickStep) {
        r.lastTickStep = tickStep;
        Cryo.Audio.playRotorTick(r.angleDeg / 360);
      }

      if (r.aligned && !prevAligned && !r.completed) {
        this.hasAlignedRotor = true;
        Cryo.Audio.playAlignedChime();
        Cryo.Particles.spawnRing(hubX, hubY, 48, "#5eead4", 0.34, 3);
      }

      if (!r.completed) {
        // Spinning manually builds calibration progress immediately!
        const spinBoost = Math.abs(deltaRad) * (r.aligned ? 0.22 : 0.11);
        r.progress = Math.min(1, r.progress + spinBoost);
        // Include live outgoing network link count in feedback pill
        const outLinks = (this.levelState.networkLinks || []).filter((l) => l.from === r.id);
        const linkNote = outLinks.length > 0 ? ` · ${outLinks.length} LINK${outLinks.length > 1 ? "S" : ""}` : "";
        r.feedbackText = r.aligned
          ? `${Math.round(r.angleDeg)}° · ${flowPct}% MAX${linkNote}`
          : `${Math.round(r.angleDeg)}° · ${flowPct}% FLOW${linkNote}`;
        this._recordInteraction(
          `ROTOR ${r.label}`,
          `${Math.round(r.angleDeg)}°`,
          r.aligned ? `ALIGNED · ${flowPct}%${linkNote}` : `FLOW ${flowPct}%${linkNote}`,
          r.aligned ? "#5eead4" : "#67e8f9"
        );
        if (r.progress >= 1) {
          this._completeRelay(r);
        }
      } else {
        r.feedbackText = `${Math.round(r.angleDeg)}°`;
        this._recordInteraction(
          `ROTOR ${r.label}`,
          `${Math.round(r.angleDeg)}°`,
          "LOCKED",
          "#5eead4"
        );
      }
    }

    _applyValveRotation(sw, deltaDeg, sourceLabel) {
      if (sw.empLockTimer > 0) {
        this._notifyEmpBlocked("valve", sw);
        return;
      }
      this._recordLastUsedSwitch("valve", sw);
      const next = Cryo.Physics.clamp(sw.targetAngleDeg + deltaDeg, -90, 90);
      const changed = Math.abs(next - sw.targetAngleDeg) > 0.05;
      sw.targetAngleDeg = next;
      sw.feedbackTimer = 1.25;

      // Update live valve airflow steering & open/boost threshold
      this.levelState.valveAngles[sw.id] = next;
      const shouldBoost = Math.abs(next) >= 22;
      if (this.levelState.switchStates[sw.id] !== shouldBoost) {
        this.levelState.switchStates[sw.id] = shouldBoost;
        Cryo.Particles.spawnRing(
          sw.x,
          sw.y - 52,
          56,
          shouldBoost ? "#5eead4" : "#fbbf24",
          0.32,
          2.6
        );
      }

      if (changed) {
        const tickStep = Math.round(next / 15);
        if (tickStep !== sw.lastTickStep) {
          sw.lastTickStep = tickStep;
          Cryo.Audio.playValveTurn((next + 90) / 180);
          Cryo.Particles.spawnBurst(sw.x, sw.y - 52, 3, {
            color: shouldBoost ? "#99f6e4" : "#fde68a",
            minSpeed: 30,
            maxSpeed: 80,
            size: 2.3,
            life: 0.28,
            gravity: 30
          });
        }
      }

      const sign = next > 1 ? "+" : "";
      const stateLabel = shouldBoost ? "BOOST" : "NOMINAL";
      sw.feedbackText = `${sign}${Math.round(next)}° ${stateLabel}`;
      this._recordInteraction(
        sw.label,
        `${sign}${Math.round(next)}°`,
        sourceLabel || stateLabel,
        shouldBoost ? "#5eead4" : "#fbbf24"
      );
    }

    _handleRotorValveInteraction(dt) {
      const ev = Cryo.Controls.consumeMouseEvents();
      const wx = ev.x + this.camera.x;
      const wy = ev.y + this.camera.y;
      const px = this.player.x + this.player.w * 0.5;
      const py = this.player.y + this.player.h * 0.5;

      let hoveredRelayIdx = -1;
      let hoveredValveIdx = -1;
      let nearestRelayIdx = -1;
      let nearestRelayDist = 175;
      let nearestValveIdx = -1;
      let nearestValveDist = 145;

      // Clear per-frame hover flags and decay timers
      for (let i = 0; i < this.levelState.relays.length; i++) {
        const r = this.levelState.relays[i];
        r.hovered = false;
        r.feedbackTimer = Math.max(0, r.feedbackTimer - dt);
        r.manualSpinVel *= Math.pow(0.08, dt);
        r.spinBoost = Math.max(0, (r.spinBoost || 0) - dt * 0.22);

        const hubX = r.x;
        const hubY = r.y - 74;
        if (ev.inside && Math.hypot(wx - hubX, wy - hubY) <= 56) {
          hoveredRelayIdx = i;
          r.hovered = true;
        }
        const pd = Math.hypot(px - hubX, py - hubY);
        if (pd < nearestRelayDist && r.empLockTimer <= 0) {
          nearestRelayDist = pd;
          nearestRelayIdx = i;
        }
      }

      for (let i = 0; i < this.levelState.switches.length; i++) {
        const sw = this.levelState.switches[i];
        sw.hovered = false;
        sw.feedbackTimer = Math.max(0, sw.feedbackTimer - dt);
        // Smooth spring toward target valve angle
        sw.angleDeg += (sw.targetAngleDeg - sw.angleDeg) * Math.min(1, dt * 14);
        this.levelState.valveAngles[sw.id] = sw.angleDeg;

        const vx = sw.x;
        const vy = sw.y - 52;
        if (ev.inside && Math.hypot(wx - vx, wy - vy) <= 46) {
          hoveredValveIdx = i;
          sw.hovered = true;
        }
        const pd = Math.hypot(px - vx, py - vy);
        if (pd < nearestValveDist && sw.empLockTimer <= 0) {
          nearestValveDist = pd;
          nearestValveIdx = i;
        }
      }

      // Start mouse drag / click on rotor or valve
      if (ev.justPressed) {
        if (hoveredRelayIdx >= 0) {
          const r = this.levelState.relays[hoveredRelayIdx];
          if (r.empLockTimer > 0) {
            this._notifyEmpBlocked("rotor", r);
          } else {
            r.dragging = true;
            this._dragTarget = {
              type: "relay",
              index: hoveredRelayIdx,
              lastAngle: Math.atan2(wy - (r.y - 74), wx - r.x),
              totalMove: 0
            };
          }
        } else if (hoveredValveIdx >= 0) {
          const sw = this.levelState.switches[hoveredValveIdx];
          if (sw.empLockTimer > 0) {
            this._notifyEmpBlocked("valve", sw);
          } else {
            sw.dragging = true;
            this._dragTarget = {
              type: "valve",
              index: hoveredValveIdx,
              lastAngle: Math.atan2(wy - (sw.y - 52), wx - sw.x),
              totalMove: 0
            };
          }
        }
      }

      // Continue active mouse drag
      if (this._dragTarget && ev.down) {
        if (this._dragTarget.type === "relay") {
          const r = this.levelState.relays[this._dragTarget.index];
          const ang = Math.atan2(wy - (r.y - 74), wx - r.x);
          const dAng = this._shortestAngleDiffRad(this._dragTarget.lastAngle, ang);
          this._dragTarget.lastAngle = ang;
          this._dragTarget.totalMove += Math.abs(dAng);
          if (Math.abs(dAng) > 0.002) {
            this._applyRotorRotation(r, dAng, "DRAG");
          } else {
            r.feedbackTimer = Math.max(r.feedbackTimer, 0.35);
          }
        } else if (this._dragTarget.type === "valve") {
          const sw = this.levelState.switches[this._dragTarget.index];
          const ang = Math.atan2(wy - (sw.y - 52), wx - sw.x);
          const dAng = this._shortestAngleDiffRad(this._dragTarget.lastAngle, ang);
          this._dragTarget.lastAngle = ang;
          this._dragTarget.totalMove += Math.abs(dAng);
          if (Math.abs(dAng) > 0.002) {
            this._applyValveRotation(sw, (dAng * 180) / Math.PI, "DRAG");
          }
        }
      }

      // Finish mouse drag / handle crisp tap click
      if (this._dragTarget && (ev.justReleased || !ev.down)) {
        const dtTarget = this._dragTarget;
        if (dtTarget.type === "relay") {
          const r = this.levelState.relays[dtTarget.index];
          r.dragging = false;
          if (dtTarget.totalMove < 0.08) {
            // Quick tap spins rotor +30° with immediate burst
            this._applyRotorRotation(r, (30 * Math.PI) / 180, "TAP +30°");
            Cryo.Particles.spawnRing(r.x, r.y - 74, 42, "#67e8f9", 0.28, 2.4);
          }
        } else if (dtTarget.type === "valve") {
          const sw = this.levelState.switches[dtTarget.index];
          sw.dragging = false;
          if (dtTarget.totalMove < 0.08) {
            // Quick click toggles cleanly between 0° (NOMINAL) and +60° (BOOST)
            this._toggleSwitch(sw);
          }
        }
        this._dragTarget = null;
      }

      // Mouse wheel detent stepping over hovered rotor or valve
      if (ev.wheelDelta !== 0) {
        if (hoveredRelayIdx >= 0) {
          const r = this.levelState.relays[hoveredRelayIdx];
          this._applyRotorRotation(r, (ev.wheelDelta * 15 * Math.PI) / 180, "WHEEL");
        } else if (hoveredValveIdx >= 0) {
          const sw = this.levelState.switches[hoveredValveIdx];
          this._applyValveRotation(sw, ev.wheelDelta * 15, "WHEEL");
        }
      }

      // Keyboard Q (CCW) / C (CW) rotation on hovered or nearest rotor/valve
      const rotDir =
        (Cryo.Controls.isRotateCW() ? 1 : 0) -
        (Cryo.Controls.isRotateCCW() ? 1 : 0);
      if (rotDir !== 0 && !this._dragTarget) {
        if (hoveredRelayIdx >= 0) {
          this._applyRotorRotation(
            this.levelState.relays[hoveredRelayIdx],
            rotDir * 3.0 * dt,
            "KEY"
          );
        } else if (hoveredValveIdx >= 0) {
          this._applyValveRotation(
            this.levelState.switches[hoveredValveIdx],
            rotDir * 135 * dt,
            "KEY"
          );
        } else if (nearestRelayIdx >= 0 && nearestRelayDist <= nearestValveDist + 25) {
          this._applyRotorRotation(
            this.levelState.relays[nearestRelayIdx],
            rotDir * 3.0 * dt,
            "KEY"
          );
        } else if (nearestValveIdx >= 0) {
          this._applyValveRotation(
            this.levelState.switches[nearestValveIdx],
            rotDir * 135 * dt,
            "KEY"
          );
        }
      }

      // Update cursor feedback
      const hoveredObj =
        hoveredRelayIdx >= 0
          ? this.levelState.relays[hoveredRelayIdx]
          : hoveredValveIdx >= 0
            ? this.levelState.switches[hoveredValveIdx]
            : null;
      if (this._dragTarget) {
        Cryo.Controls.setCursor("grabbing");
      } else if (hoveredObj && hoveredObj.empLockTimer > 0) {
        Cryo.Controls.setCursor("not-allowed");
      } else if (hoveredObj) {
        Cryo.Controls.setCursor("grab");
      } else {
        Cryo.Controls.setCursor("default");
      }

      // Decay active interaction HUD badge
      this.activeInteraction.timer = Math.max(0, this.activeInteraction.timer - dt);
    }

    _toggleSwitch(sw) {
      if (sw.empLockTimer > 0) {
        this._notifyEmpBlocked("valve", sw);
        return;
      }
      if (sw.cooldown > 0) return;
      this._recordLastUsedSwitch("valve", sw);
      sw.cooldown = 0.45;
      this.levelState.switchStates[sw.id] = !this.levelState.switchStates[sw.id];
      const on = this.levelState.switchStates[sw.id];
      sw.targetAngleDeg = on ? 60 : 0;
      sw.feedbackTimer = 1.4;
      this.levelState.valveAngles[sw.id] = sw.targetAngleDeg;
      sw.feedbackText = on ? "+60° BOOST" : "0° NOMINAL";
      Cryo.Audio.playSwitch();
      Cryo.Particles.spawnRing(sw.x, sw.y - 52, 68, on ? "#5eead4" : "#fbbf24", 0.36, 3);
      Cryo.Particles.spawnBurst(sw.x, sw.y - 52, 10, {
        color: on ? "#99f6e4" : "#fde68a",
        minSpeed: 35,
        maxSpeed: 120,
        gravity: 40,
        life: 0.38
      });
      this._recordInteraction(
        sw.label,
        on ? "+60°" : "0°",
        on ? "BOOST ON" : "NOMINAL",
        on ? "#5eead4" : "#fbbf24"
      );
      Cryo.UI.showToast(on ? `${sw.label} OPEN — AIRFLOW BOOSTED` : `${sw.label} RESET`, 1800);
    }

    _completeRelay(relay) {
      relay.completed = true;
      relay.progress = 1;
      relay.tetherActive = false;
      this.hitStopTimer = 0.045;
      this.shakeMag = Math.max(this.shakeMag, 6);
      Cryo.Audio.playRelayComplete();
      Cryo.Particles.spawnRing(relay.x, relay.y - 74, 130, "#5eead4", 0.55, 4);
      Cryo.Particles.spawnBurst(relay.x, relay.y - 74, 24, {
        color: "#99f6e4",
        minSpeed: 80,
        maxSpeed: 260,
        gravity: 90,
        life: 0.65
      });

      const remaining = this.levelState.relays.filter((r) => !r.completed).length;
      if (remaining === 0) {
        this.levelState.gate.unlocked = true;
        Cryo.Audio.playGateReady();
        Cryo.UI.showToast("ALL RELAYS CALIBRATED — EXIT GATE UNLOCKED", 2900);
      } else {
        Cryo.UI.showToast(
          `RELAY ${relay.label} LOCKED (${remaining} LEFT)`,
          1900
        );
      }
    }

    _respawnAtCheckpoint(reason) {
      if (this.respawnLockTimer > 0) return;
      this.respawnLockTimer = 0.25;
      Cryo.Audio.playHazard();
      Cryo.Particles.spawnBurst(
        this.player.x + this.player.w * 0.5,
        this.player.y + this.player.h * 0.5,
        20,
        { color: "#bae6fd", minSpeed: 90, maxSpeed: 280, gravity: 320 }
      );
      this.shakeMag = 8;

      const cp = this.levelState.activeCheckpoint;
      this.player.x = cp.x - this.player.w * 0.5;
      this.player.y = cp.y - this.player.h - 4;
      this.player.vx = 0;
      this.player.vy = -120;
      this.player.grounded = false;
      this.player.standingMover = null;
      this.player.pulseCooldown = 0;
      this.player.invulnTimer = 0.65;
      Cryo.Particles.resetForLevel(this.levelState, this.player);

      // Restore brittle ice so player is never soft-locked
      this.levelState.brittles.forEach((b) => {
        b.state = "intact";
        b.timer = 0;
        b.hazardPhase = "safe";
        b.hazardProgress = 0;
      });

      if (reason === "spikes") {
        Cryo.UI.showToast("ICE IMPACT — RESTORED AT CHECKPOINT", 1600);
      }
      this._damageHull(1, reason === "fall" ? "crevasse" : "spikes");
    }

    _damageHull(amount, cause) {
      if (this.levelState.level.isTutorial) return;
      this.hazardHitCount = (this.hazardHitCount || 0) + 1;
      this.hull = Math.max(0, (this.hull !== undefined ? this.hull : 3) - amount);
      if (this.hull <= 0) {
        const desc =
          cause === "frost"
            ? "Critical frost fracture impacts breached probe cryo-integrity before all towers were balanced."
            : "Probe cryo-integrity dropped to zero before all vault towers reached target speed.";
        this._triggerFailure("HULL BREACHED", desc);
      }
    }

    _triggerFailure(reason, description) {
      if (this.state !== Cryo.Config.STATE.PLAYING) return;
      Cryo.Audio.playFailure();
      Cryo.Audio.updateWind(0.08, false, 0);
      Cryo.Controls.clearAll();
      const balanced = this.levelState.relays.filter((r) => r.atTarget || r.completed).length;
      Cryo.UI.showFailure({
        reason,
        description,
        towersBalanced: balanced,
        totalTowers: this.levelState.relays.length,
        time: this.elapsedTime,
        empLocks: this.empLockCount || 0,
        hazardHits: this.hazardHitCount || 0
      });
      this.state = Cryo.Config.STATE.FAILURE;
      Cryo.UI.showScreen(this.state);
    }

    _updateEntities(dt) {
      const px = this.player.x + this.player.w * 0.5;
      const py = this.player.y + this.player.h * 0.5;

      // Checkpoints
      for (let i = 0; i < this.levelState.checkpoints.length; i++) {
        const cp = this.levelState.checkpoints[i];
        if (Math.hypot(cp.x - px, cp.y - 16 - py) < 58) {
          if (!cp.activated) {
            cp.activated = true;
            this.levelState.activeCheckpoint = { x: cp.x, y: cp.y };
            Cryo.Particles.spawnBurst(cp.x, cp.y - 24, 10, {
              color: "#5eead4",
              minSpeed: 40,
              maxSpeed: 120,
              gravity: 60
            });
          } else {
            this.levelState.activeCheckpoint = { x: cp.x, y: cp.y };
          }
        }
      }

      // Wind Vane Switches (touch or pulse toggles them)
      for (let i = 0; i < this.levelState.switches.length; i++) {
        const sw = this.levelState.switches[i];
        sw.cooldown = Math.max(0, sw.cooldown - dt);
        if (Math.hypot(sw.x - px, sw.y - 40 - py) < 42) {
          this._toggleSwitch(sw);
        }
      }

      // Cryo Cores (collectibles)
      for (let i = 0; i < this.levelState.cores.length; i++) {
        const c = this.levelState.cores[i];
        if (c.collected) continue;
        if (Math.hypot(c.x - px, c.y - py) < 34) {
          c.collected = true;
          this.hitStopTimer = 0.032;
          Cryo.Audio.playCore();
          Cryo.Particles.spawnRing(c.x, c.y, 64, "#fde68a", 0.36, 3);
          Cryo.Particles.spawnBurst(c.x, c.y, 16, {
            color: "#fef3c7",
            minSpeed: 70,
            maxSpeed: 210,
            gravity: 60
          });
          Cryo.UI.showToast("CRYO CORE COLLECTED", 1400);
        }
      }

      // Anemometer Relays & Individual Wind-Speed Gauges
      let maxTether = 0;
      let atTargetCount = 0;
      const R = Cryo.Config.RELAY.RADIUS;
      for (let i = 0; i < this.levelState.relays.length; i++) {
        const r = this.levelState.relays[i];
        const hubX = r.x;
        const hubY = r.y - 74;
        const localW = Cryo.Physics.evaluateWindAt(hubX, hubY, this.levelState, this.worldTime);

        // Compute deterministic tower gauge telemetry
        const gInfo = Cryo.Physics.computeTowerGauge(r, this.levelState, this.worldTime);
        r.targetMs = gInfo.targetMs;
        r.maxMs = gInfo.maxMs;
        r.currentSpeedMs += (gInfo.rawMs - r.currentSpeedMs) * Math.min(1, dt * 7.5);
        r.atTarget = r.completed || r.currentSpeedMs >= r.targetMs - 0.1;
        if (r.atTarget) atTargetCount++;

        // Respect player dragging/rotating the rotor cleanly!
        if (!r.dragging && Math.abs(r.manualSpinVel) < 0.15) {
          const ambientSpin = r.completed ? 9.0 : 0.45 + (localW.speed / 280) + r.progress * 3.8;
          r.rotorAngle += ambientSpin * dt;
          r.angleDeg = this._normalizeDeg((r.rotorAngle * 180) / Math.PI);
          r.aligned = Math.abs(this._shortestAngleDiffDeg(r.angleDeg, r.targetAngle)) <= 24;
        }

        if (r.completed) continue;

        const dist = Math.hypot(hubX - px, hubY - py);
        if (dist <= R) {
          r.tetherActive = true;
          const windBonus = Cryo.Physics.clamp(this.player.windMs / 18, 0, 1) * Cryo.Config.RELAY.CALIBRATE_WIND_BONUS;
          const alignMult = r.atTarget ? 2.2 : (r.aligned ? 1.7 : 1.0);
          r.progress = Math.min(1, r.progress + (Cryo.Config.RELAY.CALIBRATE_BASE_RATE + windBonus) * alignMult * dt);
          maxTether = Math.max(maxTether, r.progress);
          if (r.progress >= 1) {
            this._completeRelay(r);
          }
        } else {
          r.tetherActive = false;
          // Holding gauge at target gently charges tower calibration too
          if (r.atTarget) {
            r.progress = Math.min(1, r.progress + dt * 0.28);
          } else {
            r.progress = Math.max(0, r.progress - (r.feedbackTimer > 0 ? 0 : dt * 0.04));
          }
        }
      }

      // Ambient facility-wide pressure fluctuation cycle with pre-shift warnings
      this._updatePressureWave(dt);

      // Recompute interconnected barometric pressure across every tower
      Cryo.Physics.computePressureNetwork(this.levelState);

      // Detect when ALL tower gauges simultaneously reach their target values!
      const totalRelays = this.levelState.relays.length;
      const allReached = totalRelays > 0 && atTargetCount === totalRelays;
      this.levelState.allGaugesAtTarget = allReached;

      // Update Central Cryo-Reactor charge & ring spin (if present in chamber)
      const reactor = this.levelState.reactor;
      if (reactor) {
        const targetCharge = totalRelays > 0 ? atTargetCount / totalRelays : 0;
        reactor.charge += (targetCharge - reactor.charge) * Math.min(1, dt * 4.5);
        reactor.ringAngle += (0.8 + reactor.charge * 5.2 + (reactor.activated ? 2.4 : 0)) * dt;
        reactor.pulse = Math.max(0, (reactor.pulse || 0) - dt * 1.4);
      }

      if (allReached && !this.levelState.allTargetsAnnounced) {
        this.levelState.allTargetTimer += dt;
        if (this.levelState.allTargetTimer >= 0.25) {
          this.levelState.allTargetsAnnounced = true;
          this.levelState.gate.unlocked = true;
          this.shakeMag = Math.max(this.shakeMag, reactor ? 10 : 6.5);

          if (reactor) {
            reactor.activated = true;
            reactor.charge = 1;
            reactor.pulse = 1;
            Cryo.Audio.playReactorActivate();
            Cryo.Particles.spawnRing(reactor.cx, reactor.cy, 290, "#5eead4", 0.9, 6);
            Cryo.Particles.spawnRing(reactor.cx, reactor.cy, 210, "#e9d5ff", 0.72, 4.5);
            Cryo.Particles.spawnRing(reactor.cx, reactor.cy, 130, "#fef3c7", 0.55, 3.5);
            Cryo.Particles.spawnBurst(reactor.cx, reactor.cy, 44, {
              color: "#99f6e4",
              minSpeed: 100,
              maxSpeed: 360,
              gravity: 40,
              life: 0.9
            });
          } else {
            Cryo.Audio.playAllTargetsReached();
          }

          // Celebrate across every tower simultaneously!
          for (let i = 0; i < totalRelays; i++) {
            const tr = this.levelState.relays[i];
            if (!tr.completed) {
              tr.completed = true;
              tr.progress = 1;
              tr.tetherActive = false;
            }
            Cryo.Particles.spawnRing(tr.x, tr.y - 74, 118, "#5eead4", 0.62, 4);
            Cryo.Particles.spawnBurst(tr.x, tr.y - 74, 16, {
              color: "#99f6e4",
              minSpeed: 70,
              maxSpeed: 220,
              gravity: 70,
              life: 0.58
            });
          }
          Cryo.UI.showToast(
            reactor
              ? "CENTRAL REACTOR ACTIVATED — FINAL AIRLOCK ENERGIZED!"
              : this.levelState.level.isTutorial
                ? "TUTORIAL BALANCED — CALIBRATION COMPLETE!"
                : "ALL TOWER GAUGES AT TARGET — AIRLOCK ENERGIZED",
            3600
          );
          if (this.levelState.level.isTutorial) {
            this._tutorialFinishTimer = 0.85;
          }
        }
      } else if (!allReached) {
        this.levelState.allTargetTimer = 0;
      }

      // Smoothly display Victory / Level Complete modal right after tutorial balance
      if (this._tutorialFinishTimer > 0) {
        this._tutorialFinishTimer -= dt;
        if (this._tutorialFinishTimer <= 0) {
          this._completeLevel();
        }
      }

      // Update dynamic wind audio bed & continuous rotor whir hum
      const windNorm = Cryo.Physics.clamp(this.player.windMs / 24, 0, 1.5);
      Cryo.Audio.updateWind(windNorm, this.player.sailOpen, maxTether);
      const isDraggingRotor = !!(this._dragTarget && this._dragTarget.type === "relay");
      Cryo.Audio.updateRotorWhir(Cryo.Physics.clamp(this.player.rpm / 220, 0, 1.4), isDraggingRotor);

      // Extraction gate completion check
      const g = this.levelState.gate;
      if (g.unlocked) {
        if (
          px > g.x - Cryo.Config.GATE.WIDTH * 0.48 &&
          px < g.x + Cryo.Config.GATE.WIDTH * 0.48 &&
          py > g.y - Cryo.Config.GATE.HEIGHT &&
          py < g.y + 8
        ) {
          this._completeLevel();
        }
      }
    }

    _updatePressureWave(dt) {
      const pw = this.levelState.pressureWave;
      if (!pw || !pw.enabled || this.levelState.allTargetsAnnounced) return;

      pw.flash = Math.max(0, pw.flash - dt * 2.0);
      pw.countdown -= dt;

      if (pw.countdown <= pw.warningTime && pw.countdown > 0) {
        pw.phase = "warning";
        const isHigh = pw.nextState === "high";
        if (pw.countdown <= 2.7 && pw.countdown > 1.1 && pw.warnStage < 1) {
          pw.warnStage = 1;
          Cryo.Audio.playEnvWarning(isHigh);
        } else if (pw.countdown <= 1.1 && pw.warnStage < 2) {
          pw.warnStage = 2;
          Cryo.Audio.playEnvWarning(isHigh);
        }
      } else if (pw.countdown <= 0) {
        pw.state = pw.nextState;
        pw.nextState =
          pw.state === "nominal"
            ? "low"
            : pw.state === "low"
              ? "high"
              : "nominal";
        pw.countdown = pw.interval;
        pw.phase = pw.state === "nominal" ? "calm" : "active";
        pw.warnStage = 0;
        pw.flash = 0.85;

        if (pw.state === "high") {
          pw.deltaMs = 2.0;
          pw.deltaKpa = 14;
          Cryo.Audio.playPressureShift(true);
          Cryo.UI.showToast("PRESSURE SURGE (+2.0 m/s · +14 kPa) — SYNC WINDOW", 2200);
        } else if (pw.state === "low") {
          pw.deltaMs = -1.8;
          pw.deltaKpa = -12;
          Cryo.Audio.playPressureShift(false);
          Cryo.UI.showToast("PRESSURE DROP (-1.8 m/s · -12 kPa) — ALIGN ROTORS", 2200);
        } else {
          pw.deltaMs = 0;
          pw.deltaKpa = 0;
          Cryo.Audio.playPressureShift(true);
          Cryo.UI.showToast("PRESSURE NOMINAL — STEADY CALIBRATION", 1700);
        }
      }
    }

    _completeLevel() {
      const lvl = this.levelState.level;
      const coresCollected = this.levelState.cores.filter((c) => c.collected).length;
      const timeBonus = Math.max(0, Math.round((lvl.parTime * 1.9 - this.elapsedTime) * 18));
      const score = Math.max(0, 1000 + coresCollected * 450 + timeBonus + Math.min(500, this.player.peakRpm) - (this.penaltyPoints || 0));

      const prev = this.save.levels[lvl.id];
      const wasCompleted = !!(prev && prev.completed);
      const isNewBest = !prev || !prev.bestTime || this.elapsedTime < prev.bestTime;
      this.save.levels[lvl.id] = {
        completed: true,
        bestTime: prev && prev.bestTime ? Math.min(prev.bestTime, this.elapsedTime) : this.elapsedTime,
        bestCores: Math.max(prev ? prev.bestCores || 0 : 0, coresCollected),
        bestRpm: Math.max(prev ? prev.bestRpm || 0 : 0, this.player.peakRpm),
        bestScore: Math.max(prev ? prev.bestScore || 0 : 0, score)
      };

      // Unlock next sequential bay on first completion
      let unlockedLabel = null;
      const nextLvl = Cryo.Levels.all.find((l) => l.id === lvl.id + 1);
      if (nextLvl) {
        this.save.unlockedMaxId = Math.max(this.save.unlockedMaxId || 1, nextLvl.id);
        if (!wasCompleted && !lvl.isTutorial) {
          unlockedLabel = `${nextLvl.code} — ${nextLvl.name}`;
        }
      }
      persistSave(this.save);

      Cryo.Audio.playLevelComplete();
      Cryo.Audio.setMusicMood("victory");
      Cryo.Audio.updateRotorWhir(0, false);
      Cryo.Audio.updateWind(0.15, false, 0);
      Cryo.Particles.spawnVictoryShower(
        this.player.x + this.player.w * 0.5,
        this.player.y - 40
      );

      Cryo.UI.showLevelComplete(
        lvl,
        {
          time: this.elapsedTime,
          cores: coresCollected,
          peakRpm: this.player.peakRpm,
          score,
          isNewBest
        },
        this.currentLevelIndex >= Cryo.Levels.count - 1,
        unlockedLabel
      );

      this.state = Cryo.Config.STATE.LEVEL_COMPLETE;
      Cryo.UI.showScreen(this.state);
    }

    _step(dt) {
      this.worldTime += dt;
      this.shakeMag = Math.max(0, this.shakeMag - dt * 26);

      // System hotkeys
      const sys = Cryo.Controls.consumeSystemActions();
      if (sys.mute) this.toggleMute();
      if (sys.hints && this.state === Cryo.Config.STATE.PLAYING) {
        this.toggleCoach();
      }
      if (
        sys.next &&
        (this.state === Cryo.Config.STATE.LEVEL_COMPLETE ||
          (this.state === Cryo.Config.STATE.PLAYING &&
            this.levelState.allTargetsAnnounced))
      ) {
        this.nextLevel();
        return;
      }
      if (sys.pause) {
        const S = Cryo.Config.STATE;
        if (this.state === S.PLAYING || this.state === S.PAUSED) {
          this.togglePause();
        } else if (
          this.state === S.LEVEL_SELECT ||
          this.state === S.INSTRUCTIONS ||
          this.state === S.SETTINGS
        ) {
          this.backFromModal();
        }
      }
      if (
        sys.restart &&
        (this.state === Cryo.Config.STATE.PLAYING ||
          this.state === Cryo.Config.STATE.PAUSED ||
          this.state === Cryo.Config.STATE.FAILURE ||
          this.state === Cryo.Config.STATE.LEVEL_COMPLETE)
      ) {
        this.restartLevel();
        return;
      }

      if (this.state !== Cryo.Config.STATE.PLAYING) {
        // Keep ambient world breathing on title/overlays
        Cryo.Physics.updateMovingPlatforms(this.levelState, this.worldTime);
        Cryo.Physics.updateBrittlePlatforms(this.levelState, dt, null, this.worldTime);
        Cryo.Physics.updateBarriers(this.levelState, this.worldTime);
        Cryo.Physics.updatePressureZones(this.levelState, this.worldTime, null);
        if (this.levelState.reactor) {
          this.levelState.reactor.ringAngle += 0.9 * dt;
        }
        for (let i = 0; i < this.levelState.relays.length; i++) {
          this.levelState.relays[i].rotorAngle += 2.6 * dt;
        }
        Cryo.Particles.update(dt, this.worldTime, this.levelState, null);
        this._updateCamera(dt);
        return;
      }

      if (this.hitStopTimer > 0) {
        this.hitStopTimer -= dt;
        return;
      }

      this.respawnLockTimer = Math.max(0, this.respawnLockTimer - dt);
      this.elapsedTime += dt;

      // Failure condition: Vault stability time limit expired before balancing all towers
      if (
        this.levelState.level.timeLimit &&
        !this.levelState.allTargetsAnnounced &&
        this.elapsedTime >= this.levelState.level.timeLimit
      ) {
        this._triggerFailure(
          "THERMAL COLLAPSE",
          "Vault stability timer expired before all tower gauges reached their required target speed."
        );
        return;
      }

      Cryo.Controls.sampleStep();
      Cryo.Physics.updateMovingPlatforms(this.levelState, this.worldTime);
      Cryo.Physics.updateBrittlePlatforms(
        this.levelState,
        dt,
        {
          onBrittleWarn: (b) => {
            const dist = Math.hypot(
              b.x + b.w * 0.5 - (this.player.x + this.player.w * 0.5),
              b.y - (this.player.y + this.player.h * 0.5)
            );
            if (dist < 460) {
              Cryo.Audio.playFrostWarn();
              Cryo.Particles.spawnBurst(b.x + b.w * 0.5, b.y, 4, {
                color: "#fde68a",
                minSpeed: 24,
                maxSpeed: 75,
                size: 2.2,
                life: 0.3,
                gravity: 60
              });
            }
          },
          onBrittleBreak: (b) => {
            Cryo.Audio.playCrack();
            Cryo.Particles.spawnBurst(b.x + b.w * 0.5, b.y + b.h * 0.5, 14, {
              color: "#bae6fd",
              minSpeed: 40,
              maxSpeed: 160,
              gravity: 340
            });
          }
        },
        this.worldTime
      );
      Cryo.Physics.updateMistPlatforms(this.levelState, dt);
      Cryo.Physics.updateBarriers(this.levelState, this.worldTime);
      Cryo.Physics.updatePressureZones(this.levelState, this.worldTime, {
        onPressureSurge: (pz) => {
          const dist = Math.hypot(
            pz.x + pz.w * 0.5 - (this.player.x + this.player.w * 0.5),
            pz.y + pz.h * 0.5 - (this.player.y + this.player.h * 0.5)
          );
          if (dist < 560) {
            Cryo.Audio.playPressureSurge();
            this.shakeMag = Math.max(this.shakeMag, 3.5);
          }
        }
      });

      Cryo.Physics.updatePlayer(this.player, this.levelState, Cryo.Controls, dt, this.worldTime, {
        onJump: () => {
          Cryo.Audio.playJump();
          Cryo.Particles.spawnBurst(
            this.player.x + this.player.w * 0.5,
            this.player.y + this.player.h,
            8,
            { color: "#e0f7ff", minSpeed: 30, maxSpeed: 95, gravity: 120, life: 0.3 }
          );
        },
        onLand: (strength) => {
          Cryo.Audio.playLand(strength);
          Cryo.Particles.spawnBurst(
            this.player.x + this.player.w * 0.5,
            this.player.y + this.player.h,
            Math.round(5 + strength * 7),
            { color: "#e0f7ff", minSpeed: 25, maxSpeed: 120 * strength, gravity: 180, life: 0.32 }
          );
        },
        onSailToggle: (open) => {
          Cryo.Audio.playSailToggle(open);
        },
        onPulse: (p) => {
          this._triggerCryoPulse(p);
        },
        onBrittleCrack: () => {
          Cryo.Audio.playCrack();
          this.shakeMag = Math.max(this.shakeMag, 2);
        },
        onFrostHazard: (b) => {
          // Unsafe interaction penalty — knockback + score/time penalty + brief shield (stays playable!)
          const px = this.player.x + this.player.w * 0.5;
          const bx = b.x + b.w * 0.5;
          const pushDir = px < bx ? -1 : 1;
          this.player.vx = pushDir * 240;
          this.player.vy = -340;
          this.player.grounded = false;
          this.player.standingMover = null;
          this.player.invulnTimer = 1.15;
          this.player.squashX = 1.25;
          this.player.squashY = 0.78;
          this.elapsedTime += 5.0;
          this.penaltyPoints = (this.penaltyPoints || 0) + 150;
          this.shakeMag = Math.max(this.shakeMag, 8.5);
          this.hitStopTimer = 0.04;

          // Shatter fracture immediately so player isn't trapped on spikes
          b.state = "broken";
          b.timer = Cryo.Config.BRITTLE.RESPAWN_TIME;
          b.hazardPhase = "safe";
          b.hazardProgress = 0;

          Cryo.Audio.playFrostHazard();
          Cryo.Particles.spawnRing(px, this.player.y + this.player.h * 0.5, 86, "#fb7185", 0.42, 4);
          Cryo.Particles.spawnBurst(b.x + b.w * 0.5, b.y, 18, {
            color: "#fda4af",
            minSpeed: 65,
            maxSpeed: 230,
            gravity: 280,
            life: 0.48
          });
          Cryo.UI.showToast(
            `FROST FRACTURE HIT — -1 HULL / +5.0s / -150 PTS`,
            2300
          );
          this._damageHull(1, "frost");
        },
        onBarrierHit: (_b, hx, hy) => {
          Cryo.Audio.playBarrierBounce();
          this.shakeMag = Math.max(this.shakeMag, 5.5);
          Cryo.Particles.spawnRing(hx, hy, 48, "#67e8f9", 0.28, 3);
          Cryo.Particles.spawnBurst(hx, hy, 10, {
            color: "#e0fbff",
            minSpeed: 55,
            maxSpeed: 185,
            gravity: 110,
            life: 0.34
          });
        },
        onHazard: (reason) => {
          this._respawnAtCheckpoint(reason);
        }
      });

      this._updateEmpSystem(dt);
      this._handleRotorValveInteraction(dt);
      this._updateEntities(dt);
      Cryo.Particles.update(dt, this.worldTime, this.levelState, this.player);
      this._updateCamera(dt);
      Cryo.UI.updateHud(this.levelState, this.player, this.elapsedTime, this.activeInteraction, this.hull);
      Cryo.UI.updateRotorCoach(
        this.levelState,
        this.player,
        this.coachVisible,
        this.hasRotatedRotor,
        this.hasAlignedRotor
      );
    }

    _loop(timestamp) {
      const rawDt = Math.min(
        Cryo.Config.MAX_FRAME_DT,
        Math.max(0, (timestamp - this._lastTimestamp) / 1000)
      );
      this._lastTimestamp = timestamp;
      this._accumulator += rawDt;

      const fixed = Cryo.Config.FIXED_DT;
      while (this._accumulator >= fixed) {
        this._step(fixed);
        this._accumulator -= fixed;
      }

      const shakeActive = this.save.shake !== false && this.shakeMag > 0;
      const sx = shakeActive ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
      const sy = shakeActive ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;

      const isMenuView =
        this.state === Cryo.Config.STATE.TITLE ||
        this.state === Cryo.Config.STATE.LEVEL_SELECT ||
        this.state === Cryo.Config.STATE.INSTRUCTIONS ||
        this.state === Cryo.Config.STATE.SETTINGS;

      this.renderer.render(
        this.levelState,
        this.player,
        this.camera,
        this.worldTime,
        sx,
        sy,
        isMenuView
      );

      this._rafId = global.requestAnimationFrame((t) => this._loop(t));
    }
  }

  Cryo.Game = new GameController();
})(window);
