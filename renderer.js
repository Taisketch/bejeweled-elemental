// High-DPI Canvas Renderer for Realistic Elemental Gems & Bejeweled 3 FX
const ELEMENTS = [
  {
    id: 0,
    key: 'fire',
    name: 'Fuego',
    core: '#fff9d6',
    light: '#ff9e2c',
    mid: '#f0381a',
    dark: '#8f1010',
    glow: 'rgba(255, 96, 32, 0.78)',
    particle: ['#ff4500', '#ff8c00', '#ffd54f', '#fff6c4']
  },
  {
    id: 1,
    key: 'water',
    name: 'Agua',
    core: '#ebfcff',
    light: '#6ce8ff',
    mid: '#0e96f5',
    dark: '#063d8c',
    glow: 'rgba(41, 182, 246, 0.78)',
    particle: ['#29b6f6', '#81d4fa', '#00e5ff', '#e1f5fe']
  },
  {
    id: 2,
    key: 'earth',
    name: 'Tierra',
    core: '#f3d7b3',
    light: '#c9925c',
    mid: '#8c552b',
    dark: '#4a2810',
    glow: 'rgba(196, 132, 74, 0.72)',
    particle: ['#d49a6a', '#a66b38', '#7d4920', '#e6c29f']
  },
  {
    id: 3,
    key: 'wind',
    name: 'Viento',
    core: '#ffffff',
    light: '#dff0ff',
    mid: '#9ec5ff',
    dark: '#5274b8',
    glow: 'rgba(190, 224, 255, 0.78)',
    particle: ['#ffffff', '#dbeafe', '#bae6fd', '#c7d2fe']
  },
  {
    id: 4,
    key: 'leaf',
    name: 'Hojas',
    core: '#ecffd6',
    light: '#74e85c',
    mid: '#22993d',
    dark: '#0d4f1e',
    glow: 'rgba(74, 222, 128, 0.74)',
    particle: ['#4ade80', '#86efac', '#16a34a', '#bef264']
  }
];

