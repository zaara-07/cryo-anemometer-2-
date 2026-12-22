/* ==========================================================================
   Cryo Anemometer — Shared Configuration, Constants & Color Palettes
   ========================================================================== */
(function (global) {
  "use strict";

  const Cryo = (global.Cryo = global.Cryo || {});

  Cryo.Config = {
    FIXED_DT: 1 / 60,
    MAX_FRAME_DT: 0.05,
    STORAGE_KEY: "cryo_anemometer_save_v1",

    STATE: {
      TITLE: "title",
      LEVEL_SELECT: "level_select",
      INSTRUCTIONS: "instructions",
      SETTINGS: "settings",
      PLAYING: "playing",
      PAUSED: "paused",
      LEVEL_COMPLETE: "level_complete",
      FAILURE: "failure",
      VICTORY: "victory"
    },

    // Player probe dimensions & physics tuning
    PLAYER: {
      WIDTH: 28,
      HEIGHT: 36,
      GRAVITY: 1180,
      MAX_FALL_SPEED: 740,
      SAIL_MAX_FALL_SPEED: 195,
      ANCHOR_GRAVITY_MULT: 1.48,
      ANCHOR_MAX_FALL_SPEED: 900,
      MOVE_SPEED: 300,
      GROUND_ACCEL: 2450,
      GROUND_DECEL: 1900,
      ICE_DECEL: 620,
      AIR_ACCEL: 1750,
      AIR_DECEL: 420,
      JUMP_VELOCITY: -520,
      JUMP_CUT_MULT: 0.52,
      COYOTE_TIME: 0.13,
      JUMP_BUFFER: 0.13,
      // Wind interaction multipliers
      WIND_ACCEL_BASE: 0.78,
      WIND_ACCEL_SAIL: 2.35,
      WIND_ACCEL_ANCHOR: 0.16,
      SAIL_DRAG_LIFT: 320,
      // Cryo-Pulse ability
      PULSE_COOLDOWN: 1.65,
      PULSE_RADIUS: 185,
      PULSE_BOOST_Y: -395,
      PULSE_BOOST_X: 165,
      PULSE_RELAY_BOOST: 0.45,
      MIST_FREEZE_DURATION: 5.5
    },

    // Relay beacon tuning
    RELAY: {
      RADIUS: 112,
      CALIBRATE_BASE_RATE: 0.72, // seconds to fill ~1.4s at calm wind
      CALIBRATE_WIND_BONUS: 0.45
    },

    // Brittle ice timing
    BRITTLE: {
      SHAKE_TIME: 0.55,
      RESPAWN_TIME: 3.4
    },

    // Gate dimensions
    GATE: {
      WIDTH: 68,
      HEIGHT: 96
    },

    // Camera tuning
    CAMERA: {
      LOOKAHEAD_X: 90,
      LOOKAHEAD_Y: 20,
      SMOOTH: 6.5
    },

    // Five cohesive futuristic cryogenic storage vault palettes
    THEMES: {
      dawn: {
        name: "Cryo-Bay A1",
        swatch: "linear-gradient(90deg, #0b1b29, #1f5c78, #7ee7f7)",
        vaultBgTop: "#06101a",
        vaultBgMid: "#0c2233",
        vaultBgBottom: "#112f45",
        wallBack: "#0c1d2c",
        wallRib: "#163044",
        wallPanel: "#12293b",
        wallSeam: "rgba(125, 211, 252, 0.14)",
        frostTint: "rgba(210, 244, 255, 0.78)",
        lightCone: "rgba(125, 228, 255, 0.11)",
        lightStrip: "#bff4ff",
        pipeBody: "#1a3b52",
        pipeGlow: "#38e8ff",
        pipePulse: "#e0fbff",
        podGlass: "rgba(56, 210, 245, 0.24)",
        podCore: "#5eead4",
        accentLed: "#67e8f9",
        warnLed: "#fbbf24",
        fogColor: "rgba(14, 48, 70, 0.28)",
        metalTop: "#6a889d",
        metalMid: "#2c4659",
        metalDark: "#142430",
        metalRim: "#a8d8eb",
        iceTop: "#e6faff",
        iceMid: "#5cc4de",
        iceEdge: "#b8f2ff",
        windColor: "rgba(168, 240, 255, 0.76)",
        snowColor: "rgba(224, 249, 255, 0.88)"
      },
      glacier: {
        name: "Nitrogen Bay B2",
        swatch: "linear-gradient(90deg, #071926, #145e73, #5eead4)",
        vaultBgTop: "#050f18",
        vaultBgMid: "#0a2330",
        vaultBgBottom: "#0e3545",
        wallBack: "#091e2a",
        wallRib: "#123242",
        wallPanel: "#0e2937",
        wallSeam: "rgba(94, 234, 212, 0.14)",
        frostTint: "rgba(204, 251, 241, 0.75)",
        lightCone: "rgba(94, 234, 212, 0.10)",
        lightStrip: "#b6fff2",
        pipeBody: "#153d47",
        pipeGlow: "#2dd4bf",
        pipePulse: "#e6fffb",
        podGlass: "rgba(45, 212, 191, 0.22)",
        podCore: "#67e8f9",
        accentLed: "#5eead4",
        warnLed: "#f59e0b",
        fogColor: "rgba(12, 54, 64, 0.30)",
        metalTop: "#628694",
        metalMid: "#254552",
        metalDark: "#10222a",
        metalRim: "#96ded9",
        iceTop: "#e6fffc",
        iceMid: "#47bfb8",
        iceEdge: "#99f6e4",
        windColor: "rgba(170, 250, 242, 0.78)",
        snowColor: "rgba(222, 255, 250, 0.86)"
      },
      twilight: {
        name: "Turbine Core C3",
        swatch: "linear-gradient(90deg, #071024, #1b3f6e, #38bdf8)",
        vaultBgTop: "#040a18",
        vaultBgMid: "#091934",
        vaultBgBottom: "#10284c",
        wallBack: "#09152a",
        wallRib: "#132747",
        wallPanel: "#0f203b",
        wallSeam: "rgba(56, 189, 248, 0.16)",
        frostTint: "rgba(186, 230, 253, 0.72)",
        lightCone: "rgba(56, 189, 248, 0.12)",
        lightStrip: "#bae6fd",
        pipeBody: "#173054",
        pipeGlow: "#38bdf8",
        pipePulse: "#e0f2fe",
        podGlass: "rgba(56, 189, 248, 0.26)",
        podCore: "#818cf8",
        accentLed: "#38bdf8",
        warnLed: "#fbbf24",
        fogColor: "rgba(16, 40, 82, 0.30)",
        metalTop: "#5f7d9e",
        metalMid: "#243a59",
        metalDark: "#0f1c30",
        metalRim: "#93c5fd",
        iceTop: "#e0f2fe",
        iceMid: "#4b9cd3",
        iceEdge: "#7dd3fc",
        windColor: "rgba(155, 224, 255, 0.74)",
        snowColor: "rgba(216, 240, 255, 0.84)"
      },
      storm: {
        name: "Containment D4",
        swatch: "linear-gradient(90deg, #0c141d, #2b3f4f, #f59e0b)",
        vaultBgTop: "#070d14",
        vaultBgMid: "#111f2b",
        vaultBgBottom: "#192d3b",
        wallBack: "#0e1a24",
        wallRib: "#1b2d3c",
        wallPanel: "#142431",
        wallSeam: "rgba(245, 158, 11, 0.14)",
        frostTint: "rgba(220, 236, 246, 0.72)",
        lightCone: "rgba(251, 191, 36, 0.095)",
        lightStrip: "#fde68a",
        pipeBody: "#223644",
        pipeGlow: "#38bdf8",
        pipePulse: "#fef08a",
        podGlass: "rgba(245, 158, 11, 0.20)",
        podCore: "#f59e0b",
        accentLed: "#67e8f9",
        warnLed: "#fb923c",
        fogColor: "rgba(28, 42, 54, 0.32)",
        metalTop: "#71828f",
        metalMid: "#2f414f",
        metalDark: "#141e26",
        metalRim: "#cbd5e1",
        iceTop: "#ebf4f8",
        iceMid: "#5b9eb8",
        iceEdge: "#a5e4f5",
        windColor: "rgba(255, 232, 184, 0.70)",
        snowColor: "rgba(232, 242, 248, 0.84)"
      },
      aurora: {
        name: "Cryo-Reactor E5",
        swatch: "linear-gradient(90deg, #050b16, #0f766e, #a855f7)",
        vaultBgTop: "#030712",
        vaultBgMid: "#081929",
        vaultBgBottom: "#0e2938",
        wallBack: "#071422",
        wallRib: "#11283c",
        wallPanel: "#0c2031",
        wallSeam: "rgba(168, 85, 247, 0.16)",
        frostTint: "rgba(207, 250, 254, 0.78)",
        lightCone: "rgba(45, 212, 191, 0.11)",
        lightStrip: "#c4f1f9",
        pipeBody: "#162d42",
        pipeGlow: "#2dd4bf",
        pipePulse: "#e9d5ff",
        podGlass: "rgba(168, 85, 247, 0.24)",
        podCore: "#2dd4bf",
        accentLed: "#2dd4bf",
        warnLed: "#c084fc",
        fogColor: "rgba(14, 34, 58, 0.32)",
        metalTop: "#628294",
        metalMid: "#21384a",
        metalDark: "#0c1824",
        metalRim: "#a5f3fc",
        iceTop: "#e6fffd",
        iceMid: "#43b5ad",
        iceEdge: "#86efea",
        windColor: "rgba(176, 255, 244, 0.80)",
        snowColor: "rgba(230, 255, 252, 0.90)"
      }
    }
  };
})(window);
