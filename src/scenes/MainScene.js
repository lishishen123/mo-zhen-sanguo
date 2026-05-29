import * as Phaser from 'phaser';

// ============================================================
//  棋盘常量
// ============================================================
const COLS = 8;                // 棋盘列数
const ROWS = 8;                // 棋盘行数
const CELL_SIZE = 38;          // 每个格子的像素大小
const GRID_X = 28;             // 棋盘左上角 X（使 304px 宽的棋盘在 360px 画布中居中）
const GRID_Y = 160;            // 棋盘左上角 Y

// ============================================================
//  格子类型
// ============================================================
const TILE_NORMAL = 0;         // 平地（可通行）
const TILE_BLOCK  = 1;         // 障碍物（不可通行）

// ============================================================
//  配色
// ============================================================
const COLOR_NORMAL    = 0xF5E6C8;   // 浅米色（平地）
const COLOR_BLOCK     = 0x7A6B5B;   // 深水墨色（障碍物）
const COLOR_LINE      = 0xC4B5A5;   // 浅墨色（格子线）
const COLOR_HIGHLIGHT = 0xFF6B35;   // 高亮边框
const COLOR_SEPARATOR = 0xC4B5A5;   // 分隔线


export default class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
  }

  // ==========================================================
  //  初始化地图数据
  //  0 = 平地（可通行）  1 = 障碍物（不可通行）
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

    this.selectedCol = -1;     // 当前选中列，-1 表示未选中
    this.selectedRow = -1;     // 当前选中行
  }

  // ==========================================================
  //  计算格子在画布上的像素坐标
  // ==========================================================
  cellToPixel(col, row) {
    return {
      x: GRID_X + col * CELL_SIZE,
      y: GRID_Y + row * CELL_SIZE,
    };
  }

  // ==========================================================
  //  根据像素坐标反查格子行列（点击时使用）
  // ==========================================================
  pixelToCell(px, py) {
    return {
      col: Math.floor((px - GRID_X) / CELL_SIZE),
      row: Math.floor((py - GRID_Y) / CELL_SIZE),
    };
  }

  // ==========================================================
  //  判断某个格子是否在棋盘范围内
  // ==========================================================
  isInBounds(col, row) {
    return col >= 0 && col < COLS && row >= 0 && row < ROWS;
  }

  // ==========================================================
  //  绘制单个格子
  // ==========================================================
  drawCell(graphics, col, row, tileType) {
    const { x, y } = this.cellToPixel(col, row);

    // ① 填充：障碍物深色，平地浅色
    graphics.fillStyle(tileType === TILE_BLOCK ? COLOR_BLOCK : COLOR_NORMAL);
    graphics.fillRect(x, y, CELL_SIZE, CELL_SIZE);

    // ② 边框：浅墨色细线
    graphics.lineStyle(1, COLOR_LINE);
    graphics.strokeRect(x, y, CELL_SIZE, CELL_SIZE);
  }

  // ==========================================================
  //  绘制完整棋盘（使用 Graphics 逐格绘制）
  // ==========================================================
  drawBoard() {
    // 如果之前有棋盘，先销毁再重建（保证重绘干净）
    if (this.boardGraphics) {
      this.boardGraphics.destroy();
    }
    this.boardGraphics = this.add.graphics();

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        this.drawCell(this.boardGraphics, col, row, this.mapData[row][col]);
      }
    }
  }

  // ==========================================================
  //  高亮某个格子（粗边框）
  // ==========================================================
  highlightCell(col, row) {
    // 清除旧的高亮
    if (this.highlightGraphics) {
      this.highlightGraphics.destroy();
    }
    this.highlightGraphics = this.add.graphics();

    const { x, y } = this.cellToPixel(col, row);

    // 在格子内部画 3px 粗边框，以免压到相邻格子
    this.highlightGraphics.lineStyle(3, COLOR_HIGHLIGHT);
    this.highlightGraphics.strokeRect(x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4);
  }

  // ==========================================================
  //  处理点击：定位格子 → 高亮 → 更新底部文字
  // ==========================================================
  handleClick(pointer) {
    const { col, row } = this.pixelToCell(pointer.x, pointer.y);

    // 点击在棋盘外 → 不做任何事
    if (!this.isInBounds(col, row)) return;

    this.selectedCol = col;
    this.selectedRow = row;

    // 高亮选中格子
    this.highlightCell(col, row);

    // 更新底部坐标文字
    const tileName = this.mapData[row][col] === TILE_BLOCK ? '障碍' : '平地';
    this.infoText.setText(`当前格子：${col}, ${row}（${tileName}）`);
  }

  // ==========================================================
  //  顶部 UI：关卡名 + 阶段 + 分隔线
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
    this.add.text(180, 75, '阶段：地图测试', {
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
  //  底部 UI：提示 + 当前格子坐标
  // ==========================================================
  createBottomUI() {
    // 提示文字
    this.add.text(180, 500, '点击棋盘格子查看坐标', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '13px',
      color: '#8a8a8a',
    }).setOrigin(0.5);

    // 坐标显示（保存引用，点击时更新）
    this.infoText = this.add.text(180, 530, '当前格子：—', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '16px',
      color: '#3a3a3a',
    }).setOrigin(0.5);
  }

  // ==========================================================
  //  图例：右下角小色块说明
  // ==========================================================
  createLegend() {
    const lx = 240;
    const ly = 580;

    // 平地色块
    const g1 = this.add.graphics();
    g1.fillStyle(COLOR_NORMAL);
    g1.fillRect(lx, ly, 12, 12);
    g1.lineStyle(1, COLOR_LINE);
    g1.strokeRect(lx, ly, 12, 12);

    this.add.text(lx + 18, ly + 6, '平地', {
      fontFamily: '"Microsoft YaHei", sans-serif',
      fontSize: '12px',
      color: '#6a6a6a',
    }).setOrigin(0, 0.5);

    // 障碍物色块
    const g2 = this.add.graphics();
    g2.fillStyle(COLOR_BLOCK);
    g2.fillRect(lx + 56, ly, 12, 12);
    g2.lineStyle(1, COLOR_LINE);
    g2.strokeRect(lx + 56, ly, 12, 12);

    this.add.text(lx + 74, ly + 6, '障碍', {
      fontFamily: '"Microsoft YaHei", sans-serif',
      fontSize: '12px',
      color: '#6a6a6a',
    }).setOrigin(0, 0.5);
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║  场景主入口  create()                                 ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  create() {
    // 背景色
    this.cameras.main.setBackgroundColor('#F5F0E1');

    // ① 初始化地图数据
    this.initMapData();

    // ② 绘制棋盘
    this.drawBoard();

    // ③ 创建 UI
    this.createTopUI();
    this.createBottomUI();
    this.createLegend();

    // ④ 监听点击
    this.input.on('pointerdown', (pointer) => this.handleClick(pointer));
  }
}
