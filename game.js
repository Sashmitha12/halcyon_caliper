(() => {
  'use strict';

  /* =========================================================
     CONSTANTS & HELPERS
  ========================================================= */
  const VW = 1280;
  const VH = 720;
  const CALIPER_MIN_MM = 0;
  const CALIPER_MAX_MM = 40;
  const PX_PER_MM = 16.5; // 40 mm = 660 px precision beam
  const STORAGE_KEY = 'tidepool_eddy_caliper_v1';

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const round2 = (v) => Math.round(v * 100) / 100;
  const fmtMm = (v) => round2(v).toFixed(2);
  const fmtTime = (sec) => {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  // Sorting category schemas
  const CAT_3 = [
    { id: 0, key: '1', short: 'SMALL', label: 'SMALL (S)', min: 0, max: 13.99, color: '#42f0ab', dark: '#0b4a36', rangeText: '0–13.99 mm' },
    { id: 1, key: '2', short: 'MEDIUM', label: 'MEDIUM (M)', min: 14.0, max: 25.99, color: '#48f3ff', dark: '#0b4459', rangeText: '14–25.99 mm' },
    { id: 2, key: '3', short: 'LARGE', label: 'LARGE (L)', min: 26.0, max: 40.0, color: '#b494ff', dark: '#35225f', rangeText: '26–40 mm' }
  ];

  const CAT_4 = [
    { id: 0, key: '1', short: 'MICRO', label: 'MICRO', min: 0, max: 11.99, color: '#ffcf6b', dark: '#4f370c', rangeText: '0–11.99 mm' },
    { id: 1, key: '2', short: 'STD', label: 'STANDARD', min: 12.0, max: 20.99, color: '#42f0ab', dark: '#0a4835', rangeText: '12–20.99 mm' },
    { id: 2, key: '3', short: 'HEAVY', label: 'HEAVY', min: 21.0, max: 29.99, color: '#48f3ff', dark: '#0b4257', rangeText: '21–29.99 mm' },
    { id: 3, key: '4', short: 'ULTRA', label: 'ULTRA', min: 30.0, max: 40.0, color: '#b494ff', dark: '#35225f', rangeText: '30–40 mm' }
  ];

  function getCategoryForWidth(mm, cats) {
    for (let i = 0; i < cats.length; i++) {
      if (mm >= cats[i].min && mm <= cats[i].max + 0.0001) return i;
    }
    return cats.length - 1;
  }

  const PART_TYPES = ['gear', 'shaft', 'gasket', 'turbine', 'flange', 'rotor'];

  /* =========================================================
     20-PHASE CAMPAIGN DEFINITION
     Level 1 (Sheltered Cove Training): Phases 1–6 (minAcc 70%)
     Level 2 (Receding Moon-Tide):      Phases 7–14 (minAcc 80%)
     Act III (Abyssal Sovereign):       Phases 15–20 (minAcc 80%)
  ========================================================= */
  const PHASES = [
    // ---- LEVEL 1: SHELTERED COVE TRAINING (P01–P06) ----
    {
      id: 1, level: 1, actLabel: 'LEVEL 1 · DEPTH 12m',
      title: 'Dawn Calibration',
      story: 'First sunlight spills into the sheltered cove. The bronze vernier rig wakes with a soft hum — measure the brass tidepool fittings cleanly.',
      theme: 'cove', partsCount: 3, timeLimit: 120, lives: 5, minAcc: 70,
      tolerance: 0.30, showExactSpec: true, frictionMode: 'calm', switchEvery: 0,
      eddyCount: 0, eddySpeed: 0, eddyNudge: false, cats: CAT_3,
      widths: [10.0, 18.0, 29.0],
      hint: 'Use ← → (or drag cyan jaw) to match part width, then press SPACE to lock.'
    },
    {
      id: 2, level: 1, actLabel: 'LEVEL 1 · DEPTH 14m',
      title: 'Kelp Bench Warmup',
      story: 'A school of cyan damselfish darts past your visor. Today’s valves sit at crisp half-millimeter intervals — dial in and sort by category.',
      theme: 'cove', partsCount: 4, timeLimit: 120, lives: 5, minAcc: 70,
      tolerance: 0.25, showExactSpec: true, frictionMode: 'calm', switchEvery: 0,
      eddyCount: 0, eddySpeed: 0, eddyNudge: false, cats: CAT_3,
      widths: [8.5, 16.5, 23.0, 31.5],
      hint: 'Read the cyan laser line between Node A and Node B, then click the matching bin or press 1–3.'
    },
    {
      id: 3, level: 1, actLabel: 'LEVEL 1 · DEPTH 16m',
      title: 'Vernier Ten-Line',
      story: 'Ancient reef gears drift down the intake rail. Tap ↑ ↓ for 0.05 mm fine adjustments and watch the green vernier coincidence tick align.',
      theme: 'cove', partsCount: 4, timeLimit: 120, lives: 5, minAcc: 70,
      tolerance: 0.20, showExactSpec: true, frictionMode: 'calm', switchEvery: 0,
      eddyCount: 0, eddySpeed: 0, eddyNudge: false, cats: CAT_3,
      widths: [10.0, 15.4, 24.6, 33.2],
      hint: 'Hold ↑ or ↓ for fine vernier tuning! Example: 10.00 mm accepts 9.80–10.20 mm.'
    },
    {
      id: 4, level: 1, actLabel: 'LEVEL 1 · DEPTH 19m',
      title: 'Tolerance Lanterns',
      story: 'The cove’s lanterns brighten near the sorting chests. Boundary parts close to 14.00 mm and 26.00 mm demand careful category selection.',
      theme: 'cove', partsCount: 4, timeLimit: 115, lives: 5, minAcc: 70,
      tolerance: 0.16, showExactSpec: true, frictionMode: 'calm', switchEvery: 0,
      eddyCount: 0, eddySpeed: 0, eddyNudge: false, cats: CAT_3,
      widths: [13.6, 14.4, 25.4, 26.8],
      hint: 'Check the exact mm range on each sorting crate before pressing ENTER.'
    },
    {
      id: 5, level: 1, actLabel: 'LEVEL 1 · DEPTH 22m',
      title: 'Amber Drag Basin',
      story: 'Dense mineral silt settles over the workbench — HIGH-FRICTION mode engaged. Parts glide slowly, and the jaw resists sudden pulls.',
      theme: 'cove', partsCount: 4, timeLimit: 120, lives: 4, minAcc: 70,
      tolerance: 0.14, showExactSpec: true, frictionMode: 'high', switchEvery: 0,
      eddyCount: 0, eddySpeed: 0, eddyNudge: false, cats: CAT_3,
      widths: [11.2, 19.6, 22.4, 30.8],
      hint: 'HIGH-FRICTION: Slower parts, steadier jaw control with zero overshoot.'
    },
    {
      id: 6, level: 1, actLabel: 'LEVEL 1 · DEPTH 25m',
      title: 'Slick Current Gate',
      story: 'Before entering the Moon-Tide Trench, clear the ZERO-FRICTION test bay. Parts glide fast and the vernier carriage coasts lightly!',
      theme: 'twilight', partsCount: 5, timeLimit: 115, lives: 4, minAcc: 70,
      tolerance: 0.12, showExactSpec: true, frictionMode: 'zero', switchEvery: 0,
      eddyCount: 0, eddySpeed: 0, eddyNudge: false, cats: CAT_3,
      widths: [9.4, 14.8, 21.2, 27.6, 34.0],
      hint: 'ZERO-FRICTION: Feather your taps with ↑ ↓ so the jaw doesn’t coast past the mark.'
    },

    // ---- LEVEL 2: RECEDING MOON-TIDE CHALLENGE (P07–P14) ----
    {
      id: 7, level: 2, actLabel: 'LEVEL 2 · DEPTH 32m',
      title: 'Twilight Descent',
      story: 'Sunlight fades behind swaying ridges. Your blueprint overlay powers down — now measure directly against the brass anvil and vernier scale!',
      theme: 'twilight', partsCount: 4, timeLimit: 115, lives: 4, minAcc: 80,
      tolerance: 0.16, showExactSpec: false, frictionMode: 'high', switchEvery: 2,
      eddyCount: 1, eddySpeed: 0.24, eddyNudge: false, cats: CAT_3,
      widths: [10.6, 17.4, 24.8, 31.2],
      hint: 'Watch the pulsing warning lane! Do not sort while a Moon-Tide Eddy crosses the route.'
    },
    {
      id: 8, level: 2, actLabel: 'LEVEL 2 · DEPTH 38m',
      title: 'Moon-Tide Whisper',
      story: 'A silver eddy curls across the sorting crates. Its warning sonar echoes twice before sweeping over the pathway — wait for the calm pocket.',
      theme: 'moon', partsCount: 4, timeLimit: 110, lives: 4, minAcc: 80,
      tolerance: 0.14, showExactSpec: false, frictionMode: 'alternate', switchEvery: 2,
      eddyCount: 1, eddySpeed: 0.30, eddyNudge: false, cats: CAT_3,
      widths: [8.2, 16.2, 23.6, 32.8],
      hint: 'Room friction flips automatically every 2 parts. Press H anytime for a quick spec peek.'
    },
    {
      id: 9, level: 2, actLabel: 'LEVEL 2 · DEPTH 44m',
      title: 'Riptide Switchback',
      story: 'Warm silt clashes with freezing undertows. Every two parts, the cove flips between amber High-Friction and icy Zero-Friction.',
      theme: 'moon', partsCount: 5, timeLimit: 115, lives: 4, minAcc: 80,
      tolerance: 0.12, showExactSpec: false, frictionMode: 'alternate', switchEvery: 2,
      eddyCount: 1, eddySpeed: 0.34, eddyNudge: false, cats: CAT_3,
      widths: [12.4, 15.8, 20.4, 28.2, 34.6],
      hint: 'Listen for the friction shift chime and watch the rail tint change.'
    },
    {
      id: 10, level: 2, actLabel: 'LEVEL 2 · DEPTH 50m',
      title: 'Lantern Reef Surge',
      story: 'Bioluminescent currents weave between two tidepool pathways. Precision valves arrive tightly clustered along the 14–26 mm band.',
      theme: 'moon', partsCount: 5, timeLimit: 110, lives: 4, minAcc: 80,
      tolerance: 0.11, showExactSpec: false, frictionMode: 'zero', switchEvery: 0,
      eddyCount: 1, eddySpeed: 0.38, eddyNudge: false, cats: CAT_3,
      widths: [9.8, 13.5, 19.2, 25.6, 29.8],
      hint: 'Zero-Friction sprint: lock fast, then watch the eddy lane before sorting!'
    },
    {
      id: 11, level: 2, actLabel: 'LEVEL 2 · DEPTH 56m',
      title: 'Sunken Clockwork',
      story: 'Twin brass rotors descend from the old lighthouse vault. High-Friction holds them steady — use your finest vernier alignment.',
      theme: 'moon', partsCount: 5, timeLimit: 115, lives: 4, minAcc: 80,
      tolerance: 0.10, showExactSpec: false, frictionMode: 'alternate', switchEvery: 2,
      eddyCount: 2, eddySpeed: 0.28, eddyNudge: false, cats: CAT_3,
      widths: [7.6, 14.3, 21.8, 26.5, 33.4],
      hint: 'Two eddies patrol the sorting route now — look for the green clear window!'
    },
    {
      id: 12, level: 2, actLabel: 'LEVEL 2 · DEPTH 62m',
      title: 'Silver Basin Rush',
      story: 'The moon peaks directly above the trench opening. Currents whip faster and tolerances narrow to a hair’s breadth.',
      theme: 'moon', partsCount: 5, timeLimit: 105, lives: 3, minAcc: 80,
      tolerance: 0.09, showExactSpec: false, frictionMode: 'alternate', switchEvery: 1,
      eddyCount: 2, eddySpeed: 0.32, eddyNudge: false, cats: CAT_3,
      widths: [10.3, 16.9, 22.7, 27.1, 35.2],
      hint: 'Friction alternates after every single part. Stay light on your controls!'
    },
    {
      id: 13, level: 2, actLabel: 'LEVEL 2 · DEPTH 68m',
      title: 'Four-Bay Split',
      story: 'The cove’s deeper refinery unlocks four sorting bays: MICRO, STD, HEAVY, and ULTRA. Verify every range before launching.',
      theme: 'twilight', partsCount: 5, timeLimit: 115, lives: 3, minAcc: 80,
      tolerance: 0.09, showExactSpec: false, frictionMode: 'alternate', switchEvery: 2,
      eddyCount: 2, eddySpeed: 0.34, eddyNudge: false, cats: CAT_4,
      widths: [9.2, 16.4, 24.5, 32.1, 11.7],
      hint: 'New 4-box sorting! Press 1–4 directly once the measurement is locked.'
    },
    {
      id: 14, level: 2, actLabel: 'LEVEL 2 · DEPTH 75m',
      title: 'Receding Moon-Tide Gate',
      story: 'The last barrier of the Moon-Tide Trench! Thread the receding vortex to unlock the glowing abyssal coves beyond.',
      theme: 'moon', partsCount: 6, timeLimit: 120, lives: 3, minAcc: 80,
      tolerance: 0.08, showExactSpec: false, frictionMode: 'alternate', switchEvery: 2,
      eddyCount: 2, eddySpeed: 0.38, eddyNudge: false, cats: CAT_4,
      widths: [8.4, 12.6, 18.8, 22.2, 28.9, 34.4],
      hint: 'Level 2 Finale: keep accuracy ≥80% to enter Act III — Abyssal Sovereign!'
    },

    // ---- ACT III: ABYSSAL SOVEREIGN FINALE (P15–P20) ----
    {
      id: 15, level: 3, actLabel: 'ACT III · DEPTH 84m',
      title: 'Violet Drift Opening',
      story: 'Beyond the moon-tide gate lies a sapphire-violet cathedral lit by living pearls. Stray eddies can now gently tug at unlocked jaws!',
      theme: 'abyss', partsCount: 5, timeLimit: 110, lives: 3, minAcc: 80,
      tolerance: 0.08, showExactSpec: false, frictionMode: 'high', switchEvery: 2,
      eddyCount: 2, eddySpeed: 0.35, eddyNudge: true, cats: CAT_4,
      widths: [7.8, 13.4, 20.5, 25.8, 33.6],
      hint: 'Act III Hazard: Eddies tug softly on unlocked jaws — lock swiftly once aligned!'
    },
    {
      id: 16, level: 3, actLabel: 'ACT III · DEPTH 92m',
      title: 'Pearl Flume Crosswind',
      story: 'Slick glass currents slice across the cavern floor. Calibrate under Zero-Friction momentum before the vortex turns violet.',
      theme: 'abyss', partsCount: 5, timeLimit: 105, lives: 3, minAcc: 80,
      tolerance: 0.07, showExactSpec: false, frictionMode: 'zero', switchEvery: 0,
      eddyCount: 2, eddySpeed: 0.40, eddyNudge: true, cats: CAT_4,
      widths: [10.1, 15.3, 21.6, 29.4, 35.8],
      hint: '±0.07 mm precision! Use the vernier scale’s highlighted green tick.'
    },
    {
      id: 17, level: 3, actLabel: 'ACT III · DEPTH 100m',
      title: 'Abyssal Chronometer',
      story: 'Master-grade turbine cores arrive from the Halcyon archive. Each flip alters both the drag physics and the rhythm of your taps.',
      theme: 'abyss', partsCount: 6, timeLimit: 115, lives: 3, minAcc: 80,
      tolerance: 0.06, showExactSpec: false, frictionMode: 'alternate', switchEvery: 2,
      eddyCount: 2, eddySpeed: 0.42, eddyNudge: true, cats: CAT_4,
      widths: [8.7, 12.9, 17.5, 23.4, 28.1, 32.7],
      hint: 'Four categories, dual eddies, rapid switching — breathe and align cleanly.'
    },
    {
      id: 18, level: 3, actLabel: 'ACT III · DEPTH 112m',
      title: 'Prism Trench Echo',
      story: 'The boundary tolerances sit razor-close to 12 mm, 21 mm, and 30 mm. Only sharp eyes and calm hands keep every part in its true chest.',
      theme: 'abyss', partsCount: 6, timeLimit: 110, lives: 3, minAcc: 80,
      tolerance: 0.06, showExactSpec: false, frictionMode: 'alternate', switchEvery: 1,
      eddyCount: 2, eddySpeed: 0.45, eddyNudge: true, cats: CAT_4,
      widths: [11.6, 12.4, 20.6, 21.5, 29.5, 30.6],
      hint: 'Boundary challenge! Double-check whether a part belongs to MICRO/STD or HEAVY/ULTRA.'
    },
    {
      id: 19, level: 3, actLabel: 'ACT III · DEPTH 124m',
      title: 'Vortex Gauntlet',
      story: 'Three pulsing eddies orbit the trench ceiling as the receding tide peaks. Every millisecond counts before the final gate seals!',
      theme: 'abyss', partsCount: 6, timeLimit: 110, lives: 3, minAcc: 80,
      tolerance: 0.05, showExactSpec: false, frictionMode: 'alternate', switchEvery: 2,
      eddyCount: 3, eddySpeed: 0.43, eddyNudge: true, cats: CAT_4,
      widths: [9.3, 14.7, 19.4, 24.8, 31.2, 36.1],
      hint: 'Three eddies sweeping! Time your launch when the dashed warning corridor clears.'
    },
    {
      id: 20, level: 3, actLabel: 'FINAL PHASE · DEPTH 140m',
      title: 'Moon-Tide Sovereign',
      story: 'The heart of the Halcyon Covenant gleams beneath swirling starlight. Measure every sovereign relic at ±0.04 mm and claim mastery of the tidepools!',
      theme: 'abyss', partsCount: 7, timeLimit: 130, lives: 4, minAcc: 80,
      tolerance: 0.04, showExactSpec: false, frictionMode: 'alternate', switchEvery: 2,
      eddyCount: 3, eddySpeed: 0.46, eddyNudge: true, cats: CAT_4,
      widths: [8.6, 11.8, 16.3, 21.9, 26.4, 30.5, 34.8],
      hint: 'Grand Finale! Clear all 7 precision relics at ≥80% accuracy to become Master of the Tidepools.'
    }
  ];

  /* =========================================================
     AUDIO ENGINE (Procedural Web Audio API)
  ========================================================= */
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.ambientGain = null;
      this.ambientStarted = false;
      this.lastTickAt = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended' && this.enabled) {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.55 : 0;
        this.master.connect(this.ctx.destination);
        this.startAmbient();
      } catch {
        this.ctx = null;
      }
    }

    setEnabled(flag) {
      this.enabled = !!flag;
      if (this.ctx && this.master) {
        this.master.gain.setTargetAtTime(this.enabled ? 0.55 : 0, this.ctx.currentTime, 0.08);
        if (this.enabled && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      }
    }

    startAmbient() {
      if (!this.ctx || this.ambientStarted) return;
      this.ambientStarted = true;
      // Filtered ocean bed noise
      const len = this.ctx.sampleRate * 3;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        data[i] = (last + 0.02 * w) / 1.02;
        last = data[i];
        data[i] *= 2.4;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 260;

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 95;
      lfo.connect(lfoGain).connect(filter.frequency);
      lfo.start();

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.22;
      src.connect(filter).connect(this.ambientGain).connect(this.master);
      src.start();

      // Gentle underwater harmonic pad
      const pad = this.ctx.createOscillator();
      const padG = this.ctx.createGain();
      pad.type = 'sine';
      pad.frequency.value = 110;
      padG.gain.value = 0.028;
      pad.connect(padG).connect(this.master);
      pad.start();
    }

    tone(freq, dur, type = 'sine', gain = 0.2, freqEnd = null, delay = 0) {
      if (!this.enabled || !this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + dur);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g).connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    tick(mm, friction) {
      const now = performance.now();
      if (now - this.lastTickAt < 42) return;
      this.lastTickAt = now;
      const base = friction === 'high' ? 240 : friction === 'zero' ? 520 : 380;
      this.tone(base + mm * 7, 0.035, 'triangle', 0.075);
    }

    uiClick() { this.tone(540, 0.06, 'sine', 0.14, 720); }
    lockOk(streak = 1) {
      const lift = Math.min(1.35, 1 + (Math.max(1, streak) - 1) * 0.06);
      this.tone(587.3 * lift, 0.16, 'sine', 0.22);
      this.tone(880 * lift, 0.26, 'triangle', 0.2, null, 0.06);
      this.tone(1174.6 * lift, 0.34, 'sine', 0.16, null, 0.12);
    }
    lockFail() {
      this.tone(190, 0.2, 'sawtooth', 0.14, 120);
      this.tone(145, 0.24, 'square', 0.08, 105, 0.08);
    }
    sortOk() {
      this.tone(523.25, 0.12, 'triangle', 0.2);
      this.tone(659.25, 0.14, 'triangle', 0.2, null, 0.07);
      this.tone(783.99, 0.18, 'sine', 0.2, null, 0.13);
      this.tone(1046.5, 0.3, 'sine', 0.18, null, 0.19);
    }
    sortFail() {
      this.tone(220, 0.22, 'sawtooth', 0.15, 130);
      this.tone(165, 0.3, 'sawtooth', 0.13, 95, 0.12);
    }
    eddyWarn() {
      this.tone(720, 0.09, 'sine', 0.14, 620);
      this.tone(720, 0.11, 'sine', 0.14, 580, 0.16);
    }
    eddyBlock() {
      this.tone(300, 0.24, 'sawtooth', 0.14, 110);
      this.tone(440, 0.18, 'triangle', 0.12, 220, 0.05);
    }
    frictionShift(state) {
      if (state === 'high') {
        this.tone(320, 0.32, 'triangle', 0.16, 130);
      } else {
        this.tone(280, 0.28, 'sine', 0.16, 760);
      }
    }
    phaseClear() {
      [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((f, i) => {
        this.tone(f, 0.36, 'triangle', 0.18, null, i * 0.08);
      });
    }
    gameOver() {
      [392, 349.23, 293.66, 220].forEach((f, i) => {
        this.tone(f, 0.42, 'sawtooth', 0.1, f * 0.92, i * 0.15);
      });
    }
    victory() {
      [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5].forEach((f, i) => {
        this.tone(f, 0.46, 'triangle', 0.2, null, i * 0.1);
      });
    }
  }

  /* =========================================================
     DOM REFERENCES
  ========================================================= */
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const dom = {
    hud: document.getElementById('hud'),
    hudPhase: document.getElementById('hudPhase'),
    hudRoomPill: document.getElementById('hudRoomPill'),
    hudRoomState: document.getElementById('hudRoomState'),
    hudPartWidth: document.getElementById('hudPartWidth'),
    hudTolerance: document.getElementById('hudTolerance'),
    hudScore: document.getElementById('hudScore'),
    hudComboPill: document.getElementById('hudComboPill'),
    hudCombo: document.getElementById('hudCombo'),
    hudTimerPill: document.getElementById('hudTimerPill'),
    hudTimer: document.getElementById('hudTimer'),
    hudLives: document.getElementById('hudLives'),
    hudCorrect: document.getElementById('hudCorrect'),
    hudIncorrect: document.getElementById('hudIncorrect'),
    hudAccuracy: document.getElementById('hudAccuracy'),
    hudPhaseTitle: document.getElementById('hudPhaseTitle'),
    hudPartsLeft: document.getElementById('hudPartsLeft'),
    hudProgressFill: document.getElementById('hudProgressFill'),
    toast: document.getElementById('toastBanner'),
    dock: document.getElementById('controlDock'),
    dockBins: document.getElementById('dockBins'),
    btnLock: document.getElementById('btnLock'),
    btnLockLabel: document.getElementById('btnLockLabel'),
    btnHintPeek: document.getElementById('btnHintPeek'),
    btnHudSound: document.getElementById('btnHudSound'),
    btnPause: document.getElementById('btnPause'),

    screenMenu: document.getElementById('screenMenu'),
    screenInstructions: document.getElementById('screenInstructions'),
    screenLevelSelect: document.getElementById('screenLevelSelect'),
    screenStory: document.getElementById('screenStory'),
    screenPause: document.getElementById('screenPause'),
    screenClear: document.getElementById('screenClear'),
    screenGameOver: document.getElementById('screenGameOver'),
    screenVictory: document.getElementById('screenVictory'),

    menuCleared: document.getElementById('menuCleared'),
    menuBestScore: document.getElementById('menuBestScore'),
    btnMenuSound: document.getElementById('btnMenuSound'),
    btnPauseSound: document.getElementById('btnPauseSound'),
    phaseGrid: document.getElementById('phaseGrid'),
    phaseFilters: document.getElementById('phaseFilters'),
    statusLevel1: document.getElementById('statusLevel1'),
    statusLevel2: document.getElementById('statusLevel2'),
    statusAct3: document.getElementById('statusAct3'),
    btnUnlockAll: document.getElementById('btnUnlockAll'),

    storyAct: document.getElementById('storyAct'),
    storyTitle: document.getElementById('storyTitle'),
    storyLine: document.getElementById('storyLine'),
    storyMeta: document.getElementById('storyMeta'),
    btnStoryGo: document.getElementById('btnStoryGo'),

    pausePhaseInfo: document.getElementById('pausePhaseInfo'),

    clearEyebrow: document.getElementById('clearEyebrow'),
    clearTitle: document.getElementById('clearTitle'),
    clearStars: document.getElementById('clearStars'),
    clearStory: document.getElementById('clearStory'),
    clearScore: document.getElementById('clearScore'),
    clearAcc: document.getElementById('clearAcc'),
    clearCorrect: document.getElementById('clearCorrect'),
    clearTime: document.getElementById('clearTime'),
    clearGate: document.getElementById('clearGate'),
    btnNextPhase: document.getElementById('btnNextPhase'),

    overReason: document.getElementById('overReason'),
    overSub: document.getElementById('overSub'),
    overScore: document.getElementById('overScore'),
    overAcc: document.getElementById('overAcc'),
    overSorted: document.getElementById('overSorted'),
    overPhase: document.getElementById('overPhase'),

    vicScore: document.getElementById('vicScore'),
    vicAcc: document.getElementById('vicAcc'),
    vicParts: document.getElementById('vicParts'),
    vicTime: document.getElementById('vicTime')
  };

  /* =========================================================
     GAME STATE
  ========================================================= */
  const audio = new AudioEngine();

  let save = {
    unlockedPhase: 1,
    bestScore: 0,
    bestStreak: 0,
    cleared: {},
    soundOn: true,
    previewUnlockAll: false
  };

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          save = { ...save, ...parsed, cleared: parsed.cleared || {} };
        }
      }
    } catch { /* ignore storage errors */ }
    audio.setEnabled(save.soundOn);
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    } catch { /* ignore storage errors */ }
  }

  loadSave();

  const state = {
    mode: 'MENU', // MENU | INSTRUCTIONS | LEVEL_SELECT | STORY | PLAYING | PAUSED | CLEAR | GAME_OVER | VICTORY
    phaseIdx: 0,
    phase: PHASES[0],
    friction: 'calm', // calm | high | zero
    timeLeft: 120,
    timeElapsed: 0,
    score: 0,
    streak: 0,
    phaseFilter: 'all',
    lives: 5,
    maxLives: 5,
    correct: 0,
    incorrect: 0,
    partIndex: 0,
    partsSorted: 0,
    totalCampaignScore: 0,
    totalCampaignCorrect: 0,
    totalCampaignIncorrect: 0,
    totalCampaignParts: 0,
    totalCampaignTime: 0,

    // Vernier caliper state
    jawMm: 16.0,
    jawVel: 0,
    jawTargetDrag: null,
    draggingJaw: false,
    locked: false,
    lockedMm: 0,
    hintPeek: false,
    selectedBin: 0,
    hoverBin: -1,
    jawLockPulse: 0,
    jawFailPulse: 0,

    // Current incoming mechanical part
    part: null,
    flyingPart: null, // animated arcing part entering sorting bin

    // Eddies
    eddies: [],
    routeBlocked: false,
    eddyWarnCooldown: 0,
    eddyFlash: 0,

    // Atmosphere & juice
    globalTime: 0,
    shake: 0,
    toastTimer: 0,
    toastText: '',
    toastTone: '',
    popups: [],
    particles: [],
    bubbles: [],
    fish: [],
    jellies: [],
    kelp: [],
    binBounces: [0, 0, 0, 0],
    diverMood: 'calm', // calm | ok | warn | bad
    diverMoodTimer: 0,

    // Input flags
    keys: Object.create(null),
    lastFrame: 0,
    viewportScale: 1,
    viewportOffsetX: 0,
    viewportOffsetY: 0,
    screenW: window.innerWidth,
    screenH: window.innerHeight,
    pendingStoryCallback: null
  };

  /* =========================================================
     BENCH LAYOUT CONSTANTS (in 1280x720 virtual space)
  ========================================================= */
  const LAYOUT = {
    benchY: 422,
    benchX: 160,
    benchW: 960,
    fixedJawX: 356, // Node A inner anvil face (0.00 mm reference)
    beamY: 226,
    beamH: 36,
    jawBottomY: 392,
    binsY: 472,
    binsH: 108
  };

  function getBinRects(cats) {
    const n = cats.length;
    const gap = 18;
    const totalW = n === 3 ? 760 : 880;
    const startX = (VW - totalW) / 2;
    const w = (totalW - gap * (n - 1)) / n;
    return cats.map((c, i) => ({
      id: i,
      x: startX + i * (w + gap),
      y: LAYOUT.binsY,
      w,
      h: LAYOUT.binsH,
      cat: c
    }));
  }

  /* =========================================================
     AMBIENT UNDERWATER WORLD INIT
  ========================================================= */
  function initWorldProps() {
    state.bubbles = Array.from({ length: 42 }, () => ({
      x: rand(0, VW),
      y: rand(0, VH),
      r: rand(2, 7.5),
      speed: rand(18, 52),
      wobble: rand(0, Math.PI * 2),
      alpha: rand(0.18, 0.52)
    }));

    state.fish = Array.from({ length: 12 }, () => ({
      x: rand(-60, VW + 60),
      y: rand(95, 360),
      size: rand(10, 22),
      speed: rand(24, 62) * (Math.random() < 0.5 ? 1 : -1),
      phase: rand(0, Math.PI * 2),
      hue: pick(['#48f3ff', '#42f0ab', '#a78bfa', '#ffcb70', '#70d8ff'])
    }));

    state.jellies = Array.from({ length: 4 }, () => ({
      x: rand(80, VW - 80),
      y: rand(90, 310),
      r: rand(14, 24),
      speed: rand(8, 16),
      phase: rand(0, Math.PI * 2)
    }));

    state.kelp = Array.from({ length: 14 }, (_, i) => ({
      x: (i / 13) * (VW + 40) - 20 + rand(-18, 18),
      h: rand(130, 250),
      segs: Math.floor(rand(5, 8)),
      phase: rand(0, Math.PI * 2),
      width: rand(10, 18),
      tint: pick(['#0f6d63', '#158272', '#0b5a59', '#257d7a'])
    }));
  }

  initWorldProps();

  /* =========================================================
     PARTICLE & POPUP HELPERS
  ========================================================= */
  function spawnBurst(x, y, color, count = 16, speed = 150) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(speed * 0.28, speed);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 30,
        r: rand(2, 5.2),
        life: rand(0.4, 0.85),
        maxLife: 0.85,
        color,
        type: i % 3 === 0 ? 'bubble' : 'spark'
      });
    }
  }

  function addPopup(x, y, text, color = '#7effea', size = 20) {
    state.popups.push({ x, y, text, color, size, life: 1.25, maxLife: 1.25 });
  }

  function showToast(text, tone = '', duration = 2.6) {
    state.toastText = text;
    state.toastTone = tone;
    state.toastTimer = duration;
    dom.toast.textContent = text;
    dom.toast.className = `toast-banner ${tone ? 'tone-' + tone : ''}`;
    dom.toast.classList.remove('hidden');
  }

  function clearToast() {
    state.toastTimer = 0;
    dom.toast.classList.add('hidden');
  }

  /* =========================================================
     RESIZE & COORDINATE MAPPING
  ========================================================= */
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    state.screenW = w;
    state.screenH = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    // Safe vertical region leaving room for HUD & bottom dock
    const topSafe = state.mode === 'PLAYING' || state.mode === 'PAUSED' ? 68 : 10;
    const botSafe = state.mode === 'PLAYING' || state.mode === 'PAUSED' ? 92 : 10;
    const availH = Math.max(260, h - topSafe - botSafe);
    const sx = w / VW;
    const sy = availH / 590; // main interactive arena height fits snugly
    const s = Math.min(sx, sy * 1.12, 1.45);
    state.viewportScale = s;
    state.viewportOffsetX = (w - VW * s) / 2;
    state.viewportOffsetY = topSafe + (availH - VH * s) / 2 + 12 * s;
  }

  function screenToWorld(cx, cy) {
    const rect = canvas.getBoundingClientRect();
    const x = cx - rect.left;
    const y = cy - rect.top;
    return {
      x: (x - state.viewportOffsetX) / state.viewportScale,
      y: (y - state.viewportOffsetY) / state.viewportScale
    };
  }

  window.addEventListener('resize', resizeCanvas);

  /* =========================================================
     SCREEN / OVERLAY MANAGEMENT
  ========================================================= */
  const allOverlays = [
    dom.screenMenu,
    dom.screenInstructions,
    dom.screenLevelSelect,
    dom.screenStory,
    dom.screenPause,
    dom.screenClear,
    dom.screenGameOver,
    dom.screenVictory
  ];

  function hideAllOverlays() {
    allOverlays.forEach((el) => el.classList.add('hidden'));
  }

  function syncSoundButtons() {
    const icon = save.soundOn ? '🔊' : '🔇';
    dom.btnHudSound.textContent = icon;
    dom.btnMenuSound.textContent = `${icon} Sound: ${save.soundOn ? 'ON' : 'OFF'}`;
    dom.btnPauseSound.textContent = `${icon} Sound: ${save.soundOn ? 'ON' : 'OFF'}`;
  }

  function toggleSound() {
    audio.init();
    save.soundOn = !save.soundOn;
    audio.setEnabled(save.soundOn);
    persistSave();
    syncSoundButtons();
    if (save.soundOn) audio.uiClick();
  }

  function updateMenuStats() {
    const clearedCount = Object.keys(save.cleared).length;
    dom.menuCleared.textContent = `${clearedCount} / 20`;
    dom.menuBestScore.textContent = save.bestScore.toLocaleString();
  }

  function setMode(nextMode) {
    state.mode = nextMode;
    hideAllOverlays();
    const inPlay = nextMode === 'PLAYING' || nextMode === 'PAUSED';
    dom.hud.classList.toggle('hidden', !inPlay);
    dom.dock.classList.toggle('hidden', !inPlay);
    if (!inPlay) clearToast();

    if (nextMode === 'MENU') {
      updateMenuStats();
      dom.screenMenu.classList.remove('hidden');
    } else if (nextMode === 'INSTRUCTIONS') {
      dom.screenInstructions.classList.remove('hidden');
    } else if (nextMode === 'LEVEL_SELECT') {
      renderLevelSelect();
      dom.screenLevelSelect.classList.remove('hidden');
    } else if (nextMode === 'STORY') {
      dom.screenStory.classList.remove('hidden');
    } else if (nextMode === 'PAUSED') {
      dom.pausePhaseInfo.textContent = `Level ${state.phase.level} · Phase ${String(state.phase.id).padStart(2, '0')} — ${state.phase.title}`;
      dom.screenPause.classList.remove('hidden');
    } else if (nextMode === 'CLEAR') {
      dom.screenClear.classList.remove('hidden');
    } else if (nextMode === 'GAME_OVER') {
      dom.screenGameOver.classList.remove('hidden');
    } else if (nextMode === 'VICTORY') {
      dom.screenVictory.classList.remove('hidden');
    }
    syncSoundButtons();
    resizeCanvas();
  }

  function isPhaseUnlocked(phaseId) {
    return save.previewUnlockAll || phaseId <= save.unlockedPhase;
  }

  function renderLevelSelect() {
    const l2Open = isPhaseUnlocked(7);
    const a3Open = isPhaseUnlocked(15);

    dom.statusLevel1.textContent = save.cleared[6] ? 'COMPLETED ✓' : 'UNLOCKED';
    dom.statusLevel2.textContent = save.cleared[14] ? 'COMPLETED ✓' : (l2Open ? 'UNLOCKED' : 'CLEAR L1 (≥70%)');
    dom.statusAct3.textContent = save.cleared[20] ? 'MASTERED ★' : (a3Open ? 'UNLOCKED' : 'CLEAR L2 (≥80%)');

    document.querySelector('[data-start-mode="level2"]').disabled = !l2Open;
    document.querySelector('[data-start-mode="act3"]').disabled = !a3Open;
    dom.btnUnlockAll.textContent = save.previewUnlockAll ? 'Lock Normal Mode' : 'Unlock Preview';

    dom.phaseGrid.innerHTML = '';
    const filtered = state.phaseFilter === 'all'
      ? PHASES
      : PHASES.filter((p) => String(p.level) === state.phaseFilter);
    filtered.forEach((p) => {
      const unlocked = isPhaseUnlocked(p.id);
      const rec = save.cleared[p.id];
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `phase-tile${rec ? ' cleared' : ''}`;
      tile.disabled = !unlocked;

      const dotCls =
        p.frictionMode === 'calm' ? 'dot-calm' :
        p.frictionMode === 'high' ? 'dot-high' :
        p.frictionMode === 'zero' ? 'dot-zero' : 'dot-alt';

      const stars = rec ? '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : (unlocked ? '···' : '🔒');
      const eddyBadge = p.eddyCount > 0 ? `◎×${p.eddyCount}` : `±${p.tolerance.toFixed(2)}`;

      tile.innerHTML = `
        <div class="phase-tile-top">
          <span>P${String(p.id).padStart(2, '0')}</span>
          <span class="tile-stars">${stars}</span>
        </div>
        <div class="phase-tile-title">${p.title}</div>
        <div class="phase-tile-meta">
          <span><i class="dot ${dotCls}"></i>L${p.level}</span>
          <span>${eddyBadge}</span>
        </div>
      `;
      if (unlocked) {
        tile.addEventListener('click', () => {
          audio.init();
          audio.uiClick();
          launchPhaseWithStory(p.id - 1, true);
        });
      }
      dom.phaseGrid.appendChild(tile);
    });
  }

  /* =========================================================
     PHASE SETUP, EDDIES, PARTS
  ========================================================= */
  function createEddies(phase) {
    const eddies = [];
    for (let i = 0; i < phase.eddyCount; i++) {
      const phaseOff = (i / phase.eddyCount) * Math.PI * 2;
      eddies.push({
        x: VW * 0.5,
        y: 448,
        r: phase.level === 3 ? 62 : 56,
        dir: i % 2 === 0 ? 1 : -1,
        angle: rand(0, Math.PI * 2),
        cycle: phaseOff,
        speed: phase.eddySpeed * rand(0.92, 1.12),
        baseY: i === 0 ? 458 : i === 1 ? 430 : 340,
        nudgeLane: phase.eddyNudge && i === phase.eddyCount - 1,
        warning: false,
        blocking: false
      });
    }
    return eddies;
  }

  function initialFrictionFor(phase) {
    if (phase.frictionMode === 'alternate') return 'high';
    return phase.frictionMode;
  }

  function spawnPart() {
    const p = state.phase;
    const width = round2(p.widths[state.partIndex % p.widths.length]);
    const type = PART_TYPES[(p.id + state.partIndex) % PART_TYPES.length];
    const startX = VW + 120;
    const isZero = state.friction === 'zero';
    state.part = {
      width,
      tolerance: p.tolerance,
      type,
      category: getCategoryForWidth(width, p.cats),
      x: startX,
      vx: isZero ? -620 : state.friction === 'high' ? -210 : -340,
      targetX: LAYOUT.fixedJawX + (width * PX_PER_MM) / 2,
      settled: false,
      bounce: 0,
      rot: 0,
      hue: type === 'gear' ? '#f0b75d' : type === 'shaft' ? '#9be7ff' : type === 'gasket' ? '#42f0ab' : type === 'turbine' ? '#b494ff' : type === 'flange' ? '#48f3ff' : '#ffcf70'
    };

    state.locked = false;
    state.lockedMm = 0;
    state.jawFailPulse = 0;
    state.jawLockPulse = 0;
    state.hintPeek = false;
    dom.btnHintPeek.classList.remove('active');
    updateDockBins();
    updateHud();
  }

  function launchPhaseWithStory(phaseIdx, resetCampaignTotals = false) {
    if (resetCampaignTotals && phaseIdx === 0) {
      state.totalCampaignScore = 0;
      state.totalCampaignCorrect = 0;
      state.totalCampaignIncorrect = 0;
      state.totalCampaignParts = 0;
      state.totalCampaignTime = 0;
    }
    const phase = PHASES[clamp(phaseIdx, 0, PHASES.length - 1)];
    state.phaseIdx = phase.id - 1;
    state.phase = phase;

    dom.storyAct.textContent = phase.actLabel;
    dom.storyTitle.textContent = `Phase ${String(phase.id).padStart(2, '0')} · ${phase.title}`;
    dom.storyLine.textContent = `"${phase.story}"`;

    const chips = [
      `${phase.partsCount} Parts`,
      `Tol ±${phase.tolerance.toFixed(2)} mm`,
      `Timer ${fmtTime(phase.timeLimit)}`,
      `Min Acc ${phase.minAcc}%`,
      phase.frictionMode === 'calm' ? 'Calm Basin' :
      phase.frictionMode === 'high' ? 'High-Friction' :
      phase.frictionMode === 'zero' ? 'Zero-Friction' : 'Alternating Friction'
    ];
    if (phase.eddyCount > 0) chips.push(`${phase.eddyCount} Moon-Tide Edd${phase.eddyCount > 1 ? 'ies' : 'y'}`);
    dom.storyMeta.innerHTML = chips.map((c) => `<span class="meta-chip">${c}</span>`).join('');

    state.pendingStoryCallback = () => startPhase(phaseIdx);
    setMode('STORY');
  }

  function startPhase(phaseIdx) {
    const phase = PHASES[clamp(phaseIdx, 0, PHASES.length - 1)];
    state.phaseIdx = phase.id - 1;
    state.phase = phase;
    state.friction = initialFrictionFor(phase);
    state.timeLeft = phase.timeLimit;
    state.timeElapsed = 0;
    state.score = 0;
    state.streak = 0;
    state.lives = phase.lives;
    state.maxLives = phase.lives;
    state.correct = 0;
    state.incorrect = 0;
    state.partIndex = 0;
    state.partsSorted = 0;
    state.jawMm = clamp(round2(phase.widths[0] + rand(3.5, 6.5) * (Math.random() < 0.5 ? 1 : -1)), 3, 37);
    state.jawVel = 0;
    state.draggingJaw = false;
    state.jawTargetDrag = null;
    state.flyingPart = null;
    state.selectedBin = 0;
    state.eddies = createEddies(phase);
    state.routeBlocked = false;
    state.popups = [];
    state.particles = [];
    state.binBounces = [0, 0, 0, 0];
    state.diverMood = 'calm';
    state.diverMoodTimer = 0;

    buildDockBins(phase.cats);
    spawnPart();
    setMode('PLAYING');
    showToast(phase.hint, phase.frictionMode === 'high' ? 'warn' : phase.frictionMode === 'zero' ? '' : 'ok', 4.2);
  }

  /* =========================================================
     DOCK BINS & HUD UPDATES
  ========================================================= */
  function buildDockBins(cats) {
    dom.dockBins.innerHTML = '';
    cats.forEach((c, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bin-btn';
      btn.dataset.bin = String(idx);
      btn.innerHTML = `
        <span class="bin-swatch" style="background:${c.color}"></span>
        <span>[${c.key}] ${c.short}</span>
        <small style="opacity:.72">${c.rangeText}</small>
      `;
      btn.addEventListener('click', () => {
        audio.init();
        if (state.mode !== 'PLAYING') return;
        state.selectedBin = idx;
        updateDockBins();
        if (state.locked) {
          attemptSort(idx);
        } else {
          showToast('Lock measurement first with SPACE!', 'warn', 1.8);
          audio.uiClick();
        }
      });
      dom.dockBins.appendChild(btn);
    });
    updateDockBins();
  }

  function updateDockBins() {
    const btns = dom.dockBins.querySelectorAll('.bin-btn');
    btns.forEach((b, i) => {
      b.classList.toggle('selected', i === state.selectedBin);
      b.classList.toggle('ready', state.locked && !state.flyingPart);
    });
    dom.btnLock.classList.toggle('is-locked', state.locked);
    dom.btnLockLabel.textContent = state.locked ? 'LOCKED ✓' : 'LOCK';
  }

  function getAccuracy() {
    const total = state.correct + state.incorrect;
    if (total === 0) return 100;
    return Math.round((state.correct / total) * 100);
  }

  function updateHud() {
    const p = state.phase;
    dom.hudPhase.textContent = `L${p.level} · P${String(p.id).padStart(2, '0')}/20`;
    dom.hudPhaseTitle.textContent = p.title;
    dom.hudPartsLeft.textContent = `Part ${Math.min(state.partsSorted + 1, p.partsCount)} / ${p.partsCount}`;
    dom.hudProgressFill.style.width = `${(state.partsSorted / p.partsCount) * 100}%`;

    // Room state badge
    dom.hudRoomPill.className = `hud-pill hud-room room-${state.friction}`;
    dom.hudRoomState.textContent =
      state.friction === 'high' ? 'HIGH-FRICTION' :
      state.friction === 'zero' ? 'ZERO-FRICTION' : 'CALM COVE';

    // Part width & tolerance
    if (state.part) {
      const lo = fmtMm(state.part.width - state.part.tolerance);
      const hi = fmtMm(state.part.width + state.part.tolerance);
      if (p.showExactSpec || state.locked || state.hintPeek) {
        dom.hudPartWidth.textContent = `${fmtMm(state.part.width)} mm`;
        dom.hudTolerance.textContent = `${lo}–${hi} mm`;
      } else {
        dom.hudPartWidth.textContent = 'MEASURE';
        dom.hudTolerance.textContent = `±${state.part.tolerance.toFixed(2)} mm`;
      }
    }

    dom.hudScore.textContent = state.score.toLocaleString();
    if (dom.hudCombo) {
      const mult = (1 + Math.min(0.5, Math.max(0, state.streak - 1) * 0.1)).toFixed(1);
      dom.hudCombo.textContent = state.streak >= 2 ? `×${mult}` : '×1';
      dom.hudComboPill.classList.toggle('hot', state.streak >= 3);
    }
    dom.hudTimer.textContent = fmtTime(state.timeLeft);
    dom.hudTimerPill.classList.toggle('urgent', state.timeLeft <= 15);

    dom.hudLives.innerHTML = Array.from({ length: state.maxLives }, (_, i) =>
      `<span class="life-pip${i < state.lives ? '' : ' lost'}">◆</span>`
    ).join('');

    dom.hudCorrect.textContent = state.correct;
    dom.hudIncorrect.textContent = state.incorrect;
    dom.hudAccuracy.textContent = `${getAccuracy()}%`;
  }

  /* =========================================================
     CORE GAMEPLAY: LOCK MEASUREMENT & SORTING
  ========================================================= */
  function confirmMeasurement() {
    if (state.mode !== 'PLAYING' || !state.part || state.flyingPart) return;
    audio.init();
    if (state.locked) {
      // Already locked — act like sorting shortcut into selected bin
      attemptSort(state.selectedBin);
      return;
    }

    const measured = round2(state.jawMm);
    const target = state.part.width;
    const diff = round2(measured - target);
    const absDiff = Math.abs(diff);

    if (absDiff <= state.part.tolerance + 0.0005) {
      state.locked = true;
      state.lockedMm = measured;
      state.jawVel = 0;
      state.jawLockPulse = 1.0;
      state.correct++;
      state.streak++;
      if (state.streak > save.bestStreak) {
        save.bestStreak = state.streak;
        persistSave();
      }
      const precisionBonus = Math.round((1 - absDiff / Math.max(0.01, state.part.tolerance)) * 60);
      const streakMult = 1 + Math.min(0.5, Math.max(0, state.streak - 1) * 0.1);
      const pts = Math.round((100 + precisionBonus) * streakMult);
      state.score += pts;
      state.diverMood = 'ok';
      state.diverMoodTimer = 1.2;

      const jawX = LAYOUT.fixedJawX + measured * PX_PER_MM;
      spawnBurst(jawX, 325, '#42f0ab', 22, 180);
      addPopup(jawX, 280, `LOCKED! ${fmtMm(measured)} mm  +${pts}`, '#5dffbf', 20);
      showToast(`Exact match (±${absDiff.toFixed(2)} mm)! Now sort into the right box (1–${state.phase.cats.length} / ENTER).`, 'ok', 2.8);
      audio.lockOk(state.streak);
      updateDockBins();
      updateHud();
    } else {
      state.incorrect++;
      state.streak = 0;
      state.lives--;
      state.jawFailPulse = 1.0;
      state.shake = 10;
      state.diverMood = 'bad';
      state.diverMoodTimer = 1.0;

      const sign = diff > 0 ? '+' : '';
      const hintDir = diff > 0 ? 'close jaw ←' : 'open jaw →';
      const jawX = LAYOUT.fixedJawX + measured * PX_PER_MM;
      spawnBurst(jawX, 325, '#ff6b81', 14, 130);
      addPopup(jawX, 282, `OFF ${sign}${diff.toFixed(2)} mm`, '#ff8da1', 19);
      showToast(`Off by ${sign}${diff.toFixed(2)} mm — ${hintDir} (tol ±${state.part.tolerance.toFixed(2)} mm)`, 'danger', 2.5);
      audio.lockFail();
      updateHud();

      if (state.lives <= 0) {
        triggerGameOver('LIVES DEPLETED', 'Too many off-spec readings drained your caliper calibration cells.');
      }
    }
  }

  function attemptSort(binIdx) {
    if (state.mode !== 'PLAYING' || !state.part || state.flyingPart) return;
    audio.init();
    if (!state.locked) {
      showToast('Measure & lock the part first (SPACE).', 'warn', 1.8);
      audio.uiClick();
      return;
    }

    // Check Moon-Tide Eddy route collision!
    if (state.routeBlocked) {
      state.eddyFlash = 1.0;
      state.shake = 9;
      state.diverMood = 'warn';
      state.diverMoodTimer = 0.9;
      addPopup(VW / 2, 430, 'EDDY BLOCKED ROUTE!', '#c9a8ff', 22);
      showToast('Moon-Tide Eddy is crossing the lane! Wait for the clear pocket.', 'violet', 2.2);
      audio.eddyBlock();
      return;
    }

    const bins = getBinRects(state.phase.cats);
    const chosen = bins[clamp(binIdx, 0, bins.length - 1)];
    const expected = state.part.category;
    const isCorrect = chosen.id === expected;

    state.selectedBin = chosen.id;
    state.binBounces[chosen.id] = 1.0;

    if (isCorrect) {
      state.correct++;
      state.streak++;
      if (state.streak > save.bestStreak) {
        save.bestStreak = state.streak;
        persistSave();
      }
      const timeBonus = Math.round(state.timeLeft * 0.4);
      const streakMult = 1 + Math.min(0.5, Math.max(0, state.streak - 1) * 0.1);
      const pts = Math.round((120 + timeBonus) * streakMult);
      state.score += pts;
      state.diverMood = 'ok';
      state.diverMoodTimer = 1.1;
      audio.sortOk();
      spawnBurst(chosen.x + chosen.w / 2, chosen.y + 18, chosen.cat.color, 20, 170);
      addPopup(chosen.x + chosen.w / 2, chosen.y - 12, `SORTED! +${pts}`, chosen.cat.color, 20);
      state.flyingPart = {
        part: state.part,
        sx: state.part.x,
        sy: 332,
        tx: chosen.x + chosen.w / 2,
        ty: chosen.y + chosen.h / 2,
        t: 0,
        dur: 0.42,
        binIdx: chosen.id,
        success: true
      };
      state.part = null;
      state.locked = false;
      updateDockBins();
      updateHud();
    } else {
      state.incorrect++;
      state.streak = 0;
      state.lives--;
      state.shake = 12;
      state.diverMood = 'bad';
      state.diverMoodTimer = 1.1;
      const rightCat = state.phase.cats[expected];
      audio.sortFail();
      spawnBurst(chosen.x + chosen.w / 2, chosen.y + 20, '#ff6b81', 16, 150);
      addPopup(chosen.x + chosen.w / 2, chosen.y - 10, `WRONG BOX!`, '#ff8da1', 20);
      showToast(`${fmtMm(state.part.width)} mm belongs in [${rightCat.key}] ${rightCat.label} (${rightCat.rangeText})`, 'danger', 3.0);
      updateHud();

      if (state.lives <= 0) {
        triggerGameOver('LIVES DEPLETED', 'Sorting errors shut down the tidepool containment bay.');
      }
    }
  }

  function advanceAfterSort() {
    state.partsSorted++;
    state.partIndex++;

    if (state.partsSorted >= state.phase.partsCount) {
      finishPhase();
      return;
    }

    // Automatic Room Friction Switching!
    const p = state.phase;
    if (p.frictionMode === 'alternate' && p.switchEvery > 0 && state.partsSorted % p.switchEvery === 0) {
      state.friction = state.friction === 'high' ? 'zero' : 'high';
      audio.frictionShift(state.friction);
      const label = state.friction === 'high'
        ? 'ROOM SHIFT → HIGH-FRICTION (Heavy Drag, Steady Control)'
        : 'ROOM SHIFT → ZERO-FRICTION (Rapid Glide, Fine Taps!)';
      showToast(label, state.friction === 'high' ? 'warn' : '', 3.1);
      addPopup(VW / 2, 165, state.friction === 'high' ? 'HIGH-FRICTION' : 'ZERO-FRICTION', state.friction === 'high' ? '#ffbe55' : '#48f3ff', 26);
    }

    spawnPart();
  }

  function finishPhase() {
    const p = state.phase;
    const acc = getAccuracy();
    const timeBonus = Math.round(state.timeLeft * 5);
    const totalScore = state.score + timeBonus;
    state.score = totalScore;

    const passed = acc >= p.minAcc;
    if (!passed) {
      triggerGameOver(
        `ACCURACY BELOW ${p.minAcc}%`,
        `You finished with ${acc}% accuracy, but Phase ${p.id} requires at least ${p.minAcc}% to advance.`
      );
      return;
    }

    // Update campaign totals
    state.totalCampaignScore += totalScore;
    state.totalCampaignCorrect += state.correct;
    state.totalCampaignIncorrect += state.incorrect;
    state.totalCampaignParts += state.partsSorted;
    state.totalCampaignTime += state.timeElapsed;

    const stars = acc >= 95 ? 3 : acc >= 85 ? 2 : 1;
    const prev = save.cleared[p.id];
    save.cleared[p.id] = {
      stars: Math.max(stars, prev ? prev.stars : 0),
      bestAcc: Math.max(acc, prev ? prev.bestAcc : 0),
      bestScore: Math.max(totalScore, prev ? prev.bestScore : 0)
    };
    save.bestScore = Math.max(save.bestScore, totalScore);
    if (p.id < 20 && save.unlockedPhase <= p.id) {
      save.unlockedPhase = p.id + 1;
    }
    persistSave();

    // Check Final Victory (Phase 20!)
    if (p.id === 20) {
      audio.victory();
      const grandAcc = state.totalCampaignCorrect + state.totalCampaignIncorrect > 0
        ? Math.round((state.totalCampaignCorrect / (state.totalCampaignCorrect + state.totalCampaignIncorrect)) * 100)
        : acc;
      dom.vicScore.textContent = (state.totalCampaignScore || totalScore).toLocaleString();
      dom.vicAcc.textContent = `${grandAcc}%`;
      dom.vicParts.textContent = `${state.totalCampaignParts || state.partsSorted} Parts`;
      dom.vicTime.textContent = fmtTime(state.totalCampaignTime || state.timeElapsed);
      setMode('VICTORY');
      return;
    }

    audio.phaseClear();

    const isLevel1End = p.id === 6;
    const isLevel2End = p.id === 14;
    dom.clearEyebrow.textContent = isLevel1End
      ? 'LEVEL 1 COMPLETED'
      : isLevel2End
        ? 'LEVEL 2 COMPLETED'
        : `PHASE ${String(p.id).padStart(2, '0')} / 20 CLEARED`;

    dom.clearTitle.textContent = isLevel1End
      ? 'Sheltered Cove Mastered!'
      : isLevel2End
        ? 'Moon-Tide Trench Conquered!'
        : p.title;

    dom.clearStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    dom.clearStory.textContent = isLevel1End
      ? 'All 6 training phases verified! Level 2 — Receding Moon-Tide Challenge is now unlocked.'
      : isLevel2End
        ? 'You braved alternating friction and swirling eddies! Act III — Abyssal Sovereign awaits.'
        : `Phase ${p.id} calibrated smoothly. Time Bonus: +${timeBonus}`;

    dom.clearScore.textContent = totalScore.toLocaleString();
    dom.clearAcc.textContent = `${acc}%`;
    dom.clearCorrect.textContent = `${state.correct} / ${state.correct + state.incorrect}`;
    dom.clearTime.textContent = fmtTime(state.timeElapsed);
    dom.clearGate.textContent = `Threshold Passed: ${acc}% ≥ ${p.minAcc}% required`;
    dom.btnNextPhase.textContent = isLevel1End ? 'Enter Level 2 →' : isLevel2End ? 'Enter Act III →' : `Phase ${String(p.id + 1).padStart(2, '0')} →`;

    setMode('CLEAR');
  }

  function triggerGameOver(reason, sub) {
    audio.gameOver();
    dom.overReason.textContent = reason;
    dom.overSub.textContent = sub;
    dom.overScore.textContent = state.score.toLocaleString();
    dom.overAcc.textContent = `${getAccuracy()}%`;
    dom.overSorted.textContent = `${state.partsSorted} / ${state.phase.partsCount}`;
    dom.overPhase.textContent = `P${String(state.phase.id).padStart(2, '0')}`;
    setMode('GAME_OVER');
  }

  /* =========================================================
     INPUT HANDLERS (KEYBOARD, MOUSE, TOUCH)
  ========================================================= */
  function nudgeJaw(delta) {
    if (state.mode !== 'PLAYING' || state.locked || state.flyingPart) return;
    audio.init();
    const scale = state.friction === 'high' ? 0.75 : state.friction === 'zero' ? 1.15 : 1.0;
    const step = Math.abs(delta) <= 0.06 ? delta : delta * scale;
    state.jawMm = clamp(round2(state.jawMm + step), CALIPER_MIN_MM, CALIPER_MAX_MM);
    state.jawVel = 0;
    audio.tick(state.jawMm, state.friction);
  }

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    audio.init();

    if (code === 'KeyM') {
      toggleSound();
      return;
    }

    if (state.mode === 'STORY' && (code === 'Space' || code === 'Enter')) {
      e.preventDefault();
      if (state.pendingStoryCallback) state.pendingStoryCallback();
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (state.mode === 'PLAYING') {
        setMode('PAUSED');
      } else if (state.mode === 'PAUSED') {
        setMode('PLAYING');
      }
      return;
    }

    if (state.mode !== 'PLAYING') return;

    state.keys[code] = true;

    if (code === 'Space') {
      confirmMeasurement();
    } else if (code === 'Enter') {
      if (state.locked) attemptSort(state.selectedBin);
      else confirmMeasurement();
    } else if (code === 'Tab') {
      state.selectedBin = (state.selectedBin + 1) % state.phase.cats.length;
      updateDockBins();
      audio.uiClick();
    } else if (code === 'KeyH') {
      state.hintPeek = !state.hintPeek;
      dom.btnHintPeek.classList.toggle('active', state.hintPeek);
      updateHud();
    } else if (code === 'KeyR' && !e.repeat) {
      audio.uiClick();
      startPhase(state.phaseIdx);
    } else if (code === 'ArrowUp' || code === 'KeyW') {
      if (!e.repeat) nudgeJaw(0.05);
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      if (!e.repeat) nudgeJaw(-0.05);
    } else if (code.startsWith('Digit')) {
      const idx = parseInt(code.slice(5), 10) - 1;
      if (idx >= 0 && idx < state.phase.cats.length) {
        state.selectedBin = idx;
        updateDockBins();
        if (state.locked) attemptSort(idx);
      }
    }
  }, { passive: false });

  window.addEventListener('keyup', (e) => {
    state.keys[e.code] = false;
  });

  // Pointer drag on canvas (mouse + touch)
  function onPointerDown(e) {
    if (state.mode !== 'PLAYING') return;
    audio.init();
    const p = screenToWorld(e.clientX, e.clientY);

    // Check sorting boxes directly
    const bins = getBinRects(state.phase.cats);
    for (const b of bins) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        state.selectedBin = b.id;
        updateDockBins();
        if (state.locked) attemptSort(b.id);
        else {
          showToast('Lock measurement first with SPACE or the LOCK button.', 'warn', 1.8);
          audio.uiClick();
        }
        return;
      }
    }

    // Check movable caliper jaw / beam drag region
    const jawX = LAYOUT.fixedJawX + state.jawMm * PX_PER_MM;
    const onJaw = Math.abs(p.x - jawX) <= 68 && p.y >= 170 && p.y <= 410;
    const onBeam = p.x >= LAYOUT.fixedJawX - 10 && p.x <= LAYOUT.fixedJawX + CALIPER_MAX_MM * PX_PER_MM + 60 && p.y >= 188 && p.y <= 290;

    if ((onJaw || onBeam) && !state.locked && !state.flyingPart) {
      state.draggingJaw = true;
      state.jawTargetDrag = clamp((p.x - LAYOUT.fixedJawX) / PX_PER_MM, CALIPER_MIN_MM, CALIPER_MAX_MM);
      canvas.setPointerCapture?.(e.pointerId);
      canvas.style.cursor = 'grabbing';
    }
  }

  function onPointerMove(e) {
    if (state.mode !== 'PLAYING') {
      canvas.style.cursor = 'default';
      return;
    }
    const p = screenToWorld(e.clientX, e.clientY);

    if (state.draggingJaw && !state.locked) {
      state.jawTargetDrag = clamp((p.x - LAYOUT.fixedJawX) / PX_PER_MM, CALIPER_MIN_MM, CALIPER_MAX_MM);
      return;
    }

    // Hover feedback
    let hBin = -1;
    for (const b of getBinRects(state.phase.cats)) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        hBin = b.id;
        break;
      }
    }
    state.hoverBin = hBin;
    const jawX = LAYOUT.fixedJawX + state.jawMm * PX_PER_MM;
    const onJaw = Math.abs(p.x - jawX) <= 56 && p.y >= 175 && p.y <= 405;
    canvas.style.cursor = hBin !== -1 ? 'pointer' : (onJaw && !state.locked ? 'ew-resize' : 'default');
  }

  function onPointerUp(e) {
    if (state.draggingJaw) {
      state.draggingJaw = false;
      state.jawTargetDrag = null;
      canvas.releasePointerCapture?.(e.pointerId);
      canvas.style.cursor = 'default';
    }
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);

  /* =========================================================
     UI BUTTON BINDINGS
  ========================================================= */
  document.getElementById('btnPlay').addEventListener('click', () => {
    audio.init(); audio.uiClick();
    launchPhaseWithStory(0, true);
  });
  document.getElementById('btnGuidePlay').addEventListener('click', () => {
    audio.init(); audio.uiClick();
    launchPhaseWithStory(0, true);
  });
  document.getElementById('btnLevelSelect').addEventListener('click', () => {
    audio.init(); audio.uiClick();
    setMode('LEVEL_SELECT');
  });
  document.getElementById('btnHowToPlay').addEventListener('click', () => {
    audio.init(); audio.uiClick();
    setMode('INSTRUCTIONS');
  });
  dom.btnMenuSound.addEventListener('click', toggleSound);
  dom.btnHudSound.addEventListener('click', toggleSound);
  dom.btnPauseSound.addEventListener('click', toggleSound);

  dom.btnPause.addEventListener('click', () => {
    audio.init(); audio.uiClick();
    if (state.mode === 'PLAYING') setMode('PAUSED');
  });
  dom.btnHintPeek.addEventListener('click', () => {
    audio.init(); audio.uiClick();
    state.hintPeek = !state.hintPeek;
    dom.btnHintPeek.classList.toggle('active', state.hintPeek);
    updateHud();
  });

  document.getElementById('btnResume').addEventListener('click', () => {
    audio.init(); audio.uiClick();
    setMode('PLAYING');
  });
  document.getElementById('btnRestartPause').addEventListener('click', () => {
    audio.init(); audio.uiClick();
    startPhase(state.phaseIdx);
  });
  document.getElementById('btnRetryClear').addEventListener('click', () => {
    audio.init(); audio.uiClick();
    startPhase(state.phaseIdx);
  });
  document.getElementById('btnRetryOver').addEventListener('click', () => {
    audio.init(); audio.uiClick();
    startPhase(state.phaseIdx);
  });
  dom.btnNextPhase.addEventListener('click', () => {
    audio.init(); audio.uiClick();
    if (state.phaseIdx + 1 < PHASES.length) launchPhaseWithStory(state.phaseIdx + 1, false);
    else setMode('MENU');
  });
  document.getElementById('btnPlayAgain').addEventListener('click', () => {
    audio.init(); audio.uiClick();
    launchPhaseWithStory(0, true);
  });
  dom.btnStoryGo.addEventListener('click', () => {
    audio.init(); audio.uiClick();
    if (state.pendingStoryCallback) state.pendingStoryCallback();
  });

  dom.btnUnlockAll.addEventListener('click', () => {
    audio.init(); audio.uiClick();
    save.previewUnlockAll = !save.previewUnlockAll;
    persistSave();
    renderLevelSelect();
  });

  if (dom.phaseFilters) {
    dom.phaseFilters.querySelectorAll('.filter-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        audio.init(); audio.uiClick();
        state.phaseFilter = tab.dataset.filter || 'all';
        dom.phaseFilters.querySelectorAll('.filter-tab').forEach((el) => {
          const active = el === tab;
          el.classList.toggle('active', active);
          el.setAttribute('aria-selected', String(active));
        });
        renderLevelSelect();
      });
    });
  }

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.init(); audio.uiClick();
      const target = btn.dataset.nav;
      if (target === 'menu') setMode('MENU');
      else if (target === 'levels') setMode('LEVEL_SELECT');
    });
  });

  document.querySelectorAll('[data-start-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.init(); audio.uiClick();
      const m = btn.dataset.startMode;
      if (m === 'level1') launchPhaseWithStory(0, true);
      else if (m === 'level2') launchPhaseWithStory(6, false);
      else if (m === 'act3') launchPhaseWithStory(14, false);
    });
  });

  // Control Dock nudge buttons (support tap AND hold repeat!)
  document.querySelectorAll('[data-nudge]').forEach((btn) => {
    const val = parseFloat(btn.dataset.nudge);
    let holdTimer = null;
    let holdInt = null;
    const stop = () => {
      clearTimeout(holdTimer);
      clearInterval(holdInt);
    };
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      nudgeJaw(val);
      stop();
      holdTimer = setTimeout(() => {
        holdInt = setInterval(() => nudgeJaw(val), Math.abs(val) <= 0.06 ? 110 : 75);
      }, 280);
    });
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointerleave', stop);
    btn.addEventListener('pointercancel', stop);
  });

  dom.btnLock.addEventListener('click', () => confirmMeasurement());

  /* =========================================================
     UPDATE LOOP
  ========================================================= */
  function updateAmbient(dt) {
    for (const b of state.bubbles) {
      const fBoost = state.friction === 'zero' ? 1.55 : state.friction === 'high' ? 0.65 : 1.0;
      b.y -= b.speed * dt * fBoost;
      b.wobble += dt * 1.9;
      if (b.y < -20) {
        b.y = VH + 18;
        b.x = rand(0, VW);
      }
    }
    for (const f of state.fish) {
      f.x += f.speed * dt;
      f.phase += dt * 3.2;
      if (f.speed > 0 && f.x > VW + 70) f.x = -65;
      if (f.speed < 0 && f.x < -70) f.x = VW + 65;
    }
    for (const j of state.jellies) {
      j.y -= j.speed * dt;
      j.phase += dt * 1.6;
      if (j.y < -50) {
        j.y = VH + 40;
        j.x = rand(80, VW - 80);
      }
    }
  }

  function updateGameplay(dt) {
    // Timer
    state.timeLeft -= dt;
    state.timeElapsed += dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      updateHud();
      triggerGameOver('TIMER EXPIRED', 'The receding moon-tide sealed the cove before all parts were sorted.');
      return;
    }

    // Toast fade
    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) dom.toast.classList.add('hidden');
    }

    // Decay feedback timers
    state.shake = Math.max(0, state.shake - dt * 28);
    state.jawLockPulse = Math.max(0, state.jawLockPulse - dt * 1.8);
    state.jawFailPulse = Math.max(0, state.jawFailPulse - dt * 2.0);
    state.eddyFlash = Math.max(0, state.eddyFlash - dt * 2.2);
    state.eddyWarnCooldown = Math.max(0, state.eddyWarnCooldown - dt);
    if (state.diverMoodTimer > 0) {
      state.diverMoodTimer -= dt;
      if (state.diverMoodTimer <= 0) state.diverMood = 'calm';
    }
    for (let i = 0; i < state.binBounces.length; i++) {
      state.binBounces[i] = Math.max(0, state.binBounces[i] - dt * 3.5);
    }

    // ---- Vernier Jaw Physics (Distinct HIGH vs ZERO friction!) ----
    if (!state.locked && !state.flyingPart) {
      let inputDir = 0;
      if (state.keys.ArrowRight || state.keys.KeyD) inputDir += 1;
      if (state.keys.ArrowLeft || state.keys.KeyA) inputDir -= 1;

      const high = state.friction === 'high';
      const zero = state.friction === 'zero';

      if (state.draggingJaw && state.jawTargetDrag !== null) {
        const diff = state.jawTargetDrag - state.jawMm;
        const stiffness = high ? 9.5 : zero ? 22 : 16;
        const next = state.jawMm + diff * clamp(stiffness * dt, 0, 1);
        if (Math.abs(next - state.jawMm) > 0.08) audio.tick(next, state.friction);
        state.jawMm = clamp(next, CALIPER_MIN_MM, CALIPER_MAX_MM);
        state.jawVel = 0;
      } else {
        const accel = high ? 22 : zero ? 62 : 40;
        const maxV = high ? 6.2 : zero ? 20 : 12.5;
        const damping = high ? 13 : zero ? 2.4 : 8.2;

        if (inputDir !== 0) {
          state.jawVel = clamp(state.jawVel + inputDir * accel * dt, -maxV, maxV);
        } else {
          state.jawVel *= Math.exp(-damping * dt);
          if (Math.abs(state.jawVel) < 0.02) state.jawVel = 0;
        }

        if (Math.abs(state.jawVel) > 0.01) {
          const prev = state.jawMm;
          state.jawMm = clamp(state.jawMm + state.jawVel * dt, CALIPER_MIN_MM, CALIPER_MAX_MM);
          if (Math.floor(prev * 2) !== Math.floor(state.jawMm * 2)) {
            audio.tick(state.jawMm, state.friction);
          }
          if (state.jawMm === CALIPER_MIN_MM || state.jawMm === CALIPER_MAX_MM) {
            state.jawVel = 0;
          }
        }
      }
    }

    // ---- Incoming Part Rail Movement ----
    if (state.part && !state.part.settled) {
      const pt = state.part;
      const high = state.friction === 'high';
      const zero = state.friction === 'zero';
      const targetSpeed = zero ? 640 : high ? 195 : 360;
      const dist = pt.targetX - pt.x;
      if (Math.abs(dist) < 3) {
        pt.x = pt.targetX;
        pt.settled = true;
        pt.bounce = zero ? 1.0 : 0.35;
        if (zero) spawnBurst(LAYOUT.fixedJawX + 4, 330, '#48f3ff', 10, 110);
      } else {
        pt.x += Math.sign(dist) * Math.min(Math.abs(dist), targetSpeed * dt);
      }
      pt.rot += dt * (zero ? 2.4 : high ? 0.6 : 1.1);
    }
    if (state.part && state.part.bounce > 0) {
      state.part.bounce = Math.max(0, state.part.bounce - dt * 3.2);
    }

    // ---- Arcing Part Flight into Bin ----
    if (state.flyingPart) {
      const fp = state.flyingPart;
      fp.t += dt;
      if (fp.t >= fp.dur) {
        state.flyingPart = null;
        advanceAfterSort();
      }
    }

    // ---- Moon-Tide Eddies ----
    let anyBlocking = false;
    let anyWarning = false;
    const laneLeft = 290;
    const laneRight = 990;
    for (const ed of state.eddies) {
      ed.cycle += dt * ed.speed;
      ed.angle += dt * ed.dir * 3.6;

      // Sweeps gracefully horizontally across the arena
      const sweepX = VW / 2 + Math.sin(ed.cycle) * 430;
      const sweepY = ed.baseY + Math.cos(ed.cycle * 1.4) * 26;
      ed.x = sweepX;
      ed.y = sweepY;

      const blocksLaneY = ed.y + ed.r > 400 && ed.y - ed.r < 505;
      ed.blocking = blocksLaneY && ed.x + ed.r * 0.72 > laneLeft && ed.x - ed.r * 0.72 < laneRight;
      const approaching = blocksLaneY && ed.x + ed.r * 1.85 > laneLeft && ed.x - ed.r * 1.85 < laneRight && !ed.blocking;
      ed.warning = approaching;

      if (ed.blocking) anyBlocking = true;
      if (ed.warning) anyWarning = true;

      // Act III eddy gently tugs unlocked caliper jaws when passing nearby
      if (ed.nudgeLane && !state.locked && !state.draggingJaw && !state.flyingPart) {
        const jawX = LAYOUT.fixedJawX + state.jawMm * PX_PER_MM;
        const d = Math.abs(ed.x - jawX);
        if (d < 140) {
          const pull = Math.sign(ed.x - jawX) * (1 - d / 140) * 1.15 * dt;
          state.jawMm = clamp(state.jawMm + pull, CALIPER_MIN_MM, CALIPER_MAX_MM);
        }
      }
    }

    if (anyWarning && !state.routeBlocked && state.eddyWarnCooldown <= 0) {
      state.eddyWarnCooldown = 3.2;
      audio.eddyWarn();
    }
    state.routeBlocked = anyBlocking;

    // ---- Particles & Popups ----
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.type === 'bubble' ? -80 * dt : 220 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y -= 36 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    updateHud();
  }

  /* =========================================================
     RENDERING
  ========================================================= */
  function themeColors(theme) {
    if (theme === 'cove') return { top: '#0c6882', mid: '#063d58', bot: '#021b2e', ray: 'rgba(130,250,255,0.09)', glow: 'rgba(62,240,196,0.18)' };
    if (theme === 'twilight') return { top: '#0c4e74', mid: '#062c4f', bot: '#021428', ray: 'rgba(120,220,255,0.075)', glow: 'rgba(72,210,255,0.16)' };
    if (theme === 'moon') return { top: '#112e5e', mid: '#081e42', bot: '#030e24', ray: 'rgba(165,180,255,0.075)', glow: 'rgba(167,139,250,0.18)' };
    return { top: '#1a1b52', mid: '#0a1638', bot: '#03081a', ray: 'rgba(180,148,255,0.07)', glow: 'rgba(72,243,255,0.18)' };
  }

  function drawBackground(w, h) {
    const t = state.globalTime;
    const th = themeColors(state.mode === 'MENU' ? 'cove' : state.phase.theme);
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, th.top);
    bg.addColorStop(0.55, th.mid);
    bg.addColorStop(1, th.bot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Volumetric caustic light shafts
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const sway = Math.sin(t * 0.45 + i * 1.3) * 45;
      const x1 = w * (0.1 + i * 0.2) + sway;
      const grad = ctx.createLinearGradient(x1, 0, x1 + 60, h * 0.9);
      grad.addColorStop(0, th.ray);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x1 - 50, 0);
      ctx.lineTo(x1 + 75, 0);
      ctx.lineTo(x1 + 190, h);
      ctx.lineTo(x1 - 120, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Subtle moon/sun caustic halo at top center
    const rg = ctx.createRadialGradient(w * 0.5, -40, 20, w * 0.5, 40, Math.max(w, h) * 0.48);
    rg.addColorStop(0, th.glow);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, w, h);
  }

  function drawSceneBackdrop() {
    const t = state.globalTime;

    // Far reef silhouettes
    ctx.fillStyle = 'rgba(2, 22, 38, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-120, VH + 80);
    ctx.lineTo(-120, 460);
    ctx.quadraticCurveTo(180, 320, 390, 470);
    ctx.quadraticCurveTo(640, 380, 910, 465);
    ctx.quadraticCurveTo(1140, 330, VW + 120, 445);
    ctx.lineTo(VW + 120, VH + 80);
    ctx.closePath();
    ctx.fill();

    // Glowing jellyfish
    for (const j of state.jellies) {
      const jy = j.y + Math.sin(j.phase) * 10;
      const pulse = 1 + Math.sin(j.phase * 1.8) * 0.08;
      ctx.save();
      ctx.translate(j.x, jy);
      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = '#c4a8ff';
      ctx.lineWidth = 1.6;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(k * 4.5, 4);
        ctx.quadraticCurveTo(k * 5 + Math.sin(t * 2 + k) * 5, 18, k * 4, 30);
        ctx.stroke();
      }
      ctx.fillStyle = '#99f6ff';
      ctx.beginPath();
      ctx.ellipse(0, 0, j.r * pulse, j.r * 0.68, 0, Math.PI, 0);
      ctx.fill();
      ctx.restore();
    }

    // Swimming fish school
    for (const f of state.fish) {
      ctx.save();
      ctx.translate(f.x, f.y + Math.sin(f.phase) * 6);
      if (f.speed < 0) ctx.scale(-1, 1);
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = f.hue;
      ctx.beginPath();
      ctx.ellipse(0, 0, f.size, f.size * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-f.size * 0.8, 0);
      ctx.lineTo(-f.size * 1.45, -f.size * 0.42);
      ctx.lineTo(-f.size * 1.45, f.size * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#031829';
      ctx.beginPath();
      ctx.arc(f.size * 0.45, -f.size * 0.1, f.size * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Swaying kelp forest along floor
    for (const k of state.kelp) {
      ctx.save();
      ctx.strokeStyle = k.tint;
      ctx.lineWidth = k.width;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      let cx = k.x;
      let cy = VH + 40;
      ctx.moveTo(cx, cy);
      for (let s = 1; s <= k.segs; s++) {
        const sway = Math.sin(t * 1.4 + k.phase + s * 0.6) * (6 + s * 3.8);
        cx = k.x + sway;
        cy = VH + 40 - (k.h / k.segs) * s;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Tidepool foreground rocks
    ctx.fillStyle = '#042235';
    ctx.beginPath();
    ctx.moveTo(-120, VH + 80);
    ctx.lineTo(-120, 580);
    ctx.quadraticCurveTo(100, 520, 260, 610);
    ctx.quadraticCurveTo(640, 595, 1020, 610);
    ctx.quadraticCurveTo(1180, 515, VW + 120, 575);
    ctx.lineTo(VW + 120, VH + 80);
    ctx.closePath();
    ctx.fill();

    // Rising ocean bubbles
    for (const b of state.bubbles) {
      ctx.save();
      ctx.strokeStyle = `rgba(165, 250, 255, ${b.alpha})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(b.x + Math.sin(b.wobble) * 5, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(220, 255, 255, ${b.alpha * 0.55})`;
      ctx.beginPath();
      ctx.arc(b.x + Math.sin(b.wobble) * 5 - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawDiverExplorer(x, y) {
    const t = state.globalTime;
    const bob = Math.sin(t * 2.1) * 7;
    const jawX = LAYOUT.fixedJawX + state.jawMm * PX_PER_MM;

    const visorColor =
      state.diverMood === 'ok' ? '#42f0ab' :
      state.diverMood === 'bad' ? '#ff6b81' :
      state.diverMood === 'warn' ? '#ffbe55' : '#48f3ff';

    ctx.save();
    ctx.translate(x, y + bob);

    // Soft halo behind diver
    const halo = ctx.createRadialGradient(0, -10, 8, 0, -10, 72);
    halo.addColorStop(0, `${visorColor}33`);
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, -10, 72, 0, Math.PI * 2);
    ctx.fill();

    // Oxygen tank
    ctx.fillStyle = '#d49a3a';
    ctx.strokeStyle = '#072a42';
    ctx.lineWidth = 2;
    roundRect(-34, -2, 18, 48, 7);
    ctx.fill();
    ctx.stroke();

    // Torso suit
    const suitG = ctx.createLinearGradient(-18, 0, 22, 54);
    suitG.addColorStop(0, '#186a87');
    suitG.addColorStop(1, '#09344d');
    ctx.fillStyle = suitG;
    roundRect(-20, -2, 42, 54, 14);
    ctx.fill();
    ctx.stroke();

    // Chest gauge
    ctx.fillStyle = visorColor;
    ctx.beginPath();
    ctx.arc(2, 20, 6, 0, Math.PI * 2);
    ctx.fill();

    // Reach arm pointing slightly toward the movable jaw
    const angle = clamp(Math.atan2((LAYOUT.beamY + 20) - (y + bob + 12), jawX - (x + 18)), -0.7, 0.35);
    ctx.save();
    ctx.translate(16, 12);
    ctx.rotate(angle);
    ctx.fillStyle = '#155c78';
    roundRect(0, -6, 38, 12, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f0b75d';
    ctx.beginPath();
    ctx.arc(40, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Brass diving helmet
    const helmG = ctx.createLinearGradient(-22, -46, 22, -2);
    helmG.addColorStop(0, '#ffe6a8');
    helmG.addColorStop(0.55, '#e8a948');
    helmG.addColorStop(1, '#8c5316');
    ctx.fillStyle = helmG;
    ctx.beginPath();
    ctx.arc(0, -22, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing visor glass
    ctx.fillStyle = '#042336';
    ctx.beginPath();
    ctx.arc(6, -22, 15, 0, Math.PI * 2);
    ctx.fill();
    const vg = ctx.createRadialGradient(9, -26, 2, 6, -22, 15);
    vg.addColorStop(0, '#ffffff');
    vg.addColorStop(0.35, visorColor);
    vg.addColorStop(1, '#083c54');
    ctx.fillStyle = vg;
    ctx.beginPath();
    ctx.arc(6, -22, 12, 0, Math.PI * 2);
    ctx.fill();

    // Helmet exhaust bubbles
    ctx.strokeStyle = 'rgba(180,252,255,0.6)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const bt = (t * 1.4 + i * 0.35) % 1;
      ctx.beginPath();
      ctx.arc(-16 - bt * 8, -42 - bt * 48, 2.5 + bt * 3.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawWorkbenchAndRail() {
    const f = state.friction;
    const railColor =
      f === 'high' ? '#ffae42' :
      f === 'zero' ? '#48f3ff' : '#42f0ab';

    // Workbench metallic table
    const benchG = ctx.createLinearGradient(0, LAYOUT.benchY - 30, 0, LAYOUT.benchY + 26);
    benchG.addColorStop(0, '#0c3b57');
    benchG.addColorStop(1, '#041a2b');
    ctx.fillStyle = benchG;
    roundRect(LAYOUT.benchX, LAYOUT.benchY - 24, LAYOUT.benchW, 38, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(72, 243, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Glowing friction strip on rail
    ctx.save();
    ctx.fillStyle = railColor;
    ctx.globalAlpha = 0.25;
    roundRect(LAYOUT.benchX + 18, LAYOUT.benchY - 22, LAYOUT.benchW - 36, 7, 4);
    ctx.fill();
    ctx.globalAlpha = 0.8;
    // Animated flow dashes showing friction feel!
    const speed = f === 'zero' ? 160 : f === 'high' ? 28 : 65;
    ctx.strokeStyle = railColor;
    ctx.lineWidth = 2;
    ctx.setLineDash(f === 'high' ? [6, 12] : [22, 16]);
    ctx.lineDashOffset = state.globalTime * speed;
    ctx.beginPath();
    ctx.moveTo(LAYOUT.benchX + 24, LAYOUT.benchY - 18.5);
    ctx.lineTo(LAYOUT.benchX + LAYOUT.benchW - 24, LAYOUT.benchY - 18.5);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Friction label badge etched on workbench corner
    ctx.font = '700 11px ui-monospace, Consolas, monospace';
    ctx.fillStyle = railColor;
    ctx.textAlign = 'right';
    ctx.fillText(
      f === 'high' ? '⚡ HIGH-FRICTION RAIL' : f === 'zero' ? '❄ ZERO-FRICTION RAIL' : '≈ CALM COVE RAIL',
      LAYOUT.benchX + LAYOUT.benchW - 18,
      LAYOUT.benchY + 5
    );
  }

  function drawMechanicalPart(part, cx, cy, alpha = 1) {
    const w = part.width * PX_PER_MM;
    const h = 76;
    const r = Math.min(w / 2, h / 2);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = alpha;

    // Contact glow shadow on rail
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, h / 2 + 12, w * 0.45, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer caliper width bounds visual rim (exact width = w!)
    const metal = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    metal.addColorStop(0, '#fff2d0');
    metal.addColorStop(0.28, part.hue);
    metal.addColorStop(0.75, '#1d5b73');
    metal.addColorStop(1, '#0c2b3d');

    ctx.strokeStyle = '#062033';
    ctx.lineWidth = 2.2;

    if (part.type === 'gear') {
      roundRect(-w / 2, -h * 0.38, w, h * 0.76, 8);
      ctx.fillStyle = metal;
      ctx.fill();
      ctx.stroke();
      // Machined teeth along top & bottom
      const teeth = Math.max(4, Math.floor(w / 28));
      for (let i = 0; i < teeth; i++) {
        const tx = -w / 2 + 8 + ((w - 16) / Math.max(1, teeth - 1)) * i;
        ctx.fillStyle = part.hue;
        ctx.fillRect(tx - 5, -h * 0.48, 10, 9);
        ctx.fillRect(tx - 5, h * 0.48 - 9, 10, 9);
      }
      ctx.fillStyle = '#052236';
      ctx.beginPath();
      ctx.arc(0, 0, Math.min(18, r * 0.42), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = part.hue;
      ctx.stroke();
    } else if (part.type === 'shaft') {
      // Stepped precision shaft (full span exact w!)
      ctx.fillStyle = metal;
      roundRect(-w / 2, -h * 0.36, 18, h * 0.72, 4);
      ctx.fill(); ctx.stroke();
      roundRect(w / 2 - 18, -h * 0.36, 18, h * 0.72, 4);
      ctx.fill(); ctx.stroke();
      roundRect(-w / 2 + 16, -h * 0.24, w - 32, h * 0.48, 4);
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 22, -6);
      ctx.lineTo(w / 2 - 22, -6);
      ctx.stroke();
    } else if (part.type === 'gasket') {
      roundRect(-w / 2, -h * 0.4, w, h * 0.8, h * 0.38);
      ctx.fillStyle = metal;
      ctx.fill(); ctx.stroke();
      if (w > 80) {
        ctx.fillStyle = '#042336';
        roundRect(-w / 2 + 26, -h * 0.18, w - 52, h * 0.36, 12);
        ctx.fill();
      }
    } else if (part.type === 'turbine') {
      roundRect(-w / 2, -h * 0.34, w, h * 0.68, 6);
      ctx.fillStyle = metal;
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      const slats = Math.max(3, Math.floor(w / 34));
      for (let i = 1; i < slats; i++) {
        const sx = -w / 2 + (w / slats) * i;
        ctx.beginPath();
        ctx.moveTo(sx - 6, -h * 0.32);
        ctx.lineTo(sx + 6, h * 0.32);
        ctx.stroke();
      }
    } else if (part.type === 'flange') {
      ctx.fillStyle = metal;
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0);
      ctx.lineTo(-w / 2 + 16, -h * 0.42);
      ctx.lineTo(w / 2 - 16, -h * 0.42);
      ctx.lineTo(w / 2, 0);
      ctx.lineTo(w / 2 - 16, h * 0.42);
      ctx.lineTo(-w / 2 + 16, h * 0.42);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#052236';
      ctx.beginPath();
      ctx.arc(-w * 0.25, 0, 5, 0, Math.PI * 2);
      ctx.arc(w * 0.25, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Compass rotor
      roundRect(-w / 2, -h * 0.4, w, h * 0.8, 12);
      ctx.fillStyle = metal;
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#052236';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7effea';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, 10);
      ctx.moveTo(-10, 0);
      ctx.lineTo(10, 0);
      ctx.stroke();
    }

    // Crisp outer measurement contact edges (helps players align cleanly!)
    ctx.strokeStyle = state.locked ? '#42f0ab' : 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h * 0.46);
    ctx.lineTo(-w / 2, h * 0.46);
    ctx.moveTo(w / 2, -h * 0.46);
    ctx.lineTo(w / 2, h * 0.46);
    ctx.stroke();

    ctx.restore();
  }

  function drawVernierCaliper() {
    const fixedX = LAYOUT.fixedJawX;
    const beamY = LAYOUT.beamY;
    const beamH = LAYOUT.beamH;
    const beamStartX = fixedX - 96;
    const beamLen = CALIPER_MAX_MM * PX_PER_MM + 190;
    const jawX = fixedX + state.jawMm * PX_PER_MM;

    // 1. Main Steel Beam
    const beamG = ctx.createLinearGradient(0, beamY, 0, beamY + beamH);
    beamG.addColorStop(0, '#eefaff');
    beamG.addColorStop(0.45, '#b8dce8');
    beamG.addColorStop(1, '#5d8a9c');
    ctx.fillStyle = beamG;
    roundRect(beamStartX, beamY, beamLen, beamH, 6);
    ctx.fill();
    ctx.strokeStyle = '#072a40';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // 2. Main Scale Graduation Marks (0–40 mm)
    ctx.font = '700 10px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    for (let mm = 0; mm <= CALIPER_MAX_MM; mm++) {
      const tx = fixedX + mm * PX_PER_MM;
      const isMajor = mm % 5 === 0;
      const tickH = isMajor ? 16 : 9;
      ctx.strokeStyle = isMajor ? '#041e30' : 'rgba(4, 30, 48, 0.72)';
      ctx.lineWidth = isMajor ? 1.8 : 1.1;
      ctx.beginPath();
      ctx.moveTo(tx, beamY + beamH);
      ctx.lineTo(tx, beamY + beamH - tickH);
      ctx.stroke();
      if (isMajor) {
        ctx.fillStyle = '#041e30';
        ctx.fillText(String(mm), tx, beamY + 14);
      }
    }

    // 3. Fixed Jaw — Node A (Machined Brass)
    const brassG = ctx.createLinearGradient(fixedX - 60, beamY, fixedX, LAYOUT.jawBottomY);
    brassG.addColorStop(0, '#fff0c2');
    brassG.addColorStop(0.5, '#e8a948');
    brassG.addColorStop(1, '#8c5316');
    ctx.fillStyle = brassG;
    ctx.beginPath();
    ctx.moveTo(fixedX - 52, beamY - 26);
    ctx.lineTo(fixedX, beamY - 26);
    ctx.lineTo(fixedX, LAYOUT.jawBottomY);
    ctx.lineTo(fixedX - 24, LAYOUT.jawBottomY - 26);
    ctx.lineTo(fixedX - 52, beamY + beamH + 40);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#072a40';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Node A badge
    ctx.fillStyle = '#042236';
    ctx.beginPath();
    ctx.arc(fixedX - 24, beamY - 8, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe599';
    ctx.font = '800 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('A', fixedX - 24, beamY - 4.5);

    // 4. Movable Vernier Carriage + Jaw — Node B (Glowing Cyan Titanium)
    const jawTint = state.locked
      ? '#42f0ab'
      : state.jawFailPulse > 0.1
        ? '#ff6b81'
        : '#35e8f7';

    ctx.save();
    // Soft glow on jaw when locked or failing
    if (state.jawLockPulse > 0 || state.jawFailPulse > 0) {
      ctx.shadowColor = jawTint;
      ctx.shadowBlur = 24 * Math.max(state.jawLockPulse, state.jawFailPulse);
    }

    const carG = ctx.createLinearGradient(jawX, beamY - 38, jawX + 94, LAYOUT.jawBottomY);
    carG.addColorStop(0, '#c2fcff');
    carG.addColorStop(0.45, jawTint);
    carG.addColorStop(1, '#0c6882');
    ctx.fillStyle = carG;
    ctx.beginPath();
    ctx.moveTo(jawX, beamY - 32);
    ctx.lineTo(jawX + 108, beamY - 32);
    ctx.lineTo(jawX + 108, beamY + beamH + 34);
    ctx.lineTo(jawX + 58, beamY + beamH + 46);
    ctx.lineTo(jawX + 26, LAYOUT.jawBottomY - 26);
    ctx.lineTo(jawX, LAYOUT.jawBottomY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#042236';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    // Node B grip badge (interactive drag target!)
    ctx.fillStyle = '#042236';
    ctx.beginPath();
    ctx.arc(jawX + 16, beamY - 12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = jawTint;
    ctx.font = '800 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('B', jawX + 16, beamY - 8.5);

    // Thumb grip ribs
    ctx.strokeStyle = 'rgba(4, 34, 54, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const gx = jawX + 74 + i * 7;
      ctx.beginPath();
      ctx.moveTo(gx, beamY - 22);
      ctx.lineTo(gx, beamY - 8);
      ctx.stroke();
    }

    // 5. Vernier Scale Window (reads exact tenths dynamically!)
    ctx.fillStyle = '#052338';
    roundRect(jawX + 4, beamY + beamH + 2, 96, 28, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(72, 243, 255, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const fracTenth = Math.round((state.jawMm % 1) * 10) % 10;
    for (let v = 0; v < 10; v++) {
      const vx = jawX + 10 + v * 9.2;
      const isMatch = v === fracTenth;
      ctx.strokeStyle = isMatch ? '#42f0ab' : 'rgba(200, 245, 255, 0.65)';
      ctx.lineWidth = isMatch ? 2.4 : 1.1;
      ctx.beginPath();
      ctx.moveTo(vx, beamY + beamH + 2);
      ctx.lineTo(vx, beamY + beamH + (isMatch ? 17 : 11));
      ctx.stroke();
      if (v % 2 === 0 || isMatch) {
        ctx.fillStyle = isMatch ? '#42f0ab' : 'rgba(200, 245, 255, 0.6)';
        ctx.font = isMatch ? '800 9px ui-monospace, monospace' : '600 8px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(String(v), vx, beamY + beamH + 26);
      }
    }

    // 6. Digital LCD Readout mounted right on the caliper carriage!
    ctx.fillStyle = '#021724';
    roundRect(jawX + 26, beamY - 25, 76, 25, 5);
    ctx.fill();
    ctx.strokeStyle = jawTint;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = state.locked ? '#5dffbf' : '#78f9ff';
    ctx.font = '800 13px ui-monospace, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${fmtMm(state.jawMm)}`, jawX + 64, beamY - 8);

    // 7. Two-Node Gap Measurement Laser (between Node A anvil & Node B anvil)
    const laserY = LAYOUT.jawBottomY - 10;
    const isClose = state.part && state.phase.level === 1 && Math.abs(state.jawMm - state.part.width) <= state.part.tolerance;
    const laserColor = state.locked ? '#42f0ab' : isClose ? '#7dffcf' : '#48f3ff';

    ctx.save();
    ctx.strokeStyle = laserColor;
    ctx.lineWidth = state.locked ? 3 : 2;
    ctx.setLineDash(state.locked ? [] : [6, 5]);
    ctx.beginPath();
    ctx.moveTo(fixedX, laserY);
    ctx.lineTo(jawX, laserY);
    ctx.stroke();
    ctx.setLineDash([]);

    // End nodes
    ctx.fillStyle = laserColor;
    ctx.beginPath();
    ctx.arc(fixedX, laserY, 4.5, 0, Math.PI * 2);
    ctx.arc(jawX, laserY, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Live measurement pill floating on gap line
    const midX = (fixedX + jawX) / 2;
    if (jawX - fixedX > 52) {
      ctx.fillStyle = 'rgba(2, 22, 36, 0.88)';
      roundRect(midX - 42, laserY - 12, 84, 22, 11);
      ctx.fill();
      ctx.strokeStyle = laserColor;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = laserColor;
      ctx.font = '800 12px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${fmtMm(state.jawMm)} mm`, midX, laserY + 3.5);
    }
    ctx.restore();
  }

  function drawSortingBins() {
    const bins = getBinRects(state.phase.cats);

    // Subtle warning corridor when an eddy approaches or blocks sorting route
    const anyWarn = state.eddies.some((e) => e.warning);
    if (state.routeBlocked || anyWarn) {
      ctx.save();
      ctx.strokeStyle = state.routeBlocked ? 'rgba(255, 107, 129, 0.75)' : 'rgba(180, 148, 255, 0.55)';
      ctx.fillStyle = state.routeBlocked ? 'rgba(255, 80, 110, 0.08)' : 'rgba(167, 139, 250, 0.06)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([12, 10]);
      ctx.lineDashOffset = -state.globalTime * 45;
      roundRect(bins[0].x - 12, 434, bins[bins.length - 1].x + bins[bins.length - 1].w - bins[0].x + 24, 30, 12);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = '800 11px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = state.routeBlocked ? '#ff9db0' : '#d6c4ff';
      ctx.fillText(
        state.routeBlocked ? '⚠ ROUTE BLOCKED BY MOON-TIDE EDDY — WAIT!' : '◎ EDDY APPROACHING SORTING ROUTE',
        VW / 2,
        453
      );
      ctx.restore();
    }

    for (const b of bins) {
      const sel = b.id === state.selectedBin;
      const hov = b.id === state.hoverBin;
      const bounce = state.binBounces[b.id] || 0;
      const by = b.y + Math.sin(bounce * Math.PI) * 9;

      ctx.save();
      if ((state.locked && !state.flyingPart) && (sel || hov)) {
        ctx.shadowColor = b.cat.color;
        ctx.shadowBlur = 18;
      }

      // Crate body
      const cg = ctx.createLinearGradient(0, by, 0, by + b.h);
      cg.addColorStop(0, b.cat.dark);
      cg.addColorStop(1, '#041624');
      ctx.fillStyle = cg;
      roundRect(b.x, by, b.w, b.h, 14);
      ctx.fill();

      ctx.strokeStyle = sel ? '#ffffff' : hov ? b.cat.color : `${b.cat.color}88`;
      ctx.lineWidth = sel ? 3 : 2;
      ctx.stroke();

      // Open glowing lid rim
      ctx.fillStyle = b.cat.color;
      ctx.globalAlpha = state.locked ? 0.9 : 0.45;
      roundRect(b.x + 12, by - 4, b.w - 24, 8, 4);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Key badge
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      roundRect(b.x + 12, by + 12, 26, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 12px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(b.cat.key, b.x + 25, by + 27);

      // Category title & exact mm range
      ctx.fillStyle = '#f2fdff';
      ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.cat.label, b.x + b.w / 2, by + 56);

      ctx.fillStyle = b.cat.color;
      ctx.font = '700 13px ui-monospace, Consolas, monospace';
      ctx.fillText(b.cat.rangeText, b.x + b.w / 2, by + 80);

      ctx.restore();
    }
  }

  function drawEddies() {
    for (const ed of state.eddies) {
      ctx.save();
      ctx.translate(ed.x, ed.y);

      // Glowing vortex base aura
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, ed.r * 1.25);
      aura.addColorStop(0, ed.blocking ? 'rgba(180, 120, 255, 0.55)' : 'rgba(72, 243, 255, 0.35)');
      aura.addColorStop(0.55, ed.blocking ? 'rgba(110, 60, 210, 0.28)' : 'rgba(24, 150, 200, 0.18)');
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, ed.r * 1.25, 0, Math.PI * 2);
      ctx.fill();

      // Rotating logarithmic spiral arms
      ctx.rotate(ed.angle);
      for (let arm = 0; arm < 4; arm++) {
        ctx.save();
        ctx.rotate((arm * Math.PI) / 2);
        ctx.strokeStyle = arm % 2 === 0
          ? (ed.blocking ? '#d3b6ff' : '#7ff9ff')
          : (ed.blocking ? '#ff7ea2' : '#42f0ab');
        ctx.lineWidth = ed.blocking ? 3.2 : 2.3;
        ctx.globalAlpha = 0.78;
        ctx.beginPath();
        for (let s = 0; s < 28; s++) {
          const t = s / 27;
          const a = t * Math.PI * 2.2 * ed.dir;
          const rad = 6 + t * (ed.r - 8);
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Dark spinning eye
      ctx.fillStyle = '#07142e';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawParticlesAndPopups() {
    for (const pt of state.particles) {
      const a = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      if (pt.type === 'bubble') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    for (const pop of state.popups) {
      const a = clamp(pop.life / pop.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 ${pop.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(2, 16, 30, 0.85)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function roundRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function render() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = state.screenW;
    const h = state.screenH;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    drawBackground(w, h);

    // Apply virtual camera + subtle screen shake
    const sx = state.shake > 0 ? rand(-state.shake, state.shake) : 0;
    const sy = state.shake > 0 ? rand(-state.shake, state.shake) : 0;
    ctx.translate(state.viewportOffsetX + sx, state.viewportOffsetY + sy);
    ctx.scale(state.viewportScale, state.viewportScale);

    drawSceneBackdrop();

    if (state.mode === 'PLAYING' || state.mode === 'PAUSED' || state.mode === 'CLEAR' || state.mode === 'GAME_OVER' || state.mode === 'VICTORY') {
      drawWorkbenchAndRail();
      drawDiverExplorer(198, 290);
      drawSortingBins();

      // Current active mechanical part
      if (state.part) {
        const bounceY = Math.sin(state.part.bounce * Math.PI) * -6;
        drawMechanicalPart(state.part, state.part.x, 326 + bounceY, 1);
      }

      // Flying part entering sorting bin
      if (state.flyingPart) {
        const fp = state.flyingPart;
        const u = clamp(fp.t / fp.dur, 0, 1);
        const fx = lerp(fp.sx, fp.tx, u);
        const fy = lerp(fp.sy, fp.ty, u) - Math.sin(u * Math.PI) * 90;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.scale(1 - u * 0.48, 1 - u * 0.48);
        drawMechanicalPart(fp.part, 0, 0, 1 - u * 0.25);
        ctx.restore();
      }

      drawVernierCaliper();
      drawEddies();
      drawParticlesAndPopups();

      // Red/violet vignette splash when deflected by an eddy
      if (state.eddyFlash > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(180, 120, 255, ${state.eddyFlash * 0.22})`;
        ctx.fillRect(-300, -300, VW + 600, VH + 600);
        ctx.restore();
      }

      // Bioluminescent plankton motes & Act III thermal vent glow
      ctx.save();
      const moteColor = state.phase.theme === 'abyss' ? '#c8a6ff' : state.phase.theme === 'moon' ? '#92d8ff' : '#96fff0';
      ctx.fillStyle = moteColor;
      for (let i = 0; i < 18; i++) {
        const mx = ((i * 97 + state.globalTime * (12 + (i % 4) * 5)) % (VW + 80)) - 40;
        const my = 110 + ((i * 61) % 440) + Math.sin(state.globalTime * 1.3 + i) * 14;
        ctx.globalAlpha = 0.14 + 0.14 * Math.sin(state.globalTime * 2.4 + i * 1.7);
        ctx.beginPath();
        ctx.arc(mx, my, 1.8 + (i % 3) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      if (state.phase.level === 3) {
        const vg = ctx.createRadialGradient(VW * 0.5, 620, 10, VW * 0.5, 620, 320);
        vg.addColorStop(0, 'rgba(167, 139, 250, 0.22)');
        vg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = vg;
        ctx.fillRect(VW * 0.5 - 320, 300, 640, 360);
      }
      ctx.restore();

      // Depth readout badge on canvas corner
      ctx.save();
      const depthLabel = state.phase.actLabel.includes('DEPTH')
        ? state.phase.actLabel.split('·')[1].trim()
        : `L${state.phase.level}`;
      ctx.font = '700 11px ui-monospace, Consolas, monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(158, 224, 244, 0.62)';
      ctx.fillText(`DEPTH ${depthLabel.replace('DEPTH ', '')}`, LAYOUT.benchX + 12, LAYOUT.benchY + 5);
      ctx.restore();
    } else {
      // Animated explorer diver & floating demo caliper backdrop on menus
      drawDiverExplorer(180, 340);
      ctx.save();
      ctx.globalAlpha = 0.28;
      drawVernierCaliper();
      ctx.restore();
    }

    ctx.restore();
  }

  /* =========================================================
     MAIN LOOP (requestAnimationFrame)
  ========================================================= */
  function frame(now) {
    if (!state.lastFrame) state.lastFrame = now;
    const dt = Math.min(0.05, (now - state.lastFrame) / 1000);
    state.lastFrame = now;
    state.globalTime += dt;

    updateAmbient(dt);
    if (state.mode === 'PLAYING') {
      updateGameplay(dt);
    } else if (state.mode === 'MENU' || state.mode === 'LEVEL_SELECT' || state.mode === 'INSTRUCTIONS' || state.mode === 'STORY') {
      // Gentle living vernier jaw sweep preview behind the menu
      state.jawMm = 18 + Math.sin(state.globalTime * 0.55) * 9;
    }

    render();
    requestAnimationFrame(frame);
  }

  /* =========================================================
     BOOT
  ========================================================= */
  resizeCanvas();
  syncSoundButtons();
  updateMenuStats();
  setMode('MENU');
  requestAnimationFrame(frame);
})();
