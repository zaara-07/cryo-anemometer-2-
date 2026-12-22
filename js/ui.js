/* ==========================================================================
   Cryo Anemometer — UI Controller, Live Anemometer Dial & Overlays
   ========================================================================== */
(function (global) {
  "use strict";

  const Cryo = (global.Cryo = global.Cryo || {});

  function formatTime(sec) {
    const s = Math.max(0, sec);
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    const whole = Math.floor(rem);
    const tenths = Math.floor((rem - whole) * 10);
    return (
      String(mins).padStart(2, "0") +
      ":" +
      String(whole).padStart(2, "0") +
      "." +
      String(tenths)
    );
  }

  class UIManager {
    constructor() {
      this.els = {};
      this.dialCtx = null;
      this.toastTimer = null;
    }

    init(callbacks) {
      this.callbacks = callbacks;

      const byId = (id) => document.getElementById(id);
      this.els = {
        hud: byId("hud"),
        touch: byId("touch-controls"),
        keyHint: byId("hud-key-hint"),
        screenTitle: byId("screen-title"),
        screenLevels: byId("screen-levels"),
        screenInstructions: byId("screen-instructions"),
        screenSettings: byId("screen-settings"),
        screenPause: byId("screen-pause"),
        screenComplete: byId("screen-level-complete"),
        screenFailure: byId("screen-failure"),
        screenVictory: byId("screen-victory"),

        menuPlayMeta: byId("menu-play-meta"),
        menuLevelsMeta: byId("menu-levels-meta"),

        dialCanvas: byId("anemometer-dial"),
        windSpeed: byId("hud-wind-speed"),
        rpm: byId("hud-rpm"),
        pulseFill: byId("hud-pulse-fill"),
        pulseLabel: byId("hud-pulse-label"),
        hullPips: byId("hud-hull-pips"),

        levelBadge: byId("hud-level-badge"),
        levelName: byId("hud-level-name"),
        relayPips: byId("hud-relay-pips"),
        corePips: byId("hud-core-pips"),
        towerGauges: byId("hud-tower-gauges"),
        timer: byId("hud-timer"),
        timeLimit: byId("hud-time-limit"),
        modeDot: byId("hud-mode-dot"),
        modeText: byId("hud-mode-text"),
        envPill: byId("hud-env-status"),
        envText: byId("hud-env-text"),
        empPill: byId("hud-emp-status"),
        empText: byId("hud-emp-text"),
        interPill: byId("hud-interaction"),
        interDot: byId("hud-inter-dot"),
        interLabel: byId("hud-inter-label"),
        interAngle: byId("hud-inter-angle"),
        interStatus: byId("hud-inter-status"),
        toast: byId("hud-toast"),
        rotorCoach: byId("hud-rotor-coach"),
        coachMessage: byId("coach-message"),
        coachDirection: byId("coach-direction"),
        coachArrow: byId("coach-arrow"),
        coachDirText: byId("coach-dir-text"),
        coachStepRotate: byId("coach-step-rotate"),
        coachStepAlign: byId("coach-step-align"),
        coachStepBalance: byId("coach-step-balance"),
        balancedBanner: byId("hud-balanced-banner"),

        instRotorCanvas: byId("inst-rotor-canvas"),
        instRotorDeg: byId("inst-rotor-deg"),
        instRotorMs: byId("inst-rotor-ms"),
        instRotorState: byId("inst-rotor-state"),
        instRotorFill: byId("inst-rotor-fill"),

        volWaves: byId("icon-vol-waves"),
        volMute1: byId("icon-vol-mute"),
        volMute2: byId("icon-vol-mute-2"),

        levelGrid: byId("level-grid"),
        totalProgress: byId("total-progress-label"),

        toggleAudio: byId("toggle-audio"),
        rangeVolume: byId("range-volume"),
        volumeValue: byId("setting-volume-value"),
        toggleShake: byId("toggle-shake"),
        toggleHints: byId("toggle-hints"),
        resetBtn: byId("btn-reset-progress"),
        resetConfirmActions: byId("reset-confirm-actions"),

        pauseSector: byId("pause-sector-label"),

        completeSector: byId("complete-sector-label"),
        completeName: byId("complete-sector-name"),
        completeTime: byId("complete-time"),
        completeCores: byId("complete-cores"),
        completeRpm: byId("complete-rpm"),
        completeScore: byId("complete-score"),
        completeNewBest: byId("complete-new-best"),
        completeUnlocked: byId("complete-unlocked"),
        completeNextBtn: byId("btn-complete-next"),

        failReason: byId("fail-reason-badge"),
        failDesc: byId("fail-description"),
        failTowers: byId("fail-towers"),
        failTime: byId("fail-time"),
        failEmp: byId("fail-emp"),
        failHits: byId("fail-hits"),

        victoryTime: byId("victory-time"),
        victoryCores: byId("victory-cores"),
        victoryRpm: byId("victory-rpm"),
        victoryScore: byId("victory-score")
      };

      if (this.els.dialCanvas) {
        this.dialCtx = this.els.dialCanvas.getContext("2d");
      }

      // Main menu & modal navigation listeners
      byId("btn-play").addEventListener("click", () => callbacks.onPlay());
      byId("btn-open-levels").addEventListener("click", () => callbacks.onOpenLevels());
      byId("btn-open-instructions").addEventListener("click", () => callbacks.onOpenInstructions());
      byId("btn-open-settings").addEventListener("click", () => callbacks.onOpenSettings());

      byId("btn-close-levels").addEventListener("click", () => callbacks.onBackFromModal());
      byId("btn-levels-back").addEventListener("click", () => callbacks.onBackFromModal());

      byId("btn-close-instructions").addEventListener("click", () => callbacks.onBackFromModal());
      byId("btn-instructions-back").addEventListener("click", () => callbacks.onBackFromModal());

      byId("btn-close-settings").addEventListener("click", () => callbacks.onBackFromModal());
      byId("btn-settings-done").addEventListener("click", () => callbacks.onBackFromModal());

      // Instruction tabs
      document.querySelectorAll("[data-inst-tab]").forEach((tab) => {
        tab.addEventListener("click", () => {
          const target = tab.getAttribute("data-inst-tab");
          document.querySelectorAll("[data-inst-tab]").forEach((t) => {
            const active = t === tab;
            t.classList.toggle("active", active);
            t.setAttribute("aria-selected", active ? "true" : "false");
          });
          document.querySelectorAll("[data-inst-panel]").forEach((panel) => {
            panel.classList.toggle(
              "hidden",
              panel.getAttribute("data-inst-panel") !== target
            );
          });
        });
      });

      // Settings controls
      this.els.toggleAudio.addEventListener("click", () => callbacks.onToggleMute());
      this.els.rangeVolume.addEventListener("input", () => {
        const pct = Number(this.els.rangeVolume.value);
        this.els.volumeValue.textContent = `${pct}%`;
        callbacks.onSetVolume(pct / 100);
      });
      document.querySelectorAll("[data-particles]").forEach((btn) => {
        btn.addEventListener("click", () => {
          callbacks.onSetParticles(btn.getAttribute("data-particles"));
        });
      });
      this.els.toggleShake.addEventListener("click", () => callbacks.onToggleShake());
      this.els.toggleHints.addEventListener("click", () => callbacks.onToggleHints());

      // Inline Reset Progress confirmation
      this.els.resetBtn.addEventListener("click", () => {
        this.els.resetBtn.classList.add("hidden");
        this.els.resetConfirmActions.classList.remove("hidden");
      });
      byId("btn-reset-cancel").addEventListener("click", () => {
        this.els.resetConfirmActions.classList.add("hidden");
        this.els.resetBtn.classList.remove("hidden");
      });
      byId("btn-reset-confirm").addEventListener("click", () => {
        this.els.resetConfirmActions.classList.add("hidden");
        this.els.resetBtn.classList.remove("hidden");
        callbacks.onResetProgress();
      });

      byId("btn-hints").addEventListener("click", () => callbacks.onToggleCoach());
      byId("btn-coach-close").addEventListener("click", () => callbacks.onToggleCoach());
      byId("btn-banner-restart").addEventListener("click", () => callbacks.onRestartLevel());
      byId("btn-banner-next").addEventListener("click", () => callbacks.onNextLevel());
      byId("btn-complete-levels").addEventListener("click", () => callbacks.onOpenLevels());

      byId("btn-fail-menu").addEventListener("click", () => callbacks.onBackToTitle());
      byId("btn-fail-levels").addEventListener("click", () => callbacks.onOpenLevels());
      byId("btn-fail-restart").addEventListener("click", () => callbacks.onRestartLevel());

      byId("btn-mute").addEventListener("click", () => callbacks.onToggleMute());
      byId("btn-restart").addEventListener("click", () => callbacks.onRestartLevel());
      byId("btn-pause").addEventListener("click", () => callbacks.onTogglePause());

      byId("btn-resume").addEventListener("click", () => callbacks.onResume());
      byId("btn-pause-restart").addEventListener("click", () => callbacks.onRestartLevel());
      byId("btn-pause-settings").addEventListener("click", () => callbacks.onOpenSettings());
      byId("btn-pause-levels").addEventListener("click", () => callbacks.onOpenLevels());
      byId("btn-pause-title").addEventListener("click", () => callbacks.onBackToTitle());

      byId("btn-complete-retry").addEventListener("click", () => callbacks.onRestartLevel());
      byId("btn-complete-next").addEventListener("click", () => callbacks.onNextLevel());

      byId("btn-victory-levels").addEventListener("click", () => callbacks.onOpenLevels());
      byId("btn-victory-replay").addEventListener("click", () => callbacks.onReplayExpedition());

      // Interactive mini-rotor alignment demo inside Instructions
      this._initInstSandbox(byId("btn-inst-ccw"), byId("btn-inst-cw"));
    }

    _initInstSandbox(btnCCW, btnCW) {
      const canvas = this.els.instRotorCanvas;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      let deg = 135;
      const targetDeg = 0;
      let dragging = false;
      let lastAng = 0;
      let moved = false;

      const draw = () => {
        const w = canvas.width;
        const h = canvas.height;
        const cx = w * 0.5;
        const cy = h * 0.5;
        ctx.clearRect(0, 0, w, h);

        const af = Cryo.Physics.computeRotorAirflow({
          angleDeg: deg,
          targetAngle: targetDeg,
          completed: false,
          spinBoost: 0
        });
        const speedMs = af.speedMult * 20.0;
        const atTgt = speedMs >= 16.0;

        // Backing disc
        ctx.fillStyle = "rgba(6, 18, 32, 0.92)";
        ctx.beginPath();
        ctx.arc(cx, cy, 52, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = atTgt ? "#5eead4" : "rgba(103, 232, 249, 0.38)";
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Target amber/emerald sweet-spot arc centered at 0° (UP)
        const span = (24 * Math.PI) / 180;
        ctx.strokeStyle = af.aligned ? "#5eead4" : "#fbbf24";
        ctx.lineWidth = af.aligned ? 7 : 5;
        ctx.beginPath();
        ctx.arc(cx, cy, 44, -Math.PI * 0.5 - span, -Math.PI * 0.5 + span);
        ctx.stroke();

        // Cup rotor
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((deg * Math.PI) / 180);
        for (let k = 0; k < 3; k++) {
          ctx.save();
          ctx.rotate((k * Math.PI * 2) / 3);
          ctx.strokeStyle = k === 0 && af.aligned ? "#5eead4" : "#e5b869";
          ctx.lineWidth = k === 0 ? 3.5 : 2.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -28);
          ctx.stroke();
          ctx.fillStyle = k === 0 ? "#fde68a" : "#67e8f9";
          ctx.beginPath();
          ctx.arc(0, -29, k === 0 ? 6.5 : 5, 0, Math.PI * 2);
          ctx.fill();
          if (k === 0) {
            ctx.fillStyle = af.aligned ? "#5eead4" : "#fef3c7";
            ctx.beginPath();
            ctx.moveTo(0, -45);
            ctx.lineTo(-5, -35);
            ctx.lineTo(5, -35);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();

        ctx.fillStyle = "#fef3c7";
        ctx.beginPath();
        ctx.arc(cx, cy, 5, 0, Math.PI * 2);
        ctx.fill();

        // Sync live demo stats
        if (this.els.instRotorDeg) this.els.instRotorDeg.textContent = `${Math.round(deg)}°`;
        if (this.els.instRotorMs) this.els.instRotorMs.textContent = `${speedMs.toFixed(1)} m/s`;
        if (this.els.instRotorFill) {
          this.els.instRotorFill.style.width = `${Math.min(100, (speedMs / 22) * 100).toFixed(1)}%`;
          this.els.instRotorFill.classList.toggle("ok", atTgt);
        }
        if (this.els.instRotorState) {
          this.els.instRotorState.textContent = atTgt ? "ALIGNED ✓" : "MISALIGNED";
          this.els.instRotorState.classList.toggle("ok", atTgt);
        }
      };

      const step = (deltaDeg) => {
        deg = Cryo.Physics.normalizeDeg(deg + deltaDeg);
        Cryo.Audio.unlock();
        Cryo.Audio.playRotorTick(deg / 360);
        draw();
      };

      const getAng = (ev) => {
        const r = canvas.getBoundingClientRect();
        return Math.atan2(ev.clientY - (r.top + r.height * 0.5), ev.clientX - (r.left + r.width * 0.5));
      };

      canvas.addEventListener("pointerdown", (ev) => {
        dragging = true;
        moved = false;
        lastAng = getAng(ev);
        canvas.setPointerCapture(ev.pointerId);
      });
      canvas.addEventListener("pointermove", (ev) => {
        if (!dragging) return;
        const a = getAng(ev);
        let d = a - lastAng;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        lastAng = a;
        if (Math.abs(d) > 0.01) moved = true;
        deg = Cryo.Physics.normalizeDeg(deg + (d * 180) / Math.PI);
        draw();
      });
      canvas.addEventListener("pointerup", () => {
        if (dragging && !moved) step(30);
        dragging = false;
      });
      if (btnCCW) btnCCW.addEventListener("click", () => step(-20));
      if (btnCW) btnCW.addEventListener("click", () => step(20));
      draw();
    }

    showScreen(state) {
      const S = Cryo.Config.STATE;
      this.els.screenTitle.classList.toggle("hidden", state !== S.TITLE);
      this.els.screenLevels.classList.toggle("hidden", state !== S.LEVEL_SELECT);
      this.els.screenInstructions.classList.toggle("hidden", state !== S.INSTRUCTIONS);
      this.els.screenSettings.classList.toggle("hidden", state !== S.SETTINGS);
      this.els.screenPause.classList.toggle("hidden", state !== S.PAUSED);
      this.els.screenComplete.classList.toggle("hidden", state !== S.LEVEL_COMPLETE);
      this.els.screenFailure.classList.toggle("hidden", state !== S.FAILURE);
      this.els.screenVictory.classList.toggle("hidden", state !== S.VICTORY);

      const showHud = state === S.PLAYING || state === S.PAUSED;
      this.els.hud.classList.toggle("hidden", !showHud);

      const showTouch = state === S.PLAYING && Cryo.Controls.isTouchDevice;
      this.els.touch.classList.toggle("hidden", !showTouch);

      // Reset inline confirm state whenever leaving settings
      if (state !== S.SETTINGS && this.els.resetConfirmActions) {
        this.els.resetConfirmActions.classList.add("hidden");
        this.els.resetBtn.classList.remove("hidden");
      }

      if (state !== S.PLAYING && this.els.balancedBanner) {
        this.els.balancedBanner.classList.add("hidden");
      }
      if (state !== S.PLAYING && this.els.rotorCoach) {
        this.els.rotorCoach.classList.add("hidden");
      }
    }

    updateRotorCoach(levelState, player, coachVisible, hasRotated, hasAligned) {
      if (!this.els.rotorCoach) return;
      this.els.rotorCoach.classList.toggle("hidden", !coachVisible);

      if (this.els.balancedBanner) {
        this.els.balancedBanner.classList.toggle(
          "hidden",
          !levelState.allTargetsAnnounced
        );
      }
      if (!coachVisible) return;

      const balancedCount = levelState.relays.filter((r) => r.atTarget || r.completed).length;
      const total = levelState.relays.length;

      this.els.coachStepRotate.classList.toggle("done", !!hasRotated || balancedCount > 0);
      this.els.coachStepAlign.classList.toggle("done", !!hasAligned || balancedCount > 0);
      this.els.coachStepBalance.classList.toggle("done", levelState.allGaugesAtTarget);

      if (levelState.allGaugesAtTarget) {
        this.els.coachMessage.textContent = "All wind gauges balanced! Enter the airlock or advance below.";
        this.els.coachDirection.classList.add("aligned");
        this.els.coachArrow.textContent = "✓";
        this.els.coachDirText.textContent = `${balancedCount} / ${total} BALANCED`;
        return;
      }

      // Pick nearest unbalanced relay to coach the player dynamically
      const px = player.x + player.w * 0.5;
      const py = player.y + player.h * 0.5;
      let focus = null;
      let bestDist = Infinity;
      for (let i = 0; i < levelState.relays.length; i++) {
        const r = levelState.relays[i];
        if (r.atTarget || r.completed) continue;
        const d = Math.hypot(r.x - px, r.y - 74 - py);
        if (d < bestDist) {
          bestDist = d;
          focus = r;
        }
      }

      if (!focus) return;
      const err = Cryo.Physics.shortestAngleDiffDeg(focus.targetAngle, focus.angleDeg);
      const absErr = Math.abs(Math.round(err));
      const gapMs = Math.max(0, focus.targetMs - (focus.currentSpeedMs || 0));

      if (!focus.aligned) {
        const turnCW = err < 0;
        this.els.coachMessage.textContent = `Adjust ${focus.label}: aim golden tip into the amber arc.`;
        this.els.coachDirection.classList.remove("aligned");
        this.els.coachArrow.textContent = turnCW ? "↻" : "↺";
        this.els.coachDirText.textContent = `${turnCW ? "TURN CW (C)" : "TURN CCW (Q)"} · ${absErr}°`;
      } else if (gapMs > 0.1) {
        this.els.coachMessage.textContent = `${focus.label} aligned! Open a linked valve or spin to boost speed.`;
        this.els.coachDirection.classList.remove("aligned");
        this.els.coachArrow.textContent = "▲";
        this.els.coachDirText.textContent = `NEED +${gapMs.toFixed(1)} m/s`;
      } else {
        this.els.coachMessage.textContent = `${focus.label} balanced! ${total - balancedCount} tower(s) remaining.`;
        this.els.coachDirection.classList.add("aligned");
        this.els.coachArrow.textContent = "✓";
        this.els.coachDirText.textContent = `${balancedCount} / ${total} BALANCED`;
      }
    }

    updateMenuMeta(saveData) {
      const mainLevels = Cryo.Levels.all.filter((l) => !l.isTutorial);
      const total = mainLevels.length;
      let done = 0;
      let nextLabel = "START TUTORIAL";
      let foundMain = false;

      const tutLvl = Cryo.Levels.all.find((l) => l.isTutorial);
      const tutDone = tutLvl && saveData.levels[tutLvl.id] && saveData.levels[tutLvl.id].completed;

      mainLevels.forEach((lvl) => {
        if (saveData.levels[lvl.id] && saveData.levels[lvl.id].completed) {
          done++;
        } else if (!foundMain && tutDone) {
          nextLabel = `RESUME BAY 0${lvl.id}`;
          foundMain = true;
        }
      });
      if (tutDone && done === total) {
        nextLabel = "REPLAY BAY 01";
      } else if (tutDone && !foundMain) {
        nextLabel = "START BAY 01";
      }

      if (this.els.menuLevelsMeta) {
        this.els.menuLevelsMeta.textContent = `${done} / ${total}`;
      }
      if (this.els.menuPlayMeta) {
        this.els.menuPlayMeta.textContent = nextLabel;
      }
    }

    syncSettingsUI(saveData) {
      const audioOn = !saveData.muted;
      this.els.toggleAudio.classList.toggle("active", audioOn);
      this.els.toggleAudio.setAttribute("aria-checked", audioOn ? "true" : "false");

      const volPct = Math.round((saveData.volume !== undefined ? saveData.volume : 0.85) * 100);
      this.els.rangeVolume.value = String(volPct);
      this.els.volumeValue.textContent = `${volPct}%`;

      const density = saveData.particles || "standard";
      document.querySelectorAll("[data-particles]").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-particles") === density);
      });

      const shakeOn = saveData.shake !== false;
      this.els.toggleShake.classList.toggle("active", shakeOn);
      this.els.toggleShake.setAttribute("aria-checked", shakeOn ? "true" : "false");

      const hintsOn = saveData.showHints !== false;
      this.els.toggleHints.classList.toggle("active", hintsOn);
      this.els.toggleHints.setAttribute("aria-checked", hintsOn ? "true" : "false");
      if (this.els.keyHint) {
        this.els.keyHint.classList.toggle("hidden", !hintsOn);
      }

      this.setMutedIcon(!!saveData.muted);
    }

    setupLevelHud(levelState) {
      this.els.levelBadge.textContent = levelState.level.code;
      this.els.levelName.textContent = levelState.level.name;
      this.els.pauseSector.textContent = `${levelState.level.code} — ${levelState.level.name}`;

      // Rebuild hull integrity pips (3 cells)
      if (this.els.hullPips) {
        this.els.hullPips.innerHTML = "";
        for (let i = 0; i < 3; i++) {
          const cell = document.createElement("span");
          cell.className = "hull-cell active";
          this.els.hullPips.appendChild(cell);
        }
      }

      // Show sector stability time limit if configured
      if (this.els.timeLimit) {
        const lim = levelState.level.timeLimit;
        if (lim) {
          this.els.timeLimit.classList.remove("hidden");
          const mm = String(Math.floor(lim / 60)).padStart(2, "0");
          const ss = String(Math.floor(lim % 60)).padStart(2, "0");
          this.els.timeLimit.textContent = `/ ${mm}:${ss}`;
          this.els.timeLimit.classList.remove("warn");
        } else {
          this.els.timeLimit.classList.add("hidden");
        }
      }

      // Rebuild relay pips
      this.els.relayPips.innerHTML = "";
      for (let i = 0; i < levelState.relays.length; i++) {
        const pip = document.createElement("span");
        pip.className = "pip relay";
        this.els.relayPips.appendChild(pip);
      }

      // Rebuild cryo core pips
      this.els.corePips.innerHTML = "";
      for (let i = 0; i < levelState.cores.length; i++) {
        const pip = document.createElement("span");
        pip.className = "pip core";
        this.els.corePips.appendChild(pip);
      }

      // Build individual wind-speed gauge cards for every tower in this sector
      this._towerGaugeNodes = [];
      if (this.els.towerGauges) {
        this.els.towerGauges.innerHTML = "";
        for (let i = 0; i < levelState.relays.length; i++) {
          const r = levelState.relays[i];
          const card = document.createElement("div");
          card.className = "tg-card";
          const targetPct = Math.round(
            Math.max(0.08, Math.min(0.96, (r.targetMs || 18) / (r.maxMs || 28))) * 100
          );
          card.innerHTML = `
            <div class="tg-top">
              <span class="tg-name">${r.label}</span>
              <span class="tg-state">LOW</span>
            </div>
            <div class="tg-track">
              <div class="tg-fill"></div>
              <div class="tg-target-mark" style="left: ${targetPct}%"></div>
            </div>
            <div class="tg-vals">
              <span class="tg-curr">0.0</span>
              <span class="tg-tgt">/ ${(r.targetMs || 18).toFixed(1)} m/s</span>
            </div>
          `;
          this.els.towerGauges.appendChild(card);
          this._towerGaugeNodes.push({
            card,
            state: card.querySelector(".tg-state"),
            fill: card.querySelector(".tg-fill"),
            mark: card.querySelector(".tg-target-mark"),
            curr: card.querySelector(".tg-curr"),
            tgt: card.querySelector(".tg-tgt")
          });
        }
        const badge = document.createElement("div");
        badge.className = "tg-all-ok hidden";
        badge.textContent = "ALL TARGETS OK";
        this.els.towerGauges.appendChild(badge);
        this._allTargetsBadge = badge;
      }
    }

    updateHud(levelState, player, elapsedTime, interaction, hull = 3) {
      this.els.windSpeed.textContent = player.windMs.toFixed(1);
      this.els.rpm.textContent = Math.round(player.rpm).toString();
      this.els.timer.textContent = formatTime(elapsedTime);

      // Update hull integrity cells
      if (this.els.hullPips) {
        const cells = this.els.hullPips.children;
        for (let i = 0; i < cells.length; i++) {
          const active = i < hull;
          cells[i].classList.toggle("active", active && hull > 1);
          cells[i].classList.toggle("danger", active && hull === 1);
        }
      }

      // Warn on approaching stability timer limit
      if (this.els.timeLimit && levelState.level.timeLimit) {
        const rem = levelState.level.timeLimit - elapsedTime;
        this.els.timeLimit.classList.toggle("warn", rem <= 25);
      }

      // Live ambient pressure fluctuation warning / delta pill
      if (this.els.envPill && levelState.pressureWave) {
        const pw = levelState.pressureWave;
        this.els.envPill.classList.toggle("hidden", !pw.enabled || levelState.allTargetsAnnounced);
        if (pw.enabled && !levelState.allTargetsAnnounced) {
          if (pw.phase === "warning") {
            this.els.envPill.className = "hud-panel hud-env-pill warning";
            const nextLbl = pw.nextState === "high" ? "SURGE" : pw.nextState === "low" ? "DROP" : "NORM";
            this.els.envText.textContent = `${nextLbl} ${pw.countdown.toFixed(1)}s`;
          } else if (pw.state === "low") {
            this.els.envPill.className = "hud-panel hud-env-pill low";
            this.els.envText.textContent = `LOW ${pw.deltaMs.toFixed(1)} m/s`;
          } else if (pw.state === "high") {
            this.els.envPill.className = "hud-panel hud-env-pill high";
            this.els.envText.textContent = `HIGH +${pw.deltaMs.toFixed(1)} m/s`;
          } else {
            this.els.envPill.className = "hud-panel hud-env-pill";
            this.els.envText.textContent = `${levelState.networkPressure || 100} kPa`;
          }
        }
      }

      // Live EMP pulse countdown / lock indicator pill
      if (this.els.empPill && levelState.emp) {
        const emp = levelState.emp;
        this.els.empPill.classList.toggle("hidden", !emp.enabled || levelState.allTargetsAnnounced);
        if (emp.enabled && !levelState.allTargetsAnnounced) {
          let lockedObj = null;
          if (emp.activeTarget) {
            const list = emp.activeTarget.type === "rotor" ? levelState.relays : levelState.switches;
            const found = list.find((o) => o.id === emp.activeTarget.id);
            if (found && found.empLockTimer > 0) lockedObj = found;
          }
          if (emp.phase === "warning") {
            this.els.empPill.className = "hud-panel hud-emp-pill warning";
            this.els.empText.textContent = `EMP WARN ${emp.countdown.toFixed(1)}s`;
          } else if (lockedObj) {
            this.els.empPill.className = "hud-panel hud-emp-pill locked";
            this.els.empText.textContent = `LOCK ${lockedObj.label} ${lockedObj.empLockTimer.toFixed(1)}s`;
          } else {
            this.els.empPill.className = "hud-panel hud-emp-pill";
            this.els.empText.textContent = `EMP IN ${Math.max(0, emp.countdown).toFixed(1)}s`;
          }
        }
      }

      // Live rotor/valve interaction telemetry pill (hide cleanly when Balanced Banner shows)
      if (this.els.interPill) {
        if (interaction && interaction.timer > 0 && !levelState.allTargetsAnnounced) {
          this.els.interLabel.textContent = interaction.label;
          this.els.interAngle.textContent = interaction.angleText;
          this.els.interStatus.textContent = interaction.status;
          this.els.interDot.style.background = interaction.color;
          this.els.interDot.style.boxShadow = `0 0 9px ${interaction.color}`;
          this.els.interStatus.style.color = interaction.color;
          this.els.interPill.classList.add("visible");
        } else {
          this.els.interPill.classList.remove("visible");
        }
      }

      // Pulse meter
      const ready = player.pulseCooldown <= 0;
      const frac = ready
        ? 1
        : 1 - player.pulseCooldown / Cryo.Config.PLAYER.PULSE_COOLDOWN;
      this.els.pulseFill.style.width = `${Math.round(frac * 100)}%`;
      this.els.pulseFill.classList.toggle("charging", !ready);
      this.els.pulseLabel.textContent = ready ? "READY" : "CHARGE";

      // Mode pill
      if (player.sailOpen) {
        this.els.modeDot.className = "mode-dot sail";
        this.els.modeText.textContent = "SAIL";
      } else if (player.anchorActive) {
        this.els.modeDot.className = "mode-dot anchor";
        this.els.modeText.textContent = "ANCHOR";
      } else {
        this.els.modeDot.className = "mode-dot";
        this.els.modeText.textContent = player.grounded ? "GROUND" : "AIR";
      }

      // Pips
      const rPips = this.els.relayPips.children;
      for (let i = 0; i < rPips.length && i < levelState.relays.length; i++) {
        rPips[i].classList.toggle("active", levelState.relays[i].completed);
      }
      const cPips = this.els.corePips.children;
      for (let i = 0; i < cPips.length && i < levelState.cores.length; i++) {
        cPips[i].classList.toggle("active", levelState.cores[i].collected);
      }

      // Update every individual tower wind-speed gauge card
      if (this._towerGaugeNodes) {
        for (let i = 0; i < this._towerGaugeNodes.length && i < levelState.relays.length; i++) {
          const r = levelState.relays[i];
          const node = this._towerGaugeNodes[i];
          const maxMs = r.maxMs || 28;
          const targetMs = r.targetMs || 18;
          const currMs = r.currentSpeedMs !== undefined ? r.currentSpeedMs : 0;
          const pct = Math.max(0, Math.min(100, (currMs / maxMs) * 100));
          const targetPct = Math.max(8, Math.min(96, (targetMs / maxMs) * 100));

          node.card.classList.toggle("at-target", !!r.atTarget);
          node.fill.style.width = `${pct.toFixed(1)}%`;
          node.fill.className = r.atTarget
            ? "tg-fill ok"
            : currMs >= targetMs * 0.72
              ? "tg-fill warn"
              : "tg-fill";
          node.mark.style.left = `${targetPct.toFixed(1)}%`;
          node.curr.textContent = currMs.toFixed(1);
          node.tgt.textContent = `/ ${targetMs.toFixed(1)}`;
          node.state.textContent = r.completed
            ? "LOCK"
            : r.atTarget
              ? `${r.pressureKpa || 100}kPa ✓`
              : `${r.pressureKpa || 100}kPa`;
        }
        if (this._allTargetsBadge) {
          this._allTargetsBadge.classList.toggle("hidden", !levelState.allGaugesAtTarget);
        }
      }

      // Live rotating Anemometer Dial canvas
      this._drawDial(player);
    }

    _drawDial(player) {
      const ctx = this.dialCtx;
      if (!ctx) return;
      const w = 96;
      const h = 96;
      const cx = w * 0.5;
      const cy = h * 0.5;
      ctx.clearRect(0, 0, w, h);

      // Outer brass bezel
      ctx.fillStyle = "rgba(8, 22, 36, 0.9)";
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#e5b869";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.stroke();

      // Compass tick marks
      ctx.strokeStyle = "rgba(148, 224, 245, 0.42)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const inner = i % 3 === 0 ? 31 : 35;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
        ctx.lineTo(cx + Math.cos(ang) * 39, cy + Math.sin(ang) * 39);
        ctx.stroke();
      }

      // Spinning anemometer cups inside dial
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(player.rotorAngle);
      for (let i = 0; i < 3; i++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.strokeStyle = "rgba(229, 184, 105, 0.85)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -18);
        ctx.stroke();
        ctx.fillStyle = "#67e8f9";
        ctx.beginPath();
        ctx.arc(0, -19, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Live local wind vector needle
      const wind = player.localWind || { wx: 0, wy: 0, speed: 0 };
      if (wind.speed > 18) {
        const ang = Math.atan2(wind.wy, wind.wx);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.fillStyle = "#5eead4";
        ctx.beginPath();
        ctx.moveTo(31, 0);
        ctx.lineTo(20, -4.5);
        ctx.lineTo(20, 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Center rivet
      ctx.fillStyle = "#fef3c7";
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    setMutedIcon(muted) {
      this.els.volWaves.classList.toggle("hidden", muted);
      this.els.volMute1.classList.toggle("hidden", !muted);
      this.els.volMute2.classList.toggle("hidden", !muted);
    }

    showToast(message, duration = 2200) {
      if (this.toastTimer) clearTimeout(this.toastTimer);
      this.els.toast.textContent = message;
      this.els.toast.classList.add("visible");
      this.toastTimer = setTimeout(() => {
        this.els.toast.classList.remove("visible");
      }, duration);
    }

    isLevelUnlocked(level, saveData) {
      if (level.isTutorial || level.id <= 1) return true;
      const prevRec = saveData.levels[level.id - 1];
      return !!(prevRec && prevRec.completed);
    }

    renderLevelSelect(saveData) {
      const grid = this.els.levelGrid;
      grid.innerHTML = "";
      let completedCount = 0;
      let unlockedCount = 0;
      let totalBestTime = 0;
      const mainTotal = Cryo.Levels.all.filter((l) => !l.isTutorial).length;

      Cryo.Levels.all.forEach((lvl, idx) => {
        const theme = Cryo.Config.THEMES[lvl.theme];
        const rec = saveData.levels[lvl.id] || {};
        const unlocked = this.isLevelUnlocked(lvl, saveData);
        if (rec.completed && !lvl.isTutorial) {
          completedCount++;
          if (rec.bestTime) totalBestTime += rec.bestTime;
        }
        if (unlocked && !lvl.isTutorial) unlockedCount++;

        const statusTag = !unlocked
          ? "LOCKED"
          : rec.completed
            ? (lvl.isTutorial ? "CLEARED" : "CALIBRATED")
            : (lvl.isTutorial ? "TRAINING" : "READY");

        const card = document.createElement("button");
        card.type = "button";
        card.disabled = !unlocked;
        card.setAttribute("aria-disabled", unlocked ? "false" : "true");
        card.className =
          "level-card" +
          (rec.completed ? " completed" : "") +
          (!unlocked ? " locked" : "");
        card.innerHTML = `
          <div class="level-card-swatch" style="background: ${unlocked ? theme.swatch : "#334155"}"></div>
          <div class="level-card-top">
            <span class="level-num">${lvl.code}</span>
            <span class="level-status-tag">${statusTag}</span>
          </div>
          <div class="level-card-name">${lvl.name}</div>
          <div class="level-card-desc">${unlocked ? lvl.description : `Complete SECTOR ${String(lvl.id - 1).padStart(2, "0")} to unlock this bay.`}</div>
          <div class="level-card-meta">
            <span>◆ ${rec.bestCores || 0}/${lvl.cores.length}</span>
            <span>${rec.bestTime ? formatTime(rec.bestTime) : (unlocked ? "--:--.-" : "LOCKED")}</span>
          </div>
        `;
        if (unlocked) {
          card.addEventListener("click", () => this.callbacks.onSelectLevel(idx));
        }
        grid.appendChild(card);
      });

      const bestStr = totalBestTime > 0 ? ` · Best Total ${formatTime(totalBestTime)}` : "";
      this.els.totalProgress.textContent = `${completedCount} / ${mainTotal} Complete · ${unlockedCount} Unlocked${bestStr}`;
    }

    showLevelComplete(level, stats, isLastLevel, unlockedLabel) {
      this.els.completeSector.textContent = `${level.code} CALIBRATED`;
      this.els.completeName.textContent = level.name;
      this.els.completeTime.textContent = formatTime(stats.time);
      this.els.completeCores.textContent = `${stats.cores} / ${level.cores.length}`;
      this.els.completeRpm.textContent = Math.round(stats.peakRpm).toString();
      this.els.completeScore.textContent = stats.score.toLocaleString();
      this.els.completeNewBest.classList.toggle("hidden", !stats.isNewBest);
      if (this.els.completeUnlocked) {
        if (unlockedLabel) {
          this.els.completeUnlocked.textContent = `UNLOCKED: ${unlockedLabel}`;
          this.els.completeUnlocked.classList.remove("hidden");
        } else {
          this.els.completeUnlocked.classList.add("hidden");
        }
      }
      this.els.completeNextBtn.textContent = isLastLevel ? "VIEW SUMMARY →" : "NEXT LEVEL →";
    }

    showVictory(summary) {
      this.els.victoryTime.textContent = formatTime(summary.totalTime);
      this.els.victoryCores.textContent = `${summary.totalCores} / ${summary.maxCores}`;
      this.els.victoryRpm.textContent = Math.round(summary.peakRpm).toString();
      this.els.victoryScore.textContent = summary.totalScore.toLocaleString();
    }

    showFailure(info) {
      this.els.failReason.textContent = info.reason;
      this.els.failDesc.textContent = info.description;
      this.els.failTowers.textContent = `${info.towersBalanced} / ${info.totalTowers}`;
      this.els.failTime.textContent = formatTime(info.time);
      this.els.failEmp.textContent = String(info.empLocks);
      this.els.failHits.textContent = String(info.hazardHits);
    }
  }

  Cryo.UI = new UIManager();
  Cryo.UI.formatTime = formatTime;
})(window);
