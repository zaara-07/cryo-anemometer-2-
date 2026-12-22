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
        screenVictory: byId("screen-victory"),

        menuPlayMeta: byId("menu-play-meta"),
        menuLevelsMeta: byId("menu-levels-meta"),

        dialCanvas: byId("anemometer-dial"),
        windSpeed: byId("hud-wind-speed"),
        rpm: byId("hud-rpm"),
        pulseFill: byId("hud-pulse-fill"),
        pulseLabel: byId("hud-pulse-label"),

        levelBadge: byId("hud-level-badge"),
        levelName: byId("hud-level-name"),
        relayPips: byId("hud-relay-pips"),
        corePips: byId("hud-core-pips"),
        towerGauges: byId("hud-tower-gauges"),
        timer: byId("hud-timer"),
        modeDot: byId("hud-mode-dot"),
        modeText: byId("hud-mode-text"),
        interPill: byId("hud-interaction"),
        interDot: byId("hud-inter-dot"),
        interLabel: byId("hud-inter-label"),
        interAngle: byId("hud-inter-angle"),
        interStatus: byId("hud-inter-status"),
        toast: byId("hud-toast"),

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
        completeNextBtn: byId("btn-complete-next"),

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
    }

    showScreen(state) {
      const S = Cryo.Config.STATE;
      this.els.screenTitle.classList.toggle("hidden", state !== S.TITLE);
      this.els.screenLevels.classList.toggle("hidden", state !== S.LEVEL_SELECT);
      this.els.screenInstructions.classList.toggle("hidden", state !== S.INSTRUCTIONS);
      this.els.screenSettings.classList.toggle("hidden", state !== S.SETTINGS);
      this.els.screenPause.classList.toggle("hidden", state !== S.PAUSED);
      this.els.screenComplete.classList.toggle("hidden", state !== S.LEVEL_COMPLETE);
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

    updateHud(levelState, player, elapsedTime, interaction) {
      this.els.windSpeed.textContent = player.windMs.toFixed(1);
      this.els.rpm.textContent = Math.round(player.rpm).toString();
      this.els.timer.textContent = formatTime(elapsedTime);

      // Live rotor/valve interaction telemetry pill
      if (this.els.interPill) {
        if (interaction && interaction.timer > 0) {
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
          node.tgt.textContent = `/ ${targetMs.toFixed(1)} m/s`;
          node.state.textContent = r.completed ? "LOCK" : (r.atTarget ? "OK" : "TGT");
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

    renderLevelSelect(saveData) {
      const grid = this.els.levelGrid;
      grid.innerHTML = "";
      let completedCount = 0;
      const mainTotal = Cryo.Levels.all.filter((l) => !l.isTutorial).length;

      Cryo.Levels.all.forEach((lvl, idx) => {
        const theme = Cryo.Config.THEMES[lvl.theme];
        const rec = saveData.levels[lvl.id] || {};
        if (rec.completed && !lvl.isTutorial) completedCount++;

        const statusTag = rec.completed
          ? (lvl.isTutorial ? "CLEARED" : "CALIBRATED")
          : (lvl.isTutorial ? "TRAINING" : "READY");

        const card = document.createElement("button");
        card.type = "button";
        card.className = "level-card" + (rec.completed ? " completed" : "");
        card.innerHTML = `
          <div class="level-card-swatch" style="background: ${theme.swatch}"></div>
          <div class="level-card-top">
            <span class="level-num">${lvl.code}</span>
            <span class="level-status-tag">${statusTag}</span>
          </div>
          <div class="level-card-name">${lvl.name}</div>
          <div class="level-card-desc">${lvl.description}</div>
          <div class="level-card-meta">
            <span>◆ ${rec.bestCores || 0}/${lvl.cores.length}</span>
            <span>${rec.bestTime ? formatTime(rec.bestTime) : "--:--.-"}</span>
          </div>
        `;
        card.addEventListener("click", () => this.callbacks.onSelectLevel(idx));
        grid.appendChild(card);
      });

      this.els.totalProgress.textContent = `${completedCount} / ${mainTotal} Sectors Complete`;
    }

    showLevelComplete(level, stats, isLastLevel) {
      this.els.completeSector.textContent = `${level.code} CALIBRATED`;
      this.els.completeName.textContent = level.name;
      this.els.completeTime.textContent = formatTime(stats.time);
      this.els.completeCores.textContent = `${stats.cores} / ${level.cores.length}`;
      this.els.completeRpm.textContent = Math.round(stats.peakRpm).toString();
      this.els.completeScore.textContent = stats.score.toLocaleString();
      this.els.completeNewBest.classList.toggle("hidden", !stats.isNewBest);
      this.els.completeNextBtn.textContent = isLastLevel ? "VIEW SUMMARY →" : "NEXT SECTOR →";
    }

    showVictory(summary) {
      this.els.victoryTime.textContent = formatTime(summary.totalTime);
      this.els.victoryCores.textContent = `${summary.totalCores} / ${summary.maxCores}`;
      this.els.victoryRpm.textContent = Math.round(summary.peakRpm).toString();
      this.els.victoryScore.textContent = summary.totalScore.toLocaleString();
    }
  }

  Cryo.UI = new UIManager();
  Cryo.UI.formatTime = formatTime;
})(window);
