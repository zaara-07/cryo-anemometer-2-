/* ==========================================================================
   Cryo Anemometer — Input & Controls Manager
   Handles keyboard, touch buttons, edge-triggered actions, and preventDefault.
   ========================================================================== */
(function (global) {
  "use strict";

  const Cryo = (global.Cryo = global.Cryo || {});

  const BLOCKED_KEYS = new Set([
    "ArrowUp",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "Space"
  ]);

  class ControlsManager {
    constructor() {
      this.keys = new Set();
      this.touch = {
        left: false,
        right: false,
        down: false,
        jump: false,
        sail: false,
        pulse: false
      };

      this.jumpPressed = false;
      this.jumpReleased = false;
      this.pulsePressed = false;
      this.pausePressed = false;
      this.restartPressed = false;
      this.mutePressed = false;

      this._prevJumpHeld = false;
      this._prevPulseHeld = false;
      this._bound = false;
    }

    attach() {
      if (this._bound) return;
      this._bound = true;

      global.addEventListener("keydown", (e) => {
        const code = e.code;
        if (BLOCKED_KEYS.has(code)) {
          e.preventDefault();
        }
        Cryo.Audio.unlock();

        if (!this.keys.has(code)) {
          if (code === "Escape" || code === "KeyP") {
            this.pausePressed = true;
          } else if (code === "KeyR") {
            this.restartPressed = true;
          } else if (code === "KeyM") {
            this.mutePressed = true;
          }
        }

        this.keys.add(code);
      });

      global.addEventListener("keyup", (e) => {
        this.keys.delete(e.code);
      });

      global.addEventListener("blur", () => {
        this.clearAll();
      });

      // Touch buttons
      const touchButtons = document.querySelectorAll("[data-touch]");
      touchButtons.forEach((btn) => {
        const action = btn.getAttribute("data-touch");
        const onStart = (ev) => {
          ev.preventDefault();
          Cryo.Audio.unlock();
          this.touch[action] = true;
          btn.classList.add("active");
        };
        const onEnd = (ev) => {
          ev.preventDefault();
          this.touch[action] = false;
          btn.classList.remove("active");
        };
        btn.addEventListener("pointerdown", onStart);
        btn.addEventListener("pointerup", onEnd);
        btn.addEventListener("pointercancel", onEnd);
        btn.addEventListener("pointerleave", onEnd);
      });

      // Detect touch device
      const isCoarse =
        global.matchMedia && global.matchMedia("(pointer: coarse)").matches;
      this.isTouchDevice = isCoarse || "ontouchstart" in global;
    }

    clearAll() {
      this.keys.clear();
      Object.keys(this.touch).forEach((k) => {
        this.touch[k] = false;
      });
      this._prevJumpHeld = false;
      this._prevPulseHeld = false;
      this.jumpPressed = false;
      this.jumpReleased = false;
      this.pulsePressed = false;
    }

    isLeft() {
      return (
        this.keys.has("ArrowLeft") ||
        this.keys.has("KeyA") ||
        this.touch.left
      );
    }

    isRight() {
      return (
        this.keys.has("ArrowRight") ||
        this.keys.has("KeyD") ||
        this.touch.right
      );
    }

    isDown() {
      return (
        this.keys.has("ArrowDown") ||
        this.keys.has("KeyS") ||
        this.touch.down
      );
    }

    isJumpHeld() {
      return (
        this.keys.has("Space") ||
        this.keys.has("ArrowUp") ||
        this.keys.has("KeyW") ||
        this.touch.jump
      );
    }

    isSailHeld() {
      return (
        this.keys.has("ShiftLeft") ||
        this.keys.has("ShiftRight") ||
        this.keys.has("KeyZ") ||
        this.keys.has("KeyK") ||
        this.touch.sail
      );
    }

    isPulseHeld() {
      return (
        this.keys.has("KeyE") ||
        this.keys.has("KeyX") ||
        this.keys.has("KeyF") ||
        this.keys.has("KeyJ") ||
        this.touch.pulse
      );
    }

    /**
     * Call once per fixed simulation step to latch edge-triggered events.
     */
    sampleStep() {
      const jumpHeld = this.isJumpHeld();
      this.jumpPressed = jumpHeld && !this._prevJumpHeld;
      this.jumpReleased = !jumpHeld && this._prevJumpHeld;
      this._prevJumpHeld = jumpHeld;

      const pulseHeld = this.isPulseHeld();
      this.pulsePressed = pulseHeld && !this._prevPulseHeld;
      this._prevPulseHeld = pulseHeld;
    }

    consumeSystemActions() {
      const actions = {
        pause: this.pausePressed,
        restart: this.restartPressed,
        mute: this.mutePressed
      };
      this.pausePressed = false;
      this.restartPressed = false;
      this.mutePressed = false;
      return actions;
    }
  }

  Cryo.Controls = new ControlsManager();
})(window);
