import * as Phaser from 'phaser';

// ============================================================
//  棋盘常量
// ============================================================
const COLS = 8;
const ROWS = 8;
const CELL_SIZE = 38;
const GRID_X = 28;
const GRID_Y = 160;

// ============================================================
//  格子类型
// ============================================================
const TILE_NORMAL = 0;
const TILE_BLOCK  = 1;

// ============================================================
//  配色
// ============================================================
const COLOR_NORMAL        = 0xF5E6C8;
const COLOR_BLOCK         = 0x7A6B5B;
const COLOR_LINE          = 0xC4B5A5;
const COLOR_HIGHLIGHT     = 0xFF6B35;
const COLOR_SEPARATOR     = 0xC4B5A5;
const COLOR_PLAYER        = 0x4A90D9;
const COLOR_ENEMY         = 0xC0392B;
const COLOR_HP_BG         = 0x555555;
const COLOR_HP_HIGH       = 0x4CAF50;
const COLOR_HP_MID        = 0xFF9800;
const COLOR_HP_LOW        = 0xF44336;
const COLOR_MOVE_RANGE    = 0x4DD0E1;
const COLOR_MOVE_BORDER   = 0x26C6DA;
const COLOR_ATTACK_RANGE  = 0xFFCDD2;
const COLOR_ATTACK_BORDER = 0xE57373;
const COLOR_ATTACK_TARGET = 0xFF4444;
const COLOR_ACTED         = 0x9E9E9E;
const COLOR_THREAT_RANGE  = 0xCE93D8;   // 紫红色（威胁范围）
const COLOR_THREAT_BORDER = 0xAB47BC;

// ============================================================
//  单位圆半径
// ============================================================
const UNIT_RADIUS = 14;


