/* ==========================================================================
   Cryo Anemometer — Five Fully Playable Glacial Expedition Levels
   Each level includes terrain, wind zones, relays, cryo cores, checkpoints,
   hazards, switches, brittle/mist/moving platforms, signs, and exit gate.
   ========================================================================== */
(function (global) {
  "use strict";

  const Cryo = (global.Cryo = global.Cryo || {});

  const LEVELS = [
    /* ----------------------------------------------------------------------
       TUTORIAL — Calibration Room (3 Towers, Safe Floor, No Hazards/EMP)
       Introduces rotor alignment & wind-speed balancing with zero pressure.
       ---------------------------------------------------------------------- */
    {
      id: 0,
      code: "TUTORIAL",
      name: "Calibration Room",
      description: "Practice rotor alignment and wind-speed balancing across 3 towers. Frost fractures & EMP inactive.",
      theme: "dawn",
      isTutorial: true,
      frostFracturesActive: false,
      empHazardsActive: false,
      width: 1500,
      height: 760,
      parTime: 45,
      baseWind: { x: 20, y: 0 },
      spawn: { x: 110, y: 540 },
      platforms: [
        // Continuous safe metallic vault floor (no abyss pits)
        { x: 0, y: 600, w: 1500, h: 180, kind: "rock" },
        // Protective framing side walls
        { x: 0, y: 0, w: 36, h: 760, kind: "rock" },
        { x: 1464, y: 0, w: 36, h: 760, kind: "rock" },
        // Optional elevated observation catwalks for joyful hopping
        { x: 295, y: 380, w: 145, h: 22, kind: "ice", oneWay: true },
        { x: 675, y: 350, w: 155, h: 22, kind: "ice", oneWay: true },
        { x: 1055, y: 380, w: 145, h: 22, kind: "ice", oneWay: true }
      ],
      // Explicitly inactive in the tutorial room
      brittles: [],
      mists: [],
      movers: [],
      hazards: [],
      empHazards: [],
      windZones: [
        // Duct 1 — directly controlled by Tower T-01
        { x: 455, y: 240, w: 120, h: 360, vx: 0, vy: -440, rotorId: "r1", mode: "steady", label: "DUCT T1" },
        // Duct 2 — controlled by Tower T-02 + Manifold Valve T
        { x: 830, y: 240, w: 135, h: 360, vx: 40, vy: -460, altVx: 65, altVy: -580, switchId: "v0", switchBehavior: "invert", rotorId: "r2", mode: "steady", label: "DUCT T2" },
        // Duct 3 — controlled by Tower T-03 (fed upstream by T-02)
        { x: 1200, y: 260, w: 115, h: 340, vx: 30, vy: -450, rotorId: "r3", sourceRotorId: "r2", mode: "steady", label: "DUCT T3" }
      ],
      switches: [
        { id: "v0", x: 650, y: 600, label: "VALVE T" }
      ],
      relays: [
        { id: "r1", x: 365, y: 600, label: "T-01", targetAngle: 0, startAngle: 90, targetMs: 16.0 },
        { id: "r2", x: 750, y: 600, label: "T-02", targetAngle: 90, startAngle: 220, targetMs: 17.5 },
        { id: "r3", x: 1125, y: 600, label: "T-03", targetAngle: 315, startAngle: 175, targetMs: 17.0 }
      ],
      cores: [
        { id: "c1", x: 365, y: 330 },
        { id: "c2", x: 750, y: 300 },
        { id: "c3", x: 1125, y: 330 }
      ],
      checkpoints: [
        { x: 230, y: 600 },
        { x: 985, y: 600 }
      ],
      signs: [
        { x: 220, y: 600, text: "1. DRAG OR Q/C ROTOR → ARC" },
        { x: 615, y: 600, text: "2. TURN VALVE TO BOOST m/s" },
        { x: 1000, y: 600, text: "3. MATCH ALL 3 GAUGES → EXIT" }
      ],
      gate: { x: 1385, y: 600 }
    },

    /* ----------------------------------------------------------------------
       LEVEL 1 — Frostline Outpost (Calm Dawn, Gentle Updrafts & Sail)
       ---------------------------------------------------------------------- */
    {
      id: 1,
      code: "SECTOR 01",
      name: "Frostline Outpost",
      description: "Entry cryo-storage bay: ride gentle updraft vents, deploy your Cryo-Sail, and calibrate two pylons.",
      theme: "dawn",
      width: 2480,
      height: 860,
      parTime: 42,
      baseWind: { x: 45, y: 0 },
      spawn: { x: 110, y: 580 },
      platforms: [
        // Starting camp plateau
        { x: 0, y: 640, w: 420, h: 240, kind: "rock" },
        // Small stepping ledge
        { x: 490, y: 610, w: 220, h: 270, kind: "ice" },
        // Relay 1 plateau
        { x: 780, y: 560, w: 300, h: 320, kind: "rock" },
        // Upper terrace reached via updraft 1
        { x: 1140, y: 360, w: 280, h: 42, kind: "ice", oneWay: true },
        // Safety lower floor under updraft (no unfair death in level 1)
        { x: 1080, y: 680, w: 390, h: 200, kind: "rock" },
        // Mid ridge across shallow tailwind gap
        { x: 1550, y: 400, w: 250, h: 480, kind: "rock" },
        // High optional bonus core perch
        { x: 1620, y: 215, w: 120, h: 24, kind: "ice", oneWay: true },
        // Relay 2 bridge ledge
        { x: 1930, y: 510, w: 220, h: 370, kind: "ice" },
        // Extraction gate plateau
        { x: 2150, y: 480, w: 330, h: 400, kind: "rock" }
      ],
      brittles: [],
      mists: [],
      movers: [],
      hazards: [
        // Small visible icicle patch on low floor to introduce spikes cleanly
        { x: 1380, y: 658, w: 68, h: 22, dir: "up" }
      ],
      windZones: [
        // Gentle welcome updraft controlled by Rotor A-01 & optional Valve A
        { x: 1060, y: 220, w: 150, h: 455, vx: 60, vy: -560, altVx: 90, altVy: -700, switchId: "v0", switchBehavior: "invert", rotorId: "r1", mode: "steady", label: "UPDRAFT" },
        // Tailwind jet bridging terrace to mid ridge (fed by A-01)
        { x: 1380, y: 250, w: 250, h: 160, vx: 310, vy: -120, sourceRotorId: "r1", mode: "steady", label: "TAILWIND" },
        // Gentle lift up to bonus core
        { x: 1570, y: 150, w: 190, h: 250, vx: 0, vy: -510, mode: "steady" },
        // Smooth breeze carrying player to Relay 2 & Gate (controlled by A-02)
        { x: 1790, y: 310, w: 200, h: 240, vx: 260, vy: -140, rotorId: "r2", mode: "steady", label: "OUTFLOW" }
      ],
      switches: [
        { id: "v0", x: 830, y: 560, label: "VALVE A" }
      ],
      relays: [
        { id: "r1", x: 930, y: 560, label: "A-01", targetAngle: 45 },
        { id: "r2", x: 2040, y: 510, label: "A-02", targetAngle: 315 }
      ],
      cores: [
        { id: "c1", x: 600, y: 545 },
        { id: "c2", x: 1135, y: 280 },
        { id: "c3", x: 1680, y: 165 }
      ],
      checkpoints: [
        { x: 930, y: 560 },
        { x: 1660, y: 400 }
      ],
      signs: [
        { x: 260, y: 640, text: "A / D  MOVE" },
        { x: 560, y: 610, text: "SPACE  JUMP" },
        { x: 1030, y: 560, text: "HOLD SHIFT  SAIL ▲" },
        { x: 1690, y: 400, text: "E  CRYO-PULSE" }
      ],
      gate: { x: 2330, y: 480 }
    },

    /* ----------------------------------------------------------------------
       LEVEL 2 — Gale Ridge (Headwinds, Anchor Spike & Brittle Ice)
       ---------------------------------------------------------------------- */
    {
      id: 2,
      code: "SECTOR 02",
      name: "Gale Ridge",
      description: "Pressurized nitrogen wing: anchor against crosswinds and cross cracking cryo-glass bridges.",
      theme: "glacier",
      empConfig: { interval: 16.5, warningTime: 3.0, lockDuration: 4.5 },
      width: 2940,
      height: 960,
      parTime: 56,
      timeLimit: 150,
      baseWind: { x: -75, y: 0 },
      spawn: { x: 95, y: 610 },
      platforms: [
        { x: 0, y: 670, w: 320, h: 310, kind: "rock" },
        // Headwind gauntlet ridge
        { x: 420, y: 640, w: 410, h: 340, kind: "ice" },
        // Relay 1 stone spire
        { x: 920, y: 575, w: 220, h: 405, kind: "rock" },
        // Brittle valley anchor point
        { x: 1380, y: 540, w: 150, h: 440, kind: "rock" },
        // Relay 2 elevated shelf
        { x: 1760, y: 430, w: 240, h: 550, kind: "ice" },
        // Optional upper gust ledge
        { x: 1810, y: 210, w: 140, h: 24, kind: "ice", oneWay: true },
        // Mid cliff before pulsing tailwind launch
        { x: 2100, y: 610, w: 200, h: 370, kind: "rock" },
        // Relay 3 & Gate ridge
        { x: 2490, y: 430, w: 450, h: 550, kind: "rock" }
      ],
      brittles: [
        { x: 1185, y: 565, w: 145, h: 26 },
        { x: 1575, y: 500, w: 140, h: 26 },
        { x: 2040, y: 430, w: 105, h: 26 },
        { x: 2325, y: 520, w: 115, h: 26 }
      ],
      mists: [],
      movers: [],
      hazards: [
        { x: 560, y: 618, w: 74, h: 22, dir: "up" },
        { x: 1840, y: 408, w: 68, h: 22, dir: "up" }
      ],
      windZones: [
        // Strong headwind teaching S/Down anchor
        { x: 400, y: 420, w: 460, h: 220, vx: -280, vy: 20, mode: "steady", label: "HEADWIND" },
        // Updraft lifting from brittle gap to Relay 2 (controlled by Rotor B-01)
        { x: 1480, y: 240, w: 175, h: 360, vx: 110, vy: -580, rotorId: "r1", mode: "steady", label: "VALLEY DUCT" },
        // Optional core lift above Relay 2 (controlled by Rotor B-02)
        { x: 1740, y: 150, w: 120, h: 280, vx: 40, vy: -560, rotorId: "r2", mode: "steady" },
        // Pulsing gale launch up to final plateau (valve v2 + upstream B-02!)
        { x: 2150, y: 220, w: 320, h: 400, vx: 290, vy: -520, altVx: 330, altVy: -650, switchId: "v2", switchBehavior: "invert", sourceRotorId: "r2", mode: "pulse", period: 4.0, duty: 0.62, label: "GUST" }
      ],
      switches: [
        { id: "v2", x: 2140, y: 610, label: "VALVE B" }
      ],
      relays: [
        { id: "r1", x: 1030, y: 575, label: "B-01", targetAngle: 30 },
        { id: "r2", x: 1945, y: 430, label: "B-02", targetAngle: 150 },
        { id: "r3", x: 2600, y: 430, label: "B-03", targetAngle: 270 }
      ],
      cores: [
        { id: "c1", x: 598, y: 510 },
        { id: "c2", x: 1255, y: 470 },
        { id: "c3", x: 1880, y: 155 }
      ],
      checkpoints: [
        { x: 1030, y: 575 },
        { x: 1795, y: 430 },
        { x: 2200, y: 610 }
      ],
      signs: [
        { x: 350, y: 670, text: "HOLD S  ANCHOR" },
        { x: 1090, y: 575, text: "CRACKING ICE" },
        { x: 2180, y: 610, text: "RIDE THE GUST" }
      ],
      gate: { x: 2785, y: 430 }
    },

    /* ----------------------------------------------------------------------
       LEVEL 3 — Boreal Shaft (Vertical Chimney Ascent & Wind Vane Switch)
       ---------------------------------------------------------------------- */
    {
      id: 3,
      code: "SECTOR 03",
      name: "Boreal Shaft",
      description: "Vertical turbine shaft: ascend through cooling ducts and redirect updrafts via manifold valves.",
      theme: "twilight",
      empConfig: { interval: 15.0, warningTime: 3.0, lockDuration: 5.0 },
      width: 2100,
      height: 1520,
      parTime: 66,
      timeLimit: 175,
      baseWind: { x: 20, y: -15 },
      spawn: { x: 180, y: 1310 },
      platforms: [
        // Cavern base floor
        { x: 0, y: 1370, w: 720, h: 180, kind: "rock" },
        // Outer framing walls (atmospheric chimney look)
        { x: 0, y: 0, w: 60, h: 1520, kind: "rock" },
        { x: 2040, y: 0, w: 60, h: 1520, kind: "rock" },

        // First vertical landing (right side)
        { x: 760, y: 1180, w: 410, h: 36, kind: "ice", oneWay: true },
        // Solid rock pillar for Relay 1
        { x: 1260, y: 1120, w: 320, h: 420, kind: "rock" },
        // Left mid ledge (houses Wind Vane Switch)
        { x: 420, y: 920, w: 360, h: 38, kind: "ice", oneWay: true },
        // Right mid gallery
        { x: 1180, y: 860, w: 360, h: 38, kind: "ice", oneWay: true },
        // Center bridge
        { x: 800, y: 740, w: 280, h: 34, kind: "rock", oneWay: true },
        // Upper right Relay 2 shelf
        { x: 1540, y: 690, w: 390, h: 48, kind: "rock" },
        // Optional left cryo alcove
        { x: 160, y: 600, w: 230, h: 34, kind: "ice", oneWay: true },
        // Upper left Relay 3 terrace
        { x: 280, y: 400, w: 380, h: 42, kind: "rock" },
        // High summit bridge & Gate
        { x: 1090, y: 310, w: 500, h: 48, kind: "rock" },
        // Under-shaft safety ledge
        { x: 1580, y: 1360, w: 460, h: 180, kind: "rock" }
      ],
      brittles: [
        { x: 840, y: 440, w: 145, h: 24 }
      ],
      mists: [],
      movers: [],
      hazards: [
        { x: 960, y: 1158, w: 68, h: 22, dir: "up" },
        { x: 1320, y: 838, w: 72, h: 22, dir: "up" },
        { x: 1560, y: 668, w: 68, h: 22, dir: "up" },
        { x: 1200, y: 288, w: 68, h: 22, dir: "up" }
      ],
      windZones: [
        // Chimney 1: Floor to first landing
        { x: 520, y: 940, w: 220, h: 440, vx: 30, vy: -620, mode: "steady", label: "CHIMNEY" },
        // Crosswind pulse pushing between Relay 1 and Left mid ledge
        { x: 730, y: 860, w: 520, h: 210, vx: -280, vy: -120, mode: "pulse", period: 4.6, duty: 0.6 },
        // Switchable main shaft! Initially drifts down/weak; flipped -> strong updraft!
        {
          x: 560, y: 380, w: 210, h: 550,
          vx: 0, vy: -320,
          altVx: 0, altVy: -680,
          switchId: "v1",
          switchBehavior: "invert",
          mode: "steady",
          label: "VANE SHAFT"
        },
        // Right updraft from Relay 1 area to Relay 2 (controlled by Rotor C-01)
        { x: 1560, y: 640, w: 240, h: 500, vx: 0, vy: -610, rotorId: "r1", mode: "steady", label: "SHAFT R1" },
        // Left bonus alcove lift (fed by C-02)
        { x: 140, y: 540, w: 220, h: 420, vx: 0, vy: -610, sourceRotorId: "r2", mode: "steady" },
        // High sweeping tailwind across summit to Gate (controlled by Rotor C-03)
        { x: 630, y: 180, w: 500, h: 210, vx: 320, vy: -160, rotorId: "r3", mode: "steady", label: "AURORA JET" }
      ],
      switches: [
        { id: "v1", x: 520, y: 920, label: "VANE 1" }
      ],
      relays: [
        { id: "r1", x: 1420, y: 1120, label: "C-01" },
        { id: "r2", x: 1790, y: 690, label: "C-02" },
        { id: "r3", x: 420, y: 400, label: "C-03" }
      ],
      cores: [
        { id: "c1", x: 1005, y: 1045 },
        { id: "c2", x: 265, y: 530 },
        { id: "c3", x: 910, y: 365 }
      ],
      checkpoints: [
        { x: 1420, y: 1120 },
        { x: 1790, y: 690 },
        { x: 420, y: 400 }
      ],
      signs: [
        { x: 440, y: 1370, text: "HOLD SPACE IN UPDRAFT" },
        { x: 620, y: 920, text: "HIT / PULSE VANE →" }
      ],
      gate: { x: 1440, y: 310 }
    },

    /* ----------------------------------------------------------------------
       LEVEL 4 — Shear Station (Alternating Gusts, Movers & Mist Freeze)
       ---------------------------------------------------------------------- */
    {
      id: 4,
      code: "SECTOR 04",
      name: "Shear Station",
      description: "Containment bay: freeze nitrogen mist with Cryo-Pulse and time alternating shear vents.",
      theme: "storm",
      empConfig: { interval: 13.5, warningTime: 3.0, lockDuration: 5.2 },
      width: 3260,
      height: 1060,
      parTime: 74,
      timeLimit: 195,
      baseWind: { x: 50, y: 0 },
      spawn: { x: 100, y: 660 },
      platforms: [
        { x: 0, y: 720, w: 300, h: 360, kind: "rock" },
        // Relay 1 deck
        { x: 760, y: 640, w: 280, h: 440, kind: "rock" },
        // Central shear tower
        { x: 1420, y: 520, w: 280, h: 560, kind: "rock" },
        // High relay 2 balcony
        { x: 1510, y: 310, w: 180, h: 28, kind: "ice", oneWay: true },
        // Storm cable anchor deck
        { x: 2040, y: 650, w: 260, h: 430, kind: "rock" },
        // Relay 4 spire & gate platform
        { x: 2740, y: 490, w: 520, h: 590, kind: "rock" }
      ],
      brittles: [
        // Moving brittle frost fracture crossing the central chasm
        { x: 1120, y: 580, w: 115, h: 24 },
        { isMoving: true, startX: 2340, startY: 600, endX: 2480, endY: 540, w: 116, h: 24, period: 4.5, offset: 0.4 }
      ],
      mists: [
        // Freeze with Cryo-Pulse (E)!
        { x: 380, y: 670, w: 150, h: 26 },
        { x: 565, y: 650, w: 150, h: 26 },
        { x: 2560, y: 530, w: 135, h: 26 }
      ],
      movers: [
        { startX: 1255, startY: 560, endX: 1330, endY: 460, w: 92, h: 22, period: 4.2, offset: 0, kind: "ice" },
        { startX: 1740, startY: 580, endX: 1930, endY: 490, w: 110, h: 22, period: 4.8, offset: 1.1, kind: "ice" }
      ],
      hazards: [
        { x: 865, y: 618, w: 68, h: 22, dir: "up" },
        { x: 1475, y: 498, w: 68, h: 22, dir: "up" },
        { x: 2810, y: 468, w: 68, h: 22, dir: "up" }
      ],
      windZones: [
        // Alternating crosswind across mist gap
        { x: 330, y: 380, w: 410, h: 320, vx: 290, vy: -80, mode: "alternating", period: 5.2, label: "SHEAR" },
        // Lift to Relay 2 high balcony (controlled by Rotor D-01)
        { x: 1490, y: 210, w: 185, h: 330, vx: 0, vy: -580, rotorId: "r1", mode: "steady", label: "LIFT D1" },
        // Alternating gale across moving shuttle gap (fed by D-02)
        { x: 1720, y: 290, w: 340, h: 340, vx: 280, vy: -120, sourceRotorId: "r2", mode: "alternating", period: 5.6, offset: 1.5, label: "SHEAR" },
        // Updraft helping final mist bridge (controlled by Rotor D-03)
        { x: 2280, y: 260, w: 210, h: 420, vx: 110, vy: -570, rotorId: "r3", mode: "pulse", period: 4.0, duty: 0.65, label: "LIFT D3" },
        // Steady tailwind launch from mist into Gate spire (controlled by D-04)
        { x: 2520, y: 320, w: 230, h: 230, vx: 250, vy: -150, rotorId: "r4", mode: "steady", label: "AIRLOCK JET" }
      ],
      switches: [],
      relays: [
        { id: "r1", x: 980, y: 640, label: "D-01" },
        { id: "r2", x: 1600, y: 310, label: "D-02" },
        { id: "r3", x: 2170, y: 650, label: "D-03" },
        { id: "r4", x: 2945, y: 490, label: "D-04" }
      ],
      cores: [
        { id: "c1", x: 545, y: 540 },
        { id: "c2", x: 1600, y: 210 },
        { id: "c3", x: 2440, y: 410 }
      ],
      checkpoints: [
        { x: 980, y: 640 },
        { x: 1610, y: 520 },
        { x: 2170, y: 650 }
      ],
      signs: [
        { x: 220, y: 720, text: "PRESS E TO FREEZE MIST" },
        { x: 1000, y: 640, text: "WATCH SHEAR PHASE" }
      ],
      gate: { x: 3120, y: 490 }
    },

    /* ----------------------------------------------------------------------
       LEVEL 5 — Eye of the Tempest (Aurora Finale with Swirling Vortex)
       ---------------------------------------------------------------------- */
    {
      id: 5,
      code: "SECTOR 05",
      name: "Eye of the Tempest",
      description: "Central cryo-reactor vault: ride the superconducting vortex and unlock the final airlock.",
      theme: "aurora",
      empConfig: { interval: 12.5, warningTime: 3.0, lockDuration: 5.5 },
      width: 3120,
      height: 1420,
      parTime: 88,
      timeLimit: 215,
      baseWind: { x: 35, y: -10 },
      spawn: { x: 120, y: 1120 },
      platforms: [
        // Launch camp
        { x: 0, y: 1180, w: 360, h: 260, kind: "rock" },
        // Outer storm boundary
        { x: 0, y: 0, w: 50, h: 1420, kind: "rock" },
        { x: 3070, y: 0, w: 50, h: 1420, kind: "rock" },
        // Relay 1 lower terrace
        { x: 560, y: 1080, w: 280, h: 360, kind: "rock" },
        // West wing switch ledge
        { x: 240, y: 760, w: 310, h: 36, kind: "ice", oneWay: true },
        // Lower East Relay 2 ledge
        { x: 1620, y: 1040, w: 320, h: 400, kind: "rock" },
        // Mid eye sanctuary below vortex
        { x: 1060, y: 920, w: 300, h: 36, kind: "ice", oneWay: true },
        // Upper West Relay 3 island
        { x: 640, y: 520, w: 310, h: 40, kind: "rock" },
        // Upper East Relay 4 island
        { x: 1680, y: 520, w: 330, h: 40, kind: "rock" },
        // Summit Observatory Spire
        { x: 2340, y: 380, w: 730, h: 1060, kind: "rock" },
        // Lower right safety catch ledge before final ascent
        { x: 2040, y: 900, w: 250, h: 36, kind: "ice", oneWay: true }
      ],
      brittles: [
        { x: 870, y: 1020, w: 120, h: 24 },
        { isMoving: true, startX: 2050, startY: 510, endX: 2220, endY: 455, w: 116, h: 24, period: 4.7, offset: 1.0 }
      ],
      mists: [
        { x: 400, y: 1120, w: 125, h: 24 },
        { x: 1420, y: 990, w: 140, h: 24 },
        { x: 1900, y: 690, w: 130, h: 24 }
      ],
      movers: [
        { startX: 1020, startY: 500, endX: 1500, endY: 500, w: 112, h: 22, period: 5.4, offset: 0, kind: "ice" },
        { startX: 2150, startY: 760, endX: 2150, endY: 530, w: 108, h: 22, period: 4.5, offset: 0.7, kind: "ice" }
      ],
      hazards: [
        { x: 645, y: 1058, w: 68, h: 22, dir: "up" },
        { x: 1700, y: 1018, w: 68, h: 22, dir: "up" },
        { x: 760, y: 498, w: 68, h: 22, dir: "up" },
        { x: 1810, y: 498, w: 68, h: 22, dir: "up" },
        { x: 2440, y: 358, w: 72, h: 22, dir: "up" }
      ],
      windZones: [
        // CENTRAL AURORA VORTEX — swirling eye of the storm!
        { shape: "vortex", cx: 1260, cy: 660, r: 290, power: 470, spin: 1, pull: 90, label: "VORTEX" },
        // West chimney (boosted by vane switch v5!)
        {
          x: 410, y: 460, w: 210, h: 610,
          vx: 0, vy: -520,
          altVx: 65, altVy: -700,
          switchId: "v5",
          switchBehavior: "invert",
          mode: "steady",
          label: "EYE SHAFT"
        },
        // Updraft lifting from Relay 2 up to mid vortex & upper East (controlled by E-02)
        { x: 1750, y: 520, w: 220, h: 520, vx: -70, vy: -610, rotorId: "r2", mode: "pulse", period: 4.6, duty: 0.66, label: "EAST DUCT" },
        // High aurora tailwind across shuttle gap (fed by E-03)
        { x: 940, y: 320, w: 760, h: 190, vx: 260, vy: -90, sourceRotorId: "r3", mode: "alternating", period: 6.2, label: "REACTOR JET" },
        // Final tempest gale launching onto the Summit Observatory (controlled by E-04)
        { x: 2040, y: 240, w: 330, h: 640, vx: 190, vy: -610, rotorId: "r4", mode: "steady", label: "SUMMIT" }
      ],
      switches: [
        { id: "v5", x: 350, y: 760, label: "APEX VANE" }
      ],
      relays: [
        { id: "r1", x: 750, y: 1080, label: "E-01" },
        { id: "r2", x: 1840, y: 1040, label: "E-02" },
        { id: "r3", x: 860, y: 520, label: "E-03" },
        { id: "r4", x: 1915, y: 520, label: "E-04" }
      ],
      cores: [
        { id: "c1", x: 1260, y: 520 },
        { id: "c2", x: 310, y: 690 },
        { id: "c3", x: 2150, y: 390 }
      ],
      checkpoints: [
        { x: 750, y: 1080 },
        { x: 1840, y: 1040 },
        { x: 860, y: 520 },
        { x: 1915, y: 520 }
      ],
      signs: [
        { x: 260, y: 1180, text: "ENTER THE TEMPEST" },
        { x: 1210, y: 920, text: "SWIRL WITH SAIL" }
      ],
      gate: { x: 2790, y: 380 }
    },

    /* ----------------------------------------------------------------------
       LEVEL 6 — Conduit Labyrinth (Larger Vault, 6 Towers, Moving Fractures)
       Interconnected airflow chain across six towers & three valves with
       moving brittle frost fractures as environmental hazards.
       ---------------------------------------------------------------------- */
    {
      id: 6,
      code: "SECTOR 06",
      name: "Conduit Labyrinth",
      description: "Master a massive 6-tower interconnected vault while crossing moving brittle frost fractures.",
      theme: "aurora",
      empConfig: { interval: 11.5, warningTime: 3.0, lockDuration: 6.0 },
      width: 3680,
      height: 1560,
      parTime: 118,
      timeLimit: 265,
      baseWind: { x: 40, y: -12 },
      spawn: { x: 110, y: 1220 },
      platforms: [
        // Vault entry deck & outer containment walls
        { x: 0, y: 1280, w: 380, h: 300, kind: "rock" },
        { x: 0, y: 0, w: 46, h: 1560, kind: "rock" },
        { x: 3634, y: 0, w: 46, h: 1560, kind: "rock" },
        // Tower F-01 deck
        { x: 610, y: 1170, w: 300, h: 410, kind: "rock" },
        // Tower F-02 mid-west platform
        { x: 1090, y: 840, w: 300, h: 42, kind: "ice", oneWay: true },
        // Central Junction (Tower F-03 + Valve 6A)
        { x: 1740, y: 820, w: 340, h: 48, kind: "rock" },
        // Safety lower floor beneath central shaft
        { x: 1620, y: 1320, w: 540, h: 260, kind: "rock" },
        // Upper West Tower F-04 (+ Valve 6B)
        { x: 680, y: 500, w: 360, h: 44, kind: "rock" },
        // Upper East Tower F-05 (+ Valve 6C)
        { x: 2180, y: 480, w: 380, h: 46, kind: "rock" },
        // Optional high cryo-core balcony above F-05
        { x: 2310, y: 290, w: 120, h: 22, kind: "ice", oneWay: true },
        // Final Spire (Tower F-06 + Airlock Gate)
        { x: 2860, y: 540, w: 820, h: 1040, kind: "rock" }
      ],
      brittles: [
        // 5 Moving Brittle Frost Fractures across chasms & cooling shafts!
        { isMoving: true, startX: 405, startY: 1240, endX: 495, endY: 1175, w: 112, h: 24, period: 4.4, offset: 0 },
        { isMoving: true, startX: 1460, startY: 885, endX: 1620, endY: 805, w: 110, h: 24, period: 4.6, offset: 0.9 },
        { isMoving: true, startX: 1030, startY: 515, endX: 1190, endY: 460, w: 106, h: 24, period: 4.2, offset: 1.5 },
        { isMoving: true, startX: 1750, startY: 490, endX: 2020, endY: 440, w: 112, h: 24, period: 4.9, offset: 0.4 },
        { isMoving: true, startX: 2620, startY: 565, endX: 2770, endY: 495, w: 108, h: 24, period: 4.3, offset: 2.1 }
      ],
      mists: [
        { x: 1490, y: 1160, w: 135, h: 24 },
        { x: 2645, y: 405, w: 130, h: 24 }
      ],
      movers: [
        { startX: 1430, startY: 660, endX: 1660, endY: 580, w: 108, h: 22, period: 5.0, offset: 0.6, kind: "ice" }
      ],
      hazards: [
        { x: 645, y: 1148, w: 68, h: 22, dir: "up" },
        { x: 1840, y: 1298, w: 92, h: 22, dir: "up" },
        { x: 1995, y: 798, w: 68, h: 22, dir: "up" },
        { x: 2945, y: 518, w: 72, h: 22, dir: "up" }
      ],
      windZones: [
        // Central swirling superconducting vortex connecting West & East wings!
        { shape: "vortex", cx: 1360, cy: 520, r: 280, power: 460, spin: 1, pull: 85, label: "LABYRINTH EYE" },
        // DUCT A — powered by F-01
        { x: 910, y: 740, w: 195, h: 490, vx: 60, vy: -610, rotorId: "r1", mode: "steady", label: "DUCT A" },
        // CROSS SHAFT — powered by F-02, upstream from F-01
        { x: 1390, y: 740, w: 365, h: 195, vx: 310, vy: -110, rotorId: "r2", sourceRotorId: "r1", mode: "steady", label: "CROSS SHAFT" },
        // CENTRAL LIFT — powered by F-03 + Valve 6A, upstream from F-02
        { x: 1990, y: 340, w: 200, h: 500, vx: 0, vy: -600, altVx: 55, altVy: -720, switchId: "v6a", switchBehavior: "invert", rotorId: "r3", sourceRotorId: "r2", mode: "steady", label: "CENTRAL LIFT" },
        // UPPER CONDUIT — powered by F-04 + Valve 6B, upstream from F-03
        { x: 1040, y: 260, w: 710, h: 185, vx: 320, vy: -110, altVx: 360, altVy: -150, switchId: "v6b", switchBehavior: "invert", rotorId: "r4", sourceRotorId: "r3", mode: "pulse", period: 5.0, duty: 0.66, label: "UPPER CONDUIT" },
        // VORTEX FEED — powered by F-05 + Valve 6C, upstream from F-04
        { x: 2560, y: 310, w: 245, h: 390, vx: 210, vy: -580, altVx: 240, altVy: -690, switchId: "v6c", switchBehavior: "invert", rotorId: "r5", sourceRotorId: "r4", mode: "steady", label: "VORTEX FEED" },
        // EXIT JET — powered by F-06, upstream from F-05
        { x: 3220, y: 320, w: 240, h: 220, vx: 290, vy: -120, rotorId: "r6", sourceRotorId: "r5", mode: "steady", label: "EXIT JET" }
      ],
      switches: [
        { id: "v6a", x: 1805, y: 820, label: "VALVE 6A" },
        { id: "v6b", x: 750, y: 500, label: "VALVE 6B", autoReverseInterval: 13.0 },
        { id: "v6c", x: 2260, y: 480, label: "VALVE 6C" }
      ],
      relays: [
        { id: "r1", x: 760, y: 1170, label: "F-01", targetAngle: 15, startAngle: 150, targetMs: 24.0 },
        { id: "r2", x: 1240, y: 840, label: "F-02", targetAngle: 75, startAngle: 225, targetMs: 13.0 },
        { id: "r3", x: 1920, y: 820, label: "F-03", targetAngle: 330, startAngle: 165, targetMs: 24.0 },
        { id: "r4", x: 860, y: 500, label: "F-04", targetAngle: 45, startAngle: 200, targetMs: 13.5 },
        { id: "r5", x: 2370, y: 480, label: "F-05", targetAngle: 285, startAngle: 110, targetMs: 24.5 },
        { id: "r6", x: 3140, y: 540, label: "F-06", targetAngle: 60, startAngle: 210, targetMs: 12.5 }
      ],
      cores: [
        { id: "c1", x: 760, y: 980 },
        { id: "c2", x: 1360, y: 410 },
        { id: "c3", x: 2370, y: 240 }
      ],
      checkpoints: [
        { x: 760, y: 1170 },
        { x: 1240, y: 840 },
        { x: 1920, y: 820 },
        { x: 860, y: 500 },
        { x: 2370, y: 480 }
      ],
      signs: [
        { x: 270, y: 1280, text: "MOVING FROST FRACTURES" },
        { x: 1895, y: 820, text: "CHAIN ALL 6 TOWERS" },
        { x: 3040, y: 540, text: "FINAL CONDUIT LOCK" }
      ],
      gate: { x: 3530, y: 540 }
    },

    /* ----------------------------------------------------------------------
       LEVEL 7 — Crossflow Matrix (4-Tower Multi-Route Coupled Network Puzzle)
       Each rotor adjustment simultaneously boosts or diverts connected towers.
       ---------------------------------------------------------------------- */
    {
      id: 7,
      code: "SECTOR 07",
      name: "Crossflow Matrix",
      description: "Four coupled towers share multiple airflow routes. Rotating one rotor shifts connected gauges together.",
      theme: "twilight",
      empConfig: { interval: 14.0, warningTime: 3.0, lockDuration: 4.8 },
      width: 2360,
      height: 1040,
      parTime: 96,
      timeLimit: 210,
      baseWind: { x: 25, y: 0 },
      spawn: { x: 95, y: 680 },
      platforms: [
        // Entry platform
        { x: 0, y: 740, w: 300, h: 320, kind: "rock" },
        // Outer containment walls
        { x: 0, y: 0, w: 40, h: 1040, kind: "rock" },
        { x: 2320, y: 0, w: 40, h: 1040, kind: "rock" },
        // M-01 West Intake deck
        { x: 340, y: 660, w: 280, h: 400, kind: "rock" },
        // M-02 North Splitter catwalk
        { x: 940, y: 390, w: 340, h: 40, kind: "ice", oneWay: true },
        // M-03 South Condenser deck
        { x: 940, y: 760, w: 340, h: 300, kind: "rock" },
        // M-04 East Output & Vault Airlock deck
        { x: 1580, y: 580, w: 780, h: 480, kind: "rock" }
      ],
      brittles: [
        { isMoving: true, startX: 660, startY: 500, endX: 800, endY: 425, w: 108, h: 24, period: 4.5, offset: 0, dangerOffset: 0.4 },
        { isMoving: true, startX: 1320, startY: 660, endX: 1455, endY: 590, w: 108, h: 24, period: 4.8, offset: 1.2, dangerOffset: 3.1 }
      ],
      mists: [
        { x: 1350, y: 400, w: 130, h: 24 }
      ],
      movers: [],
      hazards: [
        { x: 410, y: 638, w: 58, h: 22, dir: "up" },
        { x: 1665, y: 558, w: 68, h: 22, dir: "up" }
      ],
      // Directed multi-tower coupling graph: one rotor affects multiple towers!
      networkLinks: [
        { from: "r1", to: "r2", gain: 4.5, label: "+4.5" },
        { from: "r1", to: "r3", gain: 3.5, label: "+3.5" },
        { from: "r2", to: "r4", gain: 5.0, label: "+5.0" },
        { from: "r2", to: "r3", gain: -2.5, label: "-2.5" },
        { from: "r3", to: "r4", gain: 4.5, label: "+4.5" },
        { from: "r3", to: "r1", gain: 2.5, label: "+2.5" },
        { from: "r4", to: "r2", gain: 2.0, label: "+2.0" }
      ],
      windZones: [
        // North Intake Route (M-01 -> M-02)
        { x: 600, y: 330, w: 340, h: 310, vx: 210, vy: -520, rotorId: "r1", mode: "steady", label: "NORTH ROUTE" },
        // South Intake Route (M-01 -> M-03)
        { x: 620, y: 600, w: 320, h: 170, vx: 290, vy: -60, sourceRotorId: "r1", mode: "steady", label: "SOUTH ROUTE" },
        // Center Cross-Link Shaft (M-03 <-> M-02)
        { x: 1050, y: 400, w: 150, h: 360, vx: 0, vy: -560, altVx: 0, altVy: -700, switchId: "v7b", switchBehavior: "invert", rotorId: "r3", mode: "steady", label: "CENTER CROSS" },
        // East Upper Output (M-02 -> M-04)
        { x: 1270, y: 320, w: 320, h: 260, vx: 310, vy: -90, altVx: 360, altVy: -110, switchId: "v7a", switchBehavior: "invert", rotorId: "r2", mode: "steady", label: "EAST UPPER" },
        // East Lower Output (M-03 -> M-04)
        { x: 1280, y: 530, w: 300, h: 240, vx: 260, vy: -540, sourceRotorId: "r3", mode: "steady", label: "EAST LOWER" },
        // Final Exit Jet (M-04 -> Airlock)
        { x: 1870, y: 380, w: 260, h: 200, vx: 280, vy: -100, rotorId: "r4", mode: "steady", label: "EXIT JET" }
      ],
      switches: [
        { id: "v7a", x: 1010, y: 390, label: "VALVE 7A", pressureLinks: [{ to: "r2", gain: 2.0, kpa: 8 }] },
        { id: "v7b", x: 1010, y: 760, label: "VALVE 7B", pressureLinks: [{ to: "r3", gain: 2.5, kpa: 10 }] },
        { id: "v7c", x: 1640, y: 580, label: "VALVE 7C", pressureLinks: [{ to: "r4", gain: 2.5, kpa: 10 }, { to: "r1", gain: 1.5, kpa: 6 }] }
      ],
      relays: [
        { id: "r1", x: 480, y: 660, label: "M-01", targetAngle: 30, startAngle: 175, targetMs: 26.5 },
        { id: "r2", x: 1120, y: 390, label: "M-02", targetAngle: 90, startAngle: 235, targetMs: 19.5 },
        { id: "r3", x: 1120, y: 760, label: "M-03", targetAngle: 330, startAngle: 150, targetMs: 25.0 },
        { id: "r4", x: 1790, y: 580, label: "M-04", targetAngle: 60, startAngle: 210, targetMs: 21.0 }
      ],
      cores: [
        { id: "c1", x: 770, y: 340 },
        { id: "c2", x: 1120, y: 580 },
        { id: "c3", x: 1790, y: 340 }
      ],
      checkpoints: [
        { x: 480, y: 660 },
        { x: 1120, y: 390 },
        { x: 1120, y: 760 },
        { x: 1790, y: 580 }
      ],
      signs: [
        { x: 205, y: 740, text: "4-TOWER COUPLED MATRIX" },
        { x: 1120, y: 390, text: "M-02 DIVERTS M-03 (-2.5)" },
        { x: 1120, y: 760, text: "M-03 FEEDS M-01 & M-04" }
      ],
      gate: { x: 2210, y: 580 }
    },

    /* ----------------------------------------------------------------------
       LEVEL 8 — Cryo Pressure Core (5 Towers, 4 Frost Valves, Full Matrix)
       Interconnected barometric pressure puzzle with directional conduits.
       ---------------------------------------------------------------------- */
    {
      id: 8,
      code: "SECTOR 08",
      name: "Cryo Pressure Core",
      description: "Balance five coupled towers and four frost valves across an interconnected barometric pressure matrix.",
      theme: "aurora",
      empConfig: { interval: 13.0, warningTime: 3.0, lockDuration: 5.2 },
      width: 2680,
      height: 1160,
      parTime: 112,
      timeLimit: 240,
      baseWind: { x: 20, y: 0 },
      spawn: { x: 95, y: 740 },
      platforms: [
        { x: 0, y: 800, w: 300, h: 380, kind: "rock" },
        { x: 0, y: 0, w: 42, h: 1160, kind: "rock" },
        { x: 2638, y: 0, w: 42, h: 1160, kind: "rock" },
        // P-01 West Primary deck (+ Valve 8A)
        { x: 340, y: 700, w: 300, h: 480, kind: "rock" },
        // P-02 North Feed catwalk (+ Valve 8B)
        { x: 880, y: 400, w: 360, h: 42, kind: "ice", oneWay: true },
        // P-03 South Feed deck (+ Valve 8C)
        { x: 880, y: 820, w: 360, h: 360, kind: "rock" },
        // P-04 Central Core spire (+ Valve 8D)
        { x: 1460, y: 600, w: 380, h: 580, kind: "rock" },
        // P-05 East Pressure Output & Final Airlock
        { x: 2060, y: 500, w: 620, h: 680, kind: "rock" }
      ],
      brittles: [
        { isMoving: true, startX: 655, startY: 540, endX: 775, endY: 455, w: 108, h: 24, period: 4.5, offset: 0, dangerOffset: 0.6 },
        { isMoving: true, startX: 1855, startY: 580, endX: 1965, endY: 515, w: 108, h: 24, period: 4.6, offset: 1.4, dangerOffset: 2.9 }
      ],
      mists: [
        { x: 1280, y: 420, w: 135, h: 24 },
        { x: 1290, y: 740, w: 130, h: 24 }
      ],
      movers: [],
      hazards: [
        { x: 405, y: 678, w: 58, h: 22, dir: "up" },
        { x: 1525, y: 578, w: 64, h: 22, dir: "up" },
        { x: 2150, y: 478, w: 68, h: 22, dir: "up" }
      ],
      networkLinks: [
        { from: "r1", to: "r2", gain: 4.5, label: "+4.5" },
        { from: "r1", to: "r3", gain: 4.0, label: "+4.0" },
        { from: "r2", to: "r4", gain: 4.5, label: "+4.5" },
        { from: "r2", to: "r3", gain: -2.0, label: "-2.0" },
        { from: "r2", to: "r5", gain: 2.0, label: "+2.0" },
        { from: "r3", to: "r4", gain: 4.0, label: "+4.0" },
        { from: "r3", to: "r1", gain: 2.5, label: "+2.5" },
        { from: "r4", to: "r5", gain: 5.5, label: "+5.5" },
        { from: "r4", to: "r2", gain: 2.0, label: "+2.0" }
      ],
      windZones: [
        { x: 600, y: 340, w: 280, h: 350, vx: 160, vy: -520, rotorId: "r1", mode: "steady", label: "PRIMARY DUCT" },
        { x: 1240, y: 310, w: 260, h: 230, vx: 320, vy: -110, rotorId: "r2", mode: "steady", label: "UPPER FEED" },
        { x: 1240, y: 650, w: 240, h: 200, vx: 300, vy: -160, rotorId: "r3", mode: "steady", label: "LOWER FEED" },
        { x: 1560, y: 240, w: 210, h: 360, vx: 0, vy: -560, rotorId: "r4", mode: "steady", label: "CORE LIFT" },
        { x: 2230, y: 300, w: 250, h: 200, vx: 290, vy: -120, rotorId: "r5", mode: "steady", label: "PRESSURE EXIT" }
      ],
      switches: [
        { id: "v8a", x: 390, y: 700, label: "VALVE 8A", pressureLinks: [{ to: "r1", gain: 2.0, kpa: 9 }] },
        { id: "v8b", x: 960, y: 400, label: "VALVE 8B", autoReverseInterval: 12.0, pressureLinks: [{ to: "r2", gain: 2.5, kpa: 10 }, { to: "r5", gain: 1.5, kpa: 6 }] },
        { id: "v8c", x: 960, y: 820, label: "VALVE 8C", autoReverseInterval: 13.5, pressureLinks: [{ to: "r3", gain: 3.5, kpa: 12 }] },
        { id: "v8d", x: 1750, y: 600, label: "VALVE 8D", pressureLinks: [{ to: "r5", gain: 2.5, kpa: 10 }, { to: "r4", gain: 2.0, kpa: 8 }] }
      ],
      relays: [
        { id: "r1", x: 520, y: 700, label: "P-01", targetAngle: 20, startAngle: 165, targetMs: 25.5 },
        { id: "r2", x: 1085, y: 400, label: "P-02", targetAngle: 80, startAngle: 230, targetMs: 20.5 },
        { id: "r3", x: 1085, y: 820, label: "P-03", targetAngle: 325, startAngle: 160, targetMs: 19.0 },
        { id: "r4", x: 1645, y: 600, label: "P-04", targetAngle: 0, startAngle: 150, targetMs: 30.0 },
        { id: "r5", x: 2280, y: 500, label: "P-05", targetAngle: 55, startAngle: 215, targetMs: 21.5 }
      ],
      cores: [
        { id: "c1", x: 740, y: 360 },
        { id: "c2", x: 1350, y: 540 },
        { id: "c3", x: 1645, y: 260 }
      ],
      checkpoints: [
        { x: 520, y: 700 },
        { x: 1085, y: 400 },
        { x: 1085, y: 820 },
        { x: 1645, y: 600 },
        { x: 2280, y: 500 }
      ],
      signs: [
        { x: 210, y: 800, text: "BALANCE PRESSURE MATRIX" },
        { x: 1085, y: 820, text: "OPEN 8C TO OFFSET P-02" },
        { x: 1645, y: 600, text: "FEED P-04 & P-05 → EXIT" }
      ],
      gate: { x: 2530, y: 500 }
    },

    /* ----------------------------------------------------------------------
       LEVEL 9 — Reactor Tempest (Rotating Barriers, Surges & Reversing Valves)
       Ultimate reactor chamber combining rotating deflector barriers, unstable
       pressure zones, auto-reversing frost valves, EMP & moving fractures.
       ---------------------------------------------------------------------- */
    {
      id: 9,
      code: "SECTOR 09",
      name: "Reactor Tempest",
      description: "Conquer rotating airflow barriers, unstable pressure surges, auto-reversing valves, and moving fractures.",
      theme: "storm",
      empConfig: { interval: 12.5, warningTime: 3.0, lockDuration: 5.0 },
      width: 2960,
      height: 1260,
      parTime: 128,
      timeLimit: 265,
      baseWind: { x: 25, y: -8 },
      spawn: { x: 95, y: 810 },
      platforms: [
        { x: 0, y: 870, w: 300, h: 410, kind: "rock" },
        { x: 0, y: 0, w: 42, h: 1260, kind: "rock" },
        { x: 2918, y: 0, w: 42, h: 1260, kind: "rock" },
        // R-01 West Reactor Intake (+ Valve 9A)
        { x: 340, y: 760, w: 300, h: 520, kind: "rock" },
        // R-02 Upper Containment catwalk (+ Auto-Reversing Valve 9B)
        { x: 920, y: 440, w: 380, h: 42, kind: "ice", oneWay: true },
        // R-03 Lower Reactor Floor (+ Auto-Reversing Valve 9C)
        { x: 920, y: 890, w: 380, h: 390, kind: "rock" },
        // R-04 Central Barrier Core (+ Valve 9D)
        { x: 1620, y: 660, w: 380, h: 620, kind: "rock" },
        // R-05 Final Containment Spire & Airlock
        { x: 2300, y: 520, w: 660, h: 760, kind: "rock" }
      ],
      brittles: [
        { isMoving: true, startX: 655, startY: 590, endX: 790, endY: 495, w: 108, h: 24, period: 4.4, offset: 0, dangerOffset: 0.4 },
        { isMoving: true, startX: 1350, startY: 790, endX: 1495, endY: 685, w: 108, h: 24, period: 4.6, offset: 1.1, dangerOffset: 2.3 },
        { isMoving: true, startX: 2045, startY: 615, endX: 2180, endY: 535, w: 106, h: 24, period: 4.2, offset: 2.0, dangerOffset: 4.1 }
      ],
      mists: [
        { x: 1340, y: 440, w: 140, h: 24 },
        { x: 2050, y: 410, w: 130, h: 24 }
      ],
      movers: [],
      hazards: [
        { x: 405, y: 738, w: 58, h: 22, dir: "up" },
        { x: 1675, y: 638, w: 64, h: 22, dir: "up" },
        { x: 2390, y: 498, w: 68, h: 22, dir: "up" }
      ],
      barriers: [
        // Sweeping reactor deflector blades!
        { cx: 790, cy: 650, len: 164, thick: 14, speed: 1.25, offset: 0, push: 360 },
        { cx: 1470, cy: 525, len: 178, thick: 14, speed: -1.15, offset: 1.0, push: 380 },
        { cx: 2145, cy: 495, len: 166, thick: 14, speed: 1.35, offset: 2.1, push: 370 }
      ],
      pressureZones: [
        { x: 650, y: 310, w: 260, h: 320, period: 7.2, warnDur: 1.5, surgeDur: 2.1, offset: 0, power: 320, label: "SURGE A" },
        { x: 1995, y: 290, w: 280, h: 350, period: 8.0, warnDur: 1.5, surgeDur: 2.2, offset: 3.6, power: 340, label: "SURGE B" }
      ],
      networkLinks: [
        { from: "r1", to: "r2", gain: 4.5, label: "+4.5" },
        { from: "r1", to: "r3", gain: 3.5, label: "+3.5" },
        { from: "r2", to: "r4", gain: 4.5, label: "+4.5" },
        { from: "r2", to: "r3", gain: -2.0, label: "-2.0" },
        { from: "r3", to: "r4", gain: 4.0, label: "+4.0" },
        { from: "r4", to: "r5", gain: 5.5, label: "+5.5" }
      ],
      windZones: [
        { shape: "vortex", cx: 1470, cy: 760, r: 195, power: 390, spin: -1, pull: 70, label: "REACTOR EYE" },
        { x: 615, y: 370, w: 280, h: 380, vx: 160, vy: -520, rotorId: "r1", mode: "steady", label: "INTAKE DUCT" },
        { x: 1300, y: 320, w: 300, h: 220, vx: 310, vy: -100, altVx: -260, altVy: -110, switchId: "v9b", switchBehavior: "invert", rotorId: "r2", mode: "steady", label: "REVERSING N" },
        { x: 1300, y: 690, w: 300, h: 200, vx: 290, vy: -160, altVx: -250, altVy: -170, switchId: "v9c", switchBehavior: "invert", rotorId: "r3", mode: "steady", label: "REVERSING S" },
        { x: 1700, y: 260, w: 220, h: 400, vx: 0, vy: -560, rotorId: "r4", mode: "steady", label: "BARRIER LIFT" },
        { x: 2490, y: 300, w: 250, h: 220, vx: 290, vy: -120, rotorId: "r5", mode: "steady", label: "REACTOR EXIT" }
      ],
      switches: [
        { id: "v9a", x: 395, y: 760, label: "VALVE 9A", pressureLinks: [{ to: "r1", gain: 2.0, kpa: 8 }] },
        { id: "v9b", x: 1005, y: 440, label: "VALVE 9B", autoReverseInterval: 9.5, pressureLinks: [{ to: "r2", gain: 2.5, kpa: 10 }] },
        { id: "v9c", x: 1005, y: 890, label: "VALVE 9C", autoReverseInterval: 10.8, pressureLinks: [{ to: "r3", gain: 3.0, kpa: 12 }] },
        { id: "v9d", x: 1920, y: 660, label: "VALVE 9D", pressureLinks: [{ to: "r5", gain: 2.5, kpa: 10 }, { to: "r4", gain: 2.0, kpa: 8 }] }
      ],
      relays: [
        { id: "r1", x: 525, y: 760, label: "R-01", targetAngle: 25, startAngle: 170, targetMs: 23.0 },
        { id: "r2", x: 1135, y: 440, label: "R-02", targetAngle: 85, startAngle: 230, targetMs: 18.5 },
        { id: "r3", x: 1135, y: 890, label: "R-03", targetAngle: 330, startAngle: 155, targetMs: 17.5 },
        { id: "r4", x: 1805, y: 660, label: "R-04", targetAngle: 0, startAngle: 145, targetMs: 29.0 },
        { id: "r5", x: 2550, y: 520, label: "R-05", targetAngle: 50, startAngle: 205, targetMs: 19.0 }
      ],
      cores: [
        { id: "c1", x: 790, y: 380 },
        { id: "c2", x: 1470, y: 610 },
        { id: "c3", x: 2145, y: 320 }
      ],
      checkpoints: [
        { x: 525, y: 760 },
        { x: 1135, y: 440 },
        { x: 1135, y: 890 },
        { x: 1805, y: 660 },
        { x: 2550, y: 520 }
      ],
      signs: [
        { x: 210, y: 870, text: "REACTOR: ROTATING BARRIERS" },
        { x: 1135, y: 440, text: "9B AUTO-REVERSES AIRFLOW" },
        { x: 1805, y: 660, text: "TIME SURGE + FRACTURES" }
      ],
      gate: { x: 2810, y: 520 }
    },

    /* ----------------------------------------------------------------------
       LEVEL 10 — Absolute Zero Reactor (Grand Finale Challenge)
       6 coupled towers encircle a monumental Central Cryo-Reactor that charges
       from every balanced tower and ignites when all gauges hit target!
       ---------------------------------------------------------------------- */
    {
      id: 10,
      code: "SECTOR 10",
      name: "Absolute Zero Reactor",
      description: "Finale: balance 6 coupled towers through EMP pulses, reversing valves, and moving fractures to ignite the Central Reactor.",
      theme: "aurora",
      empConfig: { interval: 11.5, warningTime: 3.0, lockDuration: 5.0 },
      width: 3160,
      height: 1360,
      parTime: 145,
      timeLimit: 300,
      baseWind: { x: 22, y: -8 },
      spawn: { x: 95, y: 900 },
      // Central Cryo-Reactor Core — activates when ALL 6 gauges balance!
      reactor: { cx: 1580, cy: 610, r: 92, label: "ABSOLUTE ZERO CORE" },
      platforms: [
        { x: 0, y: 960, w: 300, h: 420, kind: "rock" },
        { x: 0, y: 0, w: 44, h: 1360, kind: "rock" },
        { x: 3116, y: 0, w: 44, h: 1360, kind: "rock" },
        // Z-01 Far West Intake (+ Valve 10A)
        { x: 340, y: 840, w: 310, h: 540, kind: "rock" },
        // Z-02 Upper West Wing (+ Auto-Reversing Valve 10B)
        { x: 860, y: 430, w: 340, h: 42, kind: "ice", oneWay: true },
        // Z-03 Lower West Wing
        { x: 860, y: 940, w: 340, h: 440, kind: "rock" },
        // Central reactor lower observation deck
        { x: 1410, y: 920, w: 340, h: 42, kind: "ice", oneWay: true },
        // Z-04 Upper East Wing (+ Auto-Reversing Valve 10C)
        { x: 1960, y: 430, w: 340, h: 42, kind: "ice", oneWay: true },
        // Z-05 Lower East Wing (+ Valve 10D)
        { x: 1960, y: 940, w: 340, h: 440, kind: "rock" },
        // Z-06 Far East Summit Spire & Final Airlock
        { x: 2510, y: 600, w: 650, h: 780, kind: "rock" }
      ],
      brittles: [
        { isMoving: true, startX: 660, startY: 640, endX: 775, endY: 505, w: 108, h: 24, period: 4.3, offset: 0, dangerOffset: 0.3 },
        { isMoving: true, startX: 1215, startY: 455, endX: 1380, endY: 410, w: 108, h: 24, period: 4.5, offset: 1.1, dangerOffset: 2.2 },
        { isMoving: true, startX: 1775, startY: 410, endX: 1915, endY: 455, w: 108, h: 24, period: 4.6, offset: 1.9, dangerOffset: 3.7 },
        { isMoving: true, startX: 2315, startY: 770, endX: 2435, endY: 645, w: 106, h: 24, period: 4.2, offset: 2.6, dangerOffset: 1.4 }
      ],
      mists: [
        { x: 1245, y: 930, w: 130, h: 24 },
        { x: 1790, y: 930, w: 130, h: 24 }
      ],
      movers: [],
      hazards: [
        { x: 405, y: 818, w: 58, h: 22, dir: "up" },
        { x: 1540, y: 898, w: 72, h: 22, dir: "up" },
        { x: 2595, y: 578, w: 68, h: 22, dir: "up" }
      ],
      barriers: [
        { cx: 1265, cy: 690, len: 168, thick: 14, speed: 1.2, offset: 0, push: 370 },
        { cx: 1895, cy: 690, len: 168, thick: 14, speed: -1.2, offset: 1.4, push: 370 },
        { cx: 1580, cy: 360, len: 180, thick: 14, speed: 1.35, offset: 0.7, push: 380 }
      ],
      pressureZones: [
        { x: 645, y: 310, w: 235, h: 320, period: 7.4, warnDur: 1.5, surgeDur: 2.0, offset: 0, power: 320, label: "CORE SURGE A" },
        { x: 2280, y: 310, w: 245, h: 340, period: 7.8, warnDur: 1.5, surgeDur: 2.0, offset: 3.4, power: 330, label: "CORE SURGE B" }
      ],
      networkLinks: [
        { from: "r1", to: "r2", gain: 4.5, label: "+4.5" },
        { from: "r1", to: "r3", gain: 3.5, label: "+3.5" },
        { from: "r2", to: "r4", gain: 4.0, label: "+4.0" },
        { from: "r2", to: "r3", gain: -2.0, label: "-2.0" },
        { from: "r3", to: "r5", gain: 4.5, label: "+4.5" },
        { from: "r3", to: "r1", gain: 2.0, label: "+2.0" },
        { from: "r4", to: "r6", gain: 5.0, label: "+5.0" },
        { from: "r4", to: "r5", gain: -2.0, label: "-2.0" },
        { from: "r5", to: "r6", gain: 4.5, label: "+4.5" },
        { from: "r6", to: "r4", gain: 2.0, label: "+2.0" }
      ],
      windZones: [
        { shape: "vortex", cx: 1580, cy: 610, r: 225, power: 400, spin: 1, pull: 65, label: "CORE VORTEX" },
        { x: 610, y: 400, w: 255, h: 420, vx: 150, vy: -520, rotorId: "r1", mode: "steady", label: "WEST INTAKE" },
        { x: 1200, y: 280, w: 260, h: 200, vx: 300, vy: -100, altVx: -260, altVy: -100, switchId: "v10b", switchBehavior: "invert", rotorId: "r2", mode: "steady", label: "UPPER W" },
        { x: 1200, y: 740, w: 220, h: 200, vx: 290, vy: -150, rotorId: "r3", mode: "steady", label: "LOWER W" },
        { x: 2280, y: 310, w: 240, h: 240, vx: 300, vy: -110, altVx: -250, altVy: -110, switchId: "v10c", switchBehavior: "invert", rotorId: "r4", mode: "steady", label: "UPPER E" },
        { x: 2280, y: 690, w: 230, h: 240, vx: 250, vy: -540, rotorId: "r5", mode: "steady", label: "EAST LIFT" },
        { x: 2740, y: 380, w: 250, h: 220, vx: 300, vy: -120, rotorId: "r6", mode: "steady", label: "SUMMIT EXIT" }
      ],
      switches: [
        { id: "v10a", x: 395, y: 840, label: "VALVE 10A", pressureLinks: [{ to: "r1", gain: 2.0, kpa: 8 }] },
        { id: "v10b", x: 945, y: 430, label: "VALVE 10B", autoReverseInterval: 9.5, pressureLinks: [{ to: "r2", gain: 2.5, kpa: 10 }] },
        { id: "v10c", x: 2045, y: 430, label: "VALVE 10C", autoReverseInterval: 11.0, pressureLinks: [{ to: "r4", gain: 2.5, kpa: 10 }] },
        { id: "v10d", x: 2045, y: 940, label: "VALVE 10D", pressureLinks: [{ to: "r5", gain: 3.0, kpa: 12 }, { to: "r6", gain: 2.0, kpa: 8 }] }
      ],
      relays: [
        { id: "r1", x: 525, y: 840, label: "Z-01", targetAngle: 20, startAngle: 165, targetMs: 24.0 },
        { id: "r2", x: 1065, y: 430, label: "Z-02", targetAngle: 80, startAngle: 225, targetMs: 18.0 },
        { id: "r3", x: 1065, y: 940, label: "Z-03", targetAngle: 330, startAngle: 155, targetMs: 15.0 },
        { id: "r4", x: 2155, y: 430, label: "Z-04", targetAngle: 60, startAngle: 210, targetMs: 19.5 },
        { id: "r5", x: 2155, y: 940, label: "Z-05", targetAngle: 300, startAngle: 135, targetMs: 28.5 },
        { id: "r6", x: 2810, y: 600, label: "Z-06", targetAngle: 45, startAngle: 195, targetMs: 22.0 }
      ],
      cores: [
        { id: "c1", x: 775, y: 440 },
        { id: "c2", x: 1580, y: 820 },
        { id: "c3", x: 2395, y: 390 }
      ],
      checkpoints: [
        { x: 525, y: 840 },
        { x: 1065, y: 430 },
        { x: 1065, y: 940 },
        { x: 2155, y: 430 },
        { x: 2155, y: 940 },
        { x: 2810, y: 600 }
      ],
      signs: [
        { x: 205, y: 960, text: "BALANCE ALL 6 → REACTOR" },
        { x: 1580, y: 920, text: "ABSOLUTE ZERO CORE" },
        { x: 2680, y: 600, text: "FINAL SUMMIT AIRLOCK" }
      ],
      gate: { x: 3015, y: 600 }
    }
  ];

  function createRuntimeState(levelIndex) {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, levelIndex));
    const level = LEVELS[idx];

    const switchStates = {};
    (level.switches || []).forEach((sw) => {
      switchStates[sw.id] = false;
    });

    return {
      index: idx,
      level,
      platforms: (level.platforms || []).map((p) => Object.assign({}, p)),
      brittles: (level.brittles || []).map((b, idx) =>
        Object.assign({}, b, {
          x: b.isMoving ? b.startX : b.x,
          y: b.isMoving ? b.startY : b.y,
          dx: 0,
          dy: 0,
          kind: "brittle",
          isBrittle: true,
          state: "intact",
          timer: 0,
          periodicDanger: b.periodicDanger !== false,
          dangerPeriod: b.dangerPeriod || (b.isMoving ? 6.0 : 6.8),
          dangerWarn: b.dangerWarn || 1.25,
          dangerDur: b.dangerDur || 1.55,
          dangerOffset: b.dangerOffset !== undefined ? b.dangerOffset : idx * 1.9,
          hazardPhase: "safe",
          hazardProgress: 0
        })
      ),
      mists: (level.mists || []).map((m) =>
        Object.assign({}, m, {
          kind: "mist",
          isMist: true,
          freezeTimer: 0
        })
      ),
      movers: (level.movers || []).map((m) =>
        Object.assign({}, m, {
          x: m.startX,
          y: m.startY,
          dx: 0,
          dy: 0,
          isMover: true
        })
      ),
      hazards: (level.hazards || []).map((h) => Object.assign({}, h)),
      windZones: (level.windZones || []).map((z) => Object.assign({}, z)),
      switches: (level.switches || []).map((s) =>
        Object.assign({}, s, {
          cooldown: 0,
          angleDeg: 0,
          targetAngleDeg: 0,
          autoReverseTimer: s.autoReverseInterval || 0,
          warnStage: 0,
          hovered: false,
          dragging: false,
          feedbackTimer: 0,
          feedbackText: "",
          lastTickStep: 0,
          empLockTimer: 0,
          empLockMax: 0,
          empShake: 0
        })
      ),
      switchStates,
      valveAngles: {},
      networkPressure: 100,
      pressureWave: {
        enabled: !level.isTutorial && level.id >= 3,
        interval: Math.max(10.5, 16.5 - (level.id || 0) * 0.65),
        warningTime: 3.0,
        countdown: 12.0,
        state: "nominal", // "nominal" | "high" | "low"
        nextState: "low",
        phase: "calm", // "calm" | "warning" | "active"
        deltaMs: 0,
        deltaKpa: 0,
        warnStage: 0,
        flash: 0
      },
      networkLinks: (level.networkLinks || []).map((l) => Object.assign({}, l)),
      barriers: (level.barriers || []).map((b) =>
        Object.assign({}, b, { angle: b.offset || 0, hitCooldown: 0 })
      ),
      pressureZones: (level.pressureZones || []).map((pz) =>
        Object.assign({}, pz, { phase: "calm", progress: 0, surgeVx: 0, surgeVy: 0, kpaDelta: 0 })
      ),
      reactor: level.reactor
        ? Object.assign({}, level.reactor, {
            charge: 0,
            activated: false,
            ringAngle: 0,
            pulse: 0
          })
        : null,
      relays: (level.relays || []).map((r, i) => {
        const target = r.targetAngle !== undefined ? r.targetAngle : (i * 90 + 45) % 360;
        const startDeg = r.startAngle !== undefined ? r.startAngle : (target + 135) % 360;
        // Derive clear, consistent required target wind speed (m/s)
        let linkedZone = null;
        for (let z = 0; z < (level.windZones || []).length; z++) {
          if (level.windZones[z].rotorId === r.id) {
            linkedZone = level.windZones[z];
            break;
          }
        }
        const optMs = linkedZone
          ? Math.hypot(linkedZone.vx || 0, linkedZone.vy || 0) / 22
          : (r.baseMs || 18.0);
        const targetMs =
          r.targetMs !== undefined
            ? r.targetMs
            : Math.round(optMs * 0.88 * 2) / 2;
        const maxMs = Math.max(24, Math.ceil((targetMs * 1.38) / 2) * 2);

        return Object.assign({}, r, {
          progress: 0,
          completed: false,
          rotorAngle: (startDeg * Math.PI) / 180,
          angleDeg: startDeg,
          targetAngle: target,
          aligned: false,
          manualSpinVel: 0,
          spinBoost: 0,
          currentSpeedMs: optMs * 0.4,
          targetMs,
          maxMs,
          atTarget: false,
          hovered: false,
          dragging: false,
          feedbackTimer: 0,
          feedbackText: "",
          lastTickStep: Math.floor(startDeg / 30),
          tetherActive: false,
          empLockTimer: 0,
          empLockMax: 0,
          empShake: 0
        });
      }),
      lastUsedSwitch: null,
      emp: level.empConfig && level.empHazardsActive !== false
        ? {
            enabled: true,
            interval: level.empConfig.interval,
            warningTime: level.empConfig.warningTime,
            lockDuration: level.empConfig.lockDuration,
            countdown: level.empConfig.interval,
            phase: "idle", // "idle" | "warning" | "locked"
            flash: 0,
            warnTick: 0,
            activeTarget: null
          }
        : {
            enabled: false,
            interval: 15,
            warningTime: 3,
            lockDuration: 5,
            countdown: 15,
            phase: "idle",
            flash: 0,
            warnTick: 0,
            activeTarget: null
          },
      allGaugesAtTarget: false,
      allTargetsAnnounced: false,
      allTargetTimer: 0,
      cores: (level.cores || []).map((c) =>
        Object.assign({}, c, {
          collected: false,
          bobPhase: Math.random() * Math.PI * 2
        })
      ),
      checkpoints: (level.checkpoints || []).map((cp, i) =>
        Object.assign({}, cp, { id: i, activated: false })
      ),
      signs: (level.signs || []).map((s) => Object.assign({}, s)),
      gate: Object.assign({}, level.gate, { unlocked: false, openAnim: 0 }),
      activeCheckpoint: { x: level.spawn.x, y: level.spawn.y }
    };
  }

  Cryo.Levels = {
    all: LEVELS,
    count: LEVELS.length,
    get(index) {
      return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
    },
    createRuntimeState
  };
})(window);