class ElementalRenderer {
  constructor(canvas, gridSize = 8) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.gridSize = gridSize;
    this.boardPx = 560;
    this.cellSize = this.boardPx / this.gridSize;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.resize();
  }

  resize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isStacked = vw <= 860;
    const maxW = isStacked ? vw - 48 : vw - 360;
    const maxH = isStacked ? vh - 270 : vh - 70;
    const size = Math.max(300, Math.min(600, Math.floor(Math.min(maxW, maxH))));
    this.boardPx = Math.floor(size / this.gridSize) * this.gridSize;
    this.cellSize = this.boardPx / this.gridSize;

    this.canvas.style.width = `${this.boardPx}px`;
    this.canvas.style.height = `${this.boardPx}px`;
    this.canvas.width = Math.round(this.boardPx * this.dpr);
    this.canvas.height = Math.round(this.boardPx * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  render(state, time) {
    const ctx = this.ctx;
    const size = this.boardPx;
    const cs = this.cellSize;

    ctx.save();
    if (state.shake > 0.2) {
      const sx = (Math.random() - 0.5) * state.shake * 2;
      const sy = (Math.random() - 0.5) * state.shake * 2;
      ctx.translate(sx, sy);
    }

    ctx.clearRect(-20, -20, size + 40, size + 40);

    // 8x8 ornate dark checkerboard (+ Desafío ice tiles)
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const x = c * cs;
        const y = r * cs;
        const even = (r + c) % 2 === 0;
        ctx.fillStyle = even ? 'rgba(22, 29, 58, 0.92)' : 'rgba(14, 19, 40, 0.94)';
        ctx.fillRect(x, y, cs, cs);

        ctx.strokeStyle = 'rgba(130, 170, 255, 0.06)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, cs - 1, cs - 1);

        // Ice tile background tint for Desafío mode
        const iceHp = state.iceGrid?.[r]?.[c] || 0;
        if (iceHp > 0) {
          this.drawIceTile(ctx, x, y, cs, iceHp, time);
        }
      }
    }

    // Hover highlight or Power Targeting Preview
    if (state.hover && state.phase === 'IDLE') {
      const { r, c } = state.hover;
      if (state.targetingPower === 0) {
        // Fuego 3x3 target preview
        const pulse = 0.25 + 0.12 * Math.sin(time * 0.012);
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < this.gridSize && nc >= 0 && nc < this.gridSize) {
              ctx.fillStyle = `rgba(255, 90, 30, ${pulse})`;
              ctx.fillRect(nc * cs + 2, nr * cs + 2, cs - 4, cs - 4);
              ctx.strokeStyle = 'rgba(255, 190, 90, 0.85)';
              ctx.lineWidth = 2;
              ctx.strokeRect(nc * cs + 2, nr * cs + 2, cs - 4, cs - 4);
            }
          }
        }
      } else if (state.targetingPower === 1) {
        // Agua full-row wave target preview
        const pulse = 0.25 + 0.12 * Math.sin(time * 0.012);
        ctx.fillStyle = `rgba(41, 182, 246, ${pulse})`;
        ctx.fillRect(2, r * cs + 2, size - 4, cs - 4);
        ctx.strokeStyle = 'rgba(125, 226, 255, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(2, r * cs + 2, size - 4, cs - 4);
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.fillRect(c * cs + 2, r * cs + 2, cs - 4, cs - 4);
      }
    }

    // Hint glow
    if (state.hintPair && state.phase === 'IDLE') {
      const pulse = 0.5 + 0.5 * Math.sin(time * 0.008);
      for (const cell of state.hintPair) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 214, 102, ${0.45 + pulse * 0.5})`;
        ctx.lineWidth = 3;
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.roundRect(cell.c * cs + 4, cell.r * cs + 4, cs - 8, cs - 8, 10);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Beams
    for (const b of state.beams) {
      this.drawBeam(ctx, b);
    }

    // Gems
    for (let r = 0; r < this.gridSize; r++) {
      for (let c = 0; c < this.gridSize; c++) {
        const gem = state.grid[r][c];
        if (!gem) continue;
        const cx = (gem.x + 0.5) * cs;
        const cy = (gem.y + 0.5) * cs + (gem.bounceY || 0);
        const isSelected = state.selected && state.selected.r === r && state.selected.c === c;
        this.drawGem(ctx, gem, cx, cy, cs, time, isSelected);
      }
    }

    // Ice rim overlay on top of iced cells so frozen cells read unmistakably
    if (state.iceGrid) {
      for (let r = 0; r < this.gridSize; r++) {
        for (let c = 0; c < this.gridSize; c++) {
          const iceHp = state.iceGrid[r][c];
          if (iceHp > 0) {
            this.drawIceOverlay(ctx, c * cs, r * cs, cs, iceHp);
          }
        }
      }
    }

    // Selection brackets
    if (state.selected && state.phase === 'IDLE') {
      this.drawSelection(ctx, state.selected.r, state.selected.c, cs, time);
    }

    // Shockwave rings
    for (const ring of state.rings) {
      ctx.save();
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = Math.max(0, ring.alpha);
      ctx.lineWidth = ring.lineWidth;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floating score popups
    for (const f of state.floaters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.alpha);
      ctx.font = `900 ${f.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(8, 10, 22, 0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore();
  }

  drawIceTile(ctx, x, y, cs, hp, time) {
    ctx.save();
    const grad = ctx.createLinearGradient(x, y, x + cs, y + cs);
    grad.addColorStop(0, hp >= 2 ? 'rgba(130, 232, 255, 0.45)' : 'rgba(120, 215, 255, 0.26)');
    grad.addColorStop(1, hp >= 2 ? 'rgba(56, 162, 235, 0.40)' : 'rgba(40, 130, 215, 0.22)');
    ctx.fillStyle = grad;
    ctx.fillRect(x + 1, y + 1, cs - 2, cs - 2);

    // Subtle crystalline sheen
    const shimmer = 0.14 + 0.08 * Math.sin(time * 0.004 + x * 0.03 + y * 0.03);
    ctx.fillStyle = `rgba(230, 252, 255, ${shimmer})`;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 2);
    ctx.lineTo(x + cs * 0.55, y + 2);
    ctx.lineTo(x + 2, y + cs * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawIceOverlay(ctx, x, y, cs, hp) {
    ctx.save();
    ctx.strokeStyle = hp >= 2 ? 'rgba(195, 245, 255, 0.92)' : 'rgba(155, 228, 255, 0.75)';
    ctx.lineWidth = hp >= 2 ? 2.6 : 1.8;
    ctx.strokeRect(x + 2, y + 2, cs - 4, cs - 4);

    // Corner frost crystals
    ctx.fillStyle = 'rgba(225, 252, 255, 0.75)';
    const k = cs * 0.14;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 2); ctx.lineTo(x + k, y + 2); ctx.lineTo(x + 2, y + k); ctx.closePath();
    ctx.moveTo(x + cs - 2, y + cs - 2); ctx.lineTo(x + cs - k, y + cs - 2); ctx.lineTo(x + cs - 2, y + cs - k); ctx.closePath();
    ctx.fill();

    // Crack line when damaged (hp === 1)
    if (hp === 1) {
      ctx.strokeStyle = 'rgba(235, 252, 255, 0.72)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x + cs * 0.18, y + cs * 0.15);
      ctx.lineTo(x + cs * 0.42, y + cs * 0.36);
      ctx.lineTo(x + cs * 0.34, y + cs * 0.56);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawSelection(ctx, r, c, cs, time) {
    const pad = 3 + Math.sin(time * 0.01) * 1.5;
    const x = c * cs + pad;
    const y = r * cs + pad;
    const w = cs - pad * 2;
    const len = cs * 0.24;

    ctx.save();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 12;

    const corners = [
      [x, y + len, x, y, x + len, y],
      [x + w - len, y, x + w, y, x + w, y + len],
      [x + w, y + w - len, x + w, y + w, x + w - len, y + w],
      [x + len, y + w, x, y + w, x, y + w - len]
    ];
    for (const [x1, y1, x2, y2, x3, y3] of corners) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y3);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBeam(ctx, b) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, b.alpha);
    ctx.lineCap = 'round';
    ctx.strokeStyle = b.color;
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 22;
    ctx.lineWidth = b.width;
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, b.width * 0.35);
    ctx.beginPath();
    ctx.moveTo(b.x1, b.y1);
    ctx.lineTo(b.x2, b.y2);
    ctx.stroke();
    ctx.restore();
  }

  drawGem(ctx, gem, cx, cy, cs, time, isSelected) {
    const scale = (gem.scale ?? 1) * (isSelected ? 1.08 + Math.sin(time * 0.012) * 0.03 : 1);
    const radius = cs * 0.41 * scale;
    if (radius <= 0.5) return;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = gem.alpha ?? 1;

    if (gem.special === 'hypercube') {
      this.drawHypercube(ctx, radius, time);
      ctx.restore();
      return;
    }

    const el = ELEMENTS[gem.type] || ELEMENTS[0];

    // Special gem auras behind the element
    if (gem.special === 'flame') {
      const pulse = 1 + 0.14 * Math.sin(time * 0.015 + gem.seed);
      const aura = ctx.createRadialGradient(0, 0, radius * 0.25, 0, 0, radius * 1.42 * pulse);
      aura.addColorStop(0, 'rgba(255, 235, 130, 0.92)');
      aura.addColorStop(0.55, el.glow);
      aura.addColorStop(1, 'rgba(255, 80, 0, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.42 * pulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (gem.special === 'star') {
      ctx.save();
      ctx.rotate(time * 0.0025 + gem.seed);
      const rays = 8;
      for (let i = 0; i < rays; i++) {
        ctx.rotate((Math.PI * 2) / rays);
        const grad = ctx.createLinearGradient(0, 0, 0, -radius * 1.45);
        grad.addColorStop(0, 'rgba(255,255,255,0.95)');
        grad.addColorStop(0.5, el.light);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(-2.5, 0);
        ctx.lineTo(0, -radius * 1.45);
        ctx.lineTo(2.5, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Soft drop shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 3;

    if (gem.type === 0) {
      this.drawFireGem(ctx, radius, time, gem.seed);
    } else if (gem.type === 1) {
      this.drawWaterGem(ctx, radius, time, gem.seed);
    } else if (gem.type === 2) {
      this.drawEarthGem(ctx, radius);
    } else if (gem.type === 3) {
      this.drawWindGem(ctx, radius, time, gem.seed);
    } else {
      this.drawLeafGem(ctx, radius, time, gem.seed);
    }

    // Special overlays
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    if (gem.special === 'flame') {
      ctx.strokeStyle = 'rgba(255, 240, 150, 0.92)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.82, 0, Math.PI * 2);
      ctx.stroke();
    } else if (gem.special === 'star') {
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4 + time * 0.004;
        const r = i % 2 === 0 ? radius * 0.44 : radius * 0.16;
        if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Lightning mode Time Bonus badge (+5s / +10s)
    if (gem.timeBonus > 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(10, 14, 30, 0.88)';
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-radius * 0.65, radius * 0.25, radius * 1.3, radius * 0.65, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffd166';
      ctx.font = `800 ${Math.max(10, Math.round(radius * 0.5))}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${gem.timeBonus}s`, 0, radius * 0.58);
      ctx.restore();
    }

    ctx.restore();
  }

  // 0: FUEGO — Llamas de fuego orgánicas y animadas con múltiples lenguas y brasas
  drawFireGem(ctx, r, time, seed) {
    const sway1 = Math.sin(time * 0.009 + seed) * r * 0.1;
    const sway2 = Math.cos(time * 0.012 + seed * 1.7) * r * 0.08;
    const lift = Math.sin(time * 0.015 + seed) * r * 0.05;

    // Warm outer fire glow
    ctx.save();
    ctx.shadowColor = 'transparent';
    const halo = ctx.createRadialGradient(0, r * 0.15, r * 0.15, 0, r * 0.1, r * 1.2);
    halo.addColorStop(0, 'rgba(255, 140, 20, 0.42)');
    halo.addColorStop(0.6, 'rgba(255, 50, 0, 0.16)');
    halo.addColorStop(1, 'rgba(255, 30, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, r * 0.1, r * 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Outer crimson-orange flame with 3 licking tongues
    const outerGrad = ctx.createLinearGradient(0, -r * 1.15, 0, r * 1.0);
    outerGrad.addColorStop(0, '#ffae19');
    outerGrad.addColorStop(0.35, '#ff4810');
    outerGrad.addColorStop(0.75, '#cc1410');
    outerGrad.addColorStop(1, '#7a0909');

    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    // Base center
    ctx.moveTo(0, r * 0.98);
    // Right belly up to right licking tongue
    ctx.bezierCurveTo(r * 0.72, r * 0.95, r * 0.95, r * 0.35, r * 0.74 + sway2 * 0.5, -r * 0.28);
    // Curve inward between right tongue and main central tip
    ctx.quadraticCurveTo(r * 0.56, r * 0.02, r * 0.44, -r * 0.06);
    // Main tall central flame tip
    ctx.bezierCurveTo(r * 0.48, -r * 0.58, r * 0.22 + sway1, -r * 0.92, sway1, -r * 1.12 - lift);
    // Down from main tip to left valley
    ctx.bezierCurveTo(-r * 0.26 + sway1 * 0.6, -r * 0.76, -r * 0.34, -r * 0.36, -r * 0.42, -r * 0.14);
    // Left curling tongue
    ctx.quadraticCurveTo(-r * 0.58, -r * 0.36, -r * 0.74 - sway2 * 0.6, -r * 0.52);
    // Left belly down to base
    ctx.bezierCurveTo(-r * 0.96, r * 0.12, -r * 0.76, r * 0.94, 0, r * 0.98);
    ctx.closePath();
    ctx.fill();

    // Mid bright orange-gold flame
    ctx.shadowColor = 'transparent';
    const midGrad = ctx.createLinearGradient(0, -r * 0.75, 0, r * 0.85);
    midGrad.addColorStop(0, '#fff078');
    midGrad.addColorStop(0.42, '#ffae1a');
    midGrad.addColorStop(1, '#e8380d');

    ctx.fillStyle = midGrad;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.86);
    ctx.bezierCurveTo(r * 0.54, r * 0.82, r * 0.64, r * 0.22, r * 0.44 + sway2 * 0.4, -r * 0.18);
    ctx.quadraticCurveTo(r * 0.28, r * 0.06, r * 0.22, -r * 0.02);
    ctx.bezierCurveTo(r * 0.22, -r * 0.42, r * 0.08 + sway1 * 0.7, -r * 0.68, sway1 * 0.7, -r * 0.78 - lift * 0.6);
    ctx.bezierCurveTo(-r * 0.24, -r * 0.44, -r * 0.28, -r * 0.08, -r * 0.38, -r * 0.22);
    ctx.bezierCurveTo(-r * 0.62, r * 0.18, -r * 0.52, r * 0.82, 0, r * 0.86);
    ctx.closePath();
    ctx.fill();

    // Inner incandescent white-yellow core
    const coreGrad = ctx.createRadialGradient(0, r * 0.36, r * 0.05, 0, r * 0.32, r * 0.52);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.45, '#fff59d');
    coreGrad.addColorStop(1, 'rgba(255, 193, 7, 0)');

    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.74);
    ctx.bezierCurveTo(r * 0.32, r * 0.68, r * 0.34, r * 0.18, sway1 * 0.4, -r * 0.25);
    ctx.bezierCurveTo(-r * 0.34, r * 0.18, -r * 0.32, r * 0.68, 0, r * 0.74);
    ctx.closePath();
    ctx.fill();

    // Rising ember sparks
    const sparkY1 = ((time * 0.03 + seed * 10) % 18) / 18;
    const sparkY2 = ((time * 0.024 + seed * 17 + 9) % 18) / 18;
    ctx.fillStyle = `rgba(255, 224, 120, ${1 - sparkY1})`;
    ctx.beginPath();
    ctx.arc(r * 0.42 + sway2, -r * 0.45 - sparkY1 * r * 0.65, r * 0.07, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(255, 180, 70, ${1 - sparkY2})`;
    ctx.beginPath();
    ctx.arc(-r * 0.36 - sway1, -r * 0.55 - sparkY2 * r * 0.58, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1: AGUA — Gota de agua realista con refracción, brillo vítreo, cáustica inferior y burbujas
  drawWaterGem(ctx, r, time, seed) {
    // Classic liquid teardrop path helper
    const dropPath = () => {
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.08);
      ctx.bezierCurveTo(r * 0.26, -r * 0.62, r * 0.88, -r * 0.02, r * 0.84, r * 0.42);
      ctx.bezierCurveTo(r * 0.80, r * 0.86, r * 0.42, r * 1.04, 0, r * 1.04);
      ctx.bezierCurveTo(-r * 0.42, r * 1.04, -r * 0.80, r * 0.86, -r * 0.84, r * 0.42);
      ctx.bezierCurveTo(-r * 0.88, -r * 0.02, -r * 0.26, -r * 0.62, 0, -r * 1.08);
      ctx.closePath();
    };

    // Main translucent liquid body (darker at top, luminous refracted cyan-aqua at bottom)
    const bodyGrad = ctx.createRadialGradient(r * 0.1, r * 0.48, r * 0.08, 0, r * 0.05, r * 1.18);
    bodyGrad.addColorStop(0, '#a8f8ff');
    bodyGrad.addColorStop(0.28, '#29c8ff');
    bodyGrad.addColorStop(0.65, '#0778db');
    bodyGrad.addColorStop(1, '#042a6e');

    dropPath();
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Clip inner refractions to the droplet silhouette
    ctx.save();
    ctx.shadowColor = 'transparent';
    dropPath();
    ctx.clip();

    // Upper-left deep sapphire depth shadow for 3D roundness
    const topShade = ctx.createLinearGradient(0, -r * 1.1, 0, r * 0.2);
    topShade.addColorStop(0, 'rgba(3, 25, 78, 0.72)');
    topShade.addColorStop(1, 'rgba(3, 25, 78, 0)');
    ctx.fillStyle = topShade;
    ctx.fillRect(-r, -r * 1.15, r * 2, r * 1.4);

    // Bright refracted caustic light pool at the bottom of the drop
    const causticShift = Math.sin(time * 0.004 + seed) * r * 0.05;
    const caustic = ctx.createRadialGradient(
      r * 0.08 + causticShift, r * 0.66, r * 0.04,
      r * 0.05, r * 0.62, r * 0.65
    );
    caustic.addColorStop(0, 'rgba(235, 255, 255, 0.95)');
    caustic.addColorStop(0.45, 'rgba(115, 238, 255, 0.55)');
    caustic.addColorStop(1, 'rgba(14, 150, 245, 0)');
    ctx.fillStyle = caustic;
    ctx.beginPath();
    ctx.ellipse(r * 0.06, r * 0.64, r * 0.62, r * 0.36, -0.08, 0, Math.PI * 2);
    ctx.fill();

    // Curved bottom-right rim reflection
    ctx.strokeStyle = 'rgba(205, 250, 255, 0.75)';
    ctx.lineWidth = r * 0.09;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, r * 0.36, r * 0.66, 0.25, 1.35);
    ctx.stroke();

    // Tiny micro-bubbles suspended inside the water drop
    ctx.fillStyle = 'rgba(230, 252, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(r * 0.26, r * 0.24, r * 0.08, 0, Math.PI * 2);
    ctx.arc(r * 0.36, r * 0.06, r * 0.045, 0, Math.PI * 2);
    ctx.fill();

    // Crisp glossy curved specular reflection on the upper-left
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.30, r * 0.05, r * 0.13, r * 0.34, 0.34, 0, Math.PI * 2);
    ctx.fill();

    // Secondary sharp pinpoint specular near the neck
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.11, -r * 0.44, r * 0.055, r * 0.12, 0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Subtle glass rim outline
    ctx.shadowColor = 'transparent';
    dropPath();
    ctx.strokeStyle = 'rgba(175, 242, 255, 0.62)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }

  // 2: TIERRA — Cubitos de tierra y roca en 3D isométrico (con textura mineral y relieve)
  drawEarthGem(ctx, r) {
    // Helper to draw one beveled 3D isometric earth/soil cube
    const drawCube = (cx, cy, s, palette) => {
      const dx = s * 0.88;
      const dy = s * 0.46;
      const h = s * 0.92;

      // Top face (sunlit soil / sandstone)
      const topGrad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
      topGrad.addColorStop(0, palette.topLight);
      topGrad.addColorStop(1, palette.topDark);
      ctx.fillStyle = topGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy - dy);
      ctx.lineTo(cx + dx, cy);
      ctx.lineTo(cx, cy + dy);
      ctx.lineTo(cx - dx, cy);
      ctx.closePath();
      ctx.fill();

      // Left face (medium earthy brown)
      const leftGrad = ctx.createLinearGradient(cx - dx, cy, cx, cy + dy + h);
      leftGrad.addColorStop(0, palette.leftLight);
      leftGrad.addColorStop(1, palette.leftDark);
      ctx.fillStyle = leftGrad;
      ctx.beginPath();
      ctx.moveTo(cx - dx, cy);
      ctx.lineTo(cx, cy + dy);
      ctx.lineTo(cx, cy + dy + h);
      ctx.lineTo(cx - dx, cy + h);
      ctx.closePath();
      ctx.fill();

      // Right face (deep shadowed earth)
      const rightGrad = ctx.createLinearGradient(cx, cy + dy, cx + dx, cy + h);
      rightGrad.addColorStop(0, palette.rightLight);
      rightGrad.addColorStop(1, palette.rightDark);
      ctx.fillStyle = rightGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy);
      ctx.lineTo(cx + dx, cy);
      ctx.lineTo(cx + dx, cy + h);
      ctx.lineTo(cx, cy + dy + h);
      ctx.closePath();
      ctx.fill();

      // Earth/soil pebble speckles on faces
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(255, 232, 200, 0.28)';
      ctx.beginPath();
      ctx.arc(cx - dx * 0.22, cy - dy * 0.05, s * 0.08, 0, Math.PI * 2);
      ctx.arc(cx + dx * 0.25, cy + dy * 0.08, s * 0.06, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(35, 16, 4, 0.35)';
      ctx.beginPath();
      ctx.arc(cx - dx * 0.45, cy + h * 0.48, s * 0.1, 0, Math.PI * 2);
      ctx.arc(cx - dx * 0.22, cy + h * 0.72, s * 0.07, 0, Math.PI * 2);
      ctx.arc(cx + dx * 0.42, cy + h * 0.55, s * 0.09, 0, Math.PI * 2);
      ctx.fill();

      // Crisp beveled ridge highlights
      ctx.strokeStyle = 'rgba(255, 224, 180, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx - dx, cy);
      ctx.lineTo(cx, cy + dy);
      ctx.lineTo(cx + dx, cy);
      ctx.moveTo(cx, cy + dy);
      ctx.lineTo(cx, cy + dy + h);
      ctx.stroke();

      // Subtle outer contour
      ctx.strokeStyle = 'rgba(35, 18, 6, 0.65)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(cx, cy - dy);
      ctx.lineTo(cx + dx, cy);
      ctx.lineTo(cx + dx, cy + h);
      ctx.lineTo(cx, cy + dy + h);
      ctx.lineTo(cx - dx, cy + h);
      ctx.lineTo(cx - dx, cy);
      ctx.closePath();
      ctx.stroke();
    };

    const warmEarth = {
      topLight: '#deb17e',
      topDark: '#b37b47',
      leftLight: '#965c2e',
      leftDark: '#6b3d1a',
      rightLight: '#5c3214',
      rightDark: '#381c08'
    };

    const darkEarth = {
      topLight: '#c79563',
      topDark: '#996436',
      leftLight: '#7c4922',
      leftDark: '#573013',
      rightLight: '#49250d',
      rightDark: '#2c1506'
    };

    const lightSandstone = {
      topLight: '#ebc494',
      topDark: '#c48d56',
      leftLight: '#a66c3a',
      leftDark: '#7a4921',
      rightLight: '#663a18',
      rightDark: '#42230b'
    };

    // Cluster of 3 interlocking 3D earth cubes ("cubitos de tierra")
    // Back-top cube
    drawCube(0, -r * 0.56, r * 0.46, lightSandstone);
    // Back-left cube
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    drawCube(-r * 0.42, -r * 0.08, r * 0.46, darkEarth);
    // Back-right cube
    drawCube(r * 0.42, -r * 0.08, r * 0.46, warmEarth);
    // Front-center main hero cube
    drawCube(0, r * 0.14, r * 0.52, warmEarth);
  }

  // 3: VIENTO — Remolino de viento translúcido con ráfagas espirales plateadas y celestes
  drawWindGem(ctx, r, time, seed) {
    const rot = Math.sin(time * 0.004 + seed) * 0.12;
    ctx.save();
    ctx.rotate(rot);

    // Soft airy mist sphere behind the gusts
    ctx.shadowColor = 'transparent';
    const mist = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.05);
    mist.addColorStop(0, 'rgba(230, 245, 255, 0.38)');
    mist.addColorStop(0.55, 'rgba(148, 197, 255, 0.18)');
    mist.addColorStop(1, 'rgba(120, 170, 255, 0)');
    ctx.fillStyle = mist;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2);
    ctx.fill();

    // 3 sculpted swirling wind streams with curled tips
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const drawGust = (yOff, width, scaleX, curlDir, alpha) => {
      const grad = ctx.createLinearGradient(-r * 0.9, yOff, r * 0.9, yOff);
      grad.addColorStop(0, `rgba(147, 197, 253, ${alpha * 0.25})`);
      grad.addColorStop(0.45, `rgba(224, 242, 254, ${alpha})`);
      grad.addColorStop(1, `rgba(255, 255, 255, ${alpha})`);

      ctx.strokeStyle = grad;
      ctx.lineWidth = width;
      ctx.shadowColor = 'rgba(186, 230, 253, 0.75)';
      ctx.shadowBlur = 8;

      ctx.beginPath();
      ctx.moveTo(-r * 0.85 * scaleX, yOff + curlDir * r * 0.08);
      ctx.bezierCurveTo(
        -r * 0.25 * scaleX, yOff - curlDir * r * 0.22,
        r * 0.35 * scaleX, yOff + curlDir * r * 0.12,
        r * 0.62 * scaleX, yOff - curlDir * r * 0.12
      );
      // Curled wind spiral tip
      ctx.bezierCurveTo(
        r * 0.86 * scaleX, yOff - curlDir * r * 0.34,
        r * 0.56 * scaleX, yOff - curlDir * r * 0.62,
        r * 0.32 * scaleX, yOff - curlDir * r * 0.42
      );
      ctx.bezierCurveTo(
        r * 0.18 * scaleX, yOff - curlDir * r * 0.30,
        r * 0.34 * scaleX, yOff - curlDir * r * 0.18,
        r * 0.44 * scaleX, yOff - curlDir * r * 0.26
      );
      ctx.stroke();
    };

    // Upper gust curling up
    drawGust(-r * 0.22, r * 0.17, 1.0, 1, 0.96);
    // Middle sweeping gust
    drawGust(r * 0.12, r * 0.19, 1.04, -1, 0.92);
    // Lower delicate gust
    drawGust(r * 0.44, r * 0.12, 0.82, -1, 0.78);

    // Floating air motes
    const drift = Math.sin(time * 0.008 + seed) * r * 0.1;
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.arc(-r * 0.52 + drift, -r * 0.52, r * 0.06, 0, Math.PI * 2);
    ctx.arc(r * 0.62 - drift, r * 0.52, r * 0.05, 0, Math.PI * 2);
    ctx.arc(-r * 0.15 + drift * 0.6, r * 0.68, r * 0.045, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // 4: HOJAS — Hoja botánica real con nervaduras, brillo solar, tallo y gotita de rocío
  drawLeafGem(ctx, r, time, seed) {
    const gentleSway = Math.sin(time * 0.004 + seed) * 0.05;
    ctx.save();
    ctx.rotate(gentleSway);

    // Secondary smaller companion leaf tucked behind the lower-right base
    ctx.save();
    ctx.translate(r * 0.16, r * 0.22);
    ctx.rotate(0.55);
    const subGrad = ctx.createLinearGradient(-r * 0.4, -r * 0.4, r * 0.4, r * 0.4);
    subGrad.addColorStop(0, '#36b84f');
    subGrad.addColorStop(1, '#0c471b');
    ctx.fillStyle = subGrad;
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, r * 0.35);
    ctx.bezierCurveTo(-r * 0.45, -r * 0.15, r * 0.1, -r * 0.55, r * 0.55, -r * 0.45);
    ctx.bezierCurveTo(r * 0.52, r * 0.05, r * 0.12, r * 0.48, -r * 0.35, r * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Stem (petiole) at bottom-left
    ctx.strokeStyle = '#4ea832';
    ctx.lineWidth = r * 0.13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.88, r * 0.88);
    ctx.quadraticCurveTo(-r * 0.68, r * 0.68, -r * 0.52, r * 0.52);
    ctx.stroke();

    // Main leaf silhouette: upper-left sunlit half + lower-right shaded half for 3D fold
    const leafPath = () => {
      ctx.beginPath();
      ctx.moveTo(-r * 0.58, r * 0.58); // base
      ctx.bezierCurveTo(-r * 0.92, -r * 0.12, -r * 0.22, -r * 0.94, r * 0.86, -r * 0.88); // pointed tip
      ctx.bezierCurveTo(r * 0.84, r * 0.14, r * 0.18, r * 0.92, -r * 0.58, r * 0.58); // lower belly
      ctx.closePath();
    };

    // Base lush emerald gradient
    const leafGrad = ctx.createLinearGradient(-r * 0.7, -r * 0.7, r * 0.7, r * 0.7);
    leafGrad.addColorStop(0, '#9bf567');
    leafGrad.addColorStop(0.38, '#38c74b');
    leafGrad.addColorStop(0.75, '#198732');
    leafGrad.addColorStop(1, '#0a4719');

    leafPath();
    ctx.fillStyle = leafGrad;
    ctx.fill();

    // Clip to leaf for 3D half-blade shading & botanical veins
    ctx.save();
    ctx.shadowColor = 'transparent';
    leafPath();
    ctx.clip();

    // Lower-right half-blade darker fold shading
    ctx.fillStyle = 'rgba(6, 48, 16, 0.32)';
    ctx.beginPath();
    ctx.moveTo(-r * 0.58, r * 0.58);
    ctx.quadraticCurveTo(r * 0.08, -r * 0.08, r * 0.86, -r * 0.88);
    ctx.lineTo(r * 1.1, r * 1.1);
    ctx.closePath();
    ctx.fill();

    // Sunlit upper-left blade sheen
    const sheen = ctx.createRadialGradient(-r * 0.22, -r * 0.24, r * 0.05, -r * 0.15, -r * 0.18, r * 0.65);
    sheen.addColorStop(0, 'rgba(225, 255, 175, 0.52)');
    sheen.addColorStop(1, 'rgba(180, 255, 130, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // Central midrib vein
    ctx.strokeStyle = 'rgba(210, 255, 165, 0.85)';
    ctx.lineWidth = r * 0.085;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.56, r * 0.56);
    ctx.quadraticCurveTo(r * 0.05, -r * 0.05, r * 0.76, -r * 0.78);
    ctx.stroke();

    // Delicate branching lateral veins
    ctx.strokeStyle = 'rgba(195, 250, 150, 0.58)';
    ctx.lineWidth = r * 0.042;
    const veins = [
      { t: 0.25, len: 0.42 },
      { t: 0.48, len: 0.48 },
      { t: 0.70, len: 0.36 }
    ];
    for (const v of veins) {
      const mx = -r * 0.56 + (r * 1.32) * v.t;
      const my = r * 0.56 - (r * 1.34) * v.t;
      // Upper-left vein
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.quadraticCurveTo(mx - r * v.len * 0.35, my - r * v.len * 0.55, mx - r * v.len * 0.18, my - r * v.len * 0.92);
      ctx.stroke();
      // Lower-right vein
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.quadraticCurveTo(mx + r * v.len * 0.55, my + r * v.len * 0.35, mx + r * v.len * 0.92, my + r * v.len * 0.18);
      ctx.stroke();
    }

    // Tiny glistening dewdrop sitting on the leaf
    ctx.fillStyle = 'rgba(220, 252, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.22, -r * 0.14, r * 0.13, r * 0.10, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.17, r * 0.04, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Crisp organic leaf rim
    ctx.shadowColor = 'transparent';
    leafPath();
    ctx.strokeStyle = 'rgba(170, 250, 130, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
  }

  // PRISMA ELEMENTAL (Hypercube — Match 5)
  drawHypercube(ctx, r, time) {
    const t = time * 0.004;

    const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.38);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    glow.addColorStop(0.45, 'rgba(165, 180, 252, 0.55)');
    glow.addColorStop(1, 'rgba(100, 120, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2);
    ctx.fill();

    const colors = ['#ff5722', '#29b6f6', '#c9925c', '#e0f2fe', '#4ade80'];
    for (let i = 0; i < colors.length; i++) {
      ctx.save();
      ctx.rotate(t * (i % 2 === 0 ? 1 : -1.15) + (i * Math.PI) / colors.length);
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.92, r * 0.4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const core = ctx.createRadialGradient(-r * 0.18, -r * 0.18, r * 0.05, 0, 0, r * 0.58);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.5, '#ffe89e');
    core.addColorStop(1, '#7c3aed');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.54, 0, Math.PI * 2);
    ctx.fill();
  }
}

window.ELEMENTS = ELEMENTS;
window.ElementalRenderer = ElementalRenderer;
