/* ==========================================================================
   Cryo Anemometer — Canvas 2D Atmospheric Renderer
   Draws parallax alpine skies, aurora curtains, wind fields, faceted ice,
   anemometer relays, the spinning Cryo-Probe, particles, and edge guides.
   ========================================================================== */
(function (global) {
  "use strict";

  const Cryo = (global.Cryo = global.Cryo || {});

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.width = 1280;
      this.height = 720;
      this.dpr = 1;
      this.stars = this._createStars(90);
      this.peaksFar = this._createRidge(18, 0.42, 0.19, 1.3);
      this.peaksMid = this._createRidge(22, 0.56, 0.17, 2.7);
      this.peaksNear = this._createRidge(26, 0.72, 0.14, 4.1);
    }

    resize() {
      this.dpr = Math.min(global.devicePixelRatio || 1, 2);
      this.width = global.innerWidth;
      this.height = global.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = this.width + "px";
      this.canvas.style.height = this.height + "px";
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    _createStars(count) {
      const list = [];
      for (let i = 0; i < count; i++) {
        list.push({
          x: Math.random(),
          y: Math.random() * 0.58,
          r: 0.7 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2
        });
      }
      return list;
    }

    _createRidge(segments, baseY, amp, seed) {
      const pts = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const h =
          Math.sin(t * Math.PI * 5 + seed) * 0.45 +
          Math.sin(t * Math.PI * 11 + seed * 2.1) * 0.28 +
          Math.cos(t * Math.PI * 19 + seed * 0.7) * 0.16;
        pts.push({ t, y: baseY - Math.abs(h) * amp });
      }
      return pts;
    }

    render(levelState, player, camera, time, shakeX, shakeY, isTitlePreview) {
      const ctx = this.ctx;
      const theme = Cryo.Config.THEMES[levelState.level.theme] || Cryo.Config.THEMES.dawn;

      ctx.save();
      this._drawSky(ctx, theme, time);
      if (theme.aurora) {
        this._drawAurora(ctx, theme, time);
      }
      this._drawParallaxMountains(ctx, theme, camera.x, time);

      // World transform
      ctx.save();
      ctx.translate(
        Math.round(-camera.x + shakeX),
        Math.round(-camera.y + shakeY)
      );

      this._drawWindZones(ctx, levelState, theme, time);
      this._drawWindStreaks(ctx, levelState, theme, time);
      this._drawSigns(ctx, levelState);
      this._drawMoverCables(ctx, levelState);
      this._drawPlatforms(ctx, levelState, theme, time);
      this._drawHazards(ctx, levelState);
      this._drawCheckpoints(ctx, levelState, time);
      this._drawSwitches(ctx, levelState, time);
      this._drawGate(ctx, levelState, time);
      this._drawRelays(ctx, levelState, player, time);
      this._drawCores(ctx, levelState, time);
      this._drawPennant(ctx, player);
      this._drawPlayer(ctx, player, time);
      this._drawWorldParticles(ctx);

      ctx.restore();

      // Atmospheric drifting snow in screen space
      this._drawSnow(ctx, theme);

      // Subtle off-screen objective indicators while actively playing
      if (!isTitlePreview) {
        this._drawEdgeIndicators(ctx, levelState, camera, time);
      }

      ctx.restore();
    }

    _drawSky(ctx, theme, time) {
      const g = ctx.createLinearGradient(0, 0, 0, this.height);
      g.addColorStop(0, theme.skyTop);
      g.addColorStop(0.54, theme.skyMid);
      g.addColorStop(1, theme.skyBottom);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.width, this.height);

      // Crisp stars in darker upper sky
      const showStars = theme.aurora ? 0.9 : 0.4;
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const tw = 0.55 + Math.sin(time * 1.9 + s.phase) * 0.45;
        ctx.fillStyle = `rgba(230, 248, 255, ${(tw * showStars * (1 - s.y * 1.4)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x * this.width, s.y * this.height, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Low sun / polar moon glow
      const sx = this.width * theme.sunPos.x;
      const sy = this.height * theme.sunPos.y;
      const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, Math.max(this.width, this.height) * 0.32);
      halo.addColorStop(0, theme.horizonGlow);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, this.width, this.height);

      ctx.fillStyle = theme.sunColor;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(sx, sy, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    _drawAurora(ctx, theme, time) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      for (let band = 0; band < theme.auroraColors.length; band++) {
        const color = theme.auroraColors[band];
        ctx.fillStyle = color;
        ctx.beginPath();
        const baseH = this.height * (0.14 + band * 0.08);
        ctx.moveTo(0, baseH);
        const steps = 24;
        for (let i = 0; i <= steps; i++) {
          const x = (i / steps) * this.width;
          const wave =
            Math.sin(i * 0.42 + time * (0.35 + band * 0.12) + band * 2.1) * 34 +
            Math.cos(i * 0.21 - time * 0.25) * 18;
          ctx.lineTo(x, baseH + wave);
        }
        for (let i = steps; i >= 0; i--) {
          const x = (i / steps) * this.width;
          const wave =
            Math.sin(i * 0.42 + time * (0.35 + band * 0.12) + band * 2.1) * 34 +
            Math.cos(i * 0.21 - time * 0.25) * 18;
          const thickness = 55 + Math.sin(i * 0.6 + time * 0.6) * 20;
          ctx.lineTo(x, baseH + wave + thickness);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawParallaxMountains(ctx, theme, camX, time) {
      this._drawRidgeLayer(ctx, this.peaksFar, theme.ridgeFar, camX * 0.08, false, time);
      this._drawRidgeLayer(ctx, this.peaksMid, theme.ridgeMid, camX * 0.16, true, time);
      this._drawRidgeLayer(ctx, this.peaksNear, theme.ridgeNear, camX * 0.28, false, time);
    }

    _drawRidgeLayer(ctx, pts, color, scrollX, drawBeacons, time) {
      const span = Math.max(this.width * 1.4, 1400);
      const offset = -((scrollX % span) + span) % span;

      for (let copy = 0; copy < 2; copy++) {
        const baseX = offset + copy * span;
        ctx.beginPath();
        ctx.moveTo(baseX, this.height);
        for (let i = 0; i < pts.length; i++) {
          ctx.lineTo(baseX + pts[i].t * span, pts[i].y * this.height);
        }
        ctx.lineTo(baseX + span, this.height);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();

        // Subtle rim light on crest
        ctx.strokeStyle = "rgba(190, 235, 255, 0.12)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < pts.length; i++) {
          const px = baseX + pts[i].t * span;
          const py = pts[i].y * this.height;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Tiny distant research antennae on mid peaks
        if (drawBeacons) {
          for (let i = 3; i < pts.length - 3; i += 6) {
            const px = baseX + pts[i].t * span;
            const py = pts[i].y * this.height;
            ctx.strokeStyle = "rgba(180, 220, 240, 0.28)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px, py - 18);
            ctx.stroke();

            const blink = Math.sin(time * 2.5 + i) > 0.2;
            ctx.fillStyle = blink ? "rgba(251, 191, 36, 0.85)" : "rgba(251, 191, 36, 0.2)";
            ctx.beginPath();
            ctx.arc(px, py - 19, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    _drawWindZones(ctx, levelState, theme, time) {
      for (let i = 0; i < levelState.windZones.length; i++) {
        const z = levelState.windZones[i];
        const zs = Cryo.Physics.getWindZoneState(z, time, levelState.switchStates);

        if (z.shape === "vortex") {
          ctx.save();
          const rg = ctx.createRadialGradient(z.cx, z.cy, 24, z.cx, z.cy, z.r);
          rg.addColorStop(0, "rgba(94, 234, 212, 0.22)");
          rg.addColorStop(0.55, "rgba(56, 189, 248, 0.11)");
          rg.addColorStop(1, "rgba(56, 189, 248, 0)");
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(z.cx, z.cy, z.r, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = "rgba(165, 243, 252, 0.22)";
          ctx.setLineDash([10, 14]);
          ctx.lineDashOffset = -time * 42 * (z.spin || 1);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(z.cx, z.cy, z.r * 0.72, 0, Math.PI * 2);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(z.cx, z.cy, z.r * 0.42, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Eye core glyph
          ctx.fillStyle = "rgba(224, 255, 252, 0.35)";
          ctx.beginPath();
          ctx.arc(z.cx, z.cy, 10 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          continue;
        }

        // Rectangular wind corridor
        ctx.save();
        const alpha = 0.055 + zs.strength * 0.11;
        const angle = Math.atan2(zs.vy, zs.vx);
        ctx.fillStyle = z.mode === "alternating"
          ? `rgba(251, 191, 36, ${alpha * 0.78})`
          : z.switchId
            ? `rgba(94, 234, 212, ${alpha})`
            : `rgba(148, 224, 245, ${alpha})`;
        ctx.fillRect(z.x, z.y, z.w, z.h);

        // Subtle dashed border
        ctx.strokeStyle = z.mode === "alternating"
          ? "rgba(251, 191, 36, 0.28)"
          : z.switchId
            ? "rgba(94, 234, 212, 0.38)"
            : "rgba(165, 243, 252, 0.18)";
        ctx.lineWidth = 1.25;
        ctx.setLineDash([6, 8]);
        ctx.strokeRect(z.x + 1, z.y + 1, z.w - 2, z.h - 2);
        ctx.setLineDash([]);

        // Animated direction chevrons inside zone
        const cols = Math.max(1, Math.floor(z.w / 110));
        const rows = Math.max(1, Math.floor(z.h / 100));
        ctx.strokeStyle = z.mode === "alternating"
          ? `rgba(254, 240, 138, ${0.22 + zs.strength * 0.35})`
          : `rgba(224, 248, 255, ${0.18 + zs.strength * 0.32})`;
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cx = z.x + ((c + 0.5) / cols) * z.w;
            const cy = z.y + ((r + 0.5) / rows) * z.h;
            const pulseShift = Math.sin(time * 4 - (c + r) * 0.7) * 5;
            ctx.save();
            ctx.translate(cx + Math.cos(angle) * pulseShift, cy + Math.sin(angle) * pulseShift);
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.moveTo(-6, -6);
            ctx.lineTo(4, 0);
            ctx.lineTo(-6, 6);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Small crisp wind label if defined
        if (z.label) {
          ctx.font = "700 10px 'Cascadia Mono', Consolas, monospace";
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(224, 247, 255, 0.55)";
          ctx.fillText(z.label, z.x + z.w * 0.5, z.y + 15);
        }

        ctx.restore();
      }
    }

    _drawWindStreaks(ctx, levelState, theme, time) {
      const streaks = Cryo.Particles.windStreaks;
      ctx.save();
      ctx.lineCap = "round";

      for (let i = 0; i < streaks.length; i++) {
        const st = streaks[i];
        const z = levelState.windZones[st.zoneIndex];
        if (!z) continue;
        const zs = Cryo.Physics.getWindZoneState(z, time, levelState.switchStates);
        if (!zs.active || zs.strength < 0.08) continue;

        if (z.shape === "vortex") {
          const spin = z.spin || 1;
          ctx.strokeStyle = `rgba(182, 255, 244, ${(0.28 + zs.strength * 0.42).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(z.cx, z.cy, st.radius, st.angle, st.angle + st.len * spin, spin < 0);
          ctx.stroke();
        } else {
          const x = z.x + st.px * z.w;
          const y = z.y + st.py * z.h;
          const mag = Math.hypot(zs.vx, zs.vy) || 1;
          const dx = (zs.vx / mag) * st.length;
          const dy = (zs.vy / mag) * st.length;
          ctx.strokeStyle = theme.windColor;
          ctx.globalAlpha = st.alpha * Math.min(1, zs.strength + 0.15);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x - dx * 0.5, y - dy * 0.5);
          ctx.lineTo(x + dx * 0.5, y + dy * 0.5);
          ctx.stroke();
        }
      }

      ctx.globalAlpha = 1;
      ctx.restore();
    }

    _drawSigns(ctx, levelState) {
      ctx.save();
      ctx.font = "700 11px 'Cascadia Mono', Consolas, monospace";
      ctx.textAlign = "center";

      for (let i = 0; i < levelState.signs.length; i++) {
        const s = levelState.signs[i];
        const postH = 42;
        ctx.strokeStyle = "#8a6842";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x, s.y - postH);
        ctx.stroke();

        const tw = ctx.measureText(s.text).width;
        const bw = tw + 18;
        const bh = 22;
        const bx = s.x - bw * 0.5;
        const by = s.y - postH - bh + 4;

        ctx.fillStyle = "rgba(10, 26, 42, 0.84)";
        ctx.strokeStyle = "rgba(229, 184, 105, 0.72)";
        ctx.lineWidth = 1.4;
        this._roundRect(ctx, bx, by, bw, bh, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#e0f7ff";
        ctx.fillText(s.text, s.x, by + 15);
      }

      ctx.restore();
    }

    _drawMoverCables(ctx, levelState) {
      ctx.save();
      ctx.strokeStyle = "rgba(180, 224, 240, 0.35)";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      for (let i = 0; i < levelState.movers.length; i++) {
        const m = levelState.movers[i];
        ctx.beginPath();
        ctx.moveTo(m.startX + m.w * 0.5, m.startY + m.h * 0.5);
        ctx.lineTo(m.endX + m.w * 0.5, m.endY + m.h * 0.5);
        ctx.stroke();

        // Anchor pulley dots
        ctx.setLineDash([]);
        ctx.fillStyle = "#e5b869";
        ctx.beginPath();
        ctx.arc(m.startX + m.w * 0.5, m.startY + m.h * 0.5, 4, 0, Math.PI * 2);
        ctx.arc(m.endX + m.w * 0.5, m.endY + m.h * 0.5, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.setLineDash([5, 5]);
      }
      ctx.setLineDash([]);
      ctx.restore();
    }

    _drawPlatforms(ctx, levelState, theme, time) {
      // Standard static platforms
      for (let i = 0; i < levelState.platforms.length; i++) {
        const p = levelState.platforms[i];
        this._drawIceBlock(ctx, p, theme);
      }

      // Moving platforms
      for (let i = 0; i < levelState.movers.length; i++) {
        const m = levelState.movers[i];
        ctx.save();
        ctx.fillStyle = theme.iceMid;
        this._roundRect(ctx, m.x, m.y, m.w, m.h, 6);
        ctx.fill();
        ctx.fillStyle = theme.iceTop;
        this._roundRect(ctx, m.x, m.y, m.w, 7, 4);
        ctx.fill();
        ctx.strokeStyle = "#e5b869";
        ctx.lineWidth = 2;
        this._roundRect(ctx, m.x, m.y, m.w, m.h, 6);
        ctx.stroke();
        // Brass end rivets
        ctx.fillStyle = "#fef3c7";
        ctx.beginPath();
        ctx.arc(m.x + 8, m.y + m.h * 0.5, 2.2, 0, Math.PI * 2);
        ctx.arc(m.x + m.w - 8, m.y + m.h * 0.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Brittle ice bridges
      for (let i = 0; i < levelState.brittles.length; i++) {
        const b = levelState.brittles[i];
        ctx.save();
        if (b.state === "broken") {
          ctx.strokeStyle = "rgba(165, 243, 252, 0.3)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 6]);
          ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
          ctx.setLineDash([]);
          ctx.restore();
          continue;
        }
        const jitter = b.state === "shaking" ? (Math.random() - 0.5) * 4 : 0;
        ctx.translate(jitter, b.state === "shaking" ? (Math.random() - 0.5) * 2 : 0);

        ctx.fillStyle = b.state === "shaking" ? "#bae6fd" : "#7dd3fc";
        this._roundRect(ctx, b.x, b.y, b.w, b.h, 4);
        ctx.fill();

        ctx.fillStyle = "#f0f9ff";
        ctx.fillRect(b.x + 3, b.y + 1, b.w - 6, 6);

        // Fracture crack lines
        ctx.strokeStyle = b.state === "shaking" ? "#0c4a6e" : "rgba(12, 74, 110, 0.55)";
        ctx.lineWidth = b.state === "shaking" ? 2 : 1.3;
        ctx.beginPath();
        ctx.moveTo(b.x + b.w * 0.25, b.y);
        ctx.lineTo(b.x + b.w * 0.32, b.y + b.h * 0.55);
        ctx.lineTo(b.x + b.w * 0.28, b.y + b.h);
        ctx.moveTo(b.x + b.w * 0.68, b.y);
        ctx.lineTo(b.x + b.w * 0.61, b.y + b.h * 0.6);
        ctx.lineTo(b.x + b.w * 0.72, b.y + b.h);
        ctx.stroke();

        ctx.restore();
      }

      // Mist platforms (frozen by Cryo-Pulse)
      for (let i = 0; i < levelState.mists.length; i++) {
        const m = levelState.mists[i];
        ctx.save();
        if (m.freezeTimer > 0) {
          const frac = Math.min(1, m.freezeTimer / Cryo.Config.PLAYER.MIST_FREEZE_DURATION);
          ctx.fillStyle = "rgba(103, 232, 249, 0.85)";
          this._roundRect(ctx, m.x, m.y, m.w, m.h, 6);
          ctx.fill();

          ctx.strokeStyle = "#ecfeff";
          ctx.lineWidth = 2;
          this._roundRect(ctx, m.x, m.y, m.w, m.h, 6);
          ctx.stroke();

          // Freeze duration indicator bar
          ctx.fillStyle = "#e0f2fe";
          ctx.fillRect(m.x + 6, m.y + m.h - 6, (m.w - 12) * frac, 3);
        } else {
          // Ethereal drifting mist outline inviting Cryo-Pulse
          const pulse = 0.28 + Math.sin(time * 3.5 + i) * 0.1;
          ctx.fillStyle = `rgba(186, 230, 253, ${pulse * 0.55})`;
          this._roundRect(ctx, m.x, m.y, m.w, m.h, 12);
          ctx.fill();

          ctx.strokeStyle = `rgba(165, 243, 252, ${pulse + 0.15})`;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 6]);
          ctx.lineDashOffset = -time * 18;
          this._roundRect(ctx, m.x, m.y, m.w, m.h, 12);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.font = "700 9px 'Cascadia Mono', Consolas, monospace";
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(224, 247, 255, 0.55)";
          ctx.fillText("PULSE [E]", m.x + m.w * 0.5, m.y + m.h * 0.5 + 3);
        }
        ctx.restore();
      }
    }

    _drawIceBlock(ctx, p, theme) {
      ctx.save();
      const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + Math.min(p.h, 140));
      if (p.kind === "ice") {
        grad.addColorStop(0, theme.iceMid);
        grad.addColorStop(1, theme.iceBody);
      } else {
        grad.addColorStop(0, theme.iceBody);
        grad.addColorStop(1, theme.iceRock);
      }

      ctx.fillStyle = grad;
      this._roundRect(ctx, p.x, p.y, p.w, p.h, p.oneWay ? 7 : 4);
      ctx.fill();

      // Subtle diagonal glacial strata highlights
      ctx.save();
      this._roundRect(ctx, p.x, p.y, p.w, p.h, p.oneWay ? 7 : 4);
      ctx.clip();
      ctx.fillStyle = "rgba(255, 255, 255, 0.045)";
      const stripeCount = Math.min(10, Math.floor(p.w / 65));
      for (let i = 0; i < stripeCount; i++) {
        const sx = p.x + i * 70 - 10;
        ctx.beginPath();
        ctx.moveTo(sx, p.y);
        ctx.lineTo(sx + 26, p.y);
        ctx.lineTo(sx - 18, p.y + Math.min(p.h, 120));
        ctx.lineTo(sx - 44, p.y + Math.min(p.h, 120));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Crisp snow-cap crust on top
      const capH = p.oneWay ? 8 : 11;
      ctx.fillStyle = theme.iceTop;
      this._roundRect(ctx, p.x - 1, p.y - 1, p.w + 2, capH, 5);
      ctx.fill();

      // Bottom edge bevel on floating platforms
      if (p.oneWay) {
        ctx.strokeStyle = theme.iceEdge;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x + 6, p.y + p.h);
        ctx.lineTo(p.x + p.w - 6, p.y + p.h);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    _drawHazards(ctx, levelState) {
      ctx.save();
      for (let i = 0; i < levelState.hazards.length; i++) {
        const h = levelState.hazards[i];
        const count = Math.max(2, Math.floor(h.w / 14));
        const sw = h.w / count;
        for (let k = 0; k < count; k++) {
          const sx = h.x + k * sw;
          ctx.beginPath();
          ctx.moveTo(sx, h.y + h.h);
          ctx.lineTo(sx + sw * 0.5, h.y);
          ctx.lineTo(sx + sw, h.y + h.h);
          ctx.closePath();

          const g = ctx.createLinearGradient(sx, h.y, sx, h.y + h.h);
          g.addColorStop(0, "#fecdd3");
          g.addColorStop(0.55, "#fb7185");
          g.addColorStop(1, "#881337");
          ctx.fillStyle = g;
          ctx.fill();

          ctx.strokeStyle = "rgba(255, 241, 242, 0.75)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawCheckpoints(ctx, levelState, time) {
      ctx.save();
      for (let i = 0; i < levelState.checkpoints.length; i++) {
        const cp = levelState.checkpoints[i];
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y);
        ctx.lineTo(cp.x, cp.y - 34);
        ctx.stroke();

        const wave = Math.sin(time * 7 + i) * 3;
        ctx.fillStyle = cp.activated ? "#5eead4" : "rgba(229, 184, 105, 0.65)";
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y - 34);
        ctx.lineTo(cp.x + 18, cp.y - 28 + wave * 0.5);
        ctx.lineTo(cp.x, cp.y - 21);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawSwitches(ctx, levelState, time) {
      ctx.save();
      for (let i = 0; i < levelState.switches.length; i++) {
        const sw = levelState.switches[i];
        const active = !!levelState.switchStates[sw.id];

        // Brass pedestal
        ctx.strokeStyle = active ? "#5eead4" : "#e5b869";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y);
        ctx.lineTo(sw.x, sw.y - 46);
        ctx.stroke();

        // Glow ring
        ctx.fillStyle = active ? "rgba(94, 234, 212, 0.25)" : "rgba(229, 184, 105, 0.2)";
        ctx.beginPath();
        ctx.arc(sw.x, sw.y - 52, 22 + Math.sin(time * 4) * 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Spinning arrow vane
        ctx.save();
        ctx.translate(sw.x, sw.y - 52);
        ctx.rotate(active ? -Math.PI * 0.5 : Math.PI * 0.5);
        ctx.fillStyle = active ? "#5eead4" : "#f5d89a";
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-8, -8);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-8, 8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        ctx.font = "700 10px 'Cascadia Mono', Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = active ? "#99f6e4" : "#fde68a";
        ctx.fillText(active ? "BOOST ON" : "VANE", sw.x, sw.y - 78);
      }
      ctx.restore();
    }

    _drawRelays(ctx, levelState, player, time) {
      const radius = Cryo.Config.RELAY.RADIUS;
      for (let i = 0; i < levelState.relays.length; i++) {
        const r = levelState.relays[i];
        const hubX = r.x;
        const hubY = r.y - 74;

        ctx.save();

        // Capture field aura
        if (!r.completed) {
          ctx.strokeStyle = r.tetherActive
            ? "rgba(94, 234, 212, 0.65)"
            : "rgba(148, 224, 245, 0.16)";
          ctx.lineWidth = r.tetherActive ? 2 : 1.2;
          ctx.setLineDash([6, 8]);
          ctx.lineDashOffset = -time * 22;
          ctx.beginPath();
          ctx.arc(hubX, hubY, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Data tether beam to probe
        if (r.tetherActive && !r.completed && player) {
          ctx.strokeStyle = "rgba(94, 234, 212, 0.85)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(hubX, hubY);
          const midX = (hubX + player.x + player.w * 0.5) * 0.5;
          const midY = (hubY + player.y + player.h * 0.2) * 0.5 + Math.sin(time * 24) * 6;
          ctx.quadraticCurveTo(midX, midY, player.x + player.w * 0.5, player.y + 8);
          ctx.stroke();
        }

        // Base plinth
        ctx.fillStyle = "#1f3d56";
        ctx.fillRect(r.x - 16, r.y - 10, 32, 10);
        ctx.fillStyle = "#e5b869";
        ctx.fillRect(r.x - 12, r.y - 13, 24, 3);

        // Tower mast
        ctx.strokeStyle = r.completed ? "#99f6e4" : "#d9e9f2";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y - 12);
        ctx.lineTo(hubX, hubY);
        ctx.stroke();

        // Diagonal cross braces
        ctx.strokeStyle = "rgba(229, 184, 105, 0.7)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(r.x - 10, r.y - 12);
        ctx.lineTo(r.x + 2, r.y - 42);
        ctx.moveTo(r.x + 10, r.y - 12);
        ctx.lineTo(r.x - 2, r.y - 42);
        ctx.stroke();

        // Progress calibration ring around rotor hub
        ctx.fillStyle = "rgba(7, 22, 36, 0.78)";
        ctx.beginPath();
        ctx.arc(hubX, hubY, 26, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = "rgba(148, 224, 245, 0.28)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(hubX, hubY, 26, 0, Math.PI * 2);
        ctx.stroke();

        if (r.progress > 0) {
          ctx.strokeStyle = r.completed ? "#5eead4" : "#38bdf8";
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.arc(
            hubX,
            hubY,
            26,
            -Math.PI * 0.5,
            -Math.PI * 0.5 + Math.PI * 2 * Math.min(1, r.progress)
          );
          ctx.stroke();
        }

        // Spinning 3-cup anemometer rotor
        ctx.save();
        ctx.translate(hubX, hubY);
        ctx.rotate(r.rotorAngle);
        for (let k = 0; k < 3; k++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.strokeStyle = r.completed ? "#99f6e4" : "#e5b869";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -18);
          ctx.stroke();

          ctx.fillStyle = r.completed ? "#5eead4" : "#67e8f9";
          ctx.beginPath();
          ctx.arc(0, -19, 4.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Center hub glow
        ctx.fillStyle = r.completed ? "#ccfbf1" : "#fef3c7";
        ctx.beginPath();
        ctx.arc(hubX, hubY, 4.5, 0, Math.PI * 2);
        ctx.fill();

        if (r.completed) {
          // Subtle upright beacon light pillar
          const bg = ctx.createLinearGradient(hubX, hubY, hubX, hubY - 110);
          bg.addColorStop(0, "rgba(94, 234, 212, 0.45)");
          bg.addColorStop(1, "rgba(94, 234, 212, 0)");
          ctx.fillStyle = bg;
          ctx.fillRect(hubX - 4, hubY - 110, 8, 90);
        }

        ctx.font = "700 10px 'Cascadia Mono', Consolas, monospace";
        ctx.textAlign = "center";
        ctx.fillStyle = r.completed ? "#99f6e4" : "#e0f7ff";
        ctx.fillText(r.completed ? "LOCKED" : r.label, hubX, hubY - 34);

        ctx.restore();
      }
    }

    _drawCores(ctx, levelState, time) {
      for (let i = 0; i < levelState.cores.length; i++) {
        const c = levelState.cores[i];
        if (c.collected) continue;
        const bob = Math.sin(time * 3.4 + c.bobPhase) * 6;
        const cy = c.y + bob;

        ctx.save();
        // Halo
        const halo = ctx.createRadialGradient(c.x, cy, 2, c.x, cy, 24);
        halo.addColorStop(0, "rgba(253, 230, 138, 0.65)");
        halo.addColorStop(1, "rgba(229, 184, 105, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(c.x, cy, 24, 0, Math.PI * 2);
        ctx.fill();

        // Faceted diamond crystal
        ctx.translate(c.x, cy);
        ctx.rotate(Math.sin(time * 2 + c.bobPhase) * 0.14);
        ctx.fillStyle = "#e5b869";
        ctx.strokeStyle = "#fffbeb";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(10, 0);
        ctx.lineTo(0, 13);
        ctx.lineTo(-10, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#fef3c7";
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(5, -1);
        ctx.lineTo(0, 4);
        ctx.lineTo(-5, -1);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    _drawGate(ctx, levelState, time) {
      const g = levelState.gate;
      const gw = Cryo.Config.GATE.WIDTH;
      const gh = Cryo.Config.GATE.HEIGHT;
      const x = g.x;
      const y = g.y;
      const remaining = levelState.relays.filter((r) => !r.completed).length;

      ctx.save();
      // Portal beam inside arch
      if (g.unlocked) {
        const bg = ctx.createLinearGradient(x, y - gh, x, y);
        bg.addColorStop(0, "rgba(94, 234, 212, 0.65)");
        bg.addColorStop(0.5, "rgba(56, 189, 248, 0.45)");
        bg.addColorStop(1, "rgba(94, 234, 212, 0.72)");
        ctx.fillStyle = bg;
        this._roundRect(ctx, x - gw * 0.4, y - gh + 10, gw * 0.8, gh - 10, 18);
        ctx.fill();

        // Swirling aurora ring
        ctx.strokeStyle = "rgba(236, 254, 255, 0.85)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(x, y - gh * 0.5, 18 + Math.sin(time * 5) * 3, time * 2.4, time * 2.4 + Math.PI * 1.45);
        ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(15, 34, 54, 0.68)";
        this._roundRect(ctx, x - gw * 0.4, y - gh + 10, gw * 0.8, gh - 10, 18);
        ctx.fill();
      }

      // Twin brass-and-steel arch pillars
      ctx.fillStyle = "#1d3a52";
      ctx.strokeStyle = g.unlocked ? "#5eead4" : "#e5b869";
      ctx.lineWidth = 3;
      this._roundRect(ctx, x - gw * 0.5, y - gh, 14, gh, 4);
      ctx.fill();
      ctx.stroke();
      this._roundRect(ctx, x + gw * 0.5 - 14, y - gh, 14, gh, 4);
      ctx.fill();
      ctx.stroke();

      // Top crossbar arch
      ctx.fillStyle = "#244763";
      this._roundRect(ctx, x - gw * 0.56, y - gh - 10, gw * 1.12, 18, 6);
      ctx.fill();
      ctx.stroke();

      ctx.font = "700 10px 'Cascadia Mono', Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = g.unlocked ? "#99f6e4" : "#fde68a";
      ctx.fillText(
        g.unlocked ? "EXIT READY" : `LOCKED (${remaining})`,
        x,
        y - gh - 18
      );
      ctx.restore();
    }

    _drawPennant(ctx, player) {
      const pts = Cryo.Particles.pennant;
      if (!pts || pts.length < 2) return;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 0; i < pts.length - 1; i++) {
        ctx.strokeStyle = player.sailOpen ? "#5eead4" : "#fb7185";
        ctx.lineWidth = Math.max(1.5, 5.5 - i * 0.65);
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawPlayer(ctx, p, time) {
      const cx = p.x + p.w * 0.5;
      const bottomY = p.y + p.h;

      ctx.save();
      ctx.translate(cx, bottomY);
      ctx.scale(p.squashX, p.squashY);

      // Subtle tilt with horizontal speed
      const tilt = Cryo.Physics.clamp(p.vx / 1400, -0.18, 0.18);
      ctx.rotate(tilt);

      // Cryo-Sail canopy when deployed!
      if (p.sailOpen) {
        ctx.save();
        const billow = Math.sin(time * 16) * 2.5 + Cryo.Physics.clamp((p.localWind.wx || 0) * 0.02, -5, 5);
        const sailGrad = ctx.createLinearGradient(-34, -56, 34, -26);
        sailGrad.addColorStop(0, "rgba(94, 234, 212, 0.92)");
        sailGrad.addColorStop(0.5, "rgba(224, 247, 255, 0.95)");
        sailGrad.addColorStop(1, "rgba(56, 189, 248, 0.92)");
        ctx.fillStyle = sailGrad;
        ctx.strokeStyle = "#e5b869";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-36, -30);
        ctx.quadraticCurveTo(0 + billow, -64, 36, -30);
        ctx.quadraticCurveTo(0, -39, -36, -30);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Rigging cords
        ctx.strokeStyle = "rgba(224, 247, 255, 0.7)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-26, -33);
        ctx.lineTo(-8, -22);
        ctx.moveTo(26, -33);
        ctx.lineTo(8, -22);
        ctx.stroke();
        ctx.restore();
      }

      // Ice Anchor spike below probe when anchored!
      if (p.anchorActive) {
        ctx.fillStyle = "#e5b869";
        ctx.strokeStyle = "#fef3c7";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-7, -2);
        ctx.lineTo(7, -2);
        ctx.lineTo(0, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Skids / animated boots
      const stride = p.grounded ? Math.sin(p.walkPhase) * 4 : 0;
      ctx.fillStyle = "#e5b869";
      ctx.fillRect(-10 + stride * 0.5, -5, 8, 5);
      ctx.fillRect(2 - stride * 0.5, -5, 8, 5);

      // Probe body chassis
      const bodyGrad = ctx.createLinearGradient(-13, -34, 13, -4);
      bodyGrad.addColorStop(0, "#f0f9ff");
      bodyGrad.addColorStop(0.55, "#38bdf8");
      bodyGrad.addColorStop(1, "#0e4d6b");
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = p.pulseFlash > 0.1 ? "#ccfbf1" : "#e5b869";
      ctx.lineWidth = 2;
      this._roundRect(ctx, -13, -34, 26, 30, 10);
      ctx.fill();
      ctx.stroke();

      // Visor window
      ctx.fillStyle = "#082032";
      this._roundRect(ctx, p.facing * 3 - 8, -28, 16, 11, 5);
      ctx.fill();

      // Visor glint / eye light
      ctx.fillStyle = p.sailOpen ? "#5eead4" : "#67e8f9";
      ctx.beginPath();
      ctx.arc(p.facing * 5 - 1, -22.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.facing * 5 + 4, -22.5, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Live spinning miniature anemometer mast mounted on probe head!
      ctx.strokeStyle = "#e5b869";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(0, -47);
      ctx.stroke();

      const armSpan = 10;
      const rx = Math.cos(p.rotorAngle) * armSpan;
      ctx.strokeStyle = "#fef3c7";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-rx, -47);
      ctx.lineTo(rx, -47);
      ctx.stroke();

      ctx.fillStyle = "#67e8f9";
      ctx.beginPath();
      ctx.arc(-rx, -47, 2.8, 0, Math.PI * 2);
      ctx.arc(rx, -47, 2.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawWorldParticles(ctx) {
      const bursts = Cryo.Particles.bursts;
      for (let i = 0; i < bursts.length; i++) {
        const b = bursts[i];
        const alpha = Math.max(0, b.life / b.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }

      const rings = Cryo.Particles.rings;
      for (let i = 0; i < rings.length; i++) {
        const r = rings[i];
        const alpha = Math.max(0, r.life / r.maxLife);
        ctx.globalAlpha = alpha * 0.9;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.lineWidth * alpha;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    _drawSnow(ctx, theme) {
      const snow = Cryo.Particles.snow;
      ctx.fillStyle = theme.snowColor;
      for (let i = 0; i < snow.length; i++) {
        const s = snow[i];
        ctx.globalAlpha = s.alpha;
        ctx.beginPath();
        ctx.arc(s.x * this.width, s.y * this.height, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    _drawEdgeIndicators(ctx, levelState, camera, time) {
      const targets = [];
      levelState.relays.forEach((r) => {
        if (!r.completed) {
          targets.push({ x: r.x, y: r.y - 74, color: "#67e8f9", label: r.label });
        }
      });
      if (targets.length === 0 && levelState.gate.unlocked) {
        targets.push({ x: levelState.gate.x, y: levelState.gate.y - 48, color: "#5eead4", label: "EXIT" });
      }

      const pad = 38;
      ctx.save();
      ctx.font = "700 9px 'Cascadia Mono', Consolas, monospace";
      ctx.textAlign = "center";

      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const sx = t.x - camera.x;
        const sy = t.y - camera.y;
        if (sx >= 24 && sx <= this.width - 24 && sy >= 70 && sy <= this.height - 24) {
          continue; // visible on screen
        }
        const cx = this.width * 0.5;
        const cy = this.height * 0.5;
        const angle = Math.atan2(sy - cy, sx - cx);
        const ix = Cryo.Physics.clamp(sx, pad, this.width - pad);
        const iy = Cryo.Physics.clamp(sy, 98, this.height - pad);

        ctx.save();
        ctx.translate(ix, iy);
        ctx.globalAlpha = 0.72 + Math.sin(time * 5 + i) * 0.18;
        ctx.fillStyle = "rgba(8, 22, 36, 0.8)";
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = t.color;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.save();
        ctx.rotate(angle);
        ctx.fillStyle = t.color;
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-4, -5);
        ctx.lineTo(-4, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.restore();
      }
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.lineTo(x + w - rr, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
      ctx.lineTo(x + w, y + h - rr);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
      ctx.lineTo(x + rr, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
      ctx.lineTo(x, y + rr);
      ctx.quadraticCurveTo(x, y, x + rr, y);
      ctx.closePath();
    }
  }

  Cryo.Renderer = Renderer;
})(window);
