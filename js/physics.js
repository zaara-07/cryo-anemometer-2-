/* ==========================================================================
   Cryo Anemometer — Wind Field & Rigid-Body Platformer Physics Engine
   ========================================================================== */
(function (global) {
  "use strict";

  const Cryo = (global.Cryo = global.Cryo || {});

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function moveTowards(current, target, maxDelta) {
    if (Math.abs(target - current) <= maxDelta) return target;
    return current + Math.sign(target - current) * maxDelta;
  }

  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  /**
   * Computes current multiplier and active direction vector for a wind zone.
   */
  function getWindZoneState(zone, time, switchStates, valveAngles) {
    let dirX = zone.vx || 0;
    let dirY = zone.vy || 0;
    let strength = 1;
    let phase = 0; // 0..1 visual indicator
    let active = true;

    if (zone.switchId) {
      const toggled = !!switchStates[zone.switchId];
      if (zone.switchBehavior === "invert") {
        if (toggled) {
          dirX = zone.altVx !== undefined ? zone.altVx : -dirX;
          dirY = zone.altVy !== undefined ? zone.altVy : -dirY;
        }
      } else if (zone.switchBehavior === "enable") {
        active = toggled;
        if (!active) strength = 0;
      } else if (zone.switchBehavior === "disable") {
        active = !toggled;
        if (!active) strength = 0;
      }

      // Apply fine angular steering from rotatable manifold valve (-90..+90 deg)
      if (active && valveAngles && valveAngles[zone.switchId] !== undefined) {
        const vDeg = valveAngles[zone.switchId];
        const steerRad = (clamp(vDeg, -90, 90) * 0.32 * Math.PI) / 180;
        const cos = Math.cos(steerRad);
        const sin = Math.sin(steerRad);
        const rx = dirX * cos - dirY * sin;
        const ry = dirX * sin + dirY * cos;
        dirX = rx;
        dirY = ry;
      }
    }

    if (active && zone.mode === "pulse") {
      const period = zone.period || 4.2;
      const offset = zone.offset || 0;
      const duty = zone.duty || 0.58;
      const p = ((time + offset) % period) / period;
      phase = p;
      // Smooth ramp up and down
      if (p < duty) {
        const edge = Math.min(p / 0.1, (duty - p) / 0.1, 1);
        strength = 0.25 + 0.75 * edge;
      } else {
        strength = 0.08;
      }
    } else if (active && zone.mode === "alternating") {
      const period = zone.period || 5.4;
      const offset = zone.offset || 0;
      const p = ((time + offset) % period) / period;
      phase = p;
      const sign = p < 0.5 ? 1 : -1;
      const localP = p < 0.5 ? p * 2 : (p - 0.5) * 2;
      // Brief calm transition at edges so player reads the shift
      const ramp = Math.min(localP / 0.12, (1 - localP) / 0.12, 1);
      dirX *= sign;
      dirY *= sign;
      strength = ramp;
    }

    return { vx: dirX * strength, vy: dirY * strength, strength, active, phase };
  }

  /**
   * Evaluates combined wind velocity at world coordinates (x, y).
   */
  function evaluateWindAt(x, y, levelState, time) {
    let wx = levelState.level.baseWind ? levelState.level.baseWind.x : 0;
    let wy = levelState.level.baseWind ? levelState.level.baseWind.y : 0;
    let inZone = false;
    let maxZoneStrength = 0;

    // Gentle natural atmospheric gusting on base wind
    const gust = 1 + Math.sin(time * 0.9 + x * 0.002) * 0.14 + Math.cos(time * 1.7) * 0.07;
    wx *= gust;
    wy *= gust;

    const zones = levelState.windZones;
    for (let i = 0; i < zones.length; i++) {
      const z = zones[i];
      if (z.shape === "vortex") {
        const dx = x - z.cx;
        const dy = y - z.cy;
        const dist = Math.hypot(dx, dy);
        if (dist < z.r && dist > 6) {
          const zState = getWindZoneState(z, time, levelState.switchStates, levelState.valveAngles);
          if (!zState.active) continue;
          const falloff = 1 - Math.pow(dist / z.r, 1.5);
          const spin = z.spin || 1;
          const tx = (-dy / dist) * spin;
          const ty = (dx / dist) * spin;
          const mag = (z.power || 420) * falloff * zState.strength;
          // Slight inward pull so players ride cleanly around the ring
          wx += tx * mag - (dx / dist) * (z.pull || 65) * falloff;
          wy += ty * mag - (dy / dist) * (z.pull || 65) * falloff;
          inZone = true;
          maxZoneStrength = Math.max(maxZoneStrength, zState.strength);
        }
      } else {
        if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
          const zState = getWindZoneState(z, time, levelState.switchStates, levelState.valveAngles);
          if (zState.strength <= 0.01) continue;
          // Soft edge feathering
          const edgeX = Math.min(x - z.x, z.x + z.w - x, 24) / 24;
          const edgeY = Math.min(y - z.y, z.y + z.h - y, 24) / 24;
          const feather = Math.max(0.25, Math.min(edgeX, edgeY));
          wx += zState.vx * feather;
          wy += zState.vy * feather;
          inZone = true;
          maxZoneStrength = Math.max(maxZoneStrength, zState.strength);
        }
      }
    }

    const speed = Math.hypot(wx, wy);
    const angle = Math.atan2(wy, wx);
    return { wx, wy, speed, angle, inZone, maxZoneStrength };
  }

  /**
   * Updates moving platforms and returns deltas already stored on each platform.
   */
  function updateMovingPlatforms(levelState, time) {
    for (let i = 0; i < levelState.movers.length; i++) {
      const m = levelState.movers[i];
      const prevX = m.x;
      const prevY = m.y;
      const omega = (Math.PI * 2) / (m.period || 4.5);
      const t = (Math.sin(time * omega + (m.offset || 0)) + 1) * 0.5;
      m.x = m.startX + (m.endX - m.startX) * t;
      m.y = m.startY + (m.endY - m.startY) * t;
      m.dx = m.x - prevX;
      m.dy = m.y - prevY;
    }
  }

  /**
   * Updates brittle ice ledges (intact -> shaking -> broken -> respawn).
   */
  function updateBrittlePlatforms(levelState, dt, callbacks) {
    const cfg = Cryo.Config.BRITTLE;
    for (let i = 0; i < levelState.brittles.length; i++) {
      const b = levelState.brittles[i];
      if (b.state === "shaking") {
        b.timer -= dt;
        if (b.timer <= 0) {
          b.state = "broken";
          b.timer = cfg.RESPAWN_TIME;
          if (callbacks && callbacks.onBrittleBreak) callbacks.onBrittleBreak(b);
        }
      } else if (b.state === "broken") {
        b.timer -= dt;
        if (b.timer <= 0) {
          b.state = "intact";
          b.timer = 0;
        }
      }
    }
  }

  /**
   * Updates mist platforms frozen temporarily by Cryo-Pulse.
   */
  function updateMistPlatforms(levelState, dt) {
    for (let i = 0; i < levelState.mists.length; i++) {
      const m = levelState.mists[i];
      if (m.freezeTimer > 0) {
        m.freezeTimer = Math.max(0, m.freezeTimer - dt);
      }
    }
  }

  /**
   * Collects every currently solid AABB surface in the level.
   */
  function collectSolids(levelState) {
    const solids = [];
    for (let i = 0; i < levelState.platforms.length; i++) {
      solids.push(levelState.platforms[i]);
    }
    for (let i = 0; i < levelState.movers.length; i++) {
      solids.push(levelState.movers[i]);
    }
    for (let i = 0; i < levelState.brittles.length; i++) {
      if (levelState.brittles[i].state !== "broken") {
        solids.push(levelState.brittles[i]);
      }
    }
    for (let i = 0; i < levelState.mists.length; i++) {
      if (levelState.mists[i].freezeTimer > 0) {
        solids.push(levelState.mists[i]);
      }
    }
    return solids;
  }

  /**
   * Advances the Cryo-Probe physics by one fixed step.
   */
  function updatePlayer(player, levelState, controls, dt, time, callbacks) {
    const P = Cryo.Config.PLAYER;
    const solids = collectSolids(levelState);

    // Carry player if standing on a moving platform
    if (player.standingMover) {
      player.x += player.standingMover.dx;
      player.y += player.standingMover.dy;
    }

    const left = controls.isLeft();
    const right = controls.isRight();
    const down = controls.isDown();
    const jumpHeld = controls.isJumpHeld();
    const inputX = (right ? 1 : 0) - (left ? 1 : 0);

    if (inputX !== 0) {
      player.facing = inputX;
    }

    // Evaluate local wind at probe's center/anemometer mast
    const wind = evaluateWindAt(
      player.x + player.w * 0.5,
      player.y + player.h * 0.35,
      levelState,
      time
    );
    player.localWind = wind;

    // Determine probe aerodynamic mode
    const prevSail = player.sailOpen;
    const autoUpdraftSail = !player.grounded && jumpHeld && wind.wy < -90;
    player.anchorActive = down && !controls.isSailHeld();
    player.sailOpen = !player.anchorActive && (controls.isSailHeld() || autoUpdraftSail);
    if (player.sailOpen !== prevSail && callbacks && callbacks.onSailToggle) {
      callbacks.onSailToggle(player.sailOpen);
    }

    // Timers
    if (player.grounded) {
      player.coyoteTimer = P.COYOTE_TIME;
    } else {
      player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
    }

    if (controls.jumpPressed) {
      player.jumpBufferTimer = P.JUMP_BUFFER;
    } else {
      player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);
    }

    // Pulse cooldown recharges faster inside stronger wind!
    const rechargeRate = 1 + clamp(wind.speed / 460, 0, 0.85);
    player.pulseCooldown = Math.max(0, player.pulseCooldown - dt * rechargeRate);

    // Execute Jump
    if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
      player.vy = P.JUMP_VELOCITY;
      player.grounded = false;
      player.standingMover = null;
      player.coyoteTimer = 0;
      player.jumpBufferTimer = 0;
      player.squashX = 0.78;
      player.squashY = 1.24;
      if (callbacks && callbacks.onJump) callbacks.onJump();
    }

    // Variable jump height cut
    if (controls.jumpReleased && player.vy < -140 && !player.sailOpen) {
      player.vy *= P.JUMP_CUT_MULT;
    }

    // Execute Cryo-Pulse
    if (controls.pulsePressed && player.pulseCooldown <= 0) {
      player.pulseCooldown = P.PULSE_COOLDOWN;
      player.pulseFlash = 1.0;
      player.vy = Math.min(player.vy, P.PULSE_BOOST_Y);
      if (inputX !== 0) {
        player.vx += inputX * P.PULSE_BOOST_X;
      }
      player.grounded = false;
      player.standingMover = null;
      player.squashX = 1.28;
      player.squashY = 0.76;
      if (callbacks && callbacks.onPulse) callbacks.onPulse(player);
    }

    // Horizontal input acceleration
    const targetVx = inputX * P.MOVE_SPEED * (player.anchorActive && player.grounded ? 0.42 : 1);
    const accel = player.grounded ? P.GROUND_ACCEL : P.AIR_ACCEL;
    const decel = player.grounded
      ? player.onIce
        ? P.ICE_DECEL
        : P.GROUND_DECEL
      : P.AIR_DECEL;

    if (inputX !== 0) {
      player.vx = moveTowards(player.vx, targetVx, accel * dt);
    } else {
      player.vx = moveTowards(player.vx, 0, decel * dt);
    }

    // Wind force application
    let windMult = P.WIND_ACCEL_BASE;
    if (player.sailOpen) windMult = P.WIND_ACCEL_SAIL;
    if (player.anchorActive) windMult = P.WIND_ACCEL_ANCHOR;

    // Grounded friction resists slight crosswinds when idle or anchored
    const groundedResist = player.grounded
      ? player.anchorActive
        ? 0.08
        : player.onIce
          ? 0.55
          : 0.34
      : 1.0;

    player.vx += wind.wx * windMult * groundedResist * dt;
    if (!player.grounded || wind.wy < -150) {
      const liftBoost = player.sailOpen ? 1.15 : 1.0;
      player.vy += wind.wy * windMult * liftBoost * dt;
    }

    // If wind updraft strongly lifts while grounded with sail open, pop off ground!
    if (player.grounded && player.sailOpen && wind.wy < -200) {
      player.vy = Math.min(player.vy, -140);
      player.grounded = false;
      player.standingMover = null;
    }

    // Gravity
    const gravMult = player.anchorActive && !player.grounded ? P.ANCHOR_GRAVITY_MULT : 1.0;
    const sailGravMult = player.sailOpen && player.vy > 0 ? 0.48 : 1.0;
    player.vy += P.GRAVITY * gravMult * sailGravMult * dt;

    // Soft aerodynamic drag limits
    const maxVx = player.sailOpen ? 680 : 540;
    player.vx = clamp(player.vx, -maxVx, maxVx);

    const maxFall = player.anchorActive
      ? P.ANCHOR_MAX_FALL_SPEED
      : player.sailOpen
        ? P.SAIL_MAX_FALL_SPEED
        : P.MAX_FALL_SPEED;
    if (player.vy > maxFall) {
      player.vy = moveTowards(player.vy, maxFall, 1600 * dt);
    }
    if (player.vy < -680) {
      player.vy = moveTowards(player.vy, -680, 1200 * dt);
    }

    // Horizontal move & collide
    player.x += player.vx * dt;
    // World horizontal walls
    if (player.x < 0) {
      player.x = 0;
      player.vx = Math.max(0, player.vx);
    } else if (player.x + player.w > levelState.level.width) {
      player.x = levelState.level.width - player.w;
      player.vx = Math.min(0, player.vx);
    }

    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (s.oneWay) continue;
      if (aabbOverlap(player, s)) {
        if (player.vx > 0) {
          player.x = s.x - player.w;
        } else if (player.vx < 0) {
          player.x = s.x + s.w;
        }
        player.vx = 0;
      }
    }

    // Vertical move & collide
    const wasGrounded = player.grounded;
    const prevVy = player.vy;
    const prevBottom = player.y + player.h;

    player.y += player.vy * dt;
    player.grounded = false;
    player.onIce = false;
    player.standingMover = null;

    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (!aabbOverlap(player, s)) continue;

      if (s.oneWay) {
        if (player.vy >= 0 && prevBottom <= s.y + 10) {
          player.y = s.y - player.h;
          player.vy = 0;
          player.grounded = true;
          player.onIce = s.kind === "ice" || s.kind === "brittle" || s.kind === "mist";
          if (s.isMover) player.standingMover = s;
        }
        continue;
      }

      if (player.vy >= 0) {
        player.y = s.y - player.h;
        player.vy = 0;
        player.grounded = true;
        player.onIce = s.kind === "ice" || s.kind === "brittle" || s.kind === "mist";
        if (s.isMover) player.standingMover = s;
        if (s.isBrittle && s.state === "intact") {
          s.state = "shaking";
          s.timer = Cryo.Config.BRITTLE.SHAKE_TIME;
          if (callbacks && callbacks.onBrittleCrack) callbacks.onBrittleCrack(s);
        }
      } else if (player.vy < 0) {
        player.y = s.y + s.h;
        player.vy = 0;
      }
    }

    // Top world bound
    if (player.y < -120) {
      player.y = -120;
      player.vy = Math.max(0, player.vy);
    }

    // Landing feedback
    if (!wasGrounded && player.grounded && prevVy > 150) {
      const strength = clamp(prevVy / 700, 0.2, 1);
      player.squashX = 1 + strength * 0.26;
      player.squashY = 1 - strength * 0.22;
      if (callbacks && callbacks.onLand) callbacks.onLand(strength);
    }

    // Smooth squash recovery
    player.squashX += (1 - player.squashX) * Math.min(1, dt * 13);
    player.squashY += (1 - player.squashY) * Math.min(1, dt * 13);
    player.pulseFlash = Math.max(0, player.pulseFlash - dt * 2.8);

    // Anemometer mast RPM reacts to relative airspeed!
    const relVx = wind.wx - player.vx * 0.35;
    const relVy = wind.wy - player.vy * 0.22;
    const apparentWind = Math.hypot(relVx, relVy);
    const windMs = Math.max(0, apparentWind / 22);
    const targetRpm = Math.round(windMs * 16 + (player.sailOpen ? 28 : 0) + (player.pulseFlash > 0.2 ? 120 : 0));
    player.windMs += (windMs - player.windMs) * Math.min(1, dt * 6);
    player.rpm += (targetRpm - player.rpm) * Math.min(1, dt * 5.5);
    player.rotorAngle += (1.8 + player.rpm * 0.042) * dt;
    player.peakRpm = Math.max(player.peakRpm, Math.round(player.rpm));

    // Subtle run cycle animation
    if (player.grounded && Math.abs(player.vx) > 20) {
      player.walkPhase += Math.abs(player.vx) * dt * 0.06;
    }

    // Check hazard spikes
    for (let i = 0; i < levelState.hazards.length; i++) {
      const h = levelState.hazards[i];
      // Slightly forgiving inner hitbox on spikes
      const inset = { x: h.x + 4, y: h.y + 5, w: Math.max(4, h.w - 8), h: Math.max(4, h.h - 6) };
      if (aabbOverlap(player, inset)) {
        if (callbacks && callbacks.onHazard) callbacks.onHazard("spikes");
        return;
      }
    }

    // Check abyss fall
    if (player.y > levelState.level.height + 160) {
      if (callbacks && callbacks.onHazard) callbacks.onHazard("fall");
    }
  }

  Cryo.Physics = {
    clamp,
    moveTowards,
    aabbOverlap,
    getWindZoneState,
    evaluateWindAt,
    updateMovingPlatforms,
    updateBrittlePlatforms,
    updateMistPlatforms,
    updatePlayer
  };
})(window);
