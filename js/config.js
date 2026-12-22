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
      PLAYING: "playing",
      PAUSED: "paused",
      LEVEL_COMPLETE: "level_complete",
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

    // Five distinct glacial expedition palettes
    THEMES: {
      dawn: {
        name: "Frostline Dawn",
        swatch: "linear-gradient(90deg, #1b3b5a, #5ea5c7, #f2bfa0)",
        skyTop: "#0e2238",
        skyMid: "#244c6e",
        skyBottom: "#8bb8cc",
        horizonGlow: "rgba(248, 196, 152, 0.34)",
        sunColor: "#ffe2bd",
        sunPos: { x: 0.76, y: 0.28 },
        aurora: false,
        auroraColors: [],
        ridgeFar: "#1c3c57",
        ridgeMid: "#163149",
        ridgeNear: "#10253a",
        iceTop: "#e6f6ff",
        iceMid: "#6cb3d4",
        iceBody: "#16344d",
        iceRock: "#0f2233",
        iceEdge: "#b8ebff",
        windColor: "rgba(220, 248, 255, 0.72)",
        snowColor: "rgba(244, 251, 255, 0.85)"
      },
      glacier: {
        name: "Gale Ridge",
        swatch: "linear-gradient(90deg, #0b2c42, #2681a3, #9be7f7)",
        skyTop: "#081f33",
        skyMid: "#124969",
        skyBottom: "#5bb4cf",
        horizonGlow: "rgba(155, 231, 247, 0.28)",
        sunColor: "#d9f7ff",
        sunPos: { x: 0.25, y: 0.24 },
        aurora: false,
        auroraColors: [],
        ridgeFar: "#123b54",
        ridgeMid: "#0d2e44",
        ridgeNear: "#092133",
        iceTop: "#e9fbff",
        iceMid: "#4fb2d1",
        iceBody: "#112f45",
        iceRock: "#0a1c2b",
        iceEdge: "#9ce8fb",
        windColor: "rgba(195, 245, 255, 0.76)",
        snowColor: "rgba(232, 250, 255, 0.88)"
      },
      twilight: {
        name: "Boreal Shaft",
        swatch: "linear-gradient(90deg, #0a142d, #253b6e, #48cae4)",
        skyTop: "#060e20",
        skyMid: "#12264a",
        skyBottom: "#2a567a",
        horizonGlow: "rgba(72, 202, 228, 0.24)",
        sunColor: "#bde9ff",
        sunPos: { x: 0.55, y: 0.18 },
        aurora: true,
        auroraColors: ["rgba(56, 189, 248, 0.34)", "rgba(94, 234, 212, 0.28)"],
        ridgeFar: "#0f223f",
        ridgeMid: "#0c1b33",
        ridgeNear: "#081426",
        iceTop: "#d7f2ff",
        iceMid: "#3c88b8",
        iceBody: "#0e2238",
        iceRock: "#081524",
        iceEdge: "#7cd8f5",
        windColor: "rgba(165, 236, 255, 0.72)",
        snowColor: "rgba(220, 244, 255, 0.8)"
      },
      storm: {
        name: "Shear Station",
        swatch: "linear-gradient(90deg, #10202e, #285266, #e5a95d)",
        skyTop: "#0b1824",
        skyMid: "#1d3d4f",
        skyBottom: "#4e6c78",
        horizonGlow: "rgba(235, 169, 93, 0.30)",
        sunColor: "#ffd194",
        sunPos: { x: 0.82, y: 0.34 },
        aurora: false,
        auroraColors: [],
        ridgeFar: "#152a38",
        ridgeMid: "#10202c",
        ridgeNear: "#0b1721",
        iceTop: "#e6eef2",
        iceMid: "#4d8da6",
        iceBody: "#132938",
        iceRock: "#0b1822",
        iceEdge: "#9ad4e8",
        windColor: "rgba(255, 232, 194, 0.68)",
        snowColor: "rgba(240, 245, 250, 0.84)"
      },
      aurora: {
        name: "Eye of the Tempest",
        swatch: "linear-gradient(90deg, #071324, #0f766e, #c084fc)",
        skyTop: "#040b18",
        skyMid: "#0d2538",
        skyBottom: "#174254",
        horizonGlow: "rgba(94, 234, 212, 0.25)",
        sunColor: "#e6fffb",
        sunPos: { x: 0.5, y: 0.2 },
        aurora: true,
        auroraColors: [
          "rgba(45, 212, 191, 0.42)",
          "rgba(168, 85, 247, 0.30)",
          "rgba(56, 189, 248, 0.30)"
        ],
        ridgeFar: "#0b1f33",
        ridgeMid: "#081726",
        ridgeNear: "#050f1b",
        iceTop: "#e0fffc",
        iceMid: "#39a3ab",
        iceBody: "#0c2233",
        iceRock: "#07141f",
        iceEdge: "#7cf5e6",
        windColor: "rgba(182, 255, 244, 0.78)",
        snowColor: "rgba(236, 255, 252, 0.88)"
      }
    }
  };
})(window);
