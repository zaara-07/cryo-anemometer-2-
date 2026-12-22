/* ==========================================================================
   Cryo Anemometer — Unified Airflow Solver & Rigid-Body Physics Engine
   Consistent puzzle rules govern how cup rotors, manifold valves, and
   upstream towers control wind direction and speed across every sector.
   ========================================================================== */
(function (global) {
  "use strict";

  const Cryo = (global.Cryo = global.Cryo || {});

  const ALIGN_TOLERANCE_DEG = 24;
  const WIND_PX_PER_MS = 22;

  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function moveTowards(current, target, maxDelta) {
    if (Math.abs(target - current) <= maxDelta) return target;
    return current + Math.sign(target - current) * maxDelta;
  }

  function normalizeDeg(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function shortestAngleDiffDeg(a, b) {
    return ((b - a + 540) % 360) - 180;
  }

  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq <= 0.0001) return { dist: Math.hypot(px - x1, py - y1), cx: x1, cy: y1 };
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    return { dist: Math.hypot(px - cx, py - cy), cx, cy };
  }

  /**
   * Updates rotating airflow deflector barriers.
   */
  function updateBarriers(levelState, time) {
    if (!levelState || !levelState.barriers) return;
    for (let i = 0; i < levelState.barriers.length; i++) {
      const b = levelState.barriers[i];
      b.angle = (b.offset || 0) + time * (b.speed || 1.15);
      const half = (b.len || 150) * 0.5;
      const cos = Math.cos(b.angle);
      const sin = Math.sin(b.angle);
      b.x1 = b.cx - cos * half;
      b.y1 = b.cy - sin * half;
      b.x2 = b.cx + cos * half;
      b.y2 = b.cy + sin * half;
      b.hitCooldown = Math.max(0, (b.hitCooldown || 0) - 1 / 60);
    }
  }

  /**
   * Updates unstable cryo-pressure zones (calm -> warning -> surge).
   */
  function updatePressureZones(levelState, time, callbacks) {
    if (!levelState || !levelState.pressureZones) return;
    for (let i = 0; i < levelState.pressureZones.length; i++) {
      const pz = levelState.pressureZones[i];
      const period = pz.period || 7.2;
      const warnDur = pz.warnDur || 1.5;
      const surgeDur = pz.surgeDur || 2.1;
      const calmDur = Math.max(1.5, period - warnDur - surgeDur);
      const p = (((time + (pz.offset || 0)) % period) + period) % period;
      const prevPhase = pz.phase || "calm";

      if (p < calmDur) {
        pz.phase = "calm";
        pz.progress = 0;
        pz.surgeVx = 0;
        pz.surgeVy = 0;
        pz.kpaDelta = Math.round(Math.sin(time * 2 + i) * 4);
      } else if (p < calmDur + warnDur) {
        pz.phase = "warning";
        pz.progress = (p - calmDur) / warnDur;
        pz.surgeVx = Math.sin(time * 9 + i) * 55;
        pz.surgeVy = Math.cos(time * 7 + i) * 40;
        pz.kpaDelta = Math.round(10 + pz.progress * 14);
      } else {
        pz.phase = "surge";
        pz.progress = 1 - (p - calmDur - warnDur) / surgeDur;
        // Turbulent swirling reactor pressure wave
        const mag = pz.power || 340;
        pz.surgeVx = Math.sin(time * 3.8 + i * 1.9) * mag;
        pz.surgeVy = Math.cos(time * 4.4 + i * 1.2) * (mag * 0.72) - 90;
        pz.kpaDelta = Math.round(28 + Math.sin(time * 12 + i) * 14);
      }

      if (pz.phase !== prevPhase && pz.phase === "surge" && callbacks && callbacks.onPressureSurge) {
        callbacks.onPressureSurge(pz);
      }
    }
  }

  /**
   * Computes deterministic airflow contribution from a single cup rotor tower.
   *
   * Rules:
   * - Angle diff Δθ = shortestAngleDiffDeg(angleDeg, targetAngle)
   * - Alignment score A = max(0, cos(Δθ)) in [0, 1]
   * - If completed/locked: steady optimal output (1.0x, steer 0°)
   * - If aligned (|Δθ| <= 24°): full output (1.0x + spinBoost)
   * - Otherwise: smooth cosine-squared falloff (0.35x .. 1.0x + spinBoost)
   * - Steering angle smoothly tilts linked tower flow within ±maxSteerDeg
   */
  function computeRotorAirflow(rotor, maxSteerDeg = 32) {
    if (!rotor) {
      return {
        alignment: 1,
        diffDeg: 0,
        aligned: true,
        speedMult: 1,
        steerDeg: 0
      };
    }

    const angleDeg = normalizeDeg(rotor.angleDeg || 0);
    const targetDeg = normalizeDeg(rotor.targetAngle || 0);
    const spinBoost = clamp(rotor.spinBoost || 0, 0, 0.35);

    if (rotor.completed) {
      return {
        alignment: 1,
        diffDeg: 0,
        aligned: true,
        speedMult: 1.0 + spinBoost * 0.5,
        steerDeg: 0
      };
    }

    // Signed error: positive means rotor is turned CW relative to target
    const signedErr = shortestAngleDiffDeg(targetDeg, angleDeg);
    const absErr = Math.abs(signedErr);
    const aligned = absErr <= ALIGN_TOLERANCE_DEG;
    const radErr = (absErr * Math.PI) / 180;
    const alignment = Math.max(0, Math.cos(radErr));

    // Speed multiplier: always stays >= 0.35 so players are never hard-locked
    const baseMult = aligned ? 1.0 : 0.35 + 0.65 * alignment * alignment;
    const speedMult = clamp(baseMult + spinBoost, 0.35, 1.35);

    // Steering deflection mirrors rotor offset smoothly within ±maxSteerDeg
    const steerDeg = clamp(signedErr * 0.45, -maxSteerDeg, maxSteerDeg);

    return {
      alignment,
      diffDeg: signedErr,
      aligned,
      speedMult,
      steerDeg
    };
  }

  /**
   * Finds a relay rotor by ID inside a runtime levelState.
   */
  function findRotor(levelState, rotorId) {
    if (!levelState || !levelState.relays || !rotorId) return null;
    for (let i = 0; i < levelState.relays.length; i++) {
      if (levelState.relays[i].id === rotorId) return levelState.relays[i];
    }
    return null;
  }

  /**
   * Unified Wind Zone Solver — called identically by physics, particles, HUD,
   * and Canvas renderer so displayed airflow always matches physical force!
   *
   * Output equation:
   *   v_out = rotate(v_base, rotorSteer + valveSteer)
   *           * rotorMult * valveMult * upstreamMult * cycleStrength
   */
  function getWindZoneState(zone, time, switchStates, valveAngles, levelState) {
    const swMap = levelState ? levelState.switchStates : switchStates || {};
    const vAngMap = levelState ? levelState.valveAngles : valveAngles || {};

    let dirX = zone.vx || 0;
    let dirY = zone.vy || 0;
    let active = true;
    let cycleStrength = 1;
    let phase = 0;
    let valveMult = 1;
    let rotorMult = 1;
    let upstreamMult = 1;
    let totalSteerDeg = 0;
    let aligned = true;
    let linkedRotor = null;

    // 1. Manifold Valve control (boost / invert / gate / fine angle steering)
    if (zone.switchId) {
      const toggled = !!swMap[zone.switchId];
      if (zone.switchBehavior === "invert") {
        if (toggled) {
          dirX = zone.altVx !== undefined ? zone.altVx : -dirX;
          dirY = zone.altVy !== undefined ? zone.altVy : -dirY;
        }
      } else if (zone.switchBehavior === "enable") {
        active = toggled;
        if (!active) valveMult = 0;
      } else if (zone.switchBehavior === "disable") {
        active = !toggled;
        if (!active) valveMult = 0;
      }

      if (active && vAngMap && vAngMap[zone.switchId] !== undefined) {
        const vDeg = clamp(vAngMap[zone.switchId], -90, 90);
        // Fine steering angle proportional to valve rotation
        totalSteerDeg += vDeg * 0.28;
        // Opening valve wider boosts pressure slightly (1.0 .. 1.18x)
        valveMult *= 1 + (Math.abs(vDeg) / 90) * 0.18;
      }
    }

    // 2. Direct Cup Rotor Tower control (angle -> direction & alignment -> speed)
    if (active && zone.rotorId && levelState) {
      linkedRotor = findRotor(levelState, zone.rotorId);
      if (linkedRotor) {
        const maxSteer = zone.maxSteerDeg !== undefined ? zone.maxSteerDeg : 32;
        const rf = computeRotorAirflow(linkedRotor, maxSteer);
        rotorMult = rf.speedMult;
        aligned = rf.aligned;

        if (zone.rotorMode === "omni") {
          // Omni turret rotor aims the duct anywhere 0..360° directly
          const mag = Math.hypot(dirX, dirY);
          const rad = ((linkedRotor.angleDeg || 0) * Math.PI) / 180;
          dirX = Math.sin(rad) * mag;
          dirY = -Math.cos(rad) * mag;
          totalSteerDeg = 0;
        } else {
          totalSteerDeg += rf.steerDeg;
        }
      }
    }

    // 3. Upstream Tower Pressure Chaining (optional dependency between towers)
    if (active && zone.sourceRotorId && levelState) {
      const upRotor = findRotor(levelState, zone.sourceRotorId);
      if (upRotor) {
        const up = computeRotorAirflow(upRotor, 0);
        upstreamMult = up.aligned || upRotor.completed ? 1.0 : 0.6;
        aligned = aligned && (up.aligned || upRotor.completed);
      }
    }

    // 4. Time-based duct cycles (pulse / alternating)
    if (active && zone.mode === "pulse") {
      const period = zone.period || 4.2;
      const offset = zone.offset || 0;
      const duty = zone.duty || 0.58;
      const p = ((time + offset) % period) / period;
      phase = p;
      if (p < duty) {
        const edge = Math.min(p / 0.1, (duty - p) / 0.1, 1);
        cycleStrength = 0.25 + 0.75 * edge;
      } else {
        cycleStrength = 0.08;
      }
    } else if (active && zone.mode === "alternating") {
      const period = zone.period || 5.4;
      const offset = zone.offset || 0;
      const p = ((time + offset) % period) / period;
      phase = p;
      const sign = p < 0.5 ? 1 : -1;
      const localP = p < 0.5 ? p * 2 : (p - 0.5) * 2;
      const ramp = Math.min(localP / 0.12, (1 - localP) / 0.12, 1);
      dirX *= sign;
      dirY *= sign;
      cycleStrength = ramp;
    }

    // Apply combined angular steering to base vector
    if (Math.abs(totalSteerDeg) > 0.01) {
      const sr = (totalSteerDeg * Math.PI) / 180;
      const c = Math.cos(sr);
      const s = Math.sin(sr);
      const rx = dirX * c - dirY * s;
      const ry = dirX * s + dirY * c;
      dirX = rx;
      dirY = ry;
    }

    const totalMult = active
      ? rotorMult * valveMult * upstreamMult * cycleStrength
      : 0;
    const vx = dirX * totalMult;
    const vy = dirY * totalMult;
    const speed = Math.hypot(vx, vy);
    const baseSpeed = Math.hypot(zone.vx || 0, zone.vy || 0) || 1;
    const strength = clamp(speed / baseSpeed, 0, 1.45);

    return {
      vx,
      vy,
      speed,
      speedMs: speed / WIND_PX_PER_MS,
      angle: Math.atan2(vy, vx),
      strength,
      active,
      phase,
      rotorMult,
      valveMult,
      upstreamMult,
      steerDeg: totalSteerDeg,
      aligned,
      hasRotorLink: !!linkedRotor
    };
  }

  /**
   * Evaluates combined wind velocity at world coordinates (x, y).
   */
  function evaluateWindAt(x, y, levelState, time) {
    let wx = levelState.level.baseWind ? levelState.level.baseWind.x : 0;
    let wy = levelState.level.baseWind ? levelState.level.baseWind.y : 0;
    let inZone = false;
    let maxZoneStrength = 0;

    // Gentle atmospheric oscillation on ambient vault airflow
    const gust = 1 + Math.sin(time * 0.9 + x * 0.002) * 0.12 + Math.cos(time * 1.7) * 0.06;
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
          const zState = getWindZoneState(
            z,
            time,
            levelState.switchStates,
            levelState.valveAngles,
            levelState
          );
          if (!zState.active) continue;
          const falloff = 1 - Math.pow(dist / z.r, 1.5);
          const spin = z.spin || 1;
          const tx = (-dy / dist) * spin;
          const ty = (dx / dist) * spin;
          const mag = (z.power || 420) * falloff * zState.strength;
          wx += tx * mag - (dx / dist) * (z.pull || 65) * falloff;
          wy += ty * mag - (dy / dist) * (z.pull || 65) * falloff;
          inZone = true;
          maxZoneStrength = Math.max(maxZoneStrength, zState.strength);
        }
      } else {
        if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
          const zState = getWindZoneState(
            z,
            time,
            levelState.switchStates,
            levelState.valveAngles,
            levelState
          );
          if (zState.strength <= 0.01) continue;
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

    // Add unstable pressure zone turbulence when active
    if (levelState.pressureZones) {
      for (let i = 0; i < levelState.pressureZones.length; i++) {
        const pz = levelState.pressureZones[i];
        if (x >= pz.x && x <= pz.x + pz.w && y >= pz.y && y <= pz.y + pz.h) {
          wx += pz.surgeVx || 0;
          wy += pz.surgeVy || 0;
          if (pz.phase === "surge") {
            inZone = true;
            maxZoneStrength = Math.max(maxZoneStrength, 1.15);
          }
        }
      }
    }

    const speed = Math.hypot(wx, wy);
    const angle = Math.atan2(wy, wx);
    return { wx, wy, speed, angle, inZone, maxZoneStrength };
  }

  /**
   * Updates moving platforms and tracks per-step deltas.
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
   * Updates brittle cryo-glass bridges & moving frost fractures
   * (smooth glide along track + periodic safe -> warning -> danger cycle
   *  + standing crack -> break -> respawn).
   */
  function updateBrittlePlatforms(levelState, dt, callbacks, time) {
    const cfg = Cryo.Config.BRITTLE;
    const tNow = time || 0;
    for (let i = 0; i < levelState.brittles.length; i++) {
      const b = levelState.brittles[i];

      // Continuous movement for moving brittle frost fractures
      if (b.isMoving) {
        const prevX = b.x;
        const prevY = b.y;
        const omega = (Math.PI * 2) / (b.period || 4.8);
        const phase = (Math.sin(tNow * omega + (b.offset || 0)) + 1) * 0.5;
        b.x = b.startX + (b.endX - b.startX) * phase;
        b.y = b.startY + (b.endY - b.startY) * phase;
        b.dx = b.x - prevX;
        b.dy = b.y - prevY;
      }

      // Periodic hazard cycle (safe -> warning -> danger)
      const prevHazard = b.hazardPhase || "safe";
      if (b.state === "broken" || b.periodicDanger === false) {
        b.hazardPhase = "safe";
        b.hazardProgress = 0;
      } else {
        const cyclePeriod = b.dangerPeriod || 6.4;
        const warnDur = b.dangerWarn || 1.25;
        const dangerDur = b.dangerDur || 1.65;
        const safeDur = Math.max(1.2, cyclePeriod - warnDur - dangerDur);
        const offset = b.dangerOffset || 0;
        const p = (((tNow + offset) % cyclePeriod) + cyclePeriod) % cyclePeriod;

        if (p < safeDur) {
          b.hazardPhase = "safe";
          b.hazardProgress = 0;
        } else if (p < safeDur + warnDur) {
          b.hazardPhase = "warning";
          b.hazardProgress = (p - safeDur) / warnDur;
        } else {
          b.hazardPhase = "danger";
          b.hazardProgress = 1 - (p - safeDur - warnDur) / dangerDur;
        }
      }

      if (b.hazardPhase !== prevHazard && b.hazardPhase === "warning" && callbacks && callbacks.onBrittleWarn) {
        callbacks.onBrittleWarn(b);
      }

      if (b.state === "shaking") {
        b.timer -= dt;
        if (b.timer <= 0) {
          b.state = "broken";
          b.timer = cfg.RESPAWN_TIME;
          b.hazardPhase = "safe";
          b.hazardProgress = 0;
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
   * Updates mist platforms solidified temporarily by Cryo-Pulse.
   */
  function updateMistPlatforms(levelState, dt) {
    for (let i = 0; i < levelState.mists.length; i++) {
      const m = levelState.mists[i];
      if (m.freezeTimer > 0) {
        m.freezeTimer = Math.max(0, m.freezeTimer - dt);
      }
    }
  }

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

    const wind = evaluateWindAt(
      player.x + player.w * 0.5,
      player.y + player.h * 0.35,
      levelState,
      time
    );
    player.localWind = wind;

    const prevSail = player.sailOpen;
    const autoUpdraftSail = !player.grounded && jumpHeld && wind.wy < -90;
    player.anchorActive = down && !controls.isSailHeld();
    player.sailOpen = !player.anchorActive && (controls.isSailHeld() || autoUpdraftSail);
    if (player.sailOpen !== prevSail && callbacks && callbacks.onSailToggle) {
      callbacks.onSailToggle(player.sailOpen);
    }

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

    const rechargeRate = 1 + clamp(wind.speed / 460, 0, 0.85);
    player.pulseCooldown = Math.max(0, player.pulseCooldown - dt * rechargeRate);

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

    if (controls.jumpReleased && player.vy < -140 && !player.sailOpen) {
      player.vy *= P.JUMP_CUT_MULT;
    }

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

    let windMult = P.WIND_ACCEL_BASE;
    if (player.sailOpen) windMult = P.WIND_ACCEL_SAIL;
    if (player.anchorActive) windMult = P.WIND_ACCEL_ANCHOR;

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

    if (player.grounded && player.sailOpen && wind.wy < -200) {
      player.vy = Math.min(player.vy, -140);
      player.grounded = false;
      player.standingMover = null;
    }

    const gravMult = player.anchorActive && !player.grounded ? P.ANCHOR_GRAVITY_MULT : 1.0;
    const sailGravMult = player.sailOpen && player.vy > 0 ? 0.48 : 1.0;
    player.vy += P.GRAVITY * gravMult * sailGravMult * dt;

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
        if (player.vx > 0) player.x = s.x - player.w;
        else if (player.vx < 0) player.x = s.x + s.w;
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
        if (s.isMover || s.isMoving) player.standingMover = s;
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

    if (player.y < -120) {
      player.y = -120;
      player.vy = Math.max(0, player.vy);
    }

    if (!wasGrounded && player.grounded && prevVy > 150) {
      const strength = clamp(prevVy / 700, 0.2, 1);
      player.squashX = 1 + strength * 0.26;
      player.squashY = 1 - strength * 0.22;
      if (callbacks && callbacks.onLand) callbacks.onLand(strength);
    }

    player.squashX += (1 - player.squashX) * Math.min(1, dt * 13);
    player.squashY += (1 - player.squashY) * Math.min(1, dt * 13);
    player.pulseFlash = Math.max(0, player.pulseFlash - dt * 2.8);

    const relVx = wind.wx - player.vx * 0.35;
    const relVy = wind.wy - player.vy * 0.22;
    const apparentWind = Math.hypot(relVx, relVy);
    const windMs = Math.max(0, apparentWind / WIND_PX_PER_MS);
    const targetRpm = Math.round(windMs * 16 + (player.sailOpen ? 28 : 0) + (player.pulseFlash > 0.2 ? 120 : 0));
    player.windMs += (windMs - player.windMs) * Math.min(1, dt * 6);
    player.rpm += (targetRpm - player.rpm) * Math.min(1, dt * 5.5);
    player.rotorAngle += (1.8 + player.rpm * 0.042) * dt;
    player.peakRpm = Math.max(player.peakRpm, Math.round(player.rpm));

    if (player.grounded && Math.abs(player.vx) > 20) {
      player.walkPhase += Math.abs(player.vx) * dt * 0.06;
    }

    player.invulnTimer = Math.max(0, (player.invulnTimer || 0) - dt);

    // Check rotating airflow barrier deflections
    if (levelState.barriers) {
      const pcx = player.x + player.w * 0.5;
      const pcy = player.y + player.h * 0.5;
      for (let i = 0; i < levelState.barriers.length; i++) {
        const b = levelState.barriers[i];
        if (b.hitCooldown > 0 || b.x1 === undefined) continue;
        const res = pointToSegmentDist(pcx, pcy, b.x1, b.y1, b.x2, b.y2);
        const hitRadius = (b.thick || 14) * 0.5 + 15;
        if (res.dist < hitRadius) {
          b.hitCooldown = 0.28;
          const nx = res.dist > 0.1 ? (pcx - res.cx) / res.dist : Math.cos(b.angle + Math.PI * 0.5);
          const ny = res.dist > 0.1 ? (pcy - res.cy) / res.dist : Math.sin(b.angle + Math.PI * 0.5);
          const push = b.push || 360;
          player.vx = nx * push + Math.sign(b.speed || 1) * -ny * 95;
          player.vy = ny * push - 140;
          player.grounded = false;
          player.standingMover = null;
          player.squashX = 1.24;
          player.squashY = 0.78;
          if (callbacks && callbacks.onBarrierHit) callbacks.onBarrierHit(b, res.cx, res.cy);
          break;
        }
      }
    }

    // Check periodic dangerous brittle frost fractures (knockback + penalty, keeps puzzle playable!)
    if (player.invulnTimer <= 0) {
      for (let i = 0; i < levelState.brittles.length; i++) {
        const b = levelState.brittles[i];
        if (b.state === "broken" || b.hazardPhase !== "danger") continue;
        const dangerBox = {
          x: b.x + 4,
          y: b.y - 10,
          w: Math.max(8, b.w - 8),
          h: b.h + 12
        };
        if (aabbOverlap(player, dangerBox)) {
          if (callbacks && callbacks.onFrostHazard) callbacks.onFrostHazard(b);
          break;
        }
      }
    }

    for (let i = 0; i < levelState.hazards.length; i++) {
      const h = levelState.hazards[i];
      const inset = { x: h.x + 4, y: h.y + 5, w: Math.max(4, h.w - 8), h: Math.max(4, h.h - 6) };
      if (aabbOverlap(player, inset)) {
        if (callbacks && callbacks.onHazard) callbacks.onHazard("spikes");
        return;
      }
    }

    if (player.y > levelState.level.height + 160) {
      if (callbacks && callbacks.onHazard) callbacks.onHazard("fall");
    }
  }

  /**
   * Computes live wind-speed gauge telemetry for a single tower (relay).
   * Guaranteed consistent with the Airflow Solver and valve/rotor states.
   */
  function computeTowerGauge(relay, levelState, time) {
    const af = computeRotorAirflow(relay);
    let rawMs = 0;
    let optimalMs = relay.baseMs || 18.0;

    // Look for primary duct controlled by this tower's cup rotor
    let primaryZone = null;
    if (levelState && levelState.windZones) {
      for (let i = 0; i < levelState.windZones.length; i++) {
        const z = levelState.windZones[i];
        if (z.rotorId === relay.id) {
          primaryZone = z;
          break;
        }
      }
    }

    if (primaryZone) {
      const baseSpeed = Math.hypot(primaryZone.vx || 0, primaryZone.vy || 0) / WIND_PX_PER_MS;
      optimalMs = baseSpeed;
      // Steady gauge readout reflects rotor alignment, spin boost & valve pressure
      let valveMult = 1;
      if (primaryZone.switchId && levelState.valveAngles && levelState.valveAngles[primaryZone.switchId] !== undefined) {
        const vDeg = clamp(levelState.valveAngles[primaryZone.switchId], -90, 90);
        valveMult = 1 + (Math.abs(vDeg) / 90) * 0.18;
      }
      if (primaryZone.switchId && levelState.switchStates && levelState.switchStates[primaryZone.switchId] && primaryZone.altVx !== undefined) {
        optimalMs = Math.hypot(primaryZone.altVx, primaryZone.altVy !== undefined ? primaryZone.altVy : primaryZone.vy) / WIND_PX_PER_MS;
        rawMs = optimalMs * af.speedMult * valveMult;
      } else {
        rawMs = baseSpeed * af.speedMult * valveMult;
      }
    } else {
      // Standalone tower gauge driven directly by rotor alignment + local wind
      const hubWind = evaluateWindAt(relay.x, relay.y - 74, levelState, time);
      const localBoost = Math.min(4.0, hubWind.speed / (WIND_PX_PER_MS * 3));
      rawMs = (relay.baseMs || 18.0) * af.speedMult + localBoost * 0.35;
    }

    // Apply directed multi-tower network links (one rotor influences multiple towers!)
    let networkDelta = 0;
    if (levelState && levelState.networkLinks && levelState.networkLinks.length > 0) {
      for (let i = 0; i < levelState.networkLinks.length; i++) {
        const link = levelState.networkLinks[i];
        if (link.to !== relay.id) continue;
        const srcRotor = findRotor(levelState, link.from);
        if (!srcRotor) continue;
        const srcAf = computeRotorAirflow(srcRotor);
        // Smooth influence: 0 when src misaligned at floor (0.35), 1.0 when aligned (1.0)
        const srcFactor = clamp((srcAf.speedMult - 0.35) / 0.65, 0, 1.25);
        networkDelta += link.gain * srcFactor;
      }
    }

    // Apply frost valve cross-chamber pressure links
    let valveFlowBonus = 0;
    if (levelState && levelState.switches) {
      for (let i = 0; i < levelState.switches.length; i++) {
        const sw = levelState.switches[i];
        if (!sw.pressureLinks || sw.pressureLinks.length === 0) continue;
        const openFrac = clamp(Math.abs(sw.angleDeg || 0) / 60, 0, 1.25);
        if (openFrac <= 0.02) continue;
        for (let k = 0; k < sw.pressureLinks.length; k++) {
          const pl = sw.pressureLinks[k];
          if (pl.to === relay.id) {
            valveFlowBonus += (pl.gain || 0) * openFrac;
          }
        }
      }
    }

    // Apply ambient facility-wide pressure fluctuation delta
    const waveDeltaMs =
      levelState && levelState.pressureWave && levelState.pressureWave.enabled
        ? levelState.pressureWave.deltaMs || 0
        : 0;

    rawMs += networkDelta + valveFlowBonus + waveDeltaMs;

    const targetMs = relay.targetMs !== undefined ? relay.targetMs : Math.round(optimalMs * 0.9 * 2) / 2;
    const maxMs = Math.max(24, Math.ceil((targetMs * 1.38) / 2) * 2);

    // Completed/locked towers hold steady optimal target flow
    if (relay.completed) {
      rawMs = Math.max(rawMs, targetMs * 1.08);
    }

    return {
      rawMs: clamp(rawMs, 0, maxMs),
      targetMs,
      maxMs,
      aligned: af.aligned,
      speedMult: af.speedMult,
      networkDelta,
      valveFlowBonus
    };
  }

  /**
   * Computes interconnected barometric pressure (kPa) across every tower
   * and the vault manifold average from flow speed, coupling links & valves.
   */
  function computePressureNetwork(levelState) {
    if (!levelState || !levelState.relays) return 100;
    let totalKpa = 0;
    const count = levelState.relays.length || 1;

    for (let i = 0; i < levelState.relays.length; i++) {
      const r = levelState.relays[i];
      const baseKpa = 100;
      const flowKpa = (r.currentSpeedMs || 0) * 1.65;

      let linkKpa = 0;
      if (levelState.networkLinks) {
        for (let j = 0; j < levelState.networkLinks.length; j++) {
          const l = levelState.networkLinks[j];
          if (l.to !== r.id) continue;
          const src = findRotor(levelState, l.from);
          if (!src) continue;
          const f = clamp((computeRotorAirflow(src).speedMult - 0.35) / 0.65, 0, 1.25);
          linkKpa += l.gain * f * 1.2;
        }
      }

      let valveKpa = 0;
      if (levelState.switches) {
        for (let j = 0; j < levelState.switches.length; j++) {
          const sw = levelState.switches[j];
          if (!sw.pressureLinks) continue;
          const openFrac = clamp(Math.abs(sw.angleDeg || 0) / 60, 0, 1.25);
          for (let k = 0; k < sw.pressureLinks.length; k++) {
            const pl = sw.pressureLinks[k];
            if (pl.to === r.id) {
              valveKpa += (pl.kpa !== undefined ? pl.kpa : (pl.gain || 0) * 2.5) * openFrac;
            }
          }
        }
      }

      const waveKpa =
        levelState.pressureWave && levelState.pressureWave.enabled
          ? levelState.pressureWave.deltaKpa || 0
          : 0;
      const kpa = clamp(baseKpa + flowKpa + linkKpa + valveKpa + waveKpa, 80, 199);
      r.pressureKpa = Math.round(kpa);
      r.pressureState = r.atTarget ? "OPTIMAL" : kpa < 118 ? "LOW" : "NOMINAL";
      totalKpa += r.pressureKpa;
    }

    levelState.networkPressure = Math.round(totalKpa / count);
    return levelState.networkPressure;
  }

  Cryo.Physics = {
    ALIGN_TOLERANCE_DEG,
    WIND_PX_PER_MS,
    clamp,
    moveTowards,
    normalizeDeg,
    shortestAngleDiffDeg,
    computeRotorAirflow,
    computeTowerGauge,
    computePressureNetwork,
    findRotor,
    aabbOverlap,
    pointToSegmentDist,
    updateBarriers,
    updatePressureZones,
    getWindZoneState,
    evaluateWindAt,
    updateMovingPlatforms,
    updateBrittlePlatforms,
    updateMistPlatforms,
    updatePlayer
  };
})(window);
