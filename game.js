// Bejeweled Elemental — Upgraded Game Engine
// Features: 5 Elements, Active Elemental Powers, Special+Special Combos,
// Elastic Bounce, Blazing Speed, Desafío (Ice Tiles), Level Themes & Ambient Music
(() => {
  const GRID_SIZE = 8;
  const NUM_ELEMENTS = 5; // 0: Fuego, 1: Agua, 2: Tierra, 3: Viento, 4: Hojas
  const POWER_COST = 12;

  const CALLOUTS = [
    '',
    '¡Bien!',
    '¡Genial!',
    '¡Asombroso!',
    '¡Elemental!',
    '¡Extraordinario!',
    '¡INCREÍBLE!'
  ];

  const MODE_LABELS = {
    classic: 'Clásico',
    lightning: 'Relámpago',
    challenge: 'Desafío',
    zen: 'Zen'
  };

  class BejeweledElemental {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.audio = new window.ElementalAudio();
      this.renderer = new window.ElementalRenderer(this.canvas, GRID_SIZE);

      // DOM refs
      this.menuOverlay = document.getElementById('menu-overlay');
      this.gameoverOverlay = document.getElementById('gameover-overlay');
      this.announcerEl = document.getElementById('announcer');
      this.boardFrame = document.getElementById('board-frame');
      this.targetBanner = document.getElementById('target-banner');
      this.hudScore = document.getElementById('hud-score');
      this.hudBest = document.getElementById('hud-best');
      this.hudMult = document.getElementById('hud-mult');
      this.hudBlazing = document.getElementById('hud-blazing');
      this.hudLevel = document.getElementById('hud-level');
      this.hudProgressText = document.getElementById('hud-progress-text');
      this.hudProgressBar = document.getElementById('hud-progress-bar');
      this.hudModeBadge = document.getElementById('hud-mode-badge');
      this.timerCard = document.getElementById('timer-card');
      this.hudTimer = document.getElementById('hud-timer');
      this.hudTimerBar = document.getElementById('hud-timer-bar');
      this.soundIcon = document.getElementById('sound-icon');
      this.musicIcon = document.getElementById('music-icon');
      this.btnSound = document.getElementById('btn-sound');
      this.btnMusic = document.getElementById('btn-music');
      this.powerHint = document.getElementById('power-hint');

      this.cntEls = [
        document.getElementById('cnt-fire'),
        document.getElementById('cnt-water'),
        document.getElementById('cnt-earth'),
        document.getElementById('cnt-wind'),
        document.getElementById('cnt-leaf')
      ];
      this.pwrBtns = [0, 1, 2, 3, 4].map((i) => document.getElementById(`pwr-${i}`));
      this.barEls = [0, 1, 2, 3, 4].map((i) => document.getElementById(`bar-${i}`));

      this.state = {
        mode: 'classic',
        phase: 'MENU', // MENU, IDLE, SWAPPING, REVERTING, RESOLVING, FALLING, GAMEOVER
        grid: [],
        iceGrid: [],
        iceTotal: 0,
        selected: null,
        hover: null,
        hintPair: null,
        targetingPower: null, // null | 0 (Fuego) | 1 (Agua)
        leafBoost: false,
        idleTimer: 0,
        score: 0,
        level: 1,
        levelScore: 0,
        levelTarget: 1500,
        cascade: 0,
        bestCascade: 1,
        multiplier: 1,
        timeLeft: 60,
        maxTime: 60,
        elementCounts: [0, 0, 0, 0, 0],
        powerCharge: [0, 0, 0, 0, 0],
        // Blazing Speed
        speedStreak: 0,
        lastMatchTime: 0,
        blazingTimer: 0,
        swapAnim: null,
        resolveTimer: 0,
        pendingClear: null,
        particles: [],
        rings: [],
        beams: [],
        floaters: [],
        shake: 0
      };

      this.dragStart = null;
      this.announcerTimeout = null;
      this.lastTime = performance.now();

      this.loadBestScores();
      this.bindEvents();
      this.initEmptyGrid();
      requestAnimationFrame((t) => this.loop(t));
    }

    initEmptyGrid() {
      this.state.grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
      this.state.iceGrid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
    }

    getBestKey(mode) {
      return `bejeweled_elemental_best_${mode}`;
    }

    getBest(mode) {
      return parseInt(localStorage.getItem(this.getBestKey(mode)) || '0', 10);
    }

    saveBest(mode, score) {
      const prev = this.getBest(mode);
      if (score > prev) {
        localStorage.setItem(this.getBestKey(mode), String(score));
        return score;
      }
      return prev;
    }

    loadBestScores() {
      for (const m of ['classic', 'lightning', 'challenge', 'zen']) {
        const el = document.getElementById(`best-${m}`);
        if (el) el.textContent = `Récord: ${this.getBest(m).toLocaleString('es-ES')}`;
      }
    }

    bindEvents() {
      window.addEventListener('resize', () => this.renderer.resize());

      document.querySelectorAll('.mode-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.audio.ensureContext();
          this.startGame(btn.dataset.mode);
        });
      });

      this.pwrBtns.forEach((btn, elType) => {
        btn.addEventListener('click', () => {
          this.audio.ensureContext();
          this.onPowerButtonClick(elType);
        });
      });

      document.getElementById('btn-hint').addEventListener('click', () => this.showHint());
      this.btnSound.addEventListener('click', () => {
        const muted = this.audio.toggleMute();
        this.soundIcon.textContent = muted ? '🔇' : '🔊';
        this.btnSound.classList.toggle('muted-off', muted);
      });
      this.btnMusic.addEventListener('click', () => {
        const on = this.audio.toggleMusic();
        this.musicIcon.textContent = on ? '🎵' : '🔇';
        this.btnMusic.classList.toggle('muted-off', !on);
      });
      document.getElementById('btn-menu').addEventListener('click', () => this.openMenu());
      document.getElementById('btn-retry').addEventListener('click', () => this.startGame(this.state.mode));
      document.getElementById('btn-to-menu').addEventListener('click', () => this.openMenu());

      window.addEventListener('keydown', (e) => {
        if (this.state.phase === 'MENU' || this.state.phase === 'GAMEOVER') return;
        if (e.key === 'h' || e.key === 'H') this.showHint();
        if (e.key === 'Escape' && this.state.targetingPower !== null) {
          this.cancelTargeting();
        }
        if (e.key === 'm' || e.key === 'M') {
          const muted = this.audio.toggleMute();
          this.soundIcon.textContent = muted ? '🔇' : '🔊';
          this.btnSound.classList.toggle('muted-off', muted);
        }
        if (e.key === 'n' || e.key === 'N') {
          const on = this.audio.toggleMusic();
          this.musicIcon.textContent = on ? '🎵' : '🔇';
          this.btnMusic.classList.toggle('muted-off', !on);
        }
      });

      this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
      this.canvas.addEventListener('pointermove', (e) => this.onPointerMove(e));
      window.addEventListener('pointerup', () => {
        this.dragStart = null;
      });
      this.canvas.addEventListener('pointerleave', () => {
        this.state.hover = null;
      });
    }

    getCellFromEvent(e) {
      const rect = this.canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const c = Math.floor(x / this.renderer.cellSize);
      const r = Math.floor(y / this.renderer.cellSize);
      if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return null;
      return { r, c, px: x, py: y };
    }

    onPointerDown(e) {
      this.audio.ensureContext();
      if (this.state.phase !== 'IDLE') return;
      const cell = this.getCellFromEvent(e);
      if (!cell) return;

      this.state.idleTimer = 0;
      this.state.hintPair = null;

      // If aiming Fuego or Agua power, cast it on the clicked cell!
      if (this.state.targetingPower !== null) {
        const elType = this.state.targetingPower;
        this.cancelTargeting();
        this.executeTargetedPower(elType, cell.r, cell.c);
        return;
      }

      this.dragStart = cell;

      if (!this.state.selected) {
        this.state.selected = { r: cell.r, c: cell.c };
        this.audio.playSelect();
        return;
      }

      const sel = this.state.selected;
      if (sel.r === cell.r && sel.c === cell.c) {
        this.state.selected = null;
        return;
      }

      const dist = Math.abs(sel.r - cell.r) + Math.abs(sel.c - cell.c);
      if (dist === 1) {
        this.attemptSwap(sel.r, sel.c, cell.r, cell.c);
        this.state.selected = null;
        this.dragStart = null;
      } else {
        this.state.selected = { r: cell.r, c: cell.c };
        this.audio.playSelect();
      }
    }

    onPointerMove(e) {
      const cell = this.getCellFromEvent(e);
      this.state.hover = cell ? { r: cell.r, c: cell.c } : null;

      if (!this.dragStart || this.state.phase !== 'IDLE' || this.state.targetingPower !== null) return;
      const rect = this.canvas.getBoundingClientRect();
      const dx = e.clientX - rect.left - this.dragStart.px;
      const dy = e.clientY - rect.top - this.dragStart.py;
      const thresh = this.renderer.cellSize * 0.28;

      if (Math.hypot(dx, dy) >= thresh) {
        let tr = this.dragStart.r;
        let tc = this.dragStart.c;
        if (Math.abs(dx) > Math.abs(dy)) {
          tc += dx > 0 ? 1 : -1;
        } else {
          tr += dy > 0 ? 1 : -1;
        }
        if (tr >= 0 && tr < GRID_SIZE && tc >= 0 && tc < GRID_SIZE) {
          this.attemptSwap(this.dragStart.r, this.dragStart.c, tr, tc);
          this.state.selected = null;
        }
        this.dragStart = null;
      }
    }

    openMenu() {
      this.cancelTargeting();
      this.loadBestScores();
      this.state.phase = 'MENU';
      this.boardFrame.classList.remove('blazing');
      this.gameoverOverlay.classList.remove('visible');
      this.menuOverlay.classList.add('visible');
    }

    applyLevelTheme(level) {
      document.body.dataset.theme = String((level - 1) % 5);
    }

    startGame(mode) {
      this.state.mode = mode;
      this.state.score = 0;
      this.state.level = 1;
      this.state.levelScore = 0;
      this.state.levelTarget = 1500;
      this.state.cascade = 0;
      this.state.bestCascade = 1;
      this.state.multiplier = 1;
      this.state.timeLeft = 60;
      this.state.maxTime = 60;
      this.state.elementCounts = [0, 0, 0, 0, 0];
      this.state.powerCharge = [0, 0, 0, 0, 0];
      this.state.speedStreak = 0;
      this.state.lastMatchTime = 0;
      this.state.blazingTimer = 0;
      this.state.leafBoost = false;
      this.state.targetingPower = null;
      this.state.selected = null;
      this.state.hintPair = null;
      this.state.idleTimer = 0;
      this.state.particles = [];
      this.state.rings = [];
      this.state.beams = [];
      this.state.floaters = [];
      this.state.shake = 0;

      this.applyLevelTheme(1);
      this.boardFrame.classList.remove('blazing');
      this.targetBanner.classList.add('hidden');
      this.hudModeBadge.textContent = MODE_LABELS[mode] || mode;
      this.timerCard.classList.toggle('hidden', mode !== 'lightning');
      this.menuOverlay.classList.remove('visible');
      this.gameoverOverlay.classList.remove('visible');

      this.generateInitialBoard();
      if (mode === 'challenge') {
        this.generateIcePattern(1);
      }
      this.state.phase = 'IDLE';
      this.updateHUD();
      this.showAnnouncer(mode === 'challenge' ? '¡Rompe el Hielo!' : '¡A Jugar!', '#ffd166');
    }

    generateIcePattern(level) {
      this.state.iceGrid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
      let count = 0;
      const pattern = (level - 1) % 4;
      const hp = level >= 3 ? 2 : 1;

      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          let iced = false;
          if (pattern === 0) {
            // Center diamond / square
            iced = r >= 2 && r <= 5 && c >= 2 && c <= 5 && ((r + c) % 2 === 0 || (r >= 3 && r <= 4 && c >= 3 && c <= 4));
          } else if (pattern === 1) {
            // Two frosted bands
            iced = (r === 2 || r === 5) && c >= 1 && c <= 6;
          } else if (pattern === 2) {
            // X cross
            iced = (r === c || r + c === 7) && r >= 1 && r <= 6;
          } else {
            // Outer ring
            iced = (r === 1 || r === 6) && c >= 1 && c <= 6 || (c === 1 || c === 6) && r >= 2 && r <= 5;
          }
          if (iced) {
            this.state.iceGrid[r][c] = hp;
            count++;
          }
        }
      }
      this.state.iceTotal = count;
    }

    countRemainingIce() {
      let rem = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (this.state.iceGrid[r][c] > 0) rem++;
        }
      }
      return rem;
    }

    // --- ACTIVE ELEMENTAL POWERS ---
    cancelTargeting() {
      this.state.targetingPower = null;
      this.targetBanner.classList.add('hidden');
      this.pwrBtns.forEach((b) => b.classList.remove('targeting'));
    }

    onPowerButtonClick(elType) {
      if (this.state.phase !== 'IDLE') return;
      if (this.state.targetingPower === elType) {
        this.cancelTargeting();
        return;
      }
      if (this.state.powerCharge[elType] < POWER_COST) return;

      this.state.selected = null;
      this.state.hintPair = null;

      if (elType === 0) {
        // Fuego: aim 3x3 fireball
        this.cancelTargeting();
        this.state.targetingPower = 0;
        this.pwrBtns[0].classList.add('targeting');
        this.targetBanner.textContent = '🔥 Elige una casilla para Bola de Fuego (clic en Fuego para cancelar)';
        this.targetBanner.classList.remove('hidden');
        this.audio.playSelect();
      } else if (elType === 1) {
        // Agua: aim full row wave
        this.cancelTargeting();
        this.state.targetingPower = 1;
        this.pwrBtns[1].classList.add('targeting');
        this.targetBanner.textContent = '💧 Elige una fila para Ola de Agua (clic en Agua para cancelar)';
        this.targetBanner.classList.remove('hidden');
        this.audio.playSelect();
      } else {
        this.cancelTargeting();
        this.executeInstantPower(elType);
      }
    }

    executeTargetedPower(elType, r, c) {
      this.state.powerCharge[elType] = 0;
      const cs = this.renderer.cellSize;
      const clearSet = new Set();
      this.state.cascade = 1;
      this.audio.playPowerCast(elType);

      if (elType === 0) {
        // Bola de Fuego: 3x3 blast
        this.showAnnouncer('¡BOLA DE FUEGO!', '#ff7849');
        this.state.shake = 12;
        this.state.rings.push({
          x: (c + 0.5) * cs,
          y: (r + 0.5) * cs,
          radius: cs * 0.25,
          maxRadius: cs * 2.5,
          color: '#ff6b35',
          lineWidth: 8,
          alpha: 1
        });
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
              clearSet.add(`${nr},${nc}`);
            }
          }
        }
      } else if (elType === 1) {
        // Ola de Agua: entire row (+5s in Lightning)
        this.showAnnouncer('¡OLA DE AGUA!', '#38bdf8');
        this.state.shake = 10;
        this.state.beams.push({
          x1: 0,
          y1: (r + 0.5) * cs,
          x2: this.renderer.boardPx,
          y2: (r + 0.5) * cs,
          color: '#38bdf8',
          width: 24,
          alpha: 1
        });
        for (let k = 0; k < GRID_SIZE; k++) {
          clearSet.add(`${r},${k}`);
        }
        if (this.state.mode === 'lightning') {
          this.state.timeLeft = Math.min(this.state.maxTime, this.state.timeLeft + 5);
          this.audio.playTimeBonus();
          this.state.floaters.push({
            x: this.renderer.boardPx * 0.5,
            y: (r + 0.5) * cs - 24,
            text: '+5s',
            color: '#7dd3fc',
            size: 24,
            alpha: 1,
            vy: -50
          });
        }
      }

      this.expandSpecialChains(clearSet);
      this.beginClear(clearSet, []);
    }

    executeInstantPower(elType) {
      this.state.powerCharge[elType] = 0;
      const cs = this.renderer.cellSize;
      this.audio.playPowerCast(elType);

      if (elType === 2) {
        // Pulso de Tierra: convert 6 non-special gems into the most abundant element
        this.showAnnouncer('¡PULSO DE TIERRA!', '#deb17e');
        this.state.shake = 8;
        const counts = Array(NUM_ELEMENTS).fill(0);
        const candidates = [];
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const g = this.state.grid[r][c];
            if (g && !g.special) counts[g.type]++;
          }
        }
        let targetEl = 0;
        for (let i = 1; i < NUM_ELEMENTS; i++) {
          if (counts[i] > counts[targetEl]) targetEl = i;
        }
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const g = this.state.grid[r][c];
            if (g && !g.special && g.type !== targetEl) candidates.push({ r, c, g });
          }
        }
        for (let i = candidates.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
        }
        candidates.slice(0, 6).forEach(({ r, c, g }) => {
          g.type = targetEl;
          g.scale = 1.35;
          this.spawnBurst((c + 0.5) * cs, (r + 0.5) * cs, g);
        });
        this.updateHUD();
        const clusters = this.findMatchClusters();
        if (clusters.length > 0) {
          this.state.cascade = 0;
          this.resolveClusters(clusters);
        }
      } else if (elType === 3) {
        // Torbellino de Viento: shuffle & guarantee a 4-in-a-row swap setup
        this.showAnnouncer('¡TORBELLINO!', '#dff0ff');
        this.shuffleBoard();
        // Craft a guaranteed 4-in-a-row swap near center: row 4 cols [2,3,_,5] + row 3 col 4
        const t = Math.floor(Math.random() * NUM_ELEMENTS);
        const other = (t + 1) % NUM_ELEMENTS;
        if (this.state.grid[4][2]) this.state.grid[4][2].type = t;
        if (this.state.grid[4][3]) this.state.grid[4][3].type = t;
        if (this.state.grid[4][4]) this.state.grid[4][4].type = other;
        if (this.state.grid[4][5]) this.state.grid[4][5].type = t;
        if (this.state.grid[3][4]) this.state.grid[3][4].type = t;
        this.state.hintPair = [{ r: 3, c: 4 }, { r: 4, c: 4 }];
        this.updateHUD();
      } else if (elType === 4) {
        // Brote Vital (Hojas): upgrade 2 random normal gems into Flame gems + 2x next match
        this.showAnnouncer('¡BROTE VITAL x2!', '#4ade80');
        this.state.leafBoost = true;
        const normals = [];
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const g = this.state.grid[r][c];
            if (g && !g.special) normals.push({ r, c, g });
          }
        }
        for (let i = normals.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [normals[i], normals[j]] = [normals[j], normals[i]];
        }
        normals.slice(0, 2).forEach(({ r, c, g }) => {
          g.special = 'flame';
          g.scale = 1.4;
          this.spawnBurst((c + 0.5) * cs, (r + 0.5) * cs, g);
        });
        this.updateHUD();
      }
    }

    createGem(type, r, c, special = null, timeBonus = 0) {
      return {
        type,
        special,
        timeBonus,
        x: c,
        y: r,
        vy: 0,
        bounceY: 0,
        bounceV: 0,
        scale: 1,
        alpha: 1,
        seed: Math.random() * 100
      };
    }

    generateInitialBoard() {
      let attempts = 0;
      do {
        attempts++;
        this.state.grid = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const forbidden = new Set();
            if (c >= 2 && this.state.grid[r][c - 1].type === this.state.grid[r][c - 2].type) {
              forbidden.add(this.state.grid[r][c - 1].type);
            }
            if (r >= 2 && this.state.grid[r - 1][c].type === this.state.grid[r - 2][c].type) {
              forbidden.add(this.state.grid[r - 1][c].type);
            }
            const choices = [];
            for (let t = 0; t < NUM_ELEMENTS; t++) {
              if (!forbidden.has(t)) choices.push(t);
            }
            const type = choices[Math.floor(Math.random() * choices.length)];
            this.state.grid[r][c] = this.createGem(type, r, c);
          }
        }
      } while (!this.findValidMove() && attempts < 20);
    }

    pickSmartElement(r, c) {
      const avoid = new Set();
      if (r + 2 < GRID_SIZE && this.state.grid[r + 1][c] && this.state.grid[r + 2][c]) {
        if (this.state.grid[r + 1][c].type === this.state.grid[r + 2][c].type) {
          avoid.add(this.state.grid[r + 1][c].type);
        }
      }
      if (c >= 2 && this.state.grid[r][c - 1] && this.state.grid[r][c - 2]) {
        if (this.state.grid[r][c - 1].type === this.state.grid[r][c - 2].type) {
          avoid.add(this.state.grid[r][c - 1].type);
        }
      }
      let candidate = Math.floor(Math.random() * NUM_ELEMENTS);
      if (avoid.has(candidate) && Math.random() < 0.45) {
        const others = [];
        for (let t = 0; t < NUM_ELEMENTS; t++) {
          if (!avoid.has(t)) others.push(t);
        }
        if (others.length > 0) {
          candidate = others[Math.floor(Math.random() * others.length)];
        }
      }
      return candidate;
    }

    attemptSwap(r1, c1, r2, c2) {
      const g1 = this.state.grid[r1][c1];
      const g2 = this.state.grid[r2][c2];
      if (!g1 || !g2) return;

      this.audio.playSwap();
      this.state.phase = 'SWAPPING';
      this.state.cascade = 0;
      this.state.swapAnim = {
        r1, c1, r2, c2,
        g1, g2,
        t: 0,
        duration: 0.16,
        reverting: false
      };
    }

    registerMoveSpeed() {
      const now = performance.now();
      if (this.state.lastMatchTime > 0 && now - this.state.lastMatchTime <= 4500) {
        this.state.speedStreak++;
      } else {
        this.state.speedStreak = 1;
      }
      this.state.lastMatchTime = now;

      if (this.state.speedStreak >= 5 && this.state.blazingTimer <= 0) {
        this.state.blazingTimer = 10;
        this.state.speedStreak = 0;
        this.boardFrame.classList.add('blazing');
        this.audio.playBlazingStart();
        this.showAnnouncer('🔥 ¡VELOCIDAD ARDIENTE!', '#ff9f1c');
      }
    }

    completeSwap() {
      const { r1, c1, r2, c2, g1, g2, reverting } = this.state.swapAnim;
      if (reverting) {
        g1.x = c1; g1.y = r1;
        g2.x = c2; g2.y = r2;
        this.state.swapAnim = null;
        this.state.phase = 'IDLE';
        return;
      }

      // Commit swap
      this.state.grid[r1][c1] = g2;
      this.state.grid[r2][c2] = g1;
      g2.x = c1; g2.y = r1;
      g1.x = c2; g1.y = r2;

      // Special + Special Combinations!
      if (g1.special && g2.special) {
        this.state.swapAnim = null;
        this.registerMoveSpeed();
        this.triggerSpecialCombo(r1, c1, r2, c2);
        return;
      }

      // Single Hypercube + normal gem
      if (g1.special === 'hypercube' || g2.special === 'hypercube') {
        this.state.swapAnim = null;
        this.registerMoveSpeed();
        this.triggerHypercubeSwap(r1, c1, r2, c2);
        return;
      }

      const clusters = this.findMatchClusters();
      if (clusters.length === 0) {
        this.state.grid[r1][c1] = g1;
        this.state.grid[r2][c2] = g2;
        this.audio.playInvalid();
        this.state.swapAnim = {
          r1, c1, r2, c2,
          g1, g2,
          t: 0,
          duration: 0.16,
          reverting: true
        };
        this.state.phase = 'REVERTING';
        return;
      }

      this.state.swapAnim = null;
      this.registerMoveSpeed();
      this.resolveClusters(clusters, [{ r: r1, c: c1 }, { r: r2, c: c2 }]);
    }

    // Special + Special Combinations (Flame+Flame, Flame+Star, Star+Star, Hyper+Flame/Star/Hyper)
    triggerSpecialCombo(r1, c1, r2, c2) {
      const gA = this.state.grid[r1][c1];
      const gB = this.state.grid[r2][c2];
      const sA = gA.special;
      const sB = gB.special;
      const cs = this.renderer.cellSize;
      const clearSet = new Set();

      this.state.cascade = 2;

      if (sA === 'hypercube' && sB === 'hypercube') {
        this.triggerHypercubeSwap(r1, c1, r2, c2);
        return;
      }

      if (sA === 'hypercube' || sB === 'hypercube') {
        const hyperPos = sA === 'hypercube' ? { r: r1, c: c1 } : { r: r2, c: c2 };
        const other = sA === 'hypercube' ? gB : gA;
        const targetType = other.type;
        const upgradeType = other.special; // 'flame' or 'star'
        const elColor = window.ELEMENTS[targetType].light;

        this.audio.playHypercube();
        this.audio.playElementSound(targetType, 5);
        this.state.shake = 15;
        this.showAnnouncer(
          upgradeType === 'flame' ? '¡CATACLISMO EXPLOSIVO!' : '¡TORMENTA PRISMÁTICA!',
          '#ffd166'
        );
        clearSet.add(`${hyperPos.r},${hyperPos.c}`);

        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const gem = this.state.grid[r][c];
            if (gem && gem.type === targetType && gem.special !== 'hypercube') {
              gem.special = upgradeType;
              clearSet.add(`${r},${c}`);
              this.state.beams.push({
                x1: (hyperPos.c + 0.5) * cs,
                y1: (hyperPos.r + 0.5) * cs,
                x2: (c + 0.5) * cs,
                y2: (r + 0.5) * cs,
                color: elColor,
                width: 9,
                alpha: 1
              });
            }
          }
        }
        this.expandSpecialChains(clearSet);
        this.beginClear(clearSet, []);
        return;
      }

      // Flame + Flame -> 5x5 mega explosion
      if (sA === 'flame' && sB === 'flame') {
        this.audio.playFlameExplosion();
        this.state.shake = 15;
        this.showAnnouncer('¡MEGA EXPLOSIÓN 5×5!', '#ff7849');
        this.state.rings.push({
          x: (c2 + 0.5) * cs,
          y: (r2 + 0.5) * cs,
          radius: cs * 0.4,
          maxRadius: cs * 3.4,
          color: '#ff9f1c',
          lineWidth: 10,
          alpha: 1
        });
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const nr = r2 + dr;
            const nc = c2 + dc;
            if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
              clearSet.add(`${nr},${nc}`);
            }
          }
        }
      } else if ((sA === 'flame' && sB === 'star') || (sA === 'star' && sB === 'flame')) {
        // Flame + Star -> Giant 3-row x 3-column cross!
        this.audio.playStarBlast();
        this.audio.playFlameExplosion();
        this.state.shake = 16;
        this.showAnnouncer('¡CRUZ TITÁNICA 3×3!', '#7dd3fc');
        for (let d = -1; d <= 1; d++) {
          const rr = r2 + d;
          const cc = c2 + d;
          if (rr >= 0 && rr < GRID_SIZE) {
            this.state.beams.push({
              x1: 0, y1: (rr + 0.5) * cs, x2: this.renderer.boardPx, y2: (rr + 0.5) * cs,
              color: '#ffd166', width: 16, alpha: 1
            });
            for (let k = 0; k < GRID_SIZE; k++) clearSet.add(`${rr},${k}`);
          }
          if (cc >= 0 && cc < GRID_SIZE) {
            this.state.beams.push({
              x1: (cc + 0.5) * cs, y1: 0, x2: (cc + 0.5) * cs, y2: this.renderer.boardPx,
              color: '#ffd166', width: 16, alpha: 1
            });
            for (let k = 0; k < GRID_SIZE; k++) clearSet.add(`${k},${cc}`);
          }
        }
      } else {
        // Star + Star -> Dual cross (rows r1, r2 + cols c1, c2)
        this.audio.playStarBlast();
        this.state.shake = 14;
        this.showAnnouncer('¡DOBLE TORMENTA!', '#38bdf8');
        const rows = new Set([r1, r2]);
        const cols = new Set([c1, c2]);
        rows.forEach((rr) => {
          this.state.beams.push({
            x1: 0, y1: (rr + 0.5) * cs, x2: this.renderer.boardPx, y2: (rr + 0.5) * cs,
            color: '#7dd3fc', width: 16, alpha: 1
          });
          for (let k = 0; k < GRID_SIZE; k++) clearSet.add(`${rr},${k}`);
        });
        cols.forEach((cc) => {
          this.state.beams.push({
            x1: (cc + 0.5) * cs, y1: 0, x2: (cc + 0.5) * cs, y2: this.renderer.boardPx,
            color: '#7dd3fc', width: 16, alpha: 1
          });
          for (let k = 0; k < GRID_SIZE; k++) clearSet.add(`${k},${cc}`);
        });
      }

      this.expandSpecialChains(clearSet);
      this.beginClear(clearSet, []);
    }

    triggerHypercubeSwap(r1, c1, r2, c2) {
      const gA = this.state.grid[r1][c1];
      const gB = this.state.grid[r2][c2];
      const clearSet = new Set();
      const cs = this.renderer.cellSize;

      this.state.cascade = 1;
      this.audio.playHypercube();
      this.state.shake = 12;

      const bothHyper = gA.special === 'hypercube' && gB.special === 'hypercube';
      if (bothHyper) {
        this.showAnnouncer('¡NOVA ELEMENTAL!', '#ffd166');
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            clearSet.add(`${r},${c}`);
          }
        }
      } else {
        const hyperPos = gA.special === 'hypercube' ? { r: r1, c: c1 } : { r: r2, c: c2 };
        const otherGem = gA.special === 'hypercube' ? gB : gA;
        const targetType = otherGem.type;
        const elColor = window.ELEMENTS[targetType].light;

        clearSet.add(`${hyperPos.r},${hyperPos.c}`);
        this.audio.playElementSound(targetType, 4);
        this.showAnnouncer(`¡Furia de ${window.ELEMENTS[targetType].name}!`, elColor);

        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const gem = this.state.grid[r][c];
            if (gem && gem.type === targetType && gem.special !== 'hypercube') {
              clearSet.add(`${r},${c}`);
              this.state.beams.push({
                x1: (hyperPos.c + 0.5) * cs,
                y1: (hyperPos.r + 0.5) * cs,
                x2: (c + 0.5) * cs,
                y2: (r + 0.5) * cs,
                color: elColor,
                width: 8,
                alpha: 1
              });
            }
          }
        }
      }

      this.expandSpecialChains(clearSet);
      this.beginClear(clearSet, []);
    }

    findMatchClusters() {
      const runs = [];

      for (let r = 0; r < GRID_SIZE; r++) {
        let c = 0;
        while (c < GRID_SIZE) {
          const gem = this.state.grid[r][c];
          if (!gem || gem.special === 'hypercube') {
            c++;
            continue;
          }
          let end = c + 1;
          while (
            end < GRID_SIZE &&
            this.state.grid[r][end] &&
            this.state.grid[r][end].special !== 'hypercube' &&
            this.state.grid[r][end].type === gem.type
          ) {
            end++;
          }
          if (end - c >= 3) {
            const cells = [];
            for (let k = c; k < end; k++) cells.push({ r, c: k });
            runs.push({ dir: 'h', type: gem.type, cells });
          }
          c = end;
        }
      }

      for (let c = 0; c < GRID_SIZE; c++) {
        let r = 0;
        while (r < GRID_SIZE) {
          const gem = this.state.grid[r][c];
          if (!gem || gem.special === 'hypercube') {
            r++;
            continue;
          }
          let end = r + 1;
          while (
            end < GRID_SIZE &&
            this.state.grid[end][c] &&
            this.state.grid[end][c].special !== 'hypercube' &&
            this.state.grid[end][c].type === gem.type
          ) {
            end++;
          }
          if (end - r >= 3) {
            const cells = [];
            for (let k = r; k < end; k++) cells.push({ r: k, c });
            runs.push({ dir: 'v', type: gem.type, cells });
          }
          r = end;
        }
      }

      const clusters = [];
      const used = new Array(runs.length).fill(false);

      for (let i = 0; i < runs.length; i++) {
        if (used[i]) continue;
        used[i] = true;
        const cluster = {
          type: runs[i].type,
          runs: [runs[i]],
          cellMap: new Map()
        };
        runs[i].cells.forEach((p) => cluster.cellMap.set(`${p.r},${p.c}`, p));

        let merged = true;
        while (merged) {
          merged = false;
          for (let j = 0; j < runs.length; j++) {
            if (used[j] || runs[j].type !== cluster.type) continue;
            const overlaps = runs[j].cells.some((p) => cluster.cellMap.has(`${p.r},${p.c}`));
            if (overlaps) {
              used[j] = true;
              cluster.runs.push(runs[j]);
              runs[j].cells.forEach((p) => cluster.cellMap.set(`${p.r},${p.c}`, p));
              merged = true;
            }
          }
        }

        cluster.cells = Array.from(cluster.cellMap.values());
        clusters.push(cluster);
      }

      return clusters;
    }

    resolveClusters(clusters, preferredCells = []) {
      this.state.cascade++;
      if (this.state.cascade > this.state.bestCascade) {
        this.state.bestCascade = this.state.cascade;
      }

      if (this.state.mode === 'lightning') {
        this.state.multiplier = Math.min(8, Math.max(this.state.multiplier, this.state.cascade));
      } else {
        this.state.multiplier = this.state.cascade;
      }

      const clearSet = new Set();
      const spawns = [];
      let maxRunLen = 3;

      for (const cl of clusters) {
        const hasH = cl.runs.some((run) => run.dir === 'h');
        const hasV = cl.runs.some((run) => run.dir === 'v');
        const longest = Math.max(...cl.runs.map((run) => run.cells.length));
        if (longest > maxRunLen) maxRunLen = longest;

        let specialToCreate = null;
        if (longest >= 5) {
          specialToCreate = 'hypercube';
        } else if (hasH && hasV) {
          specialToCreate = 'star';
        } else if (longest === 4) {
          specialToCreate = 'flame';
        }

        for (const p of cl.cells) {
          clearSet.add(`${p.r},${p.c}`);
        }

        if (specialToCreate) {
          let anchor = preferredCells.find((p) => cl.cellMap.has(`${p.r},${p.c}`));
          if (!anchor) {
            anchor = cl.cells[Math.floor(cl.cells.length / 2)];
          }
          spawns.push({
            r: anchor.r,
            c: anchor.c,
            type: cl.type,
            special: specialToCreate
          });
        }
      }

      this.audio.playMatch(this.state.cascade, maxRunLen);

      const matchedElements = new Set(clusters.map((cl) => cl.type));
      let soundIndex = 0;
      for (const elType of matchedElements) {
        if (soundIndex === 0) {
          this.audio.playElementSound(elType, this.state.cascade);
        } else {
          setTimeout(() => this.audio.playElementSound(elType, this.state.cascade), 75 * soundIndex);
        }
        soundIndex++;
      }

      if (this.state.cascade >= 2) {
        const idx = Math.min(this.state.cascade, CALLOUTS.length - 1);
        this.showAnnouncer(CALLOUTS[idx], this.state.cascade >= 4 ? '#ffd166' : '#7dd3fc');
      }

      this.expandSpecialChains(clearSet);
      this.beginClear(clearSet, spawns);
    }

    expandSpecialChains(clearSet) {
      const processed = new Set();
      const queue = Array.from(clearSet);
      const cs = this.renderer.cellSize;

      while (queue.length > 0) {
        const key = queue.shift();
        if (processed.has(key)) continue;
        processed.add(key);

        const [r, c] = key.split(',').map(Number);
        const gem = this.state.grid[r][c];
        if (!gem || !gem.special) continue;

        const elColor = gem.special === 'hypercube' ? '#ffffff' : window.ELEMENTS[gem.type].light;

        if (gem.special === 'flame') {
          this.audio.playFlameExplosion();
          this.state.shake = Math.max(this.state.shake, 9);
          this.state.rings.push({
            x: (c + 0.5) * cs,
            y: (r + 0.5) * cs,
            radius: cs * 0.3,
            maxRadius: cs * 2.1,
            color: elColor,
            lineWidth: 6,
            alpha: 1
          });
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
                const nKey = `${nr},${nc}`;
                if (!clearSet.has(nKey)) {
                  clearSet.add(nKey);
                  queue.push(nKey);
                }
              }
            }
          }
        } else if (gem.special === 'star') {
          this.audio.playStarBlast();
          this.state.shake = Math.max(this.state.shake, 11);
          this.state.beams.push({
            x1: 0,
            y1: (r + 0.5) * cs,
            x2: this.renderer.boardPx,
            y2: (r + 0.5) * cs,
            color: elColor,
            width: 14,
            alpha: 1
          });
          this.state.beams.push({
            x1: (c + 0.5) * cs,
            y1: 0,
            x2: (c + 0.5) * cs,
            y2: this.renderer.boardPx,
            color: elColor,
            width: 14,
            alpha: 1
          });

          for (let k = 0; k < GRID_SIZE; k++) {
            const rowKey = `${r},${k}`;
            const colKey = `${k},${c}`;
            if (!clearSet.has(rowKey)) {
              clearSet.add(rowKey);
              queue.push(rowKey);
            }
            if (!clearSet.has(colKey)) {
              clearSet.add(colKey);
              queue.push(colKey);
            }
          }
        }
      }
    }

    beginClear(clearSet, spawns) {
      const cs = this.renderer.cellSize;
      const cells = Array.from(clearSet).map((k) => {
        const [r, c] = k.split(',').map(Number);
        return { r, c };
      });

      let timeAdded = 0;
      let sumX = 0;
      let sumY = 0;
      let count = 0;
      let iceBroken = false;
      let newlyReady = false;

      for (const { r, c } of cells) {
        const gem = this.state.grid[r][c];
        if (!gem) continue;
        count++;
        sumX += (c + 0.5) * cs;
        sumY += (r + 0.5) * cs;

        if (gem.type >= 0 && gem.type < NUM_ELEMENTS) {
          this.state.elementCounts[gem.type]++;
          const prevCharge = this.state.powerCharge[gem.type];
          if (prevCharge < POWER_COST) {
            this.state.powerCharge[gem.type] = Math.min(POWER_COST, prevCharge + 1);
            if (this.state.powerCharge[gem.type] === POWER_COST) newlyReady = true;
          }
        }

        // Break ice in Desafío mode
        if (this.state.mode === 'challenge' && this.state.iceGrid[r][c] > 0) {
          this.state.iceGrid[r][c]--;
          iceBroken = true;
          this.spawnIceShards((c + 0.5) * cs, (r + 0.5) * cs);
        }

        if (gem.timeBonus > 0 && this.state.mode === 'lightning') {
          timeAdded += gem.timeBonus;
        }
        this.spawnBurst((c + 0.5) * cs, (r + 0.5) * cs, gem);
      }

      if (iceBroken) this.audio.playIceBreak();
      if (newlyReady) this.audio.playPowerReady();

      const basePoints = count * 50 + (count > 3 ? (count - 3) * 75 : 0);
      const blazingBonus = this.state.blazingTimer > 0 ? 1.5 : 1;
      const leafMult = this.state.leafBoost ? 2 : 1;
      const earned = Math.round(
        basePoints * this.state.multiplier * blazingBonus * leafMult * (1 + (this.state.level - 1) * 0.15)
      );
      if (this.state.leafBoost) this.state.leafBoost = false;

      this.state.score += earned;
      this.state.levelScore += earned;

      if (count > 0) {
        this.state.floaters.push({
          x: sumX / count,
          y: sumY / count,
          text: `+${earned}`,
          color: this.state.blazingTimer > 0 ? '#ff9f1c' : this.state.cascade >= 3 ? '#ffd166' : '#ffffff',
          size: Math.min(28, 17 + this.state.cascade * 2),
          alpha: 1,
          vy: -42
        });
      }

      if (timeAdded > 0) {
        this.state.timeLeft = Math.min(this.state.maxTime, this.state.timeLeft + timeAdded);
        this.audio.playTimeBonus();
        this.state.floaters.push({
          x: sumX / Math.max(1, count),
          y: sumY / Math.max(1, count) - 24,
          text: `+${timeAdded}s`,
          color: '#7dd3fc',
          size: 22,
          alpha: 1,
          vy: -55
        });
      }

      // Level Up check
      if (this.state.mode === 'challenge') {
        if (this.countRemainingIce() === 0) {
          this.state.level++;
          this.applyLevelTheme(this.state.level);
          this.generateIcePattern(this.state.level);
          this.audio.playLevelUp();
          this.showAnnouncer(`¡HIELO ROTO! NIVEL ${this.state.level}`, '#7dd3fc');
        }
      } else if (this.state.levelScore >= this.state.levelTarget) {
        this.state.level++;
        this.state.levelScore -= this.state.levelTarget;
        this.state.levelTarget = Math.round(this.state.levelTarget * 1.45);
        this.applyLevelTheme(this.state.level);
        this.audio.playLevelUp();
        this.showAnnouncer(`¡NIVEL ${this.state.level}!`, '#4ade80');
      }

      this.saveBest(this.state.mode, this.state.score);
      this.updateHUD();

      this.state.pendingClear = { cells, spawns };
      this.state.resolveTimer = 0.19;
      this.state.phase = 'RESOLVING';
    }

    finishClearAndDrop() {
      const { cells, spawns } = this.state.pendingClear;
      const spawnMap = new Map(spawns.map((s) => [`${s.r},${s.c}`, s]));

      for (const { r, c } of cells) {
        const sp = spawnMap.get(`${r},${c}`);
        if (sp) {
          this.state.grid[r][c] = this.createGem(sp.type, r, c, sp.special);
          this.state.grid[r][c].scale = 1.28;
        } else {
          this.state.grid[r][c] = null;
        }
      }

      for (let c = 0; c < GRID_SIZE; c++) {
        let writeRow = GRID_SIZE - 1;
        for (let r = GRID_SIZE - 1; r >= 0; r--) {
          if (this.state.grid[r][c]) {
            if (r !== writeRow) {
              this.state.grid[writeRow][c] = this.state.grid[r][c];
              this.state.grid[r][c] = null;
            }
            writeRow--;
          }
        }
        let spawnOffset = 1;
        for (let r = writeRow; r >= 0; r--) {
          const type = this.pickSmartElement(r, c);
          let timeBonus = 0;
          if (this.state.mode === 'lightning' && Math.random() < 0.045) {
            timeBonus = Math.random() < 0.28 ? 10 : 5;
          }
          const gem = this.createGem(type, r, c, null, timeBonus);
          gem.y = -spawnOffset;
          gem.vy = 0;
          this.state.grid[r][c] = gem;
          spawnOffset++;
        }
      }

      this.state.pendingClear = null;
      this.state.phase = 'FALLING';
    }

    spawnBurst(x, y, gem) {
      const palette =
        gem.special === 'hypercube'
          ? ['#ff5722', '#29b6f6', '#c9925c', '#ffffff', '#4ade80']
          : window.ELEMENTS[gem.type].particle;
      const count = (gem.special ? 18 : 10) + (this.state.blazingTimer > 0 ? 5 : 0);

      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const speed = 55 + Math.random() * 175;
        const life = 0.35 + Math.random() * 0.35;
        this.state.particles.push({
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 20,
          size: 2.2 + Math.random() * 3.5,
          color: this.state.blazingTimer > 0 && i % 3 === 0 ? '#ffd166' : palette[Math.floor(Math.random() * palette.length)],
          life,
          maxLife: life
        });
      }
    }

    spawnIceShards(x, y) {
      const colors = ['#e0f7ff', '#7dd3fc', '#bae6fd', '#ffffff'];
      for (let i = 0; i < 12; i++) {
        const ang = Math.random() * Math.PI * 2;
        const speed = 70 + Math.random() * 140;
        const life = 0.3 + Math.random() * 0.3;
        this.state.particles.push({
          x,
          y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed - 35,
          size: 2.5 + Math.random() * 3,
          color: colors[i % colors.length],
          life,
          maxLife: life
        });
      }
    }

    findValidMove() {
      const g = this.state.grid;
      const testSwap = (r1, c1, r2, c2) => {
        const a = g[r1][c1];
        const b = g[r2][c2];
        if (!a || !b) return false;
        if (a.special === 'hypercube' || b.special === 'hypercube') return true;
        if (a.special && b.special) return true;
        if (a.type === b.type) return false;

        g[r1][c1] = b;
        g[r2][c2] = a;
        const hasMatch = this.hasMatchAt(r1, c1) || this.hasMatchAt(r2, c2);
        g[r1][c1] = a;
        g[r2][c2] = b;
        return hasMatch;
      };

      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (c + 1 < GRID_SIZE && testSwap(r, c, r, c + 1)) {
            return [{ r, c }, { r, c: c + 1 }];
          }
          if (r + 1 < GRID_SIZE && testSwap(r, c, r + 1, c)) {
            return [{ r, c }, { r: r + 1, c }];
          }
        }
      }
      return null;
    }

    hasMatchAt(r, c) {
      const g = this.state.grid;
      const gem = g[r][c];
      if (!gem || gem.special === 'hypercube') return false;
      const t = gem.type;

      let countH = 1;
      for (let k = c - 1; k >= 0 && g[r][k] && g[r][k].special !== 'hypercube' && g[r][k].type === t; k--) countH++;
      for (let k = c + 1; k < GRID_SIZE && g[r][k] && g[r][k].special !== 'hypercube' && g[r][k].type === t; k++) countH++;
      if (countH >= 3) return true;

      let countV = 1;
      for (let k = r - 1; k >= 0 && g[k][c] && g[k][c].special !== 'hypercube' && g[k][c].type === t; k--) countV++;
      for (let k = r + 1; k < GRID_SIZE && g[k][c] && g[k][c].special !== 'hypercube' && g[k][c].type === t; k++) countV++;
      return countV >= 3;
    }

    showHint() {
      if (this.state.phase !== 'IDLE') return;
      const move = this.findValidMove();
      if (move) {
        this.state.hintPair = move;
        this.audio.playSelect();
      }
    }

    shuffleBoard() {
      const types = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (this.state.grid[r][c]) types.push(this.state.grid[r][c].type);
        }
      }
      for (let i = types.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [types[i], types[j]] = [types[j], types[i]];
      }
      let idx = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (this.state.grid[r][c]) {
            this.state.grid[r][c].type = types[idx++];
            this.state.grid[r][c].scale = 0.45;
          }
        }
      }
      if (!this.findValidMove() || this.findMatchClusters().length > 0) {
        this.generateInitialBoard();
      }
    }

    triggerGameOver(reason) {
      this.cancelTargeting();
      this.state.phase = 'GAMEOVER';
      this.boardFrame.classList.remove('blazing');
      this.audio.playGameOver();
      const best = this.saveBest(this.state.mode, this.state.score);

      document.getElementById('gameover-title').textContent =
        this.state.mode === 'lightning' ? '¡Se Acabó el Tiempo!' : '¡Sin Movimientos!';
      document.getElementById('gameover-reason').textContent = reason;
      document.getElementById('final-score').textContent = this.state.score.toLocaleString('es-ES');
      document.getElementById('final-level').textContent = String(this.state.level);
      document.getElementById('final-combo').textContent = `x${this.state.bestCascade}`;
      document.getElementById('final-best').textContent = best.toLocaleString('es-ES');
      this.gameoverOverlay.classList.add('visible');
    }

    showAnnouncer(text, color = '#ffffff') {
      clearTimeout(this.announcerTimeout);
      this.announcerEl.textContent = text;
      this.announcerEl.style.color = color;
      this.announcerEl.classList.add('show');
      this.announcerTimeout = setTimeout(() => {
        this.announcerEl.classList.remove('show');
      }, 1050);
    }

    updateHUD() {
      this.hudScore.textContent = this.state.score.toLocaleString('es-ES');
      this.hudBest.textContent = this.getBest(this.state.mode).toLocaleString('es-ES');
      this.hudLevel.textContent = String(this.state.level);

      if (this.state.mode === 'challenge') {
        const rem = this.countRemainingIce();
        const done = Math.max(0, this.state.iceTotal - rem);
        const pct = this.state.iceTotal > 0 ? Math.round((done / this.state.iceTotal) * 100) : 100;
        this.hudProgressText.textContent = `❄️ ${rem}`;
        this.hudProgressBar.style.width = `${pct}%`;
      } else {
        const pct = Math.min(100, Math.round((this.state.levelScore / this.state.levelTarget) * 100));
        this.hudProgressText.textContent = `${pct}%`;
        this.hudProgressBar.style.width = `${pct}%`;
      }

      this.hudMult.textContent = `x${this.state.multiplier}`;
      this.hudMult.classList.toggle('hot', this.state.multiplier >= 3);
      this.hudBlazing.classList.toggle('hidden', this.state.blazingTimer <= 0);

      let anyReady = false;
      for (let i = 0; i < NUM_ELEMENTS; i++) {
        const ch = this.state.powerCharge[i];
        const ready = ch >= POWER_COST;
        if (ready) anyReady = true;
        this.cntEls[i].textContent = ready ? '⚡' : `${ch}/${POWER_COST}`;
        this.barEls[i].style.width = `${Math.min(100, (ch / POWER_COST) * 100)}%`;
        this.pwrBtns[i].classList.toggle('ready', ready);
      }
      this.powerHint.textContent = anyReady ? '¡Clic para usar!' : `Junta ${POWER_COST}`;

      if (this.state.mode === 'lightning') {
        const secs = Math.max(0, Math.ceil(this.state.timeLeft));
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        this.hudTimer.textContent = `${m}:${s < 10 ? '0' : ''}${s}`;
        this.hudTimer.classList.toggle('danger', secs <= 10);
        this.hudTimerBar.style.width = `${(Math.max(0, this.state.timeLeft) / this.state.maxTime) * 100}%`;
      }
    }

    update(dt) {
      if (this.state.shake > 0) {
        this.state.shake = Math.max(0, this.state.shake - dt * 28);
      }

      // Blazing Speed countdown
      if (this.state.blazingTimer > 0) {
        this.state.blazingTimer = Math.max(0, this.state.blazingTimer - dt);
        if (this.state.blazingTimer <= 0) {
          this.boardFrame.classList.remove('blazing');
          this.hudBlazing.classList.add('hidden');
        }
      }

      // Particles
      for (let i = this.state.particles.length - 1; i >= 0; i--) {
        const p = this.state.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.state.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 280 * dt;
      }

      // Shockwave rings
      for (let i = this.state.rings.length - 1; i >= 0; i--) {
        const ring = this.state.rings[i];
        ring.radius += (ring.maxRadius - ring.radius) * Math.min(1, dt * 11);
        ring.alpha -= dt * 2.6;
        if (ring.alpha <= 0) this.state.rings.splice(i, 1);
      }

      // Beams
      for (let i = this.state.beams.length - 1; i >= 0; i--) {
        const b = this.state.beams[i];
        b.alpha -= dt * 3.1;
        b.width = Math.max(1, b.width - dt * 24);
        if (b.alpha <= 0) this.state.beams.splice(i, 1);
      }

      // Floaters
      for (let i = this.state.floaters.length - 1; i >= 0; i--) {
        const f = this.state.floaters[i];
        f.y += f.vy * dt;
        f.alpha -= dt * 1.15;
        if (f.alpha <= 0) this.state.floaters.splice(i, 1);
      }

      // Smoothly restore gem scale & elastic landing bounce spring
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const gem = this.state.grid[r]?.[c];
          if (!gem) continue;
          if (this.state.phase !== 'RESOLVING' && Math.abs(gem.scale - 1) > 0.005) {
            gem.scale += (1 - gem.scale) * Math.min(1, dt * 12);
          }
          if (Math.abs(gem.bounceY) > 0.05 || Math.abs(gem.bounceV) > 0.5) {
            // Damped harmonic spring for tactile Bejeweled landing bounce
            const stiffness = 260;
            const damping = 16;
            const acc = -stiffness * gem.bounceY - damping * gem.bounceV;
            gem.bounceV += acc * dt;
            gem.bounceY += gem.bounceV * dt;
          } else {
            gem.bounceY = 0;
            gem.bounceV = 0;
          }
        }
      }

      if (this.state.phase === 'MENU' || this.state.phase === 'GAMEOVER') return;

      if (this.state.mode === 'lightning') {
        this.state.timeLeft -= dt;
        this.updateHUD();
        if (this.state.timeLeft <= 0 && this.state.phase === 'IDLE') {
          this.state.timeLeft = 0;
          this.updateHUD();
          this.triggerGameOver('¡Gran partida a contrarreloj!');
          return;
        }
      }

      if (this.state.phase === 'IDLE') {
        this.state.idleTimer += dt;
        if (this.state.idleTimer > 6 && !this.state.hintPair && this.state.targetingPower === null) {
          this.state.hintPair = this.findValidMove();
        }
      } else if (this.state.phase === 'SWAPPING' || this.state.phase === 'REVERTING') {
        const anim = this.state.swapAnim;
        anim.t += dt;
        const p = Math.min(1, anim.t / anim.duration);
        const ease = 1 - Math.pow(1 - p, 3);

        if (!anim.reverting) {
          anim.g1.x = anim.c1 + (anim.c2 - anim.c1) * ease;
          anim.g1.y = anim.r1 + (anim.r2 - anim.r1) * ease;
          anim.g2.x = anim.c2 + (anim.c1 - anim.c2) * ease;
          anim.g2.y = anim.r2 + (anim.r1 - anim.r2) * ease;
        } else {
          anim.g1.x = anim.c2 + (anim.c1 - anim.c2) * ease;
          anim.g1.y = anim.r2 + (anim.r1 - anim.r2) * ease;
          anim.g2.x = anim.c1 + (anim.c2 - anim.c1) * ease;
          anim.g2.y = anim.r1 + (anim.r2 - anim.r1) * ease;
        }

        if (p >= 1) {
          this.completeSwap();
        }
      } else if (this.state.phase === 'RESOLVING') {
        this.state.resolveTimer -= dt;
        const shrink = Math.max(0, this.state.resolveTimer / 0.19);
        for (const { r, c } of this.state.pendingClear.cells) {
          const gem = this.state.grid[r][c];
          if (gem) {
            gem.scale = shrink;
            gem.alpha = shrink;
          }
        }
        if (this.state.resolveTimer <= 0) {
          this.finishClearAndDrop();
        }
      } else if (this.state.phase === 'FALLING') {
        let moving = false;
        const gravity = 34;
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const gem = this.state.grid[r][c];
            if (!gem) continue;
            if (gem.y < r) {
              gem.vy += gravity * dt;
              gem.y += gem.vy * dt;
              if (gem.y >= r) {
                const impact = Math.min(16, gem.vy);
                gem.y = r;
                gem.vy = 0;
                // Trigger elastic landing bounce!
                gem.bounceY = Math.min(6, impact * 0.4);
                gem.bounceV = -impact * 7.5;
              } else {
                moving = true;
              }
            }
          }
        }

        if (!moving) {
          const nextClusters = this.findMatchClusters();
          if (nextClusters.length > 0) {
            this.resolveClusters(nextClusters);
          } else {
            this.state.idleTimer = 0;
            if (this.state.mode !== 'lightning') {
              this.state.multiplier = 1;
              this.updateHUD();
            }
            if (!this.findValidMove()) {
              if (this.state.mode === 'classic') {
                this.triggerGameOver('No quedan jugadas válidas en el tablero.');
              } else {
                this.showAnnouncer('¡Reordenando!', '#7dd3fc');
                this.shuffleBoard();
                this.state.phase = 'IDLE';
              }
            } else {
              this.state.phase = 'IDLE';
            }
          }
        }
      }
    }

    loop(now) {
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.update(dt);
      this.renderer.render(this.state, now);
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    window.game = new BejeweledElemental();
  });
})();
