/* ==========================================================================
   Cryo Anemometer — Snow, Wind Ribbons, Frost Bursts & Pennant Trail System
   ========================================================================== */
(function (global) {
  "use strict";

  const Cryo = (global.Cryo = global.Cryo || {});

  class ParticleSystem {
    constructor() {
      this.snow = [];
      this.crystals = [];
      this.mistPlumes = [];
      this.bursts = [];
      this.rings = [];
      this.windStreaks = [];
      this.pennant = [];
      this.density = "standard";
      this._initSnow();
      this._initPennant(0, 0);
    }

    setDensity(level) {
      const next = level === "low" || level === "high" ? level : "standard";
      if (next === this.density) return;
      this.density = next;
      this._initSnow();
    }

    _initSnow() {
      const counts =
        this.density === "low"
          ? { snow: 42, crystals: 14, plumes: 7 }
          : this.density === "high"
            ? { snow: 145, crystals: 56, plumes: 20 }
            : { snow: 95, crystals: 36, plumes: 14 };

      this.snow = [];
      for (let i = 0; i < counts.snow; i++) {
        this.snow.push({
          x: Math.random(),
          y: Math.random(),
          depth: 0.35 + Math.random() * 0.85,
          size: 1 + Math.random() * 2.2,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.25 + Math.random() * 0.62
        });
      }

      // Shimmering diamond ice crystals suspended inside the cryo vault
      this.crystals = [];
      for (let i = 0; i < counts.crystals; i++) {
        this.crystals.push({
          x: Math.random(),
          y: Math.random(),
          size: 2.5 + Math.random() * 3.8,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 1.4,
          phase: Math.random() * Math.PI * 2,
          drift: 0.01 + Math.random() * 0.025
        });
      }

      // Soft ambient cryo-vapor haze clouds drifting across the chamber
      this.mistPlumes = [];
      for (let i = 0; i < counts.plumes; i++) {
        this.mistPlumes.push({
          x: Math.random(),
          y: 0.25 + Math.random() * 0.72,
          r: 70 + Math.random() * 110,
          speed: 0.008 + Math.random() * 0.014,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.035 + Math.random() * 0.045
        });
      }
    }

    _initPennant(x, y) {
      this.pennant = [];
      for (let i = 0; i < 7; i++) {
        this.pennant.push({ x: x - i * 5, y: y });
      }
    }

    resetForLevel(levelState, spawn) {
      this.bursts = [];
      this.rings = [];
      this.windStreaks = [];
      this._initPennant(spawn.x + 14, spawn.y + 10);

      // Seed ambient ribbons inside every wind zone
      for (let i = 0; i < levelState.windZones.length; i++) {
        const z = levelState.windZones[i];
        const count =
          z.shape === "vortex"
            ? 16
            : Math.max(6, Math.min(26, Math.round((z.w * z.h) / 11000)));
        for (let k = 0; k < count; k++) {
          this.windStreaks.push(this._makeStreak(z, i));
        }
      }
    }

    _makeStreak(zone, zoneIndex) {
      if (zone.shape === "vortex") {
        return {
          zoneIndex,
          angle: Math.random() * Math.PI * 2,
          radius: zone.r * (0.28 + Math.random() * 0.68),
          life: Math.random(),
          speed: 0.7 + Math.random() * 0.65,
          len: 0.28 + Math.random() * 0.26
        };
      }
      return {
        zoneIndex,
        px: Math.random(),
        py: Math.random(),
        life: Math.random(),
        speed: 0.75 + Math.random() * 0.55,
        length: 26 + Math.random() * 44,
        alpha: 0.28 + Math.random() * 0.5
      };
    }

    spawnBurst(x, y, count, options) {
      const opts = options || {};
      const color = opts.color || "#e0f7ff";
      const minSpeed = opts.minSpeed !== undefined ? opts.minSpeed : 40;
      const maxSpeed = opts.maxSpeed !== undefined ? opts.maxSpeed : 180;
      const size = opts.size !== undefined ? opts.size : 3.2;
      const life = opts.life !== undefined ? opts.life : 0.45;
      const gravity = opts.gravity !== undefined ? opts.gravity : 240;
      const spread = opts.spread !== undefined ? opts.spread : Math.PI * 2;
      const baseAngle = opts.baseAngle !== undefined ? opts.baseAngle : 0;

      for (let i = 0; i < count; i++) {
        if (this.bursts.length >= 220) break;
        const ang = baseAngle + (Math.random() - 0.5) * spread;
        const spd = minSpeed + Math.random() * (maxSpeed - minSpeed);
        this.bursts.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: size * (0.6 + Math.random() * 0.75),
          life: life * (0.7 + Math.random() * 0.6),
          maxLife: life,
          color,
          gravity
        });
      }
    }

    spawnVictoryShower(cx, cy) {
      const palette = ["#5eead4", "#67e8f9", "#fde68a", "#e9d5ff", "#ffffff"];
      for (let i = 0; i < 48; i++) {
        if (this.bursts.length >= 220) break;
        const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 2.1;
        const spd = 120 + Math.random() * 320;
        this.bursts.push({
          x: cx + (Math.random() - 0.5) * 280,
          y: cy + (Math.random() - 0.5) * 90,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          size: 2.8 + Math.random() * 3.8,
          life: 0.9 + Math.random() * 0.75,
          maxLife: 1.65,
          color: palette[i % palette.length],
          gravity: 190
        });
      }
      this.spawnRing(cx, cy, 220, "#5eead4", 0.72, 4.5);
      this.spawnRing(cx, cy, 145, "#fde68a", 0.54, 3);
    }

    spawnRing(x, y, maxRadius, color, duration = 0.42, lineWidth = 3.5) {
      if (this.rings.length >= 28) {
        this.rings.shift();
      }
      this.rings.push({
        x,
        y,
        r: 8,
        maxR: maxRadius,
        color,
        life: duration,
        maxLife: duration,
        lineWidth
      });
    }

    update(dt, time, levelState, player) {
      // Screen-space snow reacts subtly to global base wind
      const baseWind = levelState ? levelState.level.baseWind || { x: 40, y: 0 } : { x: 65, y: 0 };
      const localWind = player ? player.localWind : baseWind;
      const localWx = localWind.wx !== undefined ? localWind.wx : (localWind.x || 0);
      const windX = (baseWind.x * 0.5 + localWx * 0.5) / 1400;

      for (let i = 0; i < this.snow.length; i++) {
        const s = this.snow[i];
        s.x += (windX * 0.45 + Math.sin(time * 0.8 + s.phase) * 0.015 + 0.02) * s.depth * dt;
        s.y += (0.065 + s.depth * 0.09) * dt;
        if (s.x > 1.04) s.x -= 1.08;
        if (s.x < -0.04) s.x += 1.08;
        if (s.y > 1.04) {
          s.y = -0.04;
          s.x = Math.random();
        }
      }

      // Suspended diamond ice crystals twinkling & drifting in cold currents
      for (let i = 0; i < this.crystals.length; i++) {
        const c = this.crystals[i];
        c.x += (windX * 0.22 + Math.sin(time * 0.7 + c.phase) * 0.009) * dt;
        c.y += (c.drift + Math.cos(time * 0.5 + c.phase) * 0.008) * dt;
        c.rot += c.rotSpeed * dt;
        if (c.x > 1.04) c.x -= 1.08;
        if (c.x < -0.04) c.x += 1.08;
        if (c.y > 1.05) {
          c.y = -0.05;
          c.x = Math.random();
        }
      }

      // Soft cryo-vapor mist clouds drifting horizontally
      for (let i = 0; i < this.mistPlumes.length; i++) {
        const m = this.mistPlumes[i];
        m.x += (m.speed + windX * 0.08) * dt;
        if (m.x > 1.25) m.x = -0.25;
        if (m.x < -0.25) m.x = 1.25;
      }

      // Wind zone streaks
      if (levelState) {
        for (let i = 0; i < this.windStreaks.length; i++) {
          const st = this.windStreaks[i];
          const z = levelState.windZones[st.zoneIndex];
          if (!z) continue;
          const zs = Cryo.Physics.getWindZoneState(z, time, levelState.switchStates, levelState.valveAngles, levelState);
          if (z.shape === "vortex") {
            const spin = z.spin || 1;
            const rate = zs.active ? (1.2 + zs.strength * 2.1) * st.speed : 0.25;
            st.angle += spin * rate * dt;
          } else {
            const nx = zs.vx / Math.max(80, z.w);
            const ny = zs.vy / Math.max(80, z.h);
            st.px += nx * st.speed * dt;
            st.py += ny * st.speed * dt;
            if (st.px > 1.05) st.px = -0.05;
            if (st.px < -0.05) st.px = 1.05;
            if (st.py > 1.05) st.py = -0.05;
            if (st.py < -0.05) st.py = 1.05;
          }
        }
      }

      // Burst particles
      for (let i = this.bursts.length - 1; i >= 0; i--) {
        const p = this.bursts[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.bursts.splice(i, 1);
          continue;
        }
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.97;
      }

      // Shockwave rings
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        if (r.life <= 0) {
          this.rings.splice(i, 1);
          continue;
        }
        const t = 1 - r.life / r.maxLife;
        r.r = r.maxR * (1 - Math.pow(1 - t, 3));
      }

      // Trailing wind pennant attached to player probe
      if (player) {
        const anchorX = player.x + player.w * 0.5 - player.facing * 4;
        const anchorY = player.y + 8;
        this.pennant[0].x = anchorX;
        this.pennant[0].y = anchorY;

        const w = player.localWind || { wx: -40, wy: 0 };
        const windPushX = (w.wx - player.vx * 0.72) * 0.032;
        const windPushY = (w.wy - player.vy * 0.55) * 0.025 + Math.sin(time * 13) * 1.4;

        for (let i = 1; i < this.pennant.length; i++) {
          const prev = this.pennant[i - 1];
          const curr = this.pennant[i];
          curr.x += (windPushX - player.facing * 2.2) * dt * 10;
          curr.y += (windPushY + 0.8 + Math.sin(time * 16 + i * 0.9) * 1.6) * dt * 10;

          const dx = curr.x - prev.x;
          const dy = curr.y - prev.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          const segLen = 5.4;
          if (dist > segLen) {
            curr.x = prev.x + (dx / dist) * segLen;
            curr.y = prev.y + (dy / dist) * segLen;
          }
        }
      }
    }
  }

  Cryo.Particles = new ParticleSystem();
})(window);
