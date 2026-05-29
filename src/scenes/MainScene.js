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
const COLOR_NORMAL    = 0xF5E6C8;   // 浅米色（平地）
const COLOR_BLOCK     = 0x7A6B5B;   // 深水墨色（障碍物）
const COLOR_LINE      = 0xC4B5A5;   // 浅墨色（格子线）
const COLOR_HIGHLIGHT = 0xFF6B35;   // 高亮边框
const COLOR_SEPARATOR = 0xC4B5A5;   // 分隔线
const COLOR_PLAYER    = 0x4A90D9;   // 青蓝色（我方）
const COLOR_ENEMY     = 0xC0392B;   // 暗红色（敌方）
const COLOR_HP_BG     = 0x555555;   // 血条底色
const COLOR_HP_HIGH   = 0x4CAF50;   // 血条高（>50%）
const COLOR_HP_MID    = 0xFF9800;   // 血条中（25~50%）
const COLOR_HP_LOW       = 0xF44336;   // 血条低（<25%）
const COLOR_MOVE_RANGE   = 0x4DD0E1;   // 淡青色（可移动范围）
const COLOR_MOVE_BORDER    = 0x26C6DA;   // 移动范围边框
const COLOR_ATTACK_RANGE   = 0xFFCDD2;   // 淡红色（攻击范围）
const COLOR_ATTACK_BORDER  = 0xE57373;   // 攻击范围边框
const COLOR_ATTACK_TARGET  = 0xFF4444;   // 可攻击目标标记
const COLOR_ACTED          = 0x9E9E9E;   // 已行动单位灰色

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
  //  每个单位：name side col row hp maxHp atk def move range label
  // ==========================================================
  initUnits() {
    this.units = [
      // ── 我方 ──
      {
        id: 'shaoye',
        name: '少将军',
        side: 'player',
        col: 1, row: 6,
        hp: 24, maxHp: 24,
        atk: 7, def: 3,
        move: 3, range: 1,
        label: '将',
      },
      {
        id: 'bowman',
        name: '青衣弓手',
        side: 'player',
        col: 3, row: 6,
        hp: 16, maxHp: 16,
        atk: 6, def: 1,
        move: 3, range: 2,
        label: '弓',
      },
      {
        id: 'shield',
        name: '重盾卫',
        side: 'player',
        col: 5, row: 6,
        hp: 30, maxHp: 30,
        atk: 5, def: 5,
        move: 2, range: 1,
        label: '盾',
      },

      // ── 敌方 ──
      {
        id: 'enemy_sword',
        name: '敌军刀兵',
        side: 'enemy',
        col: 1, row: 1,
        hp: 18, maxHp: 18,
        atk: 5, def: 2,
        move: 2, range: 1,
        label: '刀',
      },
      {
        id: 'enemy_bow',
        name: '敌军弓兵',
        side: 'enemy',
        col: 6, row: 1,
        hp: 14, maxHp: 14,
        atk: 5, def: 1,
        move: 2, range: 2,
        label: '弓',
      },
      {
        id: 'enemy_boss',
        name: '敌军小头目',
        side: 'enemy',
        col: 4, row: 3,
        hp: 24, maxHp: 24,
        atk: 6, def: 3,
        move: 2, range: 1,
        label: '头',
      },
    ];

    // 给所有单位添加 hasActed 标记
    for (const u of this.units) {
      u.hasActed = false;
    }

    this.selectedUnit = null;        // 当前选中的单位
    this.selectedMoveCells = null;   // 当前选中单位的可移动格子列表
    this.selectedAttackCells = null; // 当前选中单位的攻击范围格子列表
    this.attackTargetMarkers = null; // 可攻击目标的高亮标记（Graphics 数组）
  }

  // ==========================================================
  //  像素 ↔ 格子 转换
  // ==========================================================
  cellToPixel(col, row) {
    return {
      x: GRID_X + col * CELL_SIZE,
      y: GRID_Y + row * CELL_SIZE,
    };
  }

  pixelToCell(px, py) {
    return {
      col: Math.floor((px - GRID_X) / CELL_SIZE),
      row: Math.floor((py - GRID_Y) / CELL_SIZE),
    };
  }

  // ==========================================================
  //  格子中心像素坐标（放单位用）
  // ==========================================================
  cellCenter(col, row) {
    return {
      cx: GRID_X + col * CELL_SIZE + CELL_SIZE / 2,
      cy: GRID_Y + row * CELL_SIZE + CELL_SIZE / 2,
    };
  }

  // ==========================================================
  //  边界检查
  // ==========================================================
  isInBounds(col, row) {
    return col >= 0 && col < COLS && row >= 0 && row < ROWS;
  }

  // ==========================================================
  //  查找某个格子上是否有单位（返回单位对象，没有则为 null）
  // ==========================================================
  getUnitAtCell(col, row) {
    return this.units.find(u => u.col === col && u.row === row) || null;
  }

  // ==========================================================
  //  绘制单个格子
  // ==========================================================
  drawCell(graphics, col, row, tileType) {
    const { x, y } = this.cellToPixel(col, row);
    graphics.fillStyle(tileType === TILE_BLOCK ? COLOR_BLOCK : COLOR_NORMAL);
    graphics.fillRect(x, y, CELL_SIZE, CELL_SIZE);
    graphics.lineStyle(1, COLOR_LINE);
    graphics.strokeRect(x, y, CELL_SIZE, CELL_SIZE);
  }

  // ==========================================================
  //  绘制完整棋盘
  // ==========================================================
  drawBoard() {
    if (this.boardGraphics) this.boardGraphics.destroy();
    this.boardGraphics = this.add.graphics();

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        this.drawCell(this.boardGraphics, col, row, this.mapData[row][col]);
      }
    }
  }

  // ==========================================================
  //  高亮格子（粗边框）
  // ==========================================================
  highlightCell(col, row) {
    if (this.highlightGraphics) this.highlightGraphics.destroy();
    this.highlightGraphics = this.add.graphics();

    const { x, y } = this.cellToPixel(col, row);
    this.highlightGraphics.lineStyle(3, COLOR_HIGHLIGHT);
    this.highlightGraphics.strokeRect(x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4);
  }

  // ==========================================================
  //  清除高亮
  // ==========================================================
  clearHighlight() {
    if (this.highlightGraphics) {
      this.highlightGraphics.destroy();
      this.highlightGraphics = null;
    }
  }

  // ==========================================================
  //  判断格子是否可以行走（不障碍、不越界、无单位）
  // ==========================================================
  isWalkableCell(col, row) {
    // ① 越界检查
    if (!this.isInBounds(col, row)) return false;

    // ② 障碍物不能走
    if (this.mapData[row][col] === TILE_BLOCK) return false;

    // ③ 有单位占据的格子不能走（包括敌我双方）
    if (this.getUnitAtCell(col, row)) return false;

    return true;
  }

  // ==========================================================
  //  判断某个格子是否在当前单位的可移动范围内
  // ==========================================================
  isCellInMoveRange(col, row) {
    if (!this.selectedMoveCells) return false;
    return this.selectedMoveCells.some(c => c.col === col && c.row === row);
  }

  // ==========================================================
  //  判断某个格子是否在当前单位的攻击范围内
  // ==========================================================
  isCellInAttackRange(col, row) {
    if (!this.selectedAttackCells) return false;
    return this.selectedAttackCells.some(c => c.col === col && c.row === row);
  }

  // ==========================================================
  //  BFS 广度优先搜索 —— 计算单位可移动范围
  //
  //  思路：
  //  从单位所在格子出发，每次向上下左右走一步。
  //  用队列实现：取出队首 → 向四个方向扩展 → 能走的格子入队。
  //  走过的格子做标记，避免重复。
  //  距离超过 unit.move 时停止。
  // ==========================================================
  calculateMoveRange(unit) {
    const reachable = [];                           // 最终可到达的格子列表
    const visited = new Set();                       // 已访问集合（"col,row" 字符串）
    const queue = [{ col: unit.col, row: unit.row, dist: 0 }];
    visited.add(`${unit.col},${unit.row}`);

    // 四个方向：右、左、下、上
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    while (queue.length > 0) {
      const { col, row, dist } = queue.shift();

      // 起始格子不算在可移动范围内（单位已经站在上面）
      if (dist > 0) {
        reachable.push({ col, row });
      }

      // 已经用尽移动力，不再继续扩展
      if (dist >= unit.move) continue;

      // 向四个方向尝试
      for (const [dc, dr] of dirs) {
        const nextCol = col + dc;
        const nextRow = row + dr;
        const key = `${nextCol},${nextRow}`;

        if (!visited.has(key) && this.isWalkableCell(nextCol, nextRow)) {
          visited.add(key);
          queue.push({ col: nextCol, row: nextRow, dist: dist + 1 });
        }
      }
    }

    return reachable;
  }

  // ==========================================================
  //  在棋盘上绘制可移动范围（淡青色半透明方块）
  // ==========================================================
  drawMoveRange(cells) {
    // 先清除旧的移动范围
    this.clearMoveHighlights();

    if (cells.length === 0) return;

    this.moveRangeGraphics = this.add.graphics();

    for (const { col, row } of cells) {
      const { x, y } = this.cellToPixel(col, row);

      // 半透明填充
      this.moveRangeGraphics.fillStyle(COLOR_MOVE_RANGE, 0.35);
      this.moveRangeGraphics.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);

      // 边框
      this.moveRangeGraphics.lineStyle(1, COLOR_MOVE_BORDER, 0.6);
      this.moveRangeGraphics.strokeRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
    }
  }

  // ==========================================================
  //  清除移动范围显示
  // ==========================================================
  clearMoveHighlights() {
    if (this.moveRangeGraphics) {
      this.moveRangeGraphics.destroy();
      this.moveRangeGraphics = null;
    }
  }

  // ==========================================================
  //  计算攻击范围（曼哈顿距离）
  //
  //  与移动范围不同，攻击范围不需要 BFS——
  //  攻击箭矢可以越过障碍物，只看距离。
  //  遍历棋盘上所有格子，曼哈顿距离在 [1, unit.range] 内
  //  的格子都属于攻击范围。
  // ==========================================================
  calculateAttackRange(unit) {
    const cells = [];

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const dist = Math.abs(c - unit.col) + Math.abs(r - unit.row);
        if (dist >= 1 && dist <= unit.range) {
          cells.push({ col: c, row: r });
        }
      }
    }

    return cells;
  }

  // ==========================================================
  //  绘制攻击范围（淡红色半透明方块）
  // ==========================================================
  drawAttackRange(cells) {
    this.clearAttackHighlights();

    if (cells.length === 0) return;

    this.attackRangeGraphics = this.add.graphics();

    for (const { col, row } of cells) {
      const { x, y } = this.cellToPixel(col, row);

      // 半透明填充
      this.attackRangeGraphics.fillStyle(COLOR_ATTACK_RANGE, 0.35);
      this.attackRangeGraphics.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);

      // 边框
      this.attackRangeGraphics.lineStyle(1, COLOR_ATTACK_BORDER, 0.6);
      this.attackRangeGraphics.strokeRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
    }
  }

  // ==========================================================
  //  清除攻击范围
  // ==========================================================
  clearAttackHighlights() {
    if (this.attackRangeGraphics) {
      this.attackRangeGraphics.destroy();
      this.attackRangeGraphics = null;
    }
  }

  // ==========================================================
  //  标记攻击范围内的敌方单位（红色外圈描边）
  // ==========================================================
  highlightAttackTargets(unit, attackCells) {
    // 先清除旧标记
    this.clearAttackTargetMarkers();

    this.attackTargetMarkers = [];

    for (const enemy of this.units) {
      if (enemy.side !== 'enemy') continue;

      // 判断敌方单位是否在攻击范围内
      const inRange = attackCells.some(
        c => c.col === enemy.col && c.row === enemy.row
      );

      if (inRange) {
        // 在攻击范围内 → 画红色外圈
        const g = this.add.graphics();
        const { cx, cy } = this.cellCenter(enemy.col, enemy.row);
        g.lineStyle(2.5, COLOR_ATTACK_TARGET);
        g.strokeCircle(cx, cy, UNIT_RADIUS + 4);
        this.attackTargetMarkers.push(g);
      }
    }
  }

  // ==========================================================
  //  清除攻击目标标记
  // ==========================================================
  clearAttackTargetMarkers() {
    if (this.attackTargetMarkers) {
      this.attackTargetMarkers.forEach(g => g.destroy());
      this.attackTargetMarkers = null;
    }
  }

  // ==========================================================
  //  显示可攻击目标信息（底部）
  // ==========================================================
  //  伤害计算：攻击力 - 防御力，最低 1 点
  // ==========================================================
  calculateDamage(attacker, defender) {
    const raw = attacker.atk - defender.def;
    return Math.max(1, raw);
  }

  // ==========================================================
  //  命中闪烁效果：目标单位白色→红色快速双闪
  // ==========================================================
  playHitEffect(unit) {
    const { cx, cy } = this.cellCenter(unit.col, unit.row);

    // 第一闪：白色亮圈
    const flash1 = this.add.graphics();
    flash1.fillStyle(0xFFFFFF, 0.7);
    flash1.fillCircle(cx, cy, UNIT_RADIUS + 3);

    this.time.delayedCall(80, () => {
      flash1.destroy();

      // 第二闪：红色圈
      const flash2 = this.add.graphics();
      flash2.fillStyle(0xFF4444, 0.5);
      flash2.fillCircle(cx, cy, UNIT_RADIUS + 3);

      this.time.delayedCall(80, () => {
        flash2.destroy();
      });
    });
  }

  // ==========================================================
  //  移除死亡单位
  // ==========================================================
  removeDeadUnit(unit) {
    const idx = this.units.indexOf(unit);
    if (idx !== -1) {
      this.units.splice(idx, 1);
    }
  }

  // ==========================================================
  //  执行攻击
  //
  //  流程：
  //    计算伤害 → 扣血 → 命中特效 → 检查死亡 →
  //    重绘单位 → 清除选中 → 显示战斗结果
  // ==========================================================
  attackUnit(attacker, defender) {
    // ① 计算伤害并扣血
    const damage = this.calculateDamage(attacker, defender);
    defender.hp = Math.max(0, defender.hp - damage);
    const isDead = defender.hp <= 0;

    // ② 播放命中特效
    this.playHitEffect(defender);

    // ③ 死亡移除
    if (isDead) {
      this.removeDeadUnit(defender);
    }

    // ④ 标记攻击者已行动 + 重绘（攻击者变灰 + 防御者扣血）
    this.markUnitActed(attacker);
    this.clearUnitHighlight();
    this.drawUnits();

    // ⑤ 清除所有选中和范围
    this.deselectUnit();

    // ⑥ 显示战斗结果
    this.showBattleResult(attacker, defender, damage, isDead);
  }

  // ==========================================================
  //  显示战斗结果（底部）
  // ==========================================================
  showBattleResult(attacker, defender, damage, isDead) {
    if (isDead) {
      this.infoLine1.setText(`${attacker.name} 击败了 ${defender.name}`);
      this.infoLine1.setColor('#C0392B');

      this.infoLine2.setText(`造成 ${damage} 点伤害 💥`);
      this.infoLine2.setColor('#3a3a3a');

      this.infoLine3.setText('');
    } else {
      this.infoLine1.setText(
        `${attacker.name} 攻击 ${defender.name}，造成 ${damage} 点伤害`
      );
      this.infoLine1.setColor('#3a3a3a');

      this.infoLine2.setText(`${defender.name} HP：${defender.hp}/${defender.maxHp}`);
      this.infoLine2.setColor('#C0392B');

      this.infoLine3.setText('');
    }
  }

  // ==========================================================
  //  绘制单个单位（圆 + 文字 + 血条）
  // ==========================================================
  drawUnit(graphics, unit) {
    const { cx, cy } = this.cellCenter(unit.col, unit.row);

    // ── 血条背景 ──
    const barW = 24;
    const barH = 3;
    const barX = cx - barW / 2;
    const barY = cy - UNIT_RADIUS - 7;
    graphics.fillStyle(COLOR_HP_BG);
    graphics.fillRect(barX, barY, barW, barH);

    // ── 血条填充 ──
    const ratio = unit.hp / unit.maxHp;
    let hpColor;
    if (ratio > 0.5) hpColor = COLOR_HP_HIGH;
    else if (ratio > 0.25) hpColor = COLOR_HP_MID;
    else hpColor = COLOR_HP_LOW;
    graphics.fillStyle(hpColor);
    graphics.fillRect(barX, barY, barW * ratio, barH);

    // ── 单位圆（已行动 → 灰色）──
    const circleColor = unit.hasActed
      ? COLOR_ACTED
      : (unit.side === 'player' ? COLOR_PLAYER : COLOR_ENEMY);
    graphics.fillStyle(circleColor);
    graphics.fillCircle(cx, cy, UNIT_RADIUS);
    graphics.lineStyle(1.5, 0x333333);
    graphics.strokeCircle(cx, cy, UNIT_RADIUS);

    // ── 文字标签（单独 Text 对象） ──
    const label = this.add.text(cx, cy + 1, unit.label, {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '14px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    return label;   // 返回 Text 引用，方便后续销毁
  }

  // ==========================================================
  //  绘制所有单位
  // ==========================================================
  drawUnits() {
    if (this.unitGraphics) this.unitGraphics.destroy();
    if (this.unitLabels) {
      this.unitLabels.forEach(t => t.destroy());
    }

    this.unitGraphics = this.add.graphics();
    this.unitLabels = [];

    for (const unit of this.units) {
      const label = this.drawUnit(this.unitGraphics, unit);
      this.unitLabels.push(label);
    }
  }

  // ==========================================================
  //  高亮选中的单位（外圈光环）
  // ==========================================================
  highlightUnit(unit) {
    if (this.unitSelectGraphics) this.unitSelectGraphics.destroy();
    this.unitSelectGraphics = this.add.graphics();

    const { cx, cy } = this.cellCenter(unit.col, unit.row);
    this.unitSelectGraphics.lineStyle(2.5, 0xFFD700);
    this.unitSelectGraphics.strokeCircle(cx, cy, UNIT_RADIUS + 3);
  }

  // ==========================================================
  //  清除单位选中光环
  // ==========================================================
  clearUnitHighlight() {
    if (this.unitSelectGraphics) {
      this.unitSelectGraphics.destroy();
      this.unitSelectGraphics = null;
    }
  }

  // ==========================================================
  //  选中我方单位：计算并绘制移动范围，清除攻击范围
  // ==========================================================
  selectUnit(unit) {
    this.selectedUnit = unit;
    this.selectedAttackCells = null;

    // 清除攻击相关显示
    this.clearAttackHighlights();
    this.clearAttackTargetMarkers();

    if (unit.hasActed) {
      // 已行动 → 不显示移动范围，不画光环
      this.selectedMoveCells = null;
      this.clearUnitHighlight();
      this.clearMoveHighlights();
    } else {
      // 未行动 → 正常显示移动范围和光环
      this.selectedMoveCells = this.calculateMoveRange(unit);
      this.clearUnitHighlight();
      this.highlightUnit(unit);
      this.drawMoveRange(this.selectedMoveCells);
    }
  }

  // ==========================================================
  //  取消选中：清除所有选中 + 移动 + 攻击状态
  // ==========================================================
  deselectUnit() {
    this.selectedUnit = null;
    this.selectedMoveCells = null;
    this.selectedAttackCells = null;
    this.clearUnitHighlight();
    this.clearMoveHighlights();
    this.clearAttackHighlights();
    this.clearAttackTargetMarkers();
  }

  // ==========================================================
  //  标记单位已行动 + 重绘（变灰色）
  // ==========================================================
  markUnitActed(unit) {
    unit.hasActed = true;
  }

  // ==========================================================
  //  放弃攻击，结束本次行动
  // ==========================================================
  endActionWithoutAttack(unit) {
    // ① 标记已行动 + 重绘（变灰）
    this.markUnitActed(unit);
    this.clearUnitHighlight();
    this.drawUnits();

    // ② 清除所有选中状态
    this.deselectUnit();

    // ③ 底部提示
    this.infoLine1.setText(`${unit.name} 结束行动`);
    this.infoLine1.setColor('#3a3a3a');
    this.infoLine2.setText('');
    this.infoLine3.setText('');
  }

  // ==========================================================
  //  进入攻击阶段（移动后 / 原地待命 共用）
  //
  //  清除移动范围 → 计算攻击范围 → 标记可攻击目标 → 提示文字
  // ==========================================================
  enterAttackPhase(unit, message) {
    // 清除移动范围
    this.selectedMoveCells = null;
    this.clearMoveHighlights();

    // 计算并绘制攻击范围
    this.selectedAttackCells = this.calculateAttackRange(unit);
    this.drawAttackRange(this.selectedAttackCells);
    this.highlightAttackTargets(unit, this.selectedAttackCells);

    // 底部提示
    this.infoLine2.setText(message);
    this.infoLine2.setColor('#8a8a8a');
  }

  // ==========================================================
  //  执行移动 → 进入攻击阶段
  // ==========================================================
  moveSelectedUnitTo(col, row) {
    const unit = this.selectedUnit;

    // ① 更新坐标 + 重绘
    unit.col = col;
    unit.row = row;
    this.clearUnitHighlight();
    this.drawUnits();

    // ② 显示移动结果 + 进入攻击阶段
    this.showMoveResult(unit, col, row);
    this.enterAttackPhase(unit, '请选择攻击目标，或点击空格结束');
  }

  // ==========================================================
  //  底部显示移动结果
  // ==========================================================
  showMoveResult(unit, col, row) {
    this.infoLine1.setText(`${unit.name} 移动到：(${col}, ${row})`);
    this.infoLine1.setColor('#3a3a3a');

    this.infoLine2.setText('');
    this.infoLine3.setText('');
  }

  // ==========================================================
  //  显示单位详细信息（底部）
  // ==========================================================
  showUnitInfo(unit) {
    const sideName = unit.side === 'player' ? '我方' : '敌方';
    const sideColor = unit.side === 'player' ? '#4A90D9' : '#C0392B';

    // 第一行：名称 | 阵营 | HP
    this.infoLine1.setText(
      `${unit.name} | ${sideName} | HP ${unit.hp}/${unit.maxHp}`
    );
    this.infoLine1.setColor(sideColor);

    // 第二行：攻防移距
    this.infoLine2.setText(
      `ATK ${unit.atk} | DEF ${unit.def} | MOVE ${unit.move} | RANGE ${unit.range}`
    );
    this.infoLine2.setColor('#3a3a3a');

    // 第三行：位置
    this.infoLine3.setText(`位置：(${unit.col}, ${unit.row})`);
    this.infoLine3.setColor('#6a6a6a');
  }

  // ==========================================================
  //  显示空格子坐标（底部）
  // ==========================================================
  showCellInfo(col, row) {
    const tileName = this.mapData[row][col] === TILE_BLOCK ? '障碍' : '平地';

    this.infoLine1.setText(`当前格子：${col}, ${row}（${tileName}）`);
    this.infoLine1.setColor('#3a3a3a');

    this.infoLine2.setText('');
    this.infoLine3.setText('');
  }

  // ==========================================================
  //  处理点击
  //
  //  完整判断链（从上到下依次判断）：
  //    我方已行动单位       → 仅查看信息 + 提示
  //    我方未行动同一单位   → 原地进入攻击阶段
  //    我方未行动不同单位   → 切换选中 + 移动范围
  //    敌方（攻击范围内）   → 执行攻击 → 标记已行动
  //    敌方（攻击范围外）   → 仅显示信息
  //    空格（可移动）       → 执行移动 → 进入攻击阶段
  //    空格（攻击阶段）     → 放弃攻击，结束行动
  //    空格（其他）         → 清除全部
  // ==========================================================
  handleClick(pointer) {
    const { col, row } = this.pixelToCell(pointer.x, pointer.y);
    if (!this.isInBounds(col, row)) return;

    this.selectedCol = col;
    this.selectedRow = row;

    // ① 高亮单元格子
    this.highlightCell(col, row);

    // ② 查找该格子上的单位
    const unit = this.getUnitAtCell(col, row);

    if (unit) {
      // ── 点击了单位 ──
      if (unit.side === 'player') {
        // 我方 →
        if (unit.hasActed) {
          // 已行动 → 只能查看信息，不可操作
          this.deselectUnit();
          this.showUnitInfo(unit);
          this.infoLine2.setText('该单位本回合已行动');
          this.infoLine2.setColor('#8a8a8a');
        } else if (this.selectedUnit === unit) {
          // 未行动 + 同一单位 → 原地进入攻击阶段
          this.enterAttackPhase(unit, `${unit.name} 原地待命，请选择攻击目标`);
        } else {
          // 未行动 + 不同单位 → 切换选中，进入移动阶段
          this.selectUnit(unit);
          this.showUnitInfo(unit);
        }
      } else {
        // 敌方 →
        if (this.selectedUnit && this.selectedAttackCells
            && this.isCellInAttackRange(col, row)) {
          // 在攻击范围内 → 执行攻击（会标记攻击者已行动）
          this.attackUnit(this.selectedUnit, unit);
        } else {
          // 不在攻击范围内 → 仅显示信息
          this.showUnitInfo(unit);
        }
      }
    } else {
      // ── 点击了空格子 ──
      if (this.selectedUnit && this.selectedMoveCells
          && this.isCellInMoveRange(col, row)) {
        // 在移动范围内 → 执行移动（会进入攻击阶段）
        this.moveSelectedUnitTo(col, row);
      } else if (this.selectedUnit && this.selectedAttackCells) {
        // 攻击阶段点击空格 → 放弃攻击，结束行动
        this.endActionWithoutAttack(this.selectedUnit);
      } else {
        // 其他情况 → 清除全部选中
        this.deselectUnit();
        this.showCellInfo(col, row);
      }
    }
  }

  // ==========================================================
  //  顶部 UI
  // ==========================================================
  createTopUI() {
    // 关卡名
    this.add.text(180, 40, '第一关：渡口伏兵', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '22px',
      color: '#3a2a1a',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // 当前阶段
    this.add.text(180, 75, '阶段：行动结束测试', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '14px',
      color: '#8a7a6a',
    }).setOrigin(0.5);

    // 分隔线
    const g = this.add.graphics();
    g.lineStyle(1, COLOR_SEPARATOR);
    g.lineBetween(40, 105, 320, 105);
  }

  // ==========================================================
  //  底部 UI：三行信息 + 图例
  // ==========================================================
  createBottomUI() {
    // 信息行 1（单位名 / 格子坐标）
    this.infoLine1 = this.add.text(180, 486, '点击棋盘查看坐标或单位', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '14px',
      color: '#8a8a8a',
    }).setOrigin(0.5);

    // 信息行 2（属性数值）
    this.infoLine2 = this.add.text(180, 512, '', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '13px',
      color: '#3a3a3a',
    }).setOrigin(0.5);

    // 信息行 3（位置）
    this.infoLine3 = this.add.text(180, 536, '', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '13px',
      color: '#6a6a6a',
    }).setOrigin(0.5);

    // ── 图例 ──
    this.createLegend();
  }

  // ==========================================================
  //  图例
  // ==========================================================
  createLegend() {
    const lx = 80;
    const ly = 578;

    // 我方
    const g1 = this.add.graphics();
    g1.fillStyle(COLOR_PLAYER);
    g1.fillCircle(lx, ly, 6);
    this.add.text(lx + 12, ly, '我方', {
      fontFamily: '"Microsoft YaHei", sans-serif',
      fontSize: '12px',
      color: '#6a6a6a',
    }).setOrigin(0, 0.5);

    // 敌方
    const g2 = this.add.graphics();
    g2.fillStyle(COLOR_ENEMY);
    g2.fillCircle(lx + 60, ly, 6);
    this.add.text(lx + 72, ly, '敌方', {
      fontFamily: '"Microsoft YaHei", sans-serif',
      fontSize: '12px',
      color: '#6a6a6a',
    }).setOrigin(0, 0.5);

    // 平地
    const g3 = this.add.graphics();
    g3.fillStyle(COLOR_NORMAL);
    g3.fillRect(lx + 120, ly - 5, 10, 10);
    g3.lineStyle(1, COLOR_LINE);
    g3.strokeRect(lx + 120, ly - 5, 10, 10);
    this.add.text(lx + 136, ly, '平地', {
      fontFamily: '"Microsoft YaHei", sans-serif',
      fontSize: '12px',
      color: '#6a6a6a',
    }).setOrigin(0, 0.5);

    // 障碍
    const g4 = this.add.graphics();
    g4.fillStyle(COLOR_BLOCK);
    g4.fillRect(lx + 170, ly - 5, 10, 10);
    g4.lineStyle(1, COLOR_LINE);
    g4.strokeRect(lx + 170, ly - 5, 10, 10);
    this.add.text(lx + 186, ly, '障碍', {
      fontFamily: '"Microsoft YaHei", sans-serif',
      fontSize: '12px',
      color: '#6a6a6a',
    }).setOrigin(0, 0.5);
  }

  // ==========================================================
  //  场景主入口
  // ==========================================================
  create() {
    this.cameras.main.setBackgroundColor('#F5F0E1');

    // ① 初始化数据
    this.initMapData();
    this.initUnits();

    // ② 绘制
    this.drawBoard();
    this.drawUnits();

    // ③ UI
    this.createTopUI();
    this.createBottomUI();

    // ④ 监听点击
    this.input.on('pointerdown', (pointer) => this.handleClick(pointer));
  }
}
