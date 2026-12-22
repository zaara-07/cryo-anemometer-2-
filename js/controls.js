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
      this.hintsPressed = false;
      this.nextPressed = false;

      // Mouse / pointer state for interactive rotors & valves
      this.mouse = {
        x: 0,
        y: 0,
        inside: false,
        down: false,
        justPressed: false,
        justReleased: false,
        wheelDelta: 0
      };

      this._prevJumpHeld = false;
      this._prevPulseHeld = false;
      this._bound = false;
      this._canvas = null;
    }

    attach(canvas) {
      if (this._bound) return;
      this._bound = true;
      this._canvas = canvas || document.getElementById("game-canvas");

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
          } else if (code === "KeyH") {
            this.hintsPressed = true;
          } else if (code === "KeyN") {
            this.nextPressed = true;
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

      // Pointer / Mouse controls for rotating cup rotors & valves
      if (this._canvas) {
        const updateCoords = (ev) => {
          const rect = this._canvas.getBoundingClientRect();
          this.mouse.x = ev.clientX - rect.left;
          this.mouse.y = ev.clientY - rect.top;
          this.mouse.inside = true;
        };

        this._canvas.addEventListener("pointermove", (ev) => {
          updateCoords(ev);
        });

        this._canvas.addEventListener("pointerdown", (ev) => {
          if (ev.button !== 0 && ev.pointerType === "mouse") return;
          updateCoords(ev);
          Cryo.Audio.unlock();
          this.mouse.down = true;
          this.mouse.justPressed = true;
        });

        global.addEventListener("pointerup", () => {
          if (this.mouse.down) {
            this.mouse.down = false;
            this.mouse.justReleased = true;
          }
        });

        this._canvas.addEventListener("pointerleave", () => {
          this.mouse.inside = false;
        });

        this._canvas.addEventListener(
          "wheel",
          (ev) => {
            updateCoords(ev);
            if (Math.abs(ev.deltaY) > 0) {
              this.mouse.wheelDelta += Math.sign(ev.deltaY);
              ev.preventDefault();
            }
          },
          { passive: false }
        );
      }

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
      this.mouse.down = false;
      this.mouse.justPressed = false;
      this.mouse.justReleased = false;
      this.mouse.wheelDelta = 0;
    }

    isRotateCCW() {
      return this.keys.has("KeyQ") || this.keys.has("BracketLeft");
    }

    isRotateCW() {
      return this.keys.has("KeyC") || this.keys.has("BracketRight");
    }

    consumeMouseEvents() {
      const ev = {
        x: this.mouse.x,
        y: this.mouse.y,
        inside: this.mouse.inside,
        down: this.mouse.down,
        justPressed: this.mouse.justPressed,
        justReleased: this.mouse.justReleased,
        wheelDelta: this.mouse.wheelDelta
      };
      this.mouse.justPressed = false;
      this.mouse.justReleased = false;
      this.mouse.wheelDelta = 0;
      return ev;
    }

    setCursor(style) {
      if (this._canvas && this._canvas.style.cursor !== style) {
        this._canvas.style.cursor = style;
      }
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
        mute: this.mutePressed,
        hints: this.hintsPressed,
        next: this.nextPressed
      };
      this.pausePressed = false;
      this.restartPressed = false;
      this.mutePressed = false;
      this.hintsPressed = false;
      this.nextPressed = false;
      return actions;
    }
  }

  Cryo.Controls = new ControlsManager();
})(window);
