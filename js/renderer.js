/* ==========================================================================
   Cryo Anemometer — Futuristic Cryogenic Storage Vault 2D Renderer
   Draws frozen steel bulkhead walls, glowing liquid-nitrogen pipes, animated
   cryo-stasis silos, rotating turbines, overhead gantry cranes, metallic
   catwalks, volumetric lab lighting, sparkling ice particles, and the probe.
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

      // Seeded deterministic bubbles inside background cryo-pods
      this.podBubbles = [];
      for (let i = 0; i < 40; i++) {
        this.podBubbles.push({
          lane: i % 8,
          ox: (Math.random() - 0.5) * 0.62,
          phase: Math.random(),
          speed: 0.14 + Math.random() * 0.22,
          r: 1.5 + Math.random() * 2.8
        });
      }

      // Seeded deterministic ceiling icicle lengths
      this.icicleSeeds = [];
      for (let i = 0; i < 64; i++) {
        this.icicleSeeds.push({
          len: 10 + Math.abs(Math.sin(i * 1.9)) * 28,
          w: 4 + (i % 4) * 2.2
        });
      }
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

    render(levelState, player, camera, time, shakeX, shakeY, isTitlePreview) {
      const ctx = this.ctx;
      const theme = Cryo.Config.THEMES[levelState.level.theme] || Cryo.Config.THEMES.dawn;

      ctx.save();

      // 1. Deep cryogenic vault backdrop & tiled frozen steel bulkheads
      this._drawVaultBackdrop(ctx, theme, camera.x, camera.y, time);

      // 2. Parallax animated cryo-stasis silos, telemetry racks & deep glowing pipes
      this._drawFarVaultLayer(ctx, theme, camera.x, time);

      // 3. Mid-ground trusses, rotating ventilation fans, crane rail & glowing manifolds
      this._drawMidVaultLayer(ctx, theme, camera.x, time);

      // 4. Drifting ambient cryo-vapor mist clouds
      this._drawMistPlumes(ctx, theme);

      // 5. Overhead cold-LED volumetric light cones
      this._drawVolumetricLights(ctx, theme, camera.x, time);

      // 6. Ceiling frost & icicle fringe
      this._drawCeilingFrost(ctx, theme, camera.x);

      // World-space foreground layer
      ctx.save();
      ctx.translate(
        Math.round(-camera.x + shakeX),
        Math.round(-camera.y + shakeY)
      );

      this._drawWindZones(ctx, levelState, theme, time);
      this._drawPressureZones(ctx, levelState, time);
      this._drawWindStreaks(ctx, levelState, theme, time);
      if (levelState.level.isTutorial) {
        this._drawTutorialSafetyBanner(ctx, levelState);
      }
      this._drawSigns(ctx, levelState, theme);
      this._drawMoverCables(ctx, levelState, theme, time);
      this._drawPlatforms(ctx, levelState, theme, time);
      this._drawHazards(ctx, levelState, time);
      this._drawBarriers(ctx, levelState, theme, time);
      this._drawCheckpoints(ctx, levelState, theme, time);
      this._drawSwitches(ctx, levelState, theme, time);
      this._drawGate(ctx, levelState, theme, time);
      this._drawCentralReactor(ctx, levelState, time);
      this._drawRelays(ctx, levelState, player, theme, time);
      this._drawNetworkLinks(ctx, levelState, time);
      this._drawCores(ctx, levelState, theme, time);
      this._drawPennant(ctx, player, theme);
      this._drawPlayer(ctx, player, theme, time);
      this._drawWorldParticles(ctx);

      ctx.restore();

      // 7. Foreground shimmering ice crystals & frost dust
      this._drawIceParticles(ctx, theme, time);

      // 8. Subtle crystalline corner frost glow frame + EMP & pressure wave edge flash
      this._drawFrostFrame(ctx, theme);
      this._drawEmpEdgeFlash(ctx, levelState, time);
      this._drawPressureWaveFlash(ctx, levelState, time);

      // 9. Off-screen objective pointers while actively playing
      if (!isTitlePreview) {
        this._drawEdgeIndicators(ctx, levelState, camera, theme, time);
      }

      ctx.restore();
    }

    /* ----------------------------------------------------------------------
       VAULT BACKGROUND & FROZEN BULKHEAD WALLS
       ---------------------------------------------------------------------- */
    _drawVaultBackdrop(ctx, theme, camX, camY, time) {
      const g = ctx.createLinearGradient(0, 0, 0, this.height);
      g.addColorStop(0, theme.vaultBgTop);
      g.addColorStop(0.55, theme.vaultBgMid);
      g.addColorStop(1, theme.vaultBgBottom);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.width, this.height);

      // Tiled insulated cryo-panel grid with parallax
      const tileW = 128;
      const tileH = 96;
      const ox = -((camX * 0.14) % tileW + tileW) % tileW;
      const oy = -((camY * 0.1) % tileH + tileH) % tileH;

      ctx.save();
      ctx.strokeStyle = theme.wallSeam;
      ctx.lineWidth = 1;
      for (let x = ox - tileW; x < this.width + tileW; x += tileW) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
        ctx.stroke();

        // Corner bolts/rivets inside panel
        ctx.fillStyle = "rgba(190, 232, 248, 0.08)";
        for (let y = oy - tileH; y < this.height + tileH; y += tileH) {
          ctx.fillRect(x + 6, y + 6, 3, 3);
          ctx.fillRect(x + tileW - 9, y + 6, 3, 3);
          ctx.fillRect(x + 6, y + tileH - 9, 3, 3);
          ctx.fillRect(x + tileW - 9, y + tileH - 9, 3, 3);
        }
      }
      for (let y = oy - tileH; y < this.height + tileH; y += tileH) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
        ctx.stroke();
      }

      // Subtle crystalline frost patches clinging to background bulkhead walls
      const frostSpan = 360;
      const fox = -((camX * 0.14) % frostSpan + frostSpan) % frostSpan;
      for (let x = fox - frostSpan; x < this.width + frostSpan; x += frostSpan) {
        const fg = ctx.createRadialGradient(x + 120, 120, 10, x + 120, 120, 140);
        fg.addColorStop(0, "rgba(210, 246, 255, 0.075)");
        fg.addColorStop(1, "rgba(210, 246, 255, 0)");
        ctx.fillStyle = fg;
        ctx.fillRect(x, 0, 280, 280);

        // Diagonal ice-crack sheen lines on frozen wall
        ctx.strokeStyle = "rgba(200, 242, 255, 0.07)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 40, 20);
        ctx.lineTo(x + 85, 76);
        ctx.lineTo(x + 70, 128);
        ctx.moveTo(x + 85, 76);
        ctx.lineTo(x + 132, 94);
        ctx.stroke();
      }

      // Subtle vertical chamber depth band pulse
      const pulse = 0.04 + Math.sin(time * 0.7) * 0.015;
      ctx.fillStyle = theme.pipeGlow;
      ctx.globalAlpha = pulse;
      ctx.fillRect(0, this.height * 0.62, this.width, 4);
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    _drawFarVaultLayer(ctx, theme, camX, time) {
      const baySpan = 420;
      const offset = -((camX * 0.22) % baySpan + baySpan) % baySpan;

      for (let x = offset - baySpan, idx = 0; x < this.width + baySpan; x += baySpan, idx++) {
        // Monumental vertical structural vault rib
        ctx.fillStyle = theme.wallRib;
        ctx.fillRect(x, 0, 44, this.height);
        ctx.fillStyle = "rgba(220, 246, 255, 0.06)";
        ctx.fillRect(x + 4, 0, 5, this.height);

        // Glowing vertical conduit inlaid in vault rib
        this._drawGlowingPipeV(ctx, x + 22, 0, this.height, 6, theme, time, idx * 0.9);

        // Cryogenic Stasis Silo / Storage Pod inside bay
        const podX = x + 130;
        const podW = 76;
        const podTop = this.height * 0.2;
        const podH = this.height * 0.64;

        // Pod housing frame (top & bottom caps)
        ctx.fillStyle = theme.metalDark;
        this._roundRect(ctx, podX - 8, podTop - 16, podW + 16, 22, 5);
        ctx.fill();
        this._roundRect(ctx, podX - 8, podTop + podH - 6, podW + 16, 26, 5);
        ctx.fill();

        // Translucent frosted cryo cylinder
        const pg = ctx.createLinearGradient(podX, podTop, podX + podW, podTop);
        pg.addColorStop(0, "rgba(8, 22, 34, 0.72)");
        pg.addColorStop(0.28, theme.podGlass);
        pg.addColorStop(0.5, "rgba(224, 249, 255, 0.14)");
        pg.addColorStop(0.76, theme.podGlass);
        pg.addColorStop(1, "rgba(8, 22, 34, 0.78)");
        ctx.fillStyle = pg;
        ctx.fillRect(podX, podTop, podW, podH);

        // Inner glowing core column pulse
        const glowAlpha = 0.22 + Math.sin(time * 1.4 + idx * 1.7) * 0.08;
        ctx.fillStyle = theme.podCore;
        ctx.globalAlpha = glowAlpha;
        ctx.fillRect(podX + podW * 0.36, podTop + 12, podW * 0.28, podH - 24);
        ctx.globalAlpha = 1;

        // Rising cryo bubbles inside silo
        ctx.save();
        ctx.beginPath();
        ctx.rect(podX + 4, podTop + 8, podW - 8, podH - 16);
        ctx.clip();
        ctx.fillStyle = "rgba(224, 252, 255, 0.42)";
        for (let b = 0; b < this.podBubbles.length; b++) {
          const bb = this.podBubbles[b];
          if (bb.lane !== (idx & 7)) continue;
          const prog = (bb.phase + time * bb.speed) % 1;
          const bx = podX + podW * 0.5 + bb.ox * podW + Math.sin(time * 2 + b) * 3;
          const by = podTop + podH - prog * (podH - 12);
          ctx.beginPath();
          ctx.arc(bx, by, bb.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Glass outline & horizontal ring clamps
        ctx.strokeStyle = "rgba(180, 236, 252, 0.22)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(podX, podTop, podW, podH);
        ctx.fillStyle = theme.metalMid;
        for (let r = 1; r <= 3; r++) {
          const ry = podTop + (podH / 4) * r;
          ctx.fillRect(podX - 4, ry - 3, podW + 8, 6);
        }

        // Tall Telemetry / Cryo-Server Rack beside pod
        const rackX = x + 265;
        const rackW = 86;
        const rackTop = this.height * 0.32;
        const rackH = this.height * 0.54;
        ctx.fillStyle = theme.wallPanel;
        ctx.fillRect(rackX, rackTop, rackW, rackH);
        ctx.strokeStyle = "rgba(148, 224, 245, 0.16)";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(rackX, rackTop, rackW, rackH);

        // Animated blinking LED status bars on rack
        for (let row = 0; row < 10; row++) {
          const ly = rackTop + 16 + row * ((rackH - 30) / 10);
          ctx.fillStyle = "rgba(4, 12, 22, 0.6)";
          ctx.fillRect(rackX + 10, ly, rackW - 20, 8);
          const blink = Math.sin(time * 3.1 + idx * 2.3 + row * 1.4) > -0.15;
          ctx.fillStyle = (row + idx) % 4 === 0 ? theme.warnLed : theme.accentLed;
          ctx.globalAlpha = blink ? 0.72 : 0.16;
          ctx.fillRect(rackX + 14, ly + 2, 10, 4);
          ctx.fillRect(rackX + 30, ly + 2, (row * 7 + 14) % 34, 4);
          ctx.globalAlpha = 1;
        }
      }
    }

    _drawMidVaultLayer(ctx, theme, camX, time) {
      // Upper glowing horizontal coolant pipeline spanning whole vault
      const topPipeY = 58;
      this._drawGlowingPipeH(ctx, 0, this.width, topPipeY, 12, theme, time, camX * 0.32, 1);

      // Lower secondary coolant line receding in depth
      const lowPipeY = this.height - 96;
      this._drawGlowingPipeH(ctx, 0, this.width, lowPipeY, 9, theme, time, camX * 0.32, -0.8);

      // Overhead gantry steel rail
      ctx.fillStyle = theme.metalDark;
      ctx.fillRect(0, 82, this.width, 10);
      ctx.fillStyle = theme.metalTop;
      ctx.fillRect(0, 82, this.width, 2);

      // Animated overhead robotic crane carrying glowing cryo-canister!
      const craneTrack = Math.max(this.width + 260, 1400);
      const craneX = ((time * 38 - camX * 0.32) % craneTrack + craneTrack) % craneTrack - 130;
      ctx.save();
      ctx.fillStyle = theme.metalMid;
      this._roundRect(ctx, craneX - 28, 76, 56, 20, 4);
      ctx.fill();
      ctx.fillStyle = theme.warnLed;
      ctx.globalAlpha = 0.75 + Math.sin(time * 5) * 0.25;
      ctx.beginPath();
      ctx.arc(craneX - 18, 86, 2.6, 0, Math.PI * 2);
      ctx.arc(craneX + 18, 86, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      // Cable & dangling cryo canister
      const sway = Math.sin(time * 2.1) * 4;
      ctx.strokeStyle = "rgba(200, 232, 248, 0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(craneX, 96);
      ctx.lineTo(craneX + sway, 142);
      ctx.stroke();

      ctx.fillStyle = theme.metalDark;
      this._roundRect(ctx, craneX + sway - 14, 142, 28, 44, 6);
      ctx.fill();
      ctx.fillStyle = theme.pipeGlow;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(craneX + sway - 8, 150, 16, 28);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = theme.metalRim;
      ctx.lineWidth = 1.4;
      this._roundRect(ctx, craneX + sway - 14, 142, 28, 44, 6);
      ctx.stroke();
      ctx.restore();

      // Rotating industrial ventilation turbine fans in mid-ground bays
      const fanSpan = 620;
      const offset = -((camX * 0.34) % fanSpan + fanSpan) % fanSpan;
      for (let x = offset - fanSpan, idx = 0; x < this.width + fanSpan; x += fanSpan, idx++) {
        const fx = x + 210;
        const fy = this.height * 0.26 + (idx % 2) * 140;
        const fr = 48;

        ctx.save();
        ctx.translate(fx, fy);

        // Dark recessed duct cavity
        ctx.fillStyle = "rgba(4, 12, 22, 0.65)";
        ctx.beginPath();
        ctx.arc(0, 0, fr + 6, 0, Math.PI * 2);
        ctx.fill();

        // Subtle glowing cyan ring behind blades
        ctx.strokeStyle = theme.pipeGlow;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, fr - 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Spinning turbine blades
        ctx.save();
        ctx.rotate(time * (idx % 2 === 0 ? 1.15 : -0.95) + idx);
        ctx.fillStyle = theme.metalMid;
        for (let b = 0; b < 6; b++) {
          ctx.rotate((Math.PI * 2) / 6);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(10, -fr + 6);
          ctx.lineTo(-4, -fr + 10);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Outer metallic fan shroud & safety grille crossbars
        ctx.strokeStyle = theme.metalTop;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(0, 0, fr + 3, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = "rgba(18, 36, 52, 0.72)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-fr, 0);
        ctx.lineTo(fr, 0);
        ctx.moveTo(0, -fr);
        ctx.lineTo(0, fr);
        ctx.stroke();

        // Hub cap
        ctx.fillStyle = theme.metalDark;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme.accentLed;
        ctx.globalAlpha = 0.75;
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.restore();
      }
    }

    _drawGlowingPipeH(ctx, x1, x2, y, thick, theme, time, scrollOffset, speedDir) {
      const len = x2 - x1;
      ctx.save();

      // Soft outer halo glow
      ctx.fillStyle = theme.pipeGlow;
      ctx.globalAlpha = 0.14;
      ctx.fillRect(x1, y - thick * 1.1, len, thick * 2.2);
      ctx.globalAlpha = 1;

      // Dark metallic pipe casing
      ctx.fillStyle = theme.pipeBody;
      ctx.fillRect(x1, y - thick * 0.5, len, thick);

      // Inner translucent glowing coolant core
      ctx.fillStyle = theme.pipeGlow;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x1, y - thick * 0.22, len, thick * 0.44);
      ctx.globalAlpha = 1;

      // Animated traveling liquid-nitrogen energy pulses
      const pulseSpacing = 220;
      const travel = ((time * 95 * speedDir - scrollOffset) % pulseSpacing + pulseSpacing) % pulseSpacing;
      ctx.fillStyle = theme.pipePulse;
      ctx.globalAlpha = 0.72;
      for (let px = x1 + travel - pulseSpacing; px < x2 + pulseSpacing; px += pulseSpacing) {
        ctx.fillRect(px, y - thick * 0.2, 42, thick * 0.4);
      }
      ctx.globalAlpha = 1;

      // Flanged pipe couplings
      const flangeSpacing = 180;
      const fOff = -((scrollOffset % flangeSpacing) + flangeSpacing) % flangeSpacing;
      ctx.fillStyle = theme.metalTop;
      for (let fx = fOff; fx < this.width + flangeSpacing; fx += flangeSpacing) {
        ctx.fillRect(fx - 4, y - thick * 0.78, 8, thick * 1.56);
        ctx.fillStyle = theme.metalDark;
        ctx.fillRect(fx - 1, y - thick * 0.78, 2, thick * 1.56);
        ctx.fillStyle = theme.metalTop;
      }

      ctx.restore();
    }

    _drawGlowingPipeV(ctx, x, y1, y2, thick, theme, time, phase) {
      const h = y2 - y1;
      ctx.save();
      ctx.fillStyle = theme.pipeBody;
      ctx.fillRect(x - thick * 0.5, y1, thick, h);
      ctx.fillStyle = theme.pipeGlow;
      ctx.globalAlpha = 0.42;
      ctx.fillRect(x - thick * 0.24, y1, thick * 0.48, h);

      // Vertical rising coolant pulse
      const span = 260;
      const py = ((y2 - (time * 68 + phase * 110)) % span + span) % span;
      ctx.fillStyle = theme.pipePulse;
      ctx.globalAlpha = 0.75;
      for (let yy = py - span; yy < y2 + span; yy += span) {
        ctx.fillRect(x - thick * 0.2, yy, thick * 0.4, 34);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    _drawVolumetricLights(ctx, theme, camX, time) {
      const spacing = 460;
      const offset = -((camX * 0.28) % spacing + spacing) % spacing;

      ctx.save();
      for (let x = offset - spacing, idx = 0; x < this.width + spacing; x += spacing, idx++) {
        const lx = x + 180;
        const flicker = 0.88 + Math.sin(time * 2.2 + idx * 1.8) * 0.08;

        // Wide slanted volumetric laboratory light cone
        const cg = ctx.createLinearGradient(lx, 0, lx, this.height * 0.88);
        cg.addColorStop(0, theme.lightCone);
        cg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = cg;
        ctx.globalAlpha = flicker;
        ctx.beginPath();
        ctx.moveTo(lx - 44, 0);
        ctx.lineTo(lx + 44, 0);
        ctx.lineTo(lx + 165, this.height * 0.88);
        ctx.lineTo(lx - 165, this.height * 0.88);
        ctx.closePath();
        ctx.fill();

        // Overhead LED fixture bar
        ctx.globalAlpha = 1;
        ctx.fillStyle = theme.metalDark;
        ctx.fillRect(lx - 52, 0, 104, 10);
        ctx.fillStyle = theme.lightStrip;
        ctx.fillRect(lx - 44, 7, 88, 5);
      }
      ctx.restore();
    }

    _drawCeilingFrost(ctx, theme, camX) {
      const span = 56;
      const ox = -((camX * 0.48) % span + span) % span;
      ctx.save();
      // Frozen rim along top ceiling beam
      ctx.fillStyle = theme.metalDark;
      ctx.fillRect(0, 0, this.width, 8);
      ctx.fillStyle = "rgba(210, 245, 255, 0.32)";
      ctx.fillRect(0, 8, this.width, 4);

      // Subtle hanging icicles framing ceiling
      for (let x = ox - span, i = 0; x < this.width + span; x += span, i++) {
        const seed = this.icicleSeeds[Math.abs(i) % this.icicleSeeds.length];
        ctx.fillStyle = "rgba(186, 238, 255, 0.28)";
        ctx.beginPath();
        ctx.moveTo(x, 8);
        ctx.lineTo(x + seed.w, 8);
        ctx.lineTo(x + seed.w * 0.5, 8 + seed.len);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawMistPlumes(ctx, theme) {
      const plumes = Cryo.Particles.mistPlumes;
      ctx.save();
      for (let i = 0; i < plumes.length; i++) {
        const m = plumes[i];
        const px = m.x * this.width;
        const py = m.y * this.height;
        const g = ctx.createRadialGradient(px, py, 8, px, py, m.r);
        g.addColorStop(0, theme.fogColor);
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(px, py, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    }

    _drawFrostFrame(ctx, theme) {
      // Soft icy vignette around viewport edges to reinforce sub-zero atmosphere
      const grad = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        Math.min(this.width, this.height) * 0.36,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.72
      );
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(10, 44, 66, 0.42)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);

      // Subtle glowing frost lip on extreme bottom corners
      ctx.fillStyle = theme.pipeGlow;
      ctx.globalAlpha = 0.06;
      ctx.fillRect(0, this.height - 3, this.width, 3);
      ctx.globalAlpha = 1;
    }

    _drawPressureWaveFlash(ctx, levelState, time) {
      const pw = levelState.pressureWave;
      if (!pw || !pw.enabled) return;
      let color = null;
      let alpha = 0;
      if (pw.flash > 0.02) {
        color = pw.state === "low" ? "251, 146, 60" : "45, 212, 191";
        alpha = pw.flash * 0.22;
      } else if (pw.phase === "warning") {
        color = pw.nextState === "low" ? "251, 191, 36" : "56, 216, 255";
        alpha = 0.06 + Math.abs(Math.sin(time * 8)) * 0.1;
      }
      if (!color || alpha <= 0.01) return;

      ctx.save();
      const gradTop = ctx.createLinearGradient(0, 0, 0, 56);
      gradTop.addColorStop(0, `rgba(${color}, ${alpha.toFixed(3)})`);
      gradTop.addColorStop(1, `rgba(${color}, 0)`);
      ctx.fillStyle = gradTop;
      ctx.fillRect(0, 0, this.width, 56);
      ctx.restore();
    }

    _drawEmpEdgeFlash(ctx, levelState, time) {
      const emp = levelState.emp;
      if (!emp || !emp.enabled) return;
      let alpha = 0;
      if (emp.flash > 0.01) {
        alpha = emp.flash * 0.34;
      } else if (emp.phase === "warning") {
        alpha = 0.06 + Math.abs(Math.sin(time * 9)) * 0.14;
      }
      if (alpha <= 0.01) return;

      ctx.save();
      const g = ctx.createRadialGradient(
        this.width * 0.5,
        this.height * 0.5,
        Math.min(this.width, this.height) * 0.32,
        this.width * 0.5,
        this.height * 0.5,
        Math.max(this.width, this.height) * 0.72
      );
      g.addColorStop(0, "rgba(192, 132, 252, 0)");
      g.addColorStop(1, `rgba(217, 70, 239, ${alpha.toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }

    _drawEmpOverlay(ctx, x, y, radius, obj, isTarget, emp, time) {
      if (!emp) return;
      // 1. Incoming EMP warning reticle on most-recently-used switch
      if (emp.phase === "warning" && isTarget && obj.empLockTimer <= 0) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 16);
        ctx.save();
        ctx.strokeStyle = `rgba(232, 121, 249, ${(0.45 + pulse * 0.5).toFixed(2)})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -time * 48;
        ctx.beginPath();
        ctx.arc(x, y, radius + 10 + pulse * 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        const txt = `EMP ${emp.countdown.toFixed(1)}s`;
        ctx.font = "700 10px 'Cascadia Mono', Consolas, monospace";
        const bw = ctx.measureText(txt).width + 14;
        ctx.fillStyle = "rgba(42, 8, 52, 0.92)";
        ctx.strokeStyle = "#e879f9";
        ctx.lineWidth = 1.4;
        this._roundRect(ctx, x - bw * 0.5, y + radius + 12, bw, 18, 4);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = "#f5d0fe";
        ctx.fillText(txt, x, y + radius + 24);
        ctx.restore();
      }

      // 2. Active EMP lock ring + countdown badge
      if (obj.empLockTimer > 0) {
        const frac = Math.max(0, Math.min(1, obj.empLockTimer / (obj.empLockMax || 5)));
        ctx.save();
        // Translucent magenta lock shroud
        ctx.fillStyle = "rgba(112, 26, 117, 0.3)";
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();

        // Depleting radial lock timer arc
        ctx.strokeStyle = "#e879f9";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, y, radius + 4, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
        ctx.stroke();

        // Tiny electric arcs sparking off locked switch
        const ang = time * 14;
        ctx.strokeStyle = "#f5d0fe";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(ang) * (radius - 2), y + Math.sin(ang) * (radius - 2));
        ctx.lineTo(x + Math.cos(ang + 0.2) * (radius + 9), y + Math.sin(ang + 0.2) * (radius + 9));
        ctx.stroke();

        // Floating countdown lock pill
        const ltxt = `LOCK ${obj.empLockTimer.toFixed(1)}s`;
        ctx.font = "700 10px 'Cascadia Mono', Consolas, monospace";
        const bw = ctx.measureText(ltxt).width + 14;
        ctx.fillStyle = "rgba(42, 8, 52, 0.94)";
        ctx.strokeStyle = "#e879f9";
        ctx.lineWidth = 1.4;
        this._roundRect(ctx, x - bw * 0.5, y + radius + 12, bw, 18, 4);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = "center";
        ctx.fillStyle = "#f5d0fe";
        ctx.fillText(ltxt, x, y + radius + 24);
        ctx.restore();
      }
    }

    /* ----------------------------------------------------------------------
       WORLD-SPACE AIRFLOW VENTS / WIND CHAMBERS
       ---------------------------------------------------------------------- */
    _drawWindZones(ctx, levelState, theme, time) {
      for (let i = 0; i < levelState.windZones.length; i++) {
        const z = levelState.windZones[i];
        const zs = Cryo.Physics.getWindZoneState(z, time, levelState.switchStates, levelState.valveAngles, levelState);

        if (z.shape === "vortex") {
          ctx.save();
          const rg = ctx.createRadialGradient(z.cx, z.cy, 20, z.cx, z.cy, z.r);
          rg.addColorStop(0, "rgba(45, 212, 191, 0.28)");
          rg.addColorStop(0.55, "rgba(56, 189, 248, 0.14)");
          rg.addColorStop(1, "rgba(56, 189, 248, 0)");
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(z.cx, z.cy, z.r, 0, Math.PI * 2);
          ctx.fill();

          // Superconducting containment rings
          ctx.strokeStyle = theme.pipeGlow;
          ctx.globalAlpha = 0.38;
          ctx.setLineDash([12, 10]);
          ctx.lineDashOffset = -time * 52 * (z.spin || 1);
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(z.cx, z.cy, z.r * 0.72, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = theme.warnLed;
          ctx.globalAlpha = 0.34;
          ctx.beginPath();
          ctx.arc(z.cx, z.cy, z.r * 0.42, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;

          // Reactor eye core
          ctx.fillStyle = theme.lightStrip;
          ctx.beginPath();
          ctx.arc(z.cx, z.cy, 12 + Math.sin(time * 4.5) * 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          continue;
        }

        // Pressurized Cryo-Vent Airflow Shaft
        ctx.save();
        const alpha = 0.06 + zs.strength * 0.12;
        const angle = Math.atan2(zs.vy, zs.vx);
        ctx.fillStyle = z.mode === "alternating"
          ? `rgba(251, 191, 36, ${alpha * 0.85})`
          : z.switchId
            ? `rgba(45, 212, 191, ${alpha * 1.05})`
            : `rgba(56, 216, 255, ${alpha})`;
        ctx.fillRect(z.x, z.y, z.w, z.h);

        // Industrial framed edge borders
        ctx.strokeStyle = z.mode === "alternating"
          ? "rgba(251, 191, 36, 0.34)"
          : z.switchId
            ? "rgba(94, 234, 212, 0.44)"
            : "rgba(103, 232, 249, 0.24)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([7, 7]);
        ctx.strokeRect(z.x + 1, z.y + 1, z.w - 2, z.h - 2);
        ctx.setLineDash([]);

        // Emitter grate at source edge for updraft ducts
        if (Math.abs(z.vy) > Math.abs(z.vx) && z.vy < 0) {
          ctx.fillStyle = theme.metalDark;
          ctx.fillRect(z.x, z.y + z.h - 10, z.w, 10);
          ctx.fillStyle = theme.pipeGlow;
          ctx.globalAlpha = 0.35 + zs.strength * 0.4;
          ctx.fillRect(z.x + 6, z.y + z.h - 7, z.w - 12, 4);
          ctx.globalAlpha = 1;
        }

        // Animated airflow chevrons
        const cols = Math.max(1, Math.floor(z.w / 108));
        const rows = Math.max(1, Math.floor(z.h / 98));
        ctx.strokeStyle = z.mode === "alternating"
          ? `rgba(254, 240, 138, ${0.24 + zs.strength * 0.38})`
          : `rgba(210, 248, 255, ${0.20 + zs.strength * 0.34})`;
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cx = z.x + ((c + 0.5) / cols) * z.w;
            const cy = z.y + ((r + 0.5) / rows) * z.h;
            const shift = Math.sin(time * 4.4 - (c + r) * 0.7) * 5;
            ctx.save();
            ctx.translate(cx + Math.cos(angle) * shift, cy + Math.sin(angle) * shift);
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.moveTo(-6, -6);
            ctx.lineTo(4, 0);
            ctx.lineTo(-6, 6);
            ctx.stroke();
            ctx.restore();
          }
        }

        if (z.label || z.rotorId || z.sourceRotorId) {
          ctx.font = "700 10px 'Cascadia Mono', Consolas, monospace";
          ctx.textAlign = "center";
          const title = z.label || (z.rotorId ? "TOWER DUCT" : "LINKED DUCT");
          ctx.fillStyle = z.rotorId && zs.aligned
            ? "rgba(153, 246, 228, 0.92)"
            : "rgba(210, 248, 255, 0.72)";
          ctx.fillText(title, z.x + z.w * 0.5, z.y + 15);

          // Live computed airflow speed & efficiency badge (matches physics!)
          if (z.rotorId || z.sourceRotorId || z.switchId) {
            const pct = Math.round(zs.strength * 100);
            const readout = `${zs.speedMs.toFixed(1)} m/s · ${pct}%`;
            ctx.font = "700 9px 'Cascadia Mono', Consolas, monospace";
            ctx.fillStyle = zs.aligned && zs.strength >= 0.95
              ? "#5eead4"
              : zs.strength < 0.6
                ? "#fde68a"
                : "#7dd3fc";
            ctx.fillText(readout, z.x + z.w * 0.5, z.y + 27);
          }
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
        const zs = Cryo.Physics.getWindZoneState(z, time, levelState.switchStates, levelState.valveAngles, levelState);
        if (!zs.active || zs.strength < 0.08) continue;

        if (z.shape === "vortex") {
          const spin = z.spin || 1;
          ctx.strokeStyle = `rgba(182, 255, 244, ${(0.28 + zs.strength * 0.45).toFixed(2)})`;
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

    /* ----------------------------------------------------------------------
       HOLOGRAPHIC LAB SIGNAGE
       ---------------------------------------------------------------------- */
    _drawTutorialSafetyBanner(ctx, levelState) {
      ctx.save();
      const bx = levelState.level.width * 0.5;
      const by = 188;
      const text = "FROST FRACTURES: INACTIVE   //   EMP HAZARDS: INACTIVE   //   CALIBRATION BAY";
      ctx.font = "700 10px 'Cascadia Mono', Consolas, monospace";
      const bw = ctx.measureText(text).width + 32;
      const bh = 26;

      ctx.fillStyle = "rgba(5, 22, 34, 0.72)";
      ctx.strokeStyle = "rgba(94, 234, 212, 0.42)";
      ctx.lineWidth = 1.2;
      this._roundRect(ctx, bx - bw * 0.5, by, bw, bh, 6);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "#99f6e4";
      ctx.fillText(text, bx, by + 17);
      ctx.restore();
    }

    _drawSigns(ctx, levelState, theme) {
      ctx.save();
      ctx.font = "700 11px 'Cascadia Mono', Consolas, monospace";
      ctx.textAlign = "center";

      for (let i = 0; i < levelState.signs.length; i++) {
        const s = levelState.signs[i];
        const postH = 42;
        ctx.strokeStyle = theme.metalTop;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x, s.y - postH);
        ctx.stroke();

        const tw = ctx.measureText(s.text).width;
        const bw = tw + 20;
        const bh = 23;
        const bx = s.x - bw * 0.5;
        const by = s.y - postH - bh + 4;

        ctx.fillStyle = "rgba(6, 20, 34, 0.86)";
        ctx.strokeStyle = theme.pipeGlow;
        ctx.lineWidth = 1.3;
        this._roundRect(ctx, bx, by, bw, bh, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#e0faff";
        ctx.fillText(s.text, s.x, by + 15.5);
      }

      ctx.restore();
    }

    /* ----------------------------------------------------------------------
       MAG-LEV RAILS & METALLIC PLATFORMS
       ---------------------------------------------------------------------- */
    _drawMoverCables(ctx, levelState, theme, time) {
      ctx.save();
      for (let i = 0; i < levelState.movers.length; i++) {
        const m = levelState.movers[i];
        const x1 = m.startX + m.w * 0.5;
        const y1 = m.startY + m.h * 0.5;
        const x2 = m.endX + m.w * 0.5;
        const y2 = m.endY + m.h * 0.5;

        // Solid steel mag-lev guide rail
        ctx.strokeStyle = theme.metalTop;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Glowing plasma track stripe
        ctx.strokeStyle = theme.pipeGlow;
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 10]);
        ctx.lineDashOffset = -time * 28;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // End bumper nodes
        ctx.fillStyle = theme.metalDark;
        ctx.strokeStyle = theme.pipeGlow;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(x1, y1, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x2, y2, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawPlatforms(ctx, levelState, theme, time) {
      for (let i = 0; i < levelState.platforms.length; i++) {
        this._drawVaultPlatform(ctx, levelState.platforms[i], theme, time);
      }

      // Mag-lev Cryo-Rail Shuttles (moving platforms)
      for (let i = 0; i < levelState.movers.length; i++) {
        const m = levelState.movers[i];
        ctx.save();
        // Thruster underglow
        const glow = ctx.createRadialGradient(
          m.x + m.w * 0.5, m.y + m.h, 4,
          m.x + m.w * 0.5, m.y + m.h + 4, m.w * 0.55
        );
        glow.addColorStop(0, "rgba(56, 232, 255, 0.35)");
        glow.addColorStop(1, "rgba(56, 232, 255, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(m.x - 10, m.y + m.h - 4, m.w + 20, 26);

        ctx.fillStyle = theme.metalMid;
        this._roundRect(ctx, m.x, m.y, m.w, m.h, 5);
        ctx.fill();
        ctx.fillStyle = theme.iceTop;
        ctx.fillRect(m.x + 3, m.y, m.w - 6, 5);
        ctx.fillStyle = theme.pipeGlow;
        ctx.fillRect(m.x + 12, m.y + m.h - 5, m.w - 24, 3);
        ctx.strokeStyle = theme.metalRim;
        ctx.lineWidth = 1.8;
        this._roundRect(ctx, m.x, m.y, m.w, m.h, 5);
        ctx.stroke();

        // Corner LEDs
        ctx.fillStyle = theme.warnLed;
        ctx.beginPath();
        ctx.arc(m.x + 7, m.y + m.h * 0.5, 2.2, 0, Math.PI * 2);
        ctx.arc(m.x + m.w - 7, m.y + m.h * 0.5, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Brittle Cryo-Glass Containment Bridges & Moving Frost Fractures
      for (let i = 0; i < levelState.brittles.length; i++) {
        const b = levelState.brittles[i];

        // Draw subtle dashed hazard rail for moving brittle fractures
        if (b.isMoving) {
          ctx.save();
          ctx.strokeStyle = "rgba(251, 191, 36, 0.34)";
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(b.startX + b.w * 0.5, b.startY + b.h * 0.5);
          ctx.lineTo(b.endX + b.w * 0.5, b.endY + b.h * 0.5);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = "rgba(251, 191, 36, 0.55)";
          ctx.beginPath();
          ctx.arc(b.startX + b.w * 0.5, b.startY + b.h * 0.5, 3.5, 0, Math.PI * 2);
          ctx.arc(b.endX + b.w * 0.5, b.endY + b.h * 0.5, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.save();
        if (b.state === "broken") {
          ctx.strokeStyle = b.isMoving ? "rgba(251, 191, 36, 0.4)" : "rgba(103, 232, 249, 0.32)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([5, 6]);
          ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
          ctx.setLineDash([]);
          ctx.restore();
          continue;
        }
        const jitter =
          b.state === "shaking" || b.hazardPhase === "warning"
            ? (Math.random() - 0.5) * (b.state === "shaking" ? 4.5 : 2.6)
            : b.hazardPhase === "danger"
              ? (Math.random() - 0.5) * 1.8
              : 0;
        ctx.translate(jitter, b.state === "shaking" ? (Math.random() - 0.5) * 2.5 : 0);

        const isWarn = b.hazardPhase === "warning";
        const isDanger = b.hazardPhase === "danger";

        // Soft warning / danger aura around periodic frost fracture
        if (isWarn || isDanger) {
          ctx.fillStyle = isDanger
            ? `rgba(244, 63, 94, ${(0.22 + Math.sin(time * 16) * 0.1).toFixed(2)})`
            : `rgba(251, 191, 36, ${(0.14 + Math.sin(time * 12) * 0.08).toFixed(2)})`;
          this._roundRect(ctx, b.x - 5, b.y - (isDanger ? 14 : 6), b.w + 10, b.h + (isDanger ? 20 : 12), 6);
          ctx.fill();
        }

        ctx.fillStyle = isDanger
          ? "rgba(251, 113, 133, 0.9)"
          : isWarn || b.state === "shaking"
            ? "rgba(254, 215, 110, 0.88)"
            : b.isMoving
              ? "rgba(125, 224, 250, 0.82)"
              : "rgba(103, 224, 249, 0.72)";
        this._roundRect(ctx, b.x, b.y, b.w, b.h, 3);
        ctx.fill();

        // Brushed steel side brackets (amber/rose trim on hazard fractures)
        ctx.fillStyle = theme.metalDark;
        ctx.fillRect(b.x, b.y, 10, b.h);
        ctx.fillRect(b.x + b.w - 10, b.y, 10, b.h);
        if (b.isMoving || isWarn || isDanger) {
          ctx.fillStyle = isDanger || b.state === "shaking" ? "#fb7185" : "#fbbf24";
          ctx.fillRect(b.x + 2, b.y + 4, 6, b.h - 8);
          ctx.fillRect(b.x + b.w - 8, b.y + 4, 6, b.h - 8);
        }
        ctx.fillStyle = isDanger ? "#ffe4e6" : "#e0fbff";
        ctx.fillRect(b.x + 10, b.y + 1, b.w - 20, 4);

        // Erupting jagged crimson-rose frost spikes during danger phase!
        if (isDanger) {
          const spikeCount = Math.max(4, Math.floor((b.w - 20) / 16));
          const sw = (b.w - 20) / spikeCount;
          for (let k = 0; k < spikeCount; k++) {
            const sx = b.x + 10 + k * sw;
            ctx.beginPath();
            ctx.moveTo(sx, b.y + 1);
            ctx.lineTo(sx + sw * 0.5, b.y - 12 - Math.sin(time * 22 + k) * 2);
            ctx.lineTo(sx + sw, b.y + 1);
            ctx.closePath();
            ctx.fillStyle = "#fb7185";
            ctx.fill();
            ctx.strokeStyle = "#fff1f2";
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        // Countdown progress bar along bottom edge during warning / danger
        if (isWarn || isDanger) {
          const barFrac = Math.max(0, Math.min(1, b.hazardProgress || 0));
          ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
          ctx.fillRect(b.x + 12, b.y + b.h - 6, b.w - 24, 3.5);
          ctx.fillStyle = isDanger ? "#ffe4e6" : "#fef08a";
          ctx.fillRect(b.x + 12, b.y + b.h - 6, (b.w - 24) * barFrac, 3.5);
        }

        // Jagged crystalline fracture lines
        ctx.strokeStyle = isDanger || b.state === "shaking" ? "#881337" : "rgba(12, 74, 110, 0.68)";
        ctx.lineWidth = isDanger || b.state === "shaking" ? 2.4 : 1.4;
        ctx.beginPath();
        ctx.moveTo(b.x + b.w * 0.28, b.y);
        ctx.lineTo(b.x + b.w * 0.35, b.y + b.h * 0.55);
        ctx.lineTo(b.x + b.w * 0.3, b.y + b.h);
        ctx.moveTo(b.x + b.w * 0.66, b.y);
        ctx.lineTo(b.x + b.w * 0.58, b.y + b.h * 0.6);
        ctx.lineTo(b.x + b.w * 0.7, b.y + b.h);
        if (b.isMoving) {
          ctx.moveTo(b.x + b.w * 0.45, b.y + 2);
          ctx.lineTo(b.x + b.w * 0.52, b.y + b.h - 2);
        }
        ctx.stroke();

        // Compact floating status tag during warning / danger
        if (isWarn || isDanger) {
          ctx.font = "700 8px 'Cascadia Mono', Consolas, monospace";
          ctx.textAlign = "center";
          ctx.fillStyle = isDanger ? "#ffe4e6" : "#fef08a";
          ctx.fillText(isDanger ? "! DANGER" : "WARN", b.x + b.w * 0.5, b.y - (isDanger ? 17 : 7));
        }

        ctx.restore();
      }

      // Liquid-Nitrogen Mist Platforms (solidified by Cryo-Pulse)
      for (let i = 0; i < levelState.mists.length; i++) {
        const m = levelState.mists[i];
        ctx.save();
        if (m.freezeTimer > 0) {
          const frac = Math.min(1, m.freezeTimer / Cryo.Config.PLAYER.MIST_FREEZE_DURATION);
          ctx.fillStyle = "rgba(88, 232, 249, 0.84)";
          this._roundRect(ctx, m.x, m.y, m.w, m.h, 5);
          ctx.fill();
          ctx.strokeStyle = "#ecfeff";
          ctx.lineWidth = 2;
          this._roundRect(ctx, m.x, m.y, m.w, m.h, 5);
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(m.x + 8, m.y + m.h - 6, (m.w - 16) * frac, 3);
        } else {
          // Vapor cloud emitter brackets + shimmering mist outline
          const pulse = 0.26 + Math.sin(time * 3.8 + i) * 0.1;
          ctx.fillStyle = `rgba(125, 228, 255, ${pulse * 0.52})`;
          this._roundRect(ctx, m.x, m.y, m.w, m.h, 10);
          ctx.fill();

          ctx.strokeStyle = `rgba(125, 232, 255, ${pulse + 0.2})`;
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 6]);
          ctx.lineDashOffset = -time * 20;
          this._roundRect(ctx, m.x, m.y, m.w, m.h, 10);
          ctx.stroke();
          ctx.setLineDash([]);

          // Side emitter nozzles
          ctx.fillStyle = theme.metalDark;
          ctx.fillRect(m.x - 4, m.y + 4, 8, m.h - 8);
          ctx.fillRect(m.x + m.w - 4, m.y + 4, 8, m.h - 8);

          ctx.font = "700 9px 'Cascadia Mono', Consolas, monospace";
          ctx.textAlign = "center";
          ctx.fillStyle = "rgba(224, 248, 255, 0.65)";
          ctx.fillText("PULSE [E]", m.x + m.w * 0.5, m.y + m.h * 0.5 + 3);
        }
        ctx.restore();
      }
    }

    _drawVaultPlatform(ctx, p, theme, time) {
      ctx.save();
      const isCatwalk = !!p.oneWay;

      // Base metallic body gradient
      const grad = ctx.createLinearGradient(p.x, p.y, p.x, p.y + Math.min(p.h, 180));
      if (p.kind === "ice") {
        grad.addColorStop(0, theme.metalTop);
        grad.addColorStop(0.25, theme.metalMid);
        grad.addColorStop(1, theme.metalDark);
      } else {
        grad.addColorStop(0, theme.metalMid);
        grad.addColorStop(0.45, theme.metalDark);
        grad.addColorStop(1, "#08121c");
      }

      ctx.fillStyle = grad;
      this._roundRect(ctx, p.x, p.y, p.w, p.h, isCatwalk ? 4 : 3);
      ctx.fill();

      // Clip interior industrial details
      ctx.save();
      this._roundRect(ctx, p.x, p.y, p.w, p.h, isCatwalk ? 4 : 3);
      ctx.clip();

      if (isCatwalk) {
        // Diagonal alloy truss bracing inside catwalk girder
        ctx.strokeStyle = "rgba(200, 232, 248, 0.14)";
        ctx.lineWidth = 2;
        const step = 28;
        for (let tx = p.x; tx < p.x + p.w + step; tx += step) {
          ctx.beginPath();
          ctx.moveTo(tx, p.y + 8);
          ctx.lineTo(tx - step * 0.6, p.y + p.h);
          ctx.stroke();
        }
      } else {
        // Panel seam divisions on heavy vault blocks
        ctx.strokeStyle = "rgba(148, 224, 245, 0.12)";
        ctx.lineWidth = 1.2;
        for (let sx = p.x + 64; sx < p.x + p.w; sx += 64) {
          ctx.beginPath();
          ctx.moveTo(sx, p.y);
          ctx.lineTo(sx, p.y + p.h);
          ctx.stroke();
        }
        // Horizontal glowing coolant pipe routed across solid vault walls!
        if (p.h >= 120 && p.w >= 140) {
          const pipeY = p.y + 42;
          ctx.fillStyle = theme.pipeBody;
          ctx.fillRect(p.x + 8, pipeY - 4, p.w - 16, 8);
          ctx.fillStyle = theme.pipeGlow;
          ctx.globalAlpha = 0.52 + Math.sin(time * 2.5 + p.x * 0.01) * 0.16;
          ctx.fillRect(p.x + 12, pipeY - 2, p.w - 24, 4);
          ctx.globalAlpha = 1;

          // Subtle diagonal frost-ice streaks over bulkhead
          ctx.fillStyle = "rgba(210, 246, 255, 0.05)";
          const sc = Math.min(8, Math.floor(p.w / 70));
          for (let k = 0; k < sc; k++) {
            const sx = p.x + k * 72;
            ctx.beginPath();
            ctx.moveTo(sx, p.y);
            ctx.lineTo(sx + 20, p.y);
            ctx.lineTo(sx - 20, p.y + 110);
            ctx.lineTo(sx - 40, p.y + 110);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
      ctx.restore();

      // Brushed alloy border outline
      ctx.strokeStyle = theme.metalRim;
      ctx.globalAlpha = 0.42;
      ctx.lineWidth = 1.4;
      this._roundRect(ctx, p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1, isCatwalk ? 4 : 3);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Frosted top grating deck plate + icy snow crust
      const deckH = isCatwalk ? 8 : 10;
      ctx.fillStyle = theme.iceTop;
      this._roundRect(ctx, p.x - 1, p.y - 1, p.w + 2, deckH * 0.65, 3);
      ctx.fill();
      ctx.fillStyle = theme.pipeGlow;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(p.x + 2, p.y + deckH * 0.65, p.w - 4, 2.5);
      ctx.globalAlpha = 1;

      // Hanging small icicles beneath catwalk decks
      if (isCatwalk && p.w >= 80) {
        ctx.fillStyle = "rgba(190, 242, 255, 0.46)";
        const count = Math.floor(p.w / 38);
        for (let i = 1; i < count; i++) {
          const ix = p.x + i * 38;
          const ilen = 6 + ((i * 11 + p.x) % 10);
          ctx.beginPath();
          ctx.moveTo(ix - 3, p.y + p.h);
          ctx.lineTo(ix + 3, p.y + p.h);
          ctx.lineTo(ix, p.y + p.h + ilen);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Corner rivets on solid blocks
      if (!isCatwalk) {
        ctx.fillStyle = "rgba(220, 245, 255, 0.35)";
        ctx.fillRect(p.x + 6, p.y + 16, 3, 3);
        ctx.fillRect(p.x + p.w - 9, p.y + 16, 3, 3);
      }

      ctx.restore();
    }

    _drawPressureZones(ctx, levelState, time) {
      const zones = levelState.pressureZones;
      if (!zones || zones.length === 0) return;

      ctx.save();
      for (let i = 0; i < zones.length; i++) {
        const pz = zones[i];
        const isWarn = pz.phase === "warning";
        const isSurge = pz.phase === "surge";

        ctx.fillStyle = isSurge
          ? `rgba(244, 63, 94, ${(0.14 + Math.sin(time * 16 + i) * 0.06).toFixed(2)})`
          : isWarn
            ? `rgba(251, 191, 36, ${(0.10 + Math.sin(time * 10 + i) * 0.05).toFixed(2)})`
            : "rgba(56, 189, 248, 0.045)";
        this._roundRect(ctx, pz.x, pz.y, pz.w, pz.h, 14);
        ctx.fill();

        ctx.strokeStyle = isSurge
          ? "rgba(251, 113, 133, 0.65)"
          : isWarn
            ? "rgba(251, 191, 36, 0.55)"
            : "rgba(103, 232, 249, 0.2)";
        ctx.lineWidth = isSurge ? 2.4 : 1.5;
        ctx.setLineDash([8, 8]);
        ctx.lineDashOffset = -time * (isSurge ? 68 : 22);
        this._roundRect(ctx, pz.x, pz.y, pz.w, pz.h, 14);
        ctx.stroke();
        ctx.setLineDash([]);

        // Animated surge ripple rings
        if (isSurge || isWarn) {
          const cx = pz.x + pz.w * 0.5;
          const cy = pz.y + pz.h * 0.5;
          const rr = ((time * (isSurge ? 95 : 42) + i * 50) % 110) + 18;
          ctx.strokeStyle = isSurge ? "rgba(254, 205, 211, 0.45)" : "rgba(254, 240, 138, 0.32)";
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(cx, cy, rr, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Header label & kPa delta readout
        ctx.font = "700 10px 'Cascadia Mono', Consolas, monospace";
        ctx.textAlign = "center";
        const status = isSurge ? `SURGE +${pz.kpaDelta}kPa` : isWarn ? `UNSTABLE +${pz.kpaDelta}kPa` : `CALM ${pz.kpaDelta >= 0 ? "+" : ""}${pz.kpaDelta}kPa`;
        ctx.fillStyle = isSurge ? "#ffe4e6" : isWarn ? "#fde68a" : "rgba(186, 230, 253, 0.6)";
        ctx.fillText(`${pz.label || "PRESSURE"} · ${status}`, pz.x + pz.w * 0.5, pz.y + 18);

        if (isWarn || isSurge) {
          const bw = pz.w - 36;
          ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
          ctx.fillRect(pz.x + 18, pz.y + pz.h - 10, bw, 4);
          ctx.fillStyle = isSurge ? "#fb7185" : "#fbbf24";
          ctx.fillRect(pz.x + 18, pz.y + pz.h - 10, bw * Math.max(0, Math.min(1, pz.progress || 0)), 4);
        }
      }
      ctx.restore();
    }

    _drawBarriers(ctx, levelState, theme, time) {
      const barriers = levelState.barriers;
      if (!barriers || barriers.length === 0) return;

      for (let i = 0; i < barriers.length; i++) {
        const b = barriers[i];
        const half = (b.len || 150) * 0.5;
        const thick = b.thick || 14;

        ctx.save();
        ctx.translate(b.cx, b.cy);

        // Swept boundary hint ring
        ctx.strokeStyle = "rgba(103, 232, 249, 0.14)";
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, half, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.rotate(b.angle || 0);

        // Rotating metallic reactor deflector blade
        ctx.fillStyle = theme.metalDark;
        this._roundRect(ctx, -half, -thick * 0.5, b.len, thick, 6);
        ctx.fill();

        // Glowing cyan/amber energy edges
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(-half + 6, -thick * 0.5 + 1.5, b.len - 12, 3);
        ctx.fillStyle = "#fbbf24";
        ctx.fillRect(-half + 6, thick * 0.5 - 4.5, b.len - 12, 3);

        ctx.strokeStyle = "#e0f7ff";
        ctx.lineWidth = 1.3;
        this._roundRect(ctx, -half, -thick * 0.5, b.len, thick, 6);
        ctx.stroke();

        // Glowing tip bumper caps
        ctx.fillStyle = "#fb7185";
        ctx.beginPath();
        ctx.arc(-half + 5, 0, thick * 0.36, 0, Math.PI * 2);
        ctx.arc(half - 5, 0, thick * 0.36, 0, Math.PI * 2);
        ctx.fill();

        // Central hub cap
        ctx.fillStyle = theme.metalMid;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#e5b869";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = Math.sin(time * 8 + i) > 0 ? "#67e8f9" : "#fbbf24";
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    _drawHazards(ctx, levelState, time) {
      ctx.save();
      for (let i = 0; i < levelState.hazards.length; i++) {
        const h = levelState.hazards[i];

        // Red-amber cryo warning base emitter strip
        ctx.fillStyle = "#450a1c";
        ctx.fillRect(h.x - 2, h.y + h.h - 4, h.w + 4, 6);
        ctx.fillStyle = `rgba(251, 113, 133, ${0.55 + Math.sin(time * 8 + i) * 0.25})`;
        ctx.fillRect(h.x, h.y + h.h - 3, h.w, 2.5);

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
          g.addColorStop(0, "#ffe4e6");
          g.addColorStop(0.5, "#fb7185");
          g.addColorStop(1, "#9f1239");
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = "rgba(255, 241, 242, 0.78)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    _drawCheckpoints(ctx, levelState, theme, time) {
      ctx.save();
      for (let i = 0; i < levelState.checkpoints.length; i++) {
        const cp = levelState.checkpoints[i];
        ctx.fillStyle = theme.metalDark;
        ctx.fillRect(cp.x - 6, cp.y - 5, 12, 5);
        ctx.strokeStyle = cp.activated ? "#5eead4" : theme.metalRim;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y - 5);
        ctx.lineTo(cp.x, cp.y - 36);
        ctx.stroke();

        // Holographic diamond beacon
        const pulse = 5 + Math.sin(time * 5 + i) * 1.4;
        ctx.fillStyle = cp.activated ? "#5eead4" : theme.warnLed;
        ctx.beginPath();
        ctx.moveTo(cp.x, cp.y - 36 - pulse);
        ctx.lineTo(cp.x + pulse, cp.y - 36);
        ctx.lineTo(cp.x, cp.y - 36 + pulse);
        ctx.lineTo(cp.x - pulse, cp.y - 36);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawSwitches(ctx, levelState, theme, time) {
      ctx.save();
      for (let i = 0; i < levelState.switches.length; i++) {
        const sw = levelState.switches[i];
        const active = !!levelState.switchStates[sw.id];
        const empJitter = sw.empShake > 0 ? (Math.random() - 0.5) * 6 : 0;
        const hubX = sw.x + empJitter;
        const hubY = sw.y - 52;
        const isEmpTarget = !!(
          levelState.lastUsedSwitch &&
          levelState.lastUsedSwitch.type === "valve" &&
          levelState.lastUsedSwitch.id === sw.id
        );
        const deg = sw.angleDeg || 0;
        const rad = (deg * Math.PI) / 180;
        const engaged = sw.hovered || sw.dragging || sw.feedbackTimer > 0;

        // Subtle dashed link line connecting valve to controlled airflow duct & pressure targets
        for (let z = 0; z < levelState.windZones.length; z++) {
          const zone = levelState.windZones[z];
          if (zone.switchId === sw.id && zone.shape !== "vortex") {
            ctx.save();
            ctx.strokeStyle = active
              ? "rgba(94, 234, 212, 0.34)"
              : "rgba(251, 191, 36, 0.2)";
            ctx.lineWidth = 1.6;
            ctx.setLineDash([6, 8]);
            ctx.lineDashOffset = -time * 26;
            ctx.beginPath();
            ctx.moveTo(hubX, hubY);
            ctx.lineTo(zone.x + zone.w * 0.5, zone.y + zone.h * 0.65);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
        }
        if (sw.pressureLinks) {
          for (let k = 0; k < sw.pressureLinks.length; k++) {
            const pl = sw.pressureLinks[k];
            const tgt = Cryo.Physics.findRotor(levelState, pl.to);
            if (!tgt) continue;
            ctx.save();
            ctx.strokeStyle = active
              ? "rgba(94, 234, 212, 0.55)"
              : "rgba(251, 191, 36, 0.22)";
            ctx.lineWidth = active ? 2.0 : 1.3;
            ctx.setLineDash([5, 6]);
            ctx.lineDashOffset = -time * (active ? 34 : 14);
            ctx.beginPath();
            ctx.moveTo(hubX, hubY);
            ctx.lineTo(tgt.x, tgt.y - 74);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
        }

        // Base plinth & manifold riser pipe
        ctx.fillStyle = theme.metalDark;
        ctx.fillRect(sw.x - 12, sw.y - 9, 24, 9);
        ctx.strokeStyle = active ? "#5eead4" : theme.warnLed;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(sw.x, sw.y - 9);
        ctx.lineTo(hubX, hubY);
        ctx.stroke();

        // Semi-circular valve angle dial arc (-90..+90 deg)
        ctx.strokeStyle = "rgba(148, 224, 245, 0.26)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(hubX, hubY, 27, -Math.PI, 0);
        ctx.stroke();

        // Active fill arc from 0 (UP) to current handle angle
        ctx.strokeStyle = active ? "#5eead4" : theme.warnLed;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(hubX, hubY, 27, -Math.PI * 0.5, -Math.PI * 0.5 + rad, rad < 0);
        ctx.stroke();

        // Glowing interaction reticle ring
        if (engaged) {
          ctx.strokeStyle = sw.dragging ? "#5eead4" : "#67e8f9";
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.lineDashOffset = -time * 28;
          ctx.beginPath();
          ctx.arc(hubX, hubY, 35, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Industrial valve handwheel
        ctx.fillStyle = "rgba(6, 20, 34, 0.88)";
        ctx.beginPath();
        ctx.arc(hubX, hubY, 20, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(hubX, hubY);
        ctx.rotate(-Math.PI * 0.5 + rad);

        // Rotating spoked wheel
        ctx.strokeStyle = active ? "#5eead4" : theme.warnLed;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-17, 0);
        ctx.lineTo(17, 0);
        ctx.moveTo(0, -17);
        ctx.lineTo(0, 17);
        ctx.stroke();

        // Directional pointer tip
        ctx.fillStyle = active ? "#ccfbf1" : "#fef3c7";
        ctx.beginPath();
        ctx.moveTo(21, 0);
        ctx.lineTo(11, -5.5);
        ctx.lineTo(11, 5.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Center cap
        ctx.fillStyle = active ? "#5eead4" : "#e5b869";
        ctx.beginPath();
        ctx.arc(hubX, hubY, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Label + live angle feedback pill
        const showPill = engaged;
        const badgeText = showPill
          ? (sw.feedbackTimer > 0 && sw.feedbackText
              ? sw.feedbackText
              : `${deg > 1 ? "+" : ""}${Math.round(deg)}° · DRAG / Q·C`)
          : (active ? "BOOST ON" : sw.label);

        ctx.font = "700 10px 'Cascadia Mono', Consolas, monospace";
        ctx.textAlign = "center";
        if (showPill) {
          const bw = ctx.measureText(badgeText).width + 14;
          ctx.fillStyle = "rgba(5, 18, 32, 0.9)";
          ctx.strokeStyle = active ? "#5eead4" : "#fbbf24";
          ctx.lineWidth = 1.2;
          this._roundRect(ctx, hubX - bw * 0.5, hubY - 56, bw, 19, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = active ? "#99f6e4" : "#fde68a";
          ctx.fillText(badgeText, hubX, hubY - 43);
        } else {
          ctx.fillStyle = active ? "#99f6e4" : "#fde68a";
          ctx.fillText(badgeText, hubX, hubY - 36);
        }

        // Auto-reversing countdown ring + warning badge for timed reversing valves
        if (sw.autoReverseInterval) {
          const rem = Math.max(0, sw.autoReverseTimer || 0);
          const frac = Math.max(0, Math.min(1, rem / sw.autoReverseInterval));
          const warnFlip = rem <= 3.0;
          ctx.strokeStyle = warnFlip
            ? (Math.sin(time * 18) > 0 ? "#f0abfc" : "#fde68a")
            : "rgba(251, 191, 36, 0.72)";
          ctx.lineWidth = warnFlip ? 3.2 : 2.5;
          ctx.beginPath();
          ctx.arc(hubX, hubY, 32, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * frac);
          ctx.stroke();

          if (warnFlip && !showPill) {
            ctx.font = "700 9px 'Cascadia Mono', Consolas, monospace";
            ctx.textAlign = "center";
            ctx.fillStyle = "#fde68a";
            ctx.fillText(`FLIP ${rem.toFixed(1)}s`, hubX, hubY - 49);
          }
        }

        // EMP warning / active lock feedback on valve
        this._drawEmpOverlay(ctx, hubX, hubY, 27, sw, isEmpTarget, levelState.emp, time);
      }
      ctx.restore();
    }

    _drawCentralReactor(ctx, levelState, time) {
      const r = levelState.reactor;
      if (!r) return;

      const charge = Math.max(0, Math.min(1, r.charge || 0));
      const online = !!r.activated;
      const balancedCount = levelState.relays.filter((t) => t.atTarget || t.completed).length;
      const total = levelState.relays.length;

      ctx.save();

      // 1. Live power beams feeding from every balanced tower into the reactor core!
      for (let i = 0; i < levelState.relays.length; i++) {
        const t = levelState.relays[i];
        const tx = t.x;
        const ty = t.y - 74;
        const fed = t.atTarget || t.completed;
        ctx.save();
        ctx.strokeStyle = fed
          ? (online ? "rgba(153, 246, 228, 0.9)" : "rgba(45, 212, 191, 0.62)")
          : "rgba(100, 148, 178, 0.22)";
        ctx.lineWidth = fed ? (online ? 4.2 : 2.6) : 1.2;
        ctx.setLineDash(fed ? [12, 8] : [5, 10]);
        ctx.lineDashOffset = -time * (fed ? 92 : 16);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(r.cx, r.cy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // 2. Activated power beam firing from Central Reactor straight to the Final Airlock!
      if (online) {
        const gx = levelState.gate.x;
        const gy = levelState.gate.y - 48;
        ctx.save();
        ctx.strokeStyle = "rgba(94, 234, 212, 0.9)";
        ctx.lineWidth = 6 + Math.sin(time * 12) * 1.5;
        ctx.beginPath();
        ctx.moveTo(r.cx, r.cy);
        ctx.lineTo(gx, gy);
        ctx.stroke();
        ctx.strokeStyle = "#fef3c7";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(r.cx, r.cy);
        ctx.lineTo(gx, gy);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Outer volumetric plasma aura
      const auraR = r.r * (1.35 + charge * 0.65 + (online ? Math.sin(time * 6) * 0.14 : 0));
      const ag = ctx.createRadialGradient(r.cx, r.cy, 12, r.cx, r.cy, auraR);
      if (online) {
        ag.addColorStop(0, "rgba(236, 254, 255, 0.95)");
        ag.addColorStop(0.28, "rgba(45, 212, 191, 0.68)");
        ag.addColorStop(0.65, "rgba(168, 85, 247, 0.34)");
        ag.addColorStop(1, "rgba(0,0,0,0)");
      } else {
        ag.addColorStop(0, `rgba(56, 216, 255, ${(0.22 + charge * 0.45).toFixed(2)})`);
        ag.addColorStop(0.6, `rgba(14, 116, 144, ${(0.1 + charge * 0.22).toFixed(2)})`);
        ag.addColorStop(1, "rgba(0,0,0,0)");
      }
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(r.cx, r.cy, auraR, 0, Math.PI * 2);
      ctx.fill();

      // 4. Counter-rotating titanium containment rings
      ctx.save();
      ctx.translate(r.cx, r.cy);

      // Outer ring
      ctx.save();
      ctx.rotate(r.ringAngle * 0.65);
      ctx.strokeStyle = online ? "#5eead4" : "#38bdf8";
      ctx.lineWidth = 6;
      ctx.setLineDash([28, 16]);
      ctx.beginPath();
      ctx.arc(0, 0, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Middle counter-rotating ring
      ctx.save();
      ctx.rotate(-r.ringAngle * 1.15);
      ctx.strokeStyle = online ? "#fde68a" : "#e5b869";
      ctx.lineWidth = 4;
      ctx.setLineDash([18, 14]);
      ctx.beginPath();
      ctx.arc(0, 0, r.r * 0.74, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Inner plasma ring
      ctx.fillStyle = "rgba(6, 18, 32, 0.85)";
      ctx.beginPath();
      ctx.arc(0, 0, r.r * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = online ? "#ccfbf1" : "rgba(103, 232, 249, 0.45)";
      ctx.lineWidth = 3;
      ctx.stroke();

      // Live charge progress arc
      ctx.strokeStyle = online ? "#5eead4" : "#2dd4bf";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, r.r * 0.56, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * charge);
      ctx.stroke();

      // Glowing reactor sphere core
      const coreR = r.r * (0.24 + charge * 0.16 + (online ? Math.sin(time * 9) * 0.03 : 0));
      ctx.fillStyle = online ? "#ffffff" : "#67e8f9";
      ctx.beginPath();
      ctx.arc(0, 0, coreR, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // 5. Crisp holographic Reactor Telemetry Header
      ctx.font = "700 11px 'Cascadia Mono', Consolas, monospace";
      ctx.textAlign = "center";
      const text = online
        ? "REACTOR ONLINE — 100%"
        : `${r.label} · ${balancedCount}/${total}`;
      const bw = ctx.measureText(text).width + 20;
      ctx.fillStyle = online ? "rgba(6, 44, 48, 0.92)" : "rgba(5, 18, 32, 0.88)";
      ctx.strokeStyle = online ? "#5eead4" : "#38bdf8";
      ctx.lineWidth = 1.5;
      this._roundRect(ctx, r.cx - bw * 0.5, r.cy - r.r - 32, bw, 22, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = online ? "#ccfbf1" : "#bae6fd";
      ctx.fillText(text, r.cx, r.cy - r.r - 17);

      ctx.restore();
    }

    _drawRelays(ctx, levelState, player, theme, time) {
      const radius = Cryo.Config.RELAY.RADIUS;
      for (let i = 0; i < levelState.relays.length; i++) {
        const r = levelState.relays[i];
        const empJitter = r.empShake > 0 ? (Math.random() - 0.5) * 6 : 0;
        const hubX = r.x + empJitter;
        const hubY = r.y - 74;
        const isEmpTarget = !!(
          levelState.lastUsedSwitch &&
          levelState.lastUsedSwitch.type === "rotor" &&
          levelState.lastUsedSwitch.id === r.id
        );

        ctx.save();

        // Animated pressure conduit lines linking this rotor to controlled tower ducts
        for (let z = 0; z < levelState.windZones.length; z++) {
          const zone = levelState.windZones[z];
          if ((zone.rotorId === r.id || zone.sourceRotorId === r.id) && zone.shape !== "vortex") {
            const zs = Cryo.Physics.getWindZoneState(
              zone,
              time,
              levelState.switchStates,
              levelState.valveAngles,
              levelState
            );
            const isPrimary = zone.rotorId === r.id;
            const zx = zone.x + zone.w * 0.5;
            const zy = zone.y + zone.h * 0.55;
            ctx.save();
            ctx.strokeStyle = zs.aligned || r.completed
              ? (isPrimary ? "rgba(94, 234, 212, 0.5)" : "rgba(56, 216, 255, 0.34)")
              : "rgba(251, 191, 36, 0.3)";
            ctx.lineWidth = isPrimary ? 2.1 : 1.4;
            ctx.setLineDash(isPrimary ? [8, 8] : [4, 9]);
            ctx.lineDashOffset = -time * (18 + zs.strength * 42);
            ctx.beginPath();
            ctx.moveTo(hubX, hubY);
            ctx.lineTo(zx, zy);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
        }
        // Holographic calibration field aura
        if (!r.completed) {
          ctx.strokeStyle = r.tetherActive
            ? "rgba(94, 234, 212, 0.72)"
            : "rgba(103, 232, 249, 0.2)";
          ctx.lineWidth = r.tetherActive ? 2.2 : 1.2;
          ctx.setLineDash([6, 8]);
          ctx.lineDashOffset = -time * 24;
          ctx.beginPath();
          ctx.arc(hubX, hubY, radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Data tether beam to probe
        if (r.tetherActive && !r.completed && player) {
          ctx.strokeStyle = "rgba(94, 234, 212, 0.88)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(hubX, hubY);
          const midX = (hubX + player.x + player.w * 0.5) * 0.5;
          const midY = (hubY + player.y + player.h * 0.2) * 0.5 + Math.sin(time * 24) * 6;
          ctx.quadraticCurveTo(midX, midY, player.x + player.w * 0.5, player.y + 8);
          ctx.stroke();
        }

        // Armored cryo-pylon base plinth
        ctx.fillStyle = theme.metalDark;
        this._roundRect(ctx, r.x - 18, r.y - 12, 36, 12, 3);
        ctx.fill();
        ctx.fillStyle = r.completed ? "#5eead4" : theme.pipeGlow;
        ctx.fillRect(r.x - 12, r.y - 10, 24, 3);

        // Dual telemetry pylon mast
        ctx.strokeStyle = r.completed ? "#99f6e4" : theme.metalRim;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y - 12);
        ctx.lineTo(hubX, hubY);
        ctx.stroke();

        // Inner glowing coolant spine
        ctx.strokeStyle = r.completed ? "#5eead4" : theme.pipeGlow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r.x, r.y - 14);
        ctx.lineTo(hubX, hubY);
        ctx.stroke();

        // Radial glow around hub
        const hg = ctx.createRadialGradient(hubX, hubY, 8, hubX, hubY, 44);
        hg.addColorStop(0, r.completed ? "rgba(94, 234, 212, 0.35)" : "rgba(56, 232, 255, 0.22)");
        hg.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(hubX, hubY, 44, 0, Math.PI * 2);
        ctx.fill();

        // Progress calibration ring
        ctx.fillStyle = "rgba(6, 18, 30, 0.85)";
        ctx.beginPath();
        ctx.arc(hubX, hubY, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(148, 224, 245, 0.28)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(hubX, hubY, 26, 0, Math.PI * 2);
        ctx.stroke();

        // Target alignment sweet-spot arc for uncalibrated cup rotors
        // Holographic calibration field aura
        if (!r.completed) {
          const targetRad = ((r.targetAngle || 0) * Math.PI) / 180 - Math.PI * 0.5;
          const span = (24 * Math.PI) / 180;
          ctx.strokeStyle = r.aligned
            ? "rgba(94, 234, 212, 0.95)"
            : "rgba(251, 191, 36, 0.72)";
          ctx.lineWidth = r.aligned ? 6 : 4;
          ctx.beginPath();
          ctx.arc(hubX, hubY, 33, targetRad - span, targetRad + span);
          ctx.stroke();
        }

        // Interactive hover / dragging reticle ring
        const engaged = r.hovered || r.dragging || r.feedbackTimer > 0;
        if (engaged) {
          ctx.strokeStyle = r.dragging || r.aligned ? "#5eead4" : "#67e8f9";
          ctx.lineWidth = r.dragging ? 2.4 : 1.7;
          ctx.setLineDash([6, 6]);
          ctx.lineDashOffset = -time * 32;
          ctx.beginPath();
          ctx.arc(hubX, hubY, 42, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        if (r.progress > 0) {
          ctx.strokeStyle = r.completed ? "#5eead4" : (r.aligned ? "#2dd4bf" : "#38e8ff");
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

        // Spinning 3-cup anemometer rotor (cup 0 carries pointer blade!)
        ctx.save();
        ctx.translate(hubX, hubY);
        ctx.rotate(r.rotorAngle);
        for (let k = 0; k < 3; k++) {
          ctx.save();
          ctx.rotate((k * Math.PI * 2) / 3);
          ctx.strokeStyle = r.completed ? "#99f6e4" : (k === 0 && r.aligned ? "#5eead4" : "#e5b869");
          ctx.lineWidth = k === 0 ? 3 : 2.2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -19);
          ctx.stroke();
          ctx.fillStyle = r.completed ? "#5eead4" : (k === 0 ? "#fde68a" : "#67e8f9");
          ctx.beginPath();
          ctx.arc(0, -20, k === 0 ? 5.6 : 4.4, 0, Math.PI * 2);
          ctx.fill();
          if (k === 0) {
            // Crisp angle pointer needle projecting slightly outward
            ctx.fillStyle = r.aligned ? "#5eead4" : "#fef3c7";
            ctx.beginPath();
            ctx.moveTo(0, -34);
            ctx.lineTo(-4, -26);
            ctx.lineTo(4, -26);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.restore();

        ctx.fillStyle = r.completed ? "#ccfbf1" : "#fef3c7";
        ctx.beginPath();
        ctx.arc(hubX, hubY, 4.5, 0, Math.PI * 2);
        ctx.fill();

        if (r.completed) {
          const bg = ctx.createLinearGradient(hubX, hubY, hubX, hubY - 120);
          bg.addColorStop(0, "rgba(94, 234, 212, 0.48)");
          bg.addColorStop(1, "rgba(94, 234, 212, 0)");
          ctx.fillStyle = bg;
          ctx.fillRect(hubX - 4, hubY - 120, 8, 96);
        }

        ctx.font = "700 10px 'Cascadia Mono', Consolas, monospace";
        ctx.textAlign = "center";
        if (engaged) {
          const pillText = r.feedbackTimer > 0 && r.feedbackText
            ? r.feedbackText
            : `${Math.round(r.angleDeg || 0)}° · DRAG / Q·C`;
          const bw = ctx.measureText(pillText).width + 14;
          ctx.fillStyle = "rgba(5, 18, 32, 0.9)";
          ctx.strokeStyle = r.aligned || r.completed ? "#5eead4" : "#67e8f9";
          ctx.lineWidth = 1.2;
          this._roundRect(ctx, hubX - bw * 0.5, hubY - 62, bw, 19, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = r.aligned || r.completed ? "#99f6e4" : "#e0f7ff";
          ctx.fillText(pillText, hubX, hubY - 49);
        } else {
          ctx.fillStyle = r.completed ? "#99f6e4" : "#e0f7ff";
          ctx.fillText(r.completed ? "LOCKED" : r.label, hubX, hubY - 40);
        }

        // Individual In-World Tower Wind-Speed Pressure Gauge
        const maxMs = r.maxMs || 28;
        const targetMs = r.targetMs || 18;
        const currMs = r.currentSpeedMs !== undefined ? r.currentSpeedMs : 0;
        const fillFrac = Cryo.Physics.clamp(currMs / maxMs, 0, 1);
        const targetFrac = Cryo.Physics.clamp(targetMs / maxMs, 0.08, 0.96);

        const gx = hubX + 46;
        const gy = hubY - 30;
        const gw = 12;
        const gh = 58;

        // Backing plate for crisp legibility
        ctx.fillStyle = "rgba(5, 16, 28, 0.86)";
        ctx.strokeStyle = r.atTarget ? "#5eead4" : "rgba(103, 232, 249, 0.38)";
        ctx.lineWidth = r.atTarget ? 1.6 : 1.1;
        this._roundRect(ctx, gx - 5, gy - 6, 56, gh + 22, 5);
        ctx.fill();
        ctx.stroke();

        // Tube track
        ctx.fillStyle = "rgba(12, 34, 54, 0.9)";
        this._roundRect(ctx, gx, gy, gw, gh, 3);
        ctx.fill();

        // Dynamic speed fill bar
        const fillH = gh * fillFrac;
        const barColor = r.atTarget
          ? "#2dd4bf"
          : fillFrac >= targetFrac * 0.72
            ? "#fbbf24"
            : "#38bdf8";
        ctx.fillStyle = barColor;
        if (fillH > 1) {
          this._roundRect(ctx, gx + 1.5, gy + gh - fillH + 1, gw - 3, Math.max(2, fillH - 2), 2);
          ctx.fill();
        }

        // Required target speed threshold marker line
        const targetY = gy + gh - gh * targetFrac;
        ctx.strokeStyle = r.atTarget ? "#ccfbf1" : "#fde68a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx - 3, targetY);
        ctx.lineTo(gx + gw + 4, targetY);
        ctx.stroke();

        // Clear numeric readout: current speed & required target speed
        ctx.textAlign = "left";
        ctx.font = "700 10px 'Cascadia Mono', Consolas, monospace";
        ctx.fillStyle = r.atTarget ? "#99f6e4" : "#e0f7ff";
        ctx.fillText(currMs.toFixed(1), gx + gw + 6, gy + 18);

        ctx.font = "700 8px 'Cascadia Mono', Consolas, monospace";
        ctx.fillStyle = r.atTarget ? "#5eead4" : "#fde68a";
        ctx.fillText(`/${targetMs.toFixed(1)}`, gx + gw + 6, gy + 31);

        ctx.fillStyle = "rgba(148, 224, 245, 0.7)";
        ctx.fillText("m/s", gx + gw + 6, gy + 43);

        ctx.fillStyle = r.atTarget ? "#5eead4" : "rgba(186, 230, 253, 0.6)";
        ctx.fillText(r.atTarget ? "OK ✓" : "TGT", gx + gw + 6, gy + gh - 2);

        ctx.textAlign = "center";
        ctx.font = "700 8px 'Cascadia Mono', Consolas, monospace";
        ctx.fillStyle = r.atTarget ? "#99f6e4" : "rgba(148, 224, 245, 0.78)";
        ctx.fillText(`${r.label} · ${r.pressureKpa || 100}kPa`, gx + 23, gy + gh + 11);

        // EMP warning / active lock feedback on rotor hub
        this._drawEmpOverlay(ctx, hubX, hubY, 34, r, isEmpTarget, levelState.emp, time);

        ctx.restore();
      }
    }

    _drawNetworkLinks(ctx, levelState, time) {
      const links = levelState.networkLinks;
      if (!links || links.length === 0) return;

      ctx.save();
      for (let i = 0; i < links.length; i++) {
        const link = links[i];
        const fromR = Cryo.Physics.findRotor(levelState, link.from);
        const toR = Cryo.Physics.findRotor(levelState, link.to);
        if (!fromR || !toR) continue;

        const x1 = fromR.x;
        const y1 = fromR.y - 74;
        const x2 = toR.x;
        const y2 = toR.y - 74;
        const isPos = link.gain >= 0;
        const focus = fromR.hovered || fromR.dragging || fromR.feedbackTimer > 0 || toR.hovered;

        // Gentle curved conduit arc so bi-directional routes never overlap!
        const mx = (x1 + x2) * 0.5;
        const my = (y1 + y2) * 0.5;
        const dx = x2 - x1;
        const dy = y2 - y1;
        const dist = Math.hypot(dx, dy) || 1;
        const curve = isPos ? -46 : 52;
        const cx = mx + (-dy / dist) * curve;
        const cy = my + (dx / dist) * curve;

        ctx.strokeStyle = isPos
          ? (focus ? "rgba(94, 234, 212, 0.92)" : "rgba(56, 216, 255, 0.34)")
          : (focus ? "rgba(251, 191, 36, 0.94)" : "rgba(251, 146, 60, 0.32)");
        ctx.lineWidth = focus ? 3.0 : 1.7;
        ctx.setLineDash([8, 8]);
        const af = Cryo.Physics.computeRotorAirflow(fromR);
        ctx.lineDashOffset = -time * (isPos ? 24 + af.speedMult * 36 : -(22 + af.speedMult * 26));
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(cx, cy, x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Traveling directional arrowheads along the quadratic conduit curve
        const arrowCount = isPos ? 2 : 1;
        for (let a = 0; a < arrowCount; a++) {
          const dir = isPos ? 1 : -1;
          let t = ((time * (0.28 + af.speedMult * 0.22) * dir + a * 0.5) % 1 + 1) % 1;
          const omt = 1 - t;
          const px = omt * omt * x1 + 2 * omt * t * cx + t * t * x2;
          const py = omt * omt * y1 + 2 * omt * t * cy + t * t * y2;
          const tx = 2 * omt * (cx - x1) + 2 * t * (x2 - cx);
          const ty = 2 * omt * (cy - y1) + 2 * t * (y2 - cy);
          const ang = Math.atan2(ty * dir, tx * dir);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(ang);
          ctx.fillStyle = isPos ? "#99f6e4" : "#fde68a";
          ctx.globalAlpha = focus ? 0.98 : 0.72;
          ctx.beginPath();
          ctx.moveTo(7, 0);
          ctx.lineTo(-4, -4.5);
          ctx.lineTo(-4, 4.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Midpoint flow-delta badge showing exact coupling gain (+4.5 / -2.5)
        const bx = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
        const by = 0.25 * y1 + 0.5 * cy + 0.25 * y2;
        if (focus || (fromR.aligned && !fromR.completed)) {
          const text = `${link.label || (isPos ? `+${link.gain}` : `${link.gain}`)} m/s`;
          ctx.font = "700 9px 'Cascadia Mono', Consolas, monospace";
          const bw = ctx.measureText(text).width + 10;
          ctx.fillStyle = "rgba(5, 18, 32, 0.92)";
          ctx.strokeStyle = isPos ? "#5eead4" : "#fbbf24";
          ctx.lineWidth = 1.2;
          this._roundRect(ctx, bx - bw * 0.5, by - 9, bw, 17, 4);
          ctx.fill();
          ctx.stroke();
          ctx.textAlign = "center";
          ctx.fillStyle = isPos ? "#99f6e4" : "#fde68a";
          ctx.fillText(text, bx, by + 3);
        }
      }
      ctx.restore();
    }

    _drawCores(ctx, levelState, theme, time) {
      for (let i = 0; i < levelState.cores.length; i++) {
        const c = levelState.cores[i];
        if (c.collected) continue;
        const bob = Math.sin(time * 3.4 + c.bobPhase) * 6;
        const cy = c.y + bob;

        ctx.save();
        const halo = ctx.createRadialGradient(c.x, cy, 2, c.x, cy, 26);
        halo.addColorStop(0, "rgba(253, 230, 138, 0.7)");
        halo.addColorStop(1, "rgba(229, 184, 105, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(c.x, cy, 26, 0, Math.PI * 2);
        ctx.fill();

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

    _drawGate(ctx, levelState, theme, time) {
      const g = levelState.gate;
      const gw = Cryo.Config.GATE.WIDTH;
      const gh = Cryo.Config.GATE.HEIGHT;
      const x = g.x;
      const y = g.y;
      const remaining = levelState.relays.filter((r) => !r.completed).length;

      ctx.save();
      // Airlock chamber portal
      if (g.unlocked) {
        const bg = ctx.createLinearGradient(x, y - gh, x, y);
        bg.addColorStop(0, "rgba(94, 234, 212, 0.72)");
        bg.addColorStop(0.5, "rgba(56, 216, 255, 0.45)");
        bg.addColorStop(1, "rgba(94, 234, 212, 0.78)");
        ctx.fillStyle = bg;
        this._roundRect(ctx, x - gw * 0.4, y - gh + 10, gw * 0.8, gh - 10, 18);
        ctx.fill();

        // Swirling airlock iris rings
        ctx.strokeStyle = "rgba(236, 254, 255, 0.9)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y - gh * 0.5, 18 + Math.sin(time * 5) * 3, time * 2.4, time * 2.4 + Math.PI * 1.45);
        ctx.stroke();
      } else {
        // Sealed armored vault door panel
        ctx.fillStyle = theme.metalDark;
        this._roundRect(ctx, x - gw * 0.4, y - gh + 10, gw * 0.8, gh - 10, 10);
        ctx.fill();
        ctx.strokeStyle = "rgba(251, 191, 36, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y - gh + 14);
        ctx.lineTo(x, y - 4);
        ctx.stroke();
      }

      // Heavy titanium airlock framing pillars
      ctx.fillStyle = theme.metalMid;
      ctx.strokeStyle = g.unlocked ? "#5eead4" : theme.warnLed;
      ctx.lineWidth = 3;
      this._roundRect(ctx, x - gw * 0.52, y - gh, 15, gh, 4);
      ctx.fill();
      ctx.stroke();
      this._roundRect(ctx, x + gw * 0.52 - 15, y - gh, 15, gh, 4);
      ctx.fill();
      ctx.stroke();

      // Reinforced lintel
      ctx.fillStyle = theme.metalDark;
      this._roundRect(ctx, x - gw * 0.58, y - gh - 12, gw * 1.16, 18, 5);
      ctx.fill();
      ctx.stroke();

      ctx.font = "700 10px 'Cascadia Mono', Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = g.unlocked ? "#99f6e4" : "#fde68a";
      ctx.fillText(
        g.unlocked ? "AIRLOCK OPEN" : `SEALED (${remaining})`,
        x,
        y - gh - 19
      );
      ctx.restore();
    }

    _drawPennant(ctx, player, theme) {
      const pts = Cryo.Particles.pennant;
      if (!pts || pts.length < 2) return;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 0; i < pts.length - 1; i++) {
        ctx.strokeStyle = player.sailOpen ? "#5eead4" : theme.warnLed;
        ctx.lineWidth = Math.max(1.5, 5.5 - i * 0.65);
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawPlayer(ctx, p, theme, time) {
      const cx = p.x + p.w * 0.5;
      const bottomY = p.y + p.h;

      ctx.save();
      ctx.translate(cx, bottomY);
      ctx.scale(p.squashX, p.squashY);

      const tilt = Cryo.Physics.clamp(p.vx / 1400, -0.18, 0.18);
      ctx.rotate(tilt);

      // Brief invulnerability flicker + shield ring after frost fracture penalty
      if (p.invulnTimer > 0) {
        ctx.globalAlpha = Math.sin(time * 28) > 0 ? 0.55 : 1;
        ctx.strokeStyle = "#fb7185";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -19, 27, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Subtle rim glow around probe inside dark cryo vault
      const halo = ctx.createRadialGradient(0, -20, 4, 0, -20, 38);
      halo.addColorStop(0, "rgba(103, 232, 249, 0.24)");
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -20, 38, 0, Math.PI * 2);
      ctx.fill();

      // Cryo-Sail canopy when deployed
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
        ctx.quadraticCurveTo(billow, -64, 36, -30);
        ctx.quadraticCurveTo(0, -39, -36, -30);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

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

      // Ice Anchor spike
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

      // Metallic skids
      const stride = p.grounded ? Math.sin(p.walkPhase) * 4 : 0;
      ctx.fillStyle = "#e5b869";
      ctx.fillRect(-10 + stride * 0.5, -5, 8, 5);
      ctx.fillRect(2 - stride * 0.5, -5, 8, 5);

      // Probe chassis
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

      // Visor glass
      ctx.fillStyle = "#082032";
      this._roundRect(ctx, p.facing * 3 - 8, -28, 16, 11, 5);
      ctx.fill();

      ctx.fillStyle = p.sailOpen ? "#5eead4" : theme.pipeGlow;
      ctx.beginPath();
      ctx.arc(p.facing * 5 - 1, -22.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p.facing * 5 + 4, -22.5, 1.8, 0, Math.PI * 2);
      ctx.fill();

      // Live spinning anemometer mast
      ctx.strokeStyle = "#e5b869";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(0, -47);
      ctx.stroke();

      const rx = Math.cos(p.rotorAngle) * 10;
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

    _drawIceParticles(ctx, theme, time) {
      // Drifting frost motes
      const snow = Cryo.Particles.snow;
      ctx.fillStyle = theme.snowColor;
      for (let i = 0; i < snow.length; i++) {
        const s = snow[i];
        ctx.globalAlpha = s.alpha;
        ctx.beginPath();
        ctx.arc(s.x * this.width, s.y * this.height, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sparkling rotating diamond ice crystals
      const crystals = Cryo.Particles.crystals;
      for (let i = 0; i < crystals.length; i++) {
        const c = crystals[i];
        const twinkle = 0.25 + Math.max(0, Math.sin(time * 2.8 + c.phase)) * 0.65;
        ctx.save();
        ctx.translate(c.x * this.width, c.y * this.height);
        ctx.rotate(c.rot);
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = "#e6fcff";
        ctx.beginPath();
        ctx.moveTo(0, -c.size);
        ctx.lineTo(c.size * 0.6, 0);
        ctx.lineTo(0, c.size);
        ctx.lineTo(-c.size * 0.6, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    _drawEdgeIndicators(ctx, levelState, camera, theme, time) {
      const targets = [];
      levelState.relays.forEach((r) => {
        // Holographic calibration field aura
        if (!r.completed) {
          targets.push({ x: r.x, y: r.y - 74, color: theme.pipeGlow });
        }
      });
      if (targets.length === 0 && levelState.gate.unlocked) {
        targets.push({ x: levelState.gate.x, y: levelState.gate.y - 48, color: "#5eead4" });
      }

      const pad = 38;
      ctx.save();
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const sx = t.x - camera.x;
        const sy = t.y - camera.y;
        if (sx >= 24 && sx <= this.width - 24 && sy >= 70 && sy <= this.height - 24) {
          continue;
        }
        const cx = this.width * 0.5;
        const cy = this.height * 0.5;
        const angle = Math.atan2(sy - cy, sx - cx);
        const ix = Cryo.Physics.clamp(sx, pad, this.width - pad);
        const iy = Cryo.Physics.clamp(sy, 98, this.height - pad);

        ctx.save();
        ctx.translate(ix, iy);
        ctx.globalAlpha = 0.72 + Math.sin(time * 5 + i) * 0.18;
        ctx.fillStyle = "rgba(6, 18, 30, 0.85)";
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