export default class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
  }

  // ==========================================================
  //  初始化地图数据
  // ==========================================================
  initMapData() {
    this.mapData = [
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 1, 0, 0, 0, 0, 1, 0],
      [0, 1, 0, 0, 0, 0, 1, 0],
      [0, 0, 0, 1, 1, 0, 0, 0],
      [0, 0, 0, 1, 1, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0],
    ];
    this.selectedCol = -1;
    this.selectedRow = -1;
  }

  // ==========================================================
  //  初始化单位数据
  // ==========================================================
  initUnits() {
    this.units = [
      { id: 'shaoye', name: '少将军', side: 'player',
        col: 1, row: 6, hp: 24, maxHp: 24, atk: 7, def: 3,
        move: 3, range: 1, label: '将' },
      { id: 'bowman', name: '青衣弓手', side: 'player',
        col: 3, row: 6, hp: 16, maxHp: 16, atk: 6, def: 1,
        move: 3, range: 2, label: '弓' },
      { id: 'shield', name: '重盾卫', side: 'player',
        col: 5, row: 6, hp: 30, maxHp: 30, atk: 5, def: 5,
        move: 2, range: 1, label: '盾' },
      { id: 'enemy_sword', name: '敌军刀兵', side: 'enemy',
        col: 1, row: 1, hp: 18, maxHp: 18, atk: 5, def: 2,
        move: 2, range: 1, label: '刀' },
      { id: 'enemy_bow', name: '敌军弓兵', side: 'enemy',
        col: 6, row: 1, hp: 14, maxHp: 14, atk: 5, def: 1,
        move: 2, range: 2, label: '弓' },
      { id: 'enemy_boss', name: '敌军小头目', side: 'enemy',
        col: 4, row: 3, hp: 24, maxHp: 24, atk: 6, def: 3,
        move: 2, range: 1, label: '头' },
    ];
    for (const u of this.units) u.hasActed = false;

    this.selectedUnit         = null;
    this.selectedMoveCells    = null;
    this.selectedAttackCells  = null;
    this.attackTargetMarkers  = null;
    this.pendingAttackTarget  = null;   // 待确认的攻击目标
    this.battleLogs           = [];     // 战斗日志
    this.showingThreat        = false;  // 威胁范围开关
  }

  // ==========================================================
  //  像素 ↔ 格子 转换
  // ==========================================================
  cellToPixel(col, row) {
    return { x: GRID_X + col * CELL_SIZE, y: GRID_Y + row * CELL_SIZE };
  }
  pixelToCell(px, py) {
    return {
      col: Math.floor((px - GRID_X) / CELL_SIZE),
      row: Math.floor((py - GRID_Y) / CELL_SIZE),
    };
  }
  cellCenter(col, row) {
    return {
      cx: GRID_X + col * CELL_SIZE + CELL_SIZE / 2,
      cy: GRID_Y + row * CELL_SIZE + CELL_SIZE / 2,
    };
  }
  isInBounds(col, row) {
    return col >= 0 && col < COLS && row >= 0 && row < ROWS;
  }
  getUnitAtCell(col, row) {
    return this.units.find(u => u.col === col && u.row === row) || null;
  }

  // ==========================================================
  //  绘制棋盘
  // ==========================================================
  drawCell(graphics, col, row, tileType) {
    const { x, y } = this.cellToPixel(col, row);
    graphics.fillStyle(tileType === TILE_BLOCK ? COLOR_BLOCK : COLOR_NORMAL);
    graphics.fillRect(x, y, CELL_SIZE, CELL_SIZE);
    graphics.lineStyle(1, COLOR_LINE);
    graphics.strokeRect(x, y, CELL_SIZE, CELL_SIZE);
  }
  drawBoard() {
    if (this.boardGraphics) this.boardGraphics.destroy();
    this.boardGraphics = this.add.graphics();
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        this.drawCell(this.boardGraphics, c, r, this.mapData[r][c]);
  }

  // ==========================================================
  //  高亮
  // ==========================================================
  highlightCell(col, row) {
    if (this.highlightGraphics) this.highlightGraphics.destroy();
    this.highlightGraphics = this.add.graphics();
    const { x, y } = this.cellToPixel(col, row);
    this.highlightGraphics.lineStyle(3, COLOR_HIGHLIGHT);
    this.highlightGraphics.strokeRect(x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4);
  }
  clearHighlight() {
    if (this.highlightGraphics) { this.highlightGraphics.destroy(); this.highlightGraphics = null; }
  }

  // ==========================================================
  //  格子判断
  // ==========================================================
  isWalkableCell(col, row) {
    if (!this.isInBounds(col, row)) return false;
    if (this.mapData[row][col] === TILE_BLOCK) return false;
    if (this.getUnitAtCell(col, row)) return false;
    return true;
  }
  isCellInMoveRange(col, row) {
    if (!this.selectedMoveCells) return false;
    return this.selectedMoveCells.some(c => c.col === col && c.row === row);
  }
  isCellInAttackRange(col, row) {
    if (!this.selectedAttackCells) return false;
    return this.selectedAttackCells.some(c => c.col === col && c.row === row);
  }
  isInAttackPhase() {
    return this.selectedUnit && this.selectedAttackCells
        && this.selectedAttackCells.length > 0;
  }

  // ==========================================================
  //  BFS 移动范围
  // ==========================================================
  calculateMoveRange(unit) {
    const reachable = [], visited = new Set();
    const queue = [{ col: unit.col, row: unit.row, dist: 0 }];
    visited.add(`${unit.col},${unit.row}`);
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    while (queue.length > 0) {
      const { col, row, dist } = queue.shift();
      if (dist > 0) reachable.push({ col, row });
      if (dist >= unit.move) continue;
      for (const [dc, dr] of dirs) {
        const nc = col + dc, nr = row + dr;
        if (!visited.has(`${nc},${nr}`) && this.isWalkableCell(nc, nr)) {
          visited.add(`${nc},${nr}`);
          queue.push({ col: nc, row: nr, dist: dist + 1 });
        }
      }
    }
    return reachable;
  }
  drawMoveRange(cells) {
    this.clearMoveHighlights();
    if (cells.length === 0) return;
    this.moveRangeGraphics = this.add.graphics();
    for (const { col, row } of cells) {
      const { x, y } = this.cellToPixel(col, row);
      this.moveRangeGraphics.fillStyle(COLOR_MOVE_RANGE, 0.35);
      this.moveRangeGraphics.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
      this.moveRangeGraphics.lineStyle(1, COLOR_MOVE_BORDER, 0.6);
      this.moveRangeGraphics.strokeRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
    }
  }
  clearMoveHighlights() {
    if (this.moveRangeGraphics) { this.moveRangeGraphics.destroy(); this.moveRangeGraphics = null; }
  }

  // ==========================================================
  //  攻击范围
  // ==========================================================
  calculateAttackRange(unit) {
    const cells = [];
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const d = Math.abs(c - unit.col) + Math.abs(r - unit.row);
        if (d >= 1 && d <= unit.range) cells.push({ col: c, row: r });
      }
    return cells;
  }
  drawAttackRange(cells) {
    this.clearAttackHighlights();
    if (cells.length === 0) return;
    this.attackRangeGraphics = this.add.graphics();
    for (const { col, row } of cells) {
      const { x, y } = this.cellToPixel(col, row);
      this.attackRangeGraphics.fillStyle(COLOR_ATTACK_RANGE, 0.35);
      this.attackRangeGraphics.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
      this.attackRangeGraphics.lineStyle(1, COLOR_ATTACK_BORDER, 0.6);
      this.attackRangeGraphics.strokeRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
    }
  }
  clearAttackHighlights() {
    if (this.attackRangeGraphics) { this.attackRangeGraphics.destroy(); this.attackRangeGraphics = null; }
  }
  highlightAttackTargets(unit, attackCells) {
    this.clearAttackTargetMarkers();
    this.attackTargetMarkers = [];
    for (const enemy of this.units) {
      if (enemy.side !== 'enemy') continue;
      if (attackCells.some(c => c.col === enemy.col && c.row === enemy.row)) {
        const g = this.add.graphics();
        const { cx, cy } = this.cellCenter(enemy.col, enemy.row);
        g.lineStyle(2.5, COLOR_ATTACK_TARGET);
        g.strokeCircle(cx, cy, UNIT_RADIUS + 4);
        this.attackTargetMarkers.push(g);
      }
    }
  }
  clearAttackTargetMarkers() {
    if (this.attackTargetMarkers) {
      this.attackTargetMarkers.forEach(g => g.destroy());
      this.attackTargetMarkers = null;
    }
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          通 用 范 围 计 算                           ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================

  // ── 计算任意单位的可移动范围（独立于 selectedUnit） ──
  getReachableCellsForUnit(unit) {
    const cells = [];
    const visited = new Set();
    const queue = [{ col: unit.col, row: unit.row, dist: 0 }];
    visited.add(`${unit.col},${unit.row}`);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    while (queue.length > 0) {
      const { col, row, dist } = queue.shift();
      // 包含当前位置（可原地攻击）
      cells.push({ col, row });
      if (dist >= unit.move) continue;
      for (const [dc, dr] of dirs) {
        const nc = col + dc, nr = row + dr;
        const key = `${nc},${nr}`;
        if (!visited.has(key) && this.isWalkableCell(nc, nr)) {
          visited.add(key);
          queue.push({ col: nc, row: nr, dist: dist + 1 });
        }
      }
    }
    return cells;
  }

  // ── 从任意位置计算攻击范围（曼哈顿距离） ──
  getAttackCellsFromPosition(unit, col, row) {
    const cells = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const dist = Math.abs(c - col) + Math.abs(r - row);
        if (dist >= 1 && dist <= unit.range) {
          cells.push({ col: c, row: r });
        }
      }
    }
    return cells;
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          威 胁 范 围（修复后）                       ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  toggleThreatRange() {
    if (this.showingThreat) {
      this.clearThreatRange();
    } else {
      this.drawThreatRange();
    }
  }

  drawThreatRange() {
    // 先清理旧的 graphics（不调 clearThreatRange，避免状态混乱）
    if (this.threatRangeGraphics) {
      this.threatRangeGraphics.destroy();
      this.threatRangeGraphics = null;
    }
    this.threatRangeGraphics = this.add.graphics();

    // 用 Set 去重
    const drawSet = new Set();

    for (const enemy of this.units) {
      if (enemy.side !== 'enemy') continue;

      // ① 计算该敌人的所有可移动格子
      const reachable = this.getReachableCellsForUnit(enemy);

      // ② 对每个可移动格子计算攻击范围，合并
      for (const rc of reachable) {
        const attacks = this.getAttackCellsFromPosition(enemy, rc.col, rc.row);
        for (const ac of attacks) {
          drawSet.add(`${ac.col},${ac.row}`);
        }
      }
    }

    // ③ 绘制合并后的威胁范围
    for (const key of drawSet) {
      const [col, row] = key.split(',').map(Number);
      const { x, y } = this.cellToPixel(col, row);
      this.threatRangeGraphics.fillStyle(COLOR_THREAT_RANGE, 0.3);
      this.threatRangeGraphics.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
      this.threatRangeGraphics.lineStyle(1, COLOR_THREAT_BORDER, 0.5);
      this.threatRangeGraphics.strokeRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
    }

    // 状态标记 + 按钮文字
    this.showingThreat = true;
    if (this.threatBtn) this.threatBtn.setText('隐藏威胁');
  }

  clearThreatRange() {
    if (this.threatRangeGraphics) {
      this.threatRangeGraphics.destroy();
      this.threatRangeGraphics = null;
    }
    this.showingThreat = false;
    if (this.threatBtn) this.threatBtn.setText('显示威胁');
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          攻 击 确 认 系 统                           ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  showAttackConfirm(target) {
    this.pendingAttackTarget = target;
    this.hideAttackConfirmUI();   // 先清除旧的

    this.infoLine1.setText(`是否攻击 ${target.name}？`);
    this.infoLine1.setColor('#C0392B');

    // 「攻击」按钮
    this.attackBtnBg = this.add.graphics();
    this.attackBtnBg.fillStyle(0xC0392B);
    this.attackBtnBg.fillRoundedRect(110, 548, 64, 26, 6);
    this.attackBtn = this.add.text(142, 561, '攻击', {
      fontFamily: '"Microsoft YaHei", sans-serif', fontSize: '14px',
      color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive();
    this.attackBtn.on('pointerdown', () => this.confirmAttack());

    // 「取消」按钮
    this.cancelBtnBg = this.add.graphics();
    this.cancelBtnBg.fillStyle(0x888888);
    this.cancelBtnBg.fillRoundedRect(186, 548, 64, 26, 6);
    this.cancelBtn = this.add.text(218, 561, '取消', {
      fontFamily: '"Microsoft YaHei", sans-serif', fontSize: '14px',
      color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive();
    this.cancelBtn.on('pointerdown', () => this.cancelAttack());

    this.setHint('请点击「攻击」确认，或点击「取消」', '#C0392B');
  }
  hideAttackConfirm() {
    this.pendingAttackTarget = null;
    this.hideAttackConfirmUI();
    // 保留攻击范围和 infoLine1 的单位属性
  }
  hideAttackConfirmUI() {
    if (this.attackBtn) { this.attackBtn.destroy(); this.attackBtn = null; }
    if (this.attackBtnBg) { this.attackBtnBg.destroy(); this.attackBtnBg = null; }
    if (this.cancelBtn) { this.cancelBtn.destroy(); this.cancelBtn = null; }
    if (this.cancelBtnBg) { this.cancelBtnBg.destroy(); this.cancelBtnBg = null; }
  }
  confirmAttack() {
    if (!this.pendingAttackTarget || !this.selectedUnit) return;
    const target = this.pendingAttackTarget;
    this.hideAttackConfirm();
    this.attackUnit(this.selectedUnit, target);
  }
  cancelAttack() {
    const unit = this.selectedUnit;
    this.hideAttackConfirm();
    // 恢复攻击阶段显示
    this.infoLine1.setText(`${unit.name} | 我方 | HP ${unit.hp}/${unit.maxHp}`);
    this.infoLine1.setColor('#4A90D9');
    this.setHint('请选择攻击目标，或点击空格放弃攻击', '#8a8a8a');
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          战 斗 日 志                                 ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  addBattleLog(text) {
    this.battleLogs.push(text);
    if (this.battleLogs.length > 4) this.battleLogs.shift();
    this.updateBattleLogUI();
  }
  updateBattleLogUI() {
    if (this.logLines) this.logLines.forEach(t => t.destroy());
    this.logLines = [];
    const baseY = 578;
    for (let i = 0; i < this.battleLogs.length; i++) {
      const t = this.add.text(180, baseY + i * 14, this.battleLogs[i], {
        fontFamily: '"Microsoft YaHei", sans-serif', fontSize: '11px', color: '#8a8a8a',
      }).setOrigin(0.5);
      this.logLines.push(t);
    }
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          操 作 提 示                                 ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  setHint(text, color) {
    if (this.hintText) {
      this.hintText.setText(text);
      this.hintText.setColor(color || '#8a8a8a');
    }
  }

  // ==========================================================
  //  伤害 & 特效 & 死亡
  // ==========================================================
  calculateDamage(attacker, defender) {
    return Math.max(1, attacker.atk - defender.def);
  }
  playHitEffect(unit) {
    const { cx, cy } = this.cellCenter(unit.col, unit.row);
    const f1 = this.add.graphics();
    f1.fillStyle(0xFFFFFF, 0.7);
    f1.fillCircle(cx, cy, UNIT_RADIUS + 3);
    this.time.delayedCall(80, () => {
      f1.destroy();
      const f2 = this.add.graphics();
      f2.fillStyle(0xFF4444, 0.5);
      f2.fillCircle(cx, cy, UNIT_RADIUS + 3);
      this.time.delayedCall(80, () => f2.destroy());
    });
  }
  removeDeadUnit(unit) {
    const idx = this.units.indexOf(unit);
    if (idx !== -1) this.units.splice(idx, 1);
  }

  // ── 通用攻击执行 ──
  executeAttack(attacker, defender, markActed = true) {
    const damage = this.calculateDamage(attacker, defender);
    defender.hp = Math.max(0, defender.hp - damage);
    const isDead = defender.hp <= 0;

    this.playHitEffect(defender);
    if (isDead) this.removeDeadUnit(defender);
    if (markActed) this.markUnitActed(attacker);
    this.clearUnitHighlight();
    this.drawUnits();

    return { damage, isDead };
  }

  // ── 玩家攻击 ──
  attackUnit(attacker, defender) {
    const { damage, isDead } = this.executeAttack(attacker, defender, true);
    this.deselectUnit();

    // 战斗日志
    this.addBattleLog(`${attacker.name} → ${defender.name}，${damage} 点伤害`);
    if (isDead) {
      this.addBattleLog(`${defender.name} 被击败`);
    } else {
      this.addBattleLog(`${defender.name} HP：${defender.hp}/${defender.maxHp}`);
    }

    this.showBattleResult(attacker, defender, damage, isDead);
    if (isDead) this.checkBattleEnd();
    else this.setHint('请选择下一个单位行动', '#8a8a8a');
  }

  showBattleResult(attacker, defender, damage, isDead) {
    if (isDead) {
      this.infoLine1.setText(`${attacker.name} 击败了 ${defender.name}`);
      this.infoLine1.setColor('#C0392B');
      this.infoLine2.setText(`造成 ${damage} 点伤害 💥`);
      this.infoLine2.setColor('#3a3a3a');
      this.infoLine3.setText('');
    } else {
      this.infoLine1.setText(`${attacker.name} 攻击 ${defender.name}，造成 ${damage} 点伤害`);
      this.infoLine1.setColor('#3a3a3a');
      this.infoLine2.setText(`${defender.name} HP：${defender.hp}/${defender.maxHp}`);
      this.infoLine2.setColor('#C0392B');
      this.infoLine3.setText('');
    }
  }

  // ==========================================================
  //  绘制单位
  // ==========================================================
  drawUnit(graphics, unit) {
    const { cx, cy } = this.cellCenter(unit.col, unit.row);
    const barW = 24, barH = 3, barX = cx - barW/2, barY = cy - UNIT_RADIUS - 7;
    graphics.fillStyle(COLOR_HP_BG);
    graphics.fillRect(barX, barY, barW, barH);
    const ratio = unit.hp / unit.maxHp;
    let hpC;
    if (ratio > 0.5) hpC = COLOR_HP_HIGH;
    else if (ratio > 0.25) hpC = COLOR_HP_MID;
    else hpC = COLOR_HP_LOW;
    graphics.fillStyle(hpC);
    graphics.fillRect(barX, barY, barW * ratio, barH);

    const cc = unit.hasActed ? COLOR_ACTED
      : (unit.side === 'player' ? COLOR_PLAYER : COLOR_ENEMY);
    graphics.fillStyle(cc);
    graphics.fillCircle(cx, cy, UNIT_RADIUS);
    graphics.lineStyle(1.5, 0x333333);
    graphics.strokeCircle(cx, cy, UNIT_RADIUS);

    return this.add.text(cx, cy + 1, unit.label, {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '14px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5);
  }
  drawUnits() {
    if (this.unitGraphics) this.unitGraphics.destroy();
    if (this.unitLabels) this.unitLabels.forEach(t => t.destroy());
    this.unitGraphics = this.add.graphics();
    this.unitLabels = [];
    for (const unit of this.units) {
      this.unitLabels.push(this.drawUnit(this.unitGraphics, unit));
    }
  }

  // ==========================================================
  //  单位光环 / 选中
  // ==========================================================
  highlightUnit(unit) {
    if (this.unitSelectGraphics) this.unitSelectGraphics.destroy();
    this.unitSelectGraphics = this.add.graphics();
    const { cx, cy } = this.cellCenter(unit.col, unit.row);
    this.unitSelectGraphics.lineStyle(2.5, 0xFFD700);
    this.unitSelectGraphics.strokeCircle(cx, cy, UNIT_RADIUS + 3);
  }
  clearUnitHighlight() {
    if (this.unitSelectGraphics) { this.unitSelectGraphics.destroy(); this.unitSelectGraphics = null; }
  }
  selectUnit(unit) {
    this.selectedUnit = unit;
    this.selectedAttackCells = null;
    this.clearAttackHighlights();
    this.clearAttackTargetMarkers();
    this.hideAttackConfirm();
    if (unit.hasActed) {
      this.selectedMoveCells = null;
      this.clearUnitHighlight();
      this.clearMoveHighlights();
    } else {
      this.selectedMoveCells = this.calculateMoveRange(unit);
      this.clearUnitHighlight();
      this.highlightUnit(unit);
      this.drawMoveRange(this.selectedMoveCells);
      this.setHint('请选择移动位置，或再次点击单位原地待命', '#8a8a8a');
    }
  }
  deselectUnit() {
    this.selectedUnit = null;
    this.selectedMoveCells = null;
    this.selectedAttackCells = null;
    this.clearUnitHighlight();
    this.clearMoveHighlights();
    this.clearAttackHighlights();
    this.clearAttackTargetMarkers();
    this.hideAttackConfirm();
  }
  markUnitActed(unit) { unit.hasActed = true; }

  // ── 放弃攻击 ──
  endActionWithoutAttack(unit) {
    this.markUnitActed(unit);
    this.clearUnitHighlight();
    this.drawUnits();
    this.deselectUnit();
    this.infoLine1.setText(`${unit.name} 结束行动`);
    this.infoLine1.setColor('#3a3a3a');
    this.infoLine2.setText('');
    this.infoLine3.setText('');
    this.setHint('请选择下一个单位行动', '#8a8a8a');
  }
  enterAttackPhase(unit, message) {
    this.selectedMoveCells = null;
    this.clearMoveHighlights();
    this.selectedAttackCells = this.calculateAttackRange(unit);
    this.drawAttackRange(this.selectedAttackCells);
    this.highlightAttackTargets(unit, this.selectedAttackCells);
    this.setHint(message, '#8a8a8a');
  }
  moveSelectedUnitTo(col, row) {
    const unit = this.selectedUnit;
    unit.col = col; unit.row = row;
    this.clearUnitHighlight();
    this.drawUnits();
    this.showMoveResult(unit, col, row);
    this.enterAttackPhase(unit, '请选择攻击目标，或点击空格放弃攻击');
  }

  // ── 底部信息 ──
  showMoveResult(unit, col, row) {
    this.infoLine1.setText(`${unit.name} 移动到：(${col}, ${row})`);
    this.infoLine1.setColor('#3a3a3a');
    this.infoLine2.setText('');
    this.infoLine3.setText('');
  }
  showUnitInfo(unit) {
    const sn = unit.side === 'player' ? '我方' : '敌方';
    const sc = unit.side === 'player' ? '#4A90D9' : '#C0392B';
    this.infoLine1.setText(`${unit.name} | ${sn} | HP ${unit.hp}/${unit.maxHp}`);
    this.infoLine1.setColor(sc);
    this.infoLine2.setText(`ATK ${unit.atk} | DEF ${unit.def} | MOVE ${unit.move} | RANGE ${unit.range}`);
    this.infoLine2.setColor('#3a3a3a');
    this.infoLine3.setText(`位置：(${unit.col}, ${unit.row})`);
    this.infoLine3.setColor('#6a6a6a');
  }
  showCellInfo(col, row) {
    const tn = this.mapData[row][col] === TILE_BLOCK ? '障碍' : '平地';
    this.infoLine1.setText(`当前格子：${col}, ${row}（${tn}）`);
    this.infoLine1.setColor('#3a3a3a');
    this.infoLine2.setText('');
    this.infoLine3.setText('');
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          点 击 处 理                                 ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  handleClick(pointer) {
    if (this.currentTurn !== 'player' || this.isGameOver) return;

    const { col, row } = this.pixelToCell(pointer.x, pointer.y);
    if (!this.isInBounds(col, row)) return;

    this.selectedCol = col;
    this.selectedRow = row;
    this.highlightCell(col, row);
    const unit = this.getUnitAtCell(col, row);

    if (unit) {
      // ── 点击了单位 ──
      if (unit.side === 'player') {
        if (unit.hasActed) {
          this.deselectUnit();
          this.showUnitInfo(unit);
          this.infoLine2.setText('该单位本回合已行动');
          this.infoLine2.setColor('#8a8a8a');
          this.setHint('该单位本回合已行动', '#8a8a8a');
        } else if (this.selectedUnit === unit) {
          this.hideAttackConfirm();
          this.enterAttackPhase(unit, '请选择攻击目标，或点击空格放弃攻击');
        } else if (this.isInAttackPhase()) {
          this.infoLine2.setText('请先完成当前单位的攻击，或点击空格放弃攻击');
          this.infoLine2.setColor('#C0392B');
        } else {
          this.selectUnit(unit);
          this.showUnitInfo(unit);
        }
      } else {
        // ── 敌方单位 ──
        if (this.isInAttackPhase() && this.isCellInAttackRange(col, row)) {
          // 攻击范围内 → 进入确认流程（不立刻扣血）
          this.showAttackConfirm(unit);
        } else {
          this.showUnitInfo(unit);
        }
      }
    } else {
      // ── 点击空格子 ──
      if (this.pendingAttackTarget) {
        // 有等待确认的攻击目标 → 第一次点空格取消目标
        this.cancelAttack();
        return;
      }
      if (this.selectedUnit && this.selectedMoveCells
          && this.isCellInMoveRange(col, row)) {
        this.moveSelectedUnitTo(col, row);
      } else if (this.isInAttackPhase()) {
        this.endActionWithoutAttack(this.selectedUnit);
      } else {
        this.deselectUnit();
        this.showCellInfo(col, row);
        this.setHint('请选择一个我方单位', '#8a8a8a');
      }
    }
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          回 合 管 理                                 ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  startPlayerTurn() {
    this.currentTurn = 'player';
    this.resetPlayerActions();
    this.drawUnits();
    this.updateTurnUI();
    this.updateEndTurnBtn(true);
    this.addBattleLog('── 玩家回合 开始 ──');
    this.infoLine1.setText('你的回合，请选择单位行动');
    this.infoLine1.setColor('#3a3a3a');
    this.infoLine2.setText('');
    this.infoLine3.setText('');
    this.setHint('请选择一个我方单位', '#8a8a8a');
    this.clearThreatRange();
  }
  resetPlayerActions() {
    for (const u of this.units) {
      if (u.side === 'player') u.hasActed = false;
    }
  }
  endPlayerTurn() {
    if (this.currentTurn !== 'player' || this.isGameOver) return;
    this.deselectUnit();
    this.clearHighlight();
    this.clearThreatRange();
    this.updateEndTurnBtn(false);
    this.startEnemyTurn();
  }
  startEnemyTurn() {
    this.currentTurn = 'enemy';
    this.updateTurnUI();
    this.addBattleLog('── 敌方回合 开始 ──');
    this.infoLine1.setText('敌方行动中……');
    this.infoLine1.setColor('#C0392B');
    this.infoLine2.setText('');
    this.infoLine3.setText('');
    this.setHint('敌方行动中……', '#C0392B');
    this.time.delayedCall(300, () => this.runEnemyTurn());
  }
  runEnemyTurn() {
    const enemies = this.units.filter(u => u.side === 'enemy');
    this.processEnemyAI(0, enemies);
  }
  processEnemyAI(index, enemies) {
    if (this.isGameOver) return;
    if (index >= enemies.length) {
      this.time.delayedCall(300, () => this.finishEnemyTurn());
      return;
    }
    const enemy = enemies[index];
    this.infoLine2.setText(`敌方行动：${enemy.name}`);
    this.infoLine2.setColor('#C0392B');
    this.enemyTakeAction(enemy);
    this.time.delayedCall(450, () => this.processEnemyAI(index + 1, enemies));
  }
  enemyTakeAction(enemy) {
    const target = this.findNearestPlayerUnit(enemy);
    if (!target) return;

    const attackCells = this.calculateAttackRange(enemy);
    if (attackCells.some(c => c.col === target.col && c.row === target.row)) {
      this.enemyAttack(enemy, target);
      return;
    }

    const moveCells = this.calculateMoveRange(enemy);
    if (moveCells.length === 0) return;

    let best = null, bestD = Infinity;
    for (const cell of moveCells) {
      const d = Math.abs(cell.col - target.col) + Math.abs(cell.row - target.row);
      if (d < bestD) { bestD = d; best = cell; }
    }
    if (!best) return;

    enemy.col = best.col; enemy.row = best.row;
    this.drawUnits();
    this.time.delayedCall(150, () => {});

    const newCells = this.calculateAttackRange(enemy);
    if (newCells.some(c => c.col === target.col && c.row === target.row)) {
      this.enemyAttack(enemy, target);
    }
  }
  enemyAttack(enemy, target) {
    const { damage, isDead } = this.executeAttack(enemy, target, false);
    this.infoLine3.setText(`${enemy.name} 攻击 ${target.name}，${damage} 点伤害`);
    this.infoLine3.setColor('#C0392B');
    this.addBattleLog(`${enemy.name} → ${target.name}，${damage} 点伤害`);
    if (isDead) {
      this.addBattleLog(`${target.name} 被击败`);
      this.checkBattleEnd();
    }
  }
  findNearestPlayerUnit(enemy) {
    const players = this.units.filter(u => u.side === 'player');
    if (players.length === 0) return null;
    let nearest = players[0];
    let minD = Math.abs(nearest.col - enemy.col) + Math.abs(nearest.row - enemy.row);
    for (const p of players) {
      const d = Math.abs(p.col - enemy.col) + Math.abs(p.row - enemy.row);
      if (d < minD) { minD = d; nearest = p; }
    }
    return nearest;
  }
  finishEnemyTurn() {
    if (this.isGameOver) return;
    this.turnNumber++;
    this.clearHighlight();
    this.startPlayerTurn();
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          胜 负 判 断                                 ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  checkBattleEnd() {
    if (this.isGameOver) return;

    const shaoye = this.units.find(u => u.id === 'shaoye');
    if (!shaoye) {
      this.addBattleLog('少将军 阵亡！');
      this.showBattleEndOverlay('lose');
      return;
    }
    const enemiesAlive = this.units.filter(u => u.side === 'enemy');
    if (enemiesAlive.length === 0) {
      this.addBattleLog('敌军全部被击退！');
      this.showBattleEndOverlay('win');
    }
  }
  showBattleEndOverlay(result) {
    this.isGameOver = true;
    this.deselectUnit();
    this.clearHighlight();
    this.clearThreatRange();
    this.updateEndTurnBtn(false);
    this.hideAttackConfirmUI();

    const mask = this.add.graphics();
    mask.fillStyle(0x000000, 0.6);
    mask.fillRect(0, 0, 360, 640);

    const msg   = result === 'win' ? '胜利！敌军已被击退' : '失败！主将阵亡';
    const color = result === 'win' ? '#FFD700' : '#FF4444';
    this.add.text(180, 270, msg, {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '24px', color, fontStyle: 'bold',
    }).setOrigin(0.5);
    this.add.text(180, 310, `共 ${this.turnNumber} 回合`, {
      fontFamily: '"Microsoft YaHei", sans-serif',
      fontSize: '14px', color: '#cccccc',
    }).setOrigin(0.5);

    const btnBg = this.add.graphics();
    btnBg.fillStyle(0x4A90D9);
    btnBg.fillRoundedRect(120, 350, 120, 40, 8);
    const btn = this.add.text(180, 370, '重新开始', {
      fontFamily: '"Microsoft YaHei", sans-serif',
      fontSize: '18px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive();
    btn.on('pointerdown', () => this.scene.restart());

    this.infoLine1.setText(result === 'win' ? '战斗胜利！' : '战斗失败……');
    this.infoLine1.setColor(color);
    this.infoLine2.setText('');
    this.infoLine3.setText('');
    this.setHint(result === 'win' ? '胜利！' : '失败……', color);
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          UI 创 建                                    ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  createTopUI() {
    this.add.text(180, 32, '第一关：渡口伏兵', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '20px', color: '#3a2a1a', fontStyle: 'bold',
    }).setOrigin(0.5);

    this.turnText = this.add.text(180, 58, '', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '14px', color: '#3a3a3a',
    }).setOrigin(0.5);

    this.turnNumText = this.add.text(180, 78, '', {
      fontFamily: '"Microsoft YaHei", sans-serif',
      fontSize: '12px', color: '#8a7a6a',
    }).setOrigin(0.5);

    const g = this.add.graphics();
    g.lineStyle(1, COLOR_SEPARATOR);
    g.lineBetween(40, 100, 320, 100);
  }
  createTurnUI() {
    this.currentTurn = 'player';
    this.turnNumber  = 1;
    this.isGameOver  = false;
    this.updateTurnUI();
  }
  updateTurnUI() {
    if (!this.turnText || !this.turnNumText) return;
    const tn = this.currentTurn === 'player' ? '玩家回合' : '敌方回合';
    this.turnText.setText(`当前回合：${tn}`);
    this.turnNumText.setText(`第 ${this.turnNumber} 回合`);
  }

  // ── 结束回合按钮 ──
  createEndTurnButton() {
    this.endTurnBtnBg = this.add.graphics();
    this.endTurnBtnBg.fillStyle(0x4A90D9);
    this.endTurnBtnBg.fillRoundedRect(270, 112, 72, 26, 6);
    this.endTurnBtn = this.add.text(306, 125, '结束回合', {
      fontFamily: '"Microsoft YaHei", sans-serif',
      fontSize: '13px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive();
    this.endTurnBtn.on('pointerdown', () => this.endPlayerTurn());
  }
  updateEndTurnBtn(visible) {
    if (this.endTurnBtnBg) this.endTurnBtnBg.setVisible(visible);
    if (this.endTurnBtn) this.endTurnBtn.setVisible(visible);
  }

  // ── 威胁按钮 ──
  createThreatButton() {
    this.threatBtnBg = this.add.graphics();
    this.threatBtnBg.fillStyle(0xAB47BC);
    this.threatBtnBg.fillRoundedRect(18, 112, 72, 26, 6);
    this.threatBtn = this.add.text(54, 125, '显示威胁', {
      fontFamily: '"Microsoft YaHei", sans-serif',
      fontSize: '13px', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive();
    this.threatBtn.on('pointerdown', () => this.toggleThreatRange());
  }

  // ── 底部 UI ──
  createBottomUI() {
    // 操作提示（最顶部，小字）
    this.hintText = this.add.text(180, 470, '', {
      fontFamily: '"Microsoft YaHei", sans-serif',
      fontSize: '11px', color: '#8a8a8a',
    }).setOrigin(0.5);

    // 信息行
    this.infoLine1 = this.add.text(180, 488, '', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '14px', color: '#3a3a3a',
    }).setOrigin(0.5);
    this.infoLine2 = this.add.text(180, 510, '', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '13px', color: '#3a3a3a',
    }).setOrigin(0.5);
    this.infoLine3 = this.add.text(180, 532, '', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '13px', color: '#6a6a6a',
    }).setOrigin(0.5);

    // 战斗日志（初始为空）
    this.logLines = [];
    this.addBattleLog('欢迎来到 墨阵三国');
    this.addBattleLog('第一关：渡口伏兵');
  }

  // ==========================================================
  //  场景主入口
  // ==========================================================
  create() {
    this.cameras.main.setBackgroundColor('#F5F0E1');

    this.initMapData();
    this.initUnits();

    this.drawBoard();
    this.drawUnits();

    this.createTopUI();
    this.createEndTurnButton();
    this.createThreatButton();
    this.createBottomUI();

    this.createTurnUI();
    this.startPlayerTurn();

    this.input.on('pointerdown', (pointer) => this.handleClick(pointer));
  }
}
