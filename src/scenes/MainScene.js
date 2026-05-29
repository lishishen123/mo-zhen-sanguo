import * as Phaser from 'phaser';

// ============================================================
//  常量
// ============================================================
const COLS = 8, ROWS = 8, CELL_SIZE = 38;
const GRID_X = 28, GRID_Y = 160, UNIT_RADIUS = 14;

const TILE_NORMAL = 0, TILE_BLOCK = 1;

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
const COLOR_THREAT_RANGE  = 0xCE93D8;
const COLOR_THREAT_BORDER = 0xAB47BC;

// ============================================================
//  MainScene
// ============================================================
export default class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
  }

  // ==========================================================
  //  初始化
  // ==========================================================
  initMapData() {
    this.mapData = [
      [0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0],
      [0,1,0,0,0,0,1,0],
      [0,1,0,0,0,0,1,0],
      [0,0,0,1,1,0,0,0],
      [0,0,0,1,1,0,0,0],
      [0,0,0,0,0,0,0,0],
      [0,0,0,0,0,0,0,0],
    ];
    this.selectedCol = -1; this.selectedRow = -1;
  }

  initUnits() {
    this.units = [
      { id:'shaoye', name:'少将军', side:'player', col:1,row:6, hp:24,maxHp:24, atk:7,def:3, move:3,range:1, label:'将' },
      { id:'bowman', name:'青衣弓手', side:'player', col:3,row:6, hp:16,maxHp:16, atk:6,def:1, move:3,range:2, label:'弓' },
      { id:'shield', name:'重盾卫', side:'player', col:5,row:6, hp:30,maxHp:30, atk:5,def:5, move:2,range:1, label:'盾' },
      { id:'enemy_sword', name:'敌军刀兵', side:'enemy', col:1,row:1, hp:18,maxHp:18, atk:5,def:2, move:2,range:1, label:'刀' },
      { id:'enemy_bow', name:'敌军弓兵', side:'enemy', col:6,row:1, hp:14,maxHp:14, atk:5,def:1, move:2,range:2, label:'弓' },
      { id:'enemy_boss', name:'敌军小头目', side:'enemy', col:4,row:3, hp:24,maxHp:24, atk:6,def:3, move:2,range:1, label:'头' },
    ];
    for (const u of this.units) u.hasActed = false;

    this.selectedUnit         = null;
    this.selectedMoveCells    = null;
    this.selectedAttackCells  = null;
    this.attackTargetMarkers  = null;
    this.pendingAttackTarget  = null;
    this.battleLogs           = [];
    this.showingThreat        = false;
  }

  // ==========================================================
  //  坐标工具
  // ==========================================================
  cellToPixel(c, r)  { return { x: GRID_X + c*CELL_SIZE, y: GRID_Y + r*CELL_SIZE }; }
  pixelToCell(px,py) { return { col: Math.floor((px-GRID_X)/CELL_SIZE), row: Math.floor((py-GRID_Y)/CELL_SIZE) }; }
  cellCenter(c, r)   { return { cx: GRID_X + c*CELL_SIZE + CELL_SIZE/2, cy: GRID_Y + r*CELL_SIZE + CELL_SIZE/2 }; }
  isInBounds(c, r)   { return c>=0 && c<COLS && r>=0 && r<ROWS; }
  getUnitAtCell(c, r) { return this.units.find(u => u.col===c && u.row===r) || null; }

  // ==========================================================
  //  绘制棋盘
  // ==========================================================
  drawCell(g, c, r, t) {
    const { x, y } = this.cellToPixel(c, r);
    g.fillStyle(t===TILE_BLOCK ? COLOR_BLOCK : COLOR_NORMAL);
    g.fillRect(x, y, CELL_SIZE, CELL_SIZE);
    g.lineStyle(1, COLOR_LINE); g.strokeRect(x, y, CELL_SIZE, CELL_SIZE);
  }
  drawBoard() {
    if (this.boardGraphics) this.boardGraphics.destroy();
    this.boardGraphics = this.add.graphics();
    for (let r=0; r<ROWS; r++) for (let c=0; c<COLS; c++)
      this.drawCell(this.boardGraphics, c, r, this.mapData[r][c]);
  }

  // ==========================================================
  //  高亮
  // ==========================================================
  highlightCell(c, r) {
    if (this.highlightGraphics) this.highlightGraphics.destroy();
    this.highlightGraphics = this.add.graphics();
    const { x, y } = this.cellToPixel(c, r);
    this.highlightGraphics.lineStyle(3.5, COLOR_HIGHLIGHT, 0.9);
    this.highlightGraphics.strokeRect(x+1, y+1, CELL_SIZE-2, CELL_SIZE-2);
  }
  clearHighlight() {
    if (this.highlightGraphics) { this.highlightGraphics.destroy(); this.highlightGraphics = null; }
  }

  // ==========================================================
  //  格子判断
  // ==========================================================
  isWalkableCell(c, r) {
    if (!this.isInBounds(c,r)) return false;
    if (this.mapData[r][c] === TILE_BLOCK) return false;
    if (this.getUnitAtCell(c,r)) return false;
    return true;
  }
  isCellInMoveRange(c,r)   { return this.selectedMoveCells   && this.selectedMoveCells.some(v=>v.col===c&&v.row===r); }
  isCellInAttackRange(c,r) { return this.selectedAttackCells && this.selectedAttackCells.some(v=>v.col===c&&v.row===r); }
  isInAttackPhase()        { return this.selectedUnit && this.selectedAttackCells && this.selectedAttackCells.length>0; }

  // ==========================================================
  //  BFS 移动范围
  // ==========================================================
  calculateMoveRange(unit) {
    const reach=[], vis=new Set(), q=[{c:unit.col,r:unit.row,d:0}];
    vis.add(`${unit.col},${unit.row}`);
    while (q.length) {
      const {c,r,d}=q.shift();
      if (d>0) reach.push({col:c,row:r});
      if (d>=unit.move) continue;
      for (const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nc=c+dc, nr=r+dr;
        if (!vis.has(`${nc},${nr}`) && this.isWalkableCell(nc,nr))
          { vis.add(`${nc},${nr}`); q.push({c:nc,r:nr,d:d+1}); }
      }
    }
    return reach;
  }
  getReachableCellsForUnit(unit) {
    const cells=[], vis=new Set(), q=[{c:unit.col,r:unit.row,d:0}];
    vis.add(`${unit.col},${unit.row}`);
    while (q.length) {
      const {c,r,d}=q.shift();
      cells.push({col:c,row:r});
      if (d>=unit.move) continue;
      for (const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        const nc=c+dc, nr=r+dr;
        if (!vis.has(`${nc},${nr}`) && this.isWalkableCell(nc,nr))
          { vis.add(`${nc},${nr}`); q.push({c:nc,r:nr,d:d+1}); }
      }
    }
    return cells;
  }
  drawMoveRange(cells) {
    this.clearMoveHighlights(); if (!cells.length) return;
    this.moveRangeGraphics = this.add.graphics();
    for (const {col,row} of cells) {
      const {x,y}=this.cellToPixel(col,row);
      this.moveRangeGraphics.fillStyle(COLOR_MOVE_RANGE, 0.35);
      this.moveRangeGraphics.fillRect(x+1,y+1,CELL_SIZE-2,CELL_SIZE-2);
      this.moveRangeGraphics.lineStyle(1,COLOR_MOVE_BORDER,0.6);
      this.moveRangeGraphics.strokeRect(x+1,y+1,CELL_SIZE-2,CELL_SIZE-2);
    }
  }
  clearMoveHighlights() {
    if (this.moveRangeGraphics) { this.moveRangeGraphics.destroy(); this.moveRangeGraphics=null; }
  }

  // ==========================================================
  //  攻击范围
  // ==========================================================
  calculateAttackRange(unit) {
    const cells=[];
    for (let r=0; r<ROWS; r++) for (let c=0; c<COLS; c++) {
      const d=Math.abs(c-unit.col)+Math.abs(r-unit.row);
      if (d>=1 && d<=unit.range) cells.push({col:c,row:r});
    }
    return cells;
  }
  getAttackCellsFromPosition(unit, col, row) {
    const cells=[];
    for (let r=0; r<ROWS; r++) for (let c=0; c<COLS; c++) {
      const d=Math.abs(c-col)+Math.abs(r-row);
      if (d>=1 && d<=unit.range) cells.push({col:c,row:r});
    }
    return cells;
  }
  drawAttackRange(cells) {
    this.clearAttackHighlights(); if (!cells.length) return;
    this.attackRangeGraphics = this.add.graphics();
    for (const {col,row} of cells) {
      const {x,y}=this.cellToPixel(col,row);
      this.attackRangeGraphics.fillStyle(COLOR_ATTACK_RANGE,0.35);
      this.attackRangeGraphics.fillRect(x+1,y+1,CELL_SIZE-2,CELL_SIZE-2);
      this.attackRangeGraphics.lineStyle(1,COLOR_ATTACK_BORDER,0.6);
      this.attackRangeGraphics.strokeRect(x+1,y+1,CELL_SIZE-2,CELL_SIZE-2);
    }
  }
  clearAttackHighlights() {
    if (this.attackRangeGraphics) { this.attackRangeGraphics.destroy(); this.attackRangeGraphics=null; }
  }
  highlightAttackTargets(unit, cells) {
    this.clearAttackTargetMarkers(); this.attackTargetMarkers=[];
    for (const e of this.units) {
      if (e.side!=='enemy') continue;
      if (cells.some(c=>c.col===e.col&&c.row===e.row)) {
        const g=this.add.graphics(), {cx,cy}=this.cellCenter(e.col,e.row);
        g.lineStyle(3,COLOR_ATTACK_TARGET); g.strokeCircle(cx,cy,UNIT_RADIUS+4);
        this.attackTargetMarkers.push(g);
      }
    }
  }
  clearAttackTargetMarkers() {
    if (this.attackTargetMarkers) { this.attackTargetMarkers.forEach(g=>g.destroy()); this.attackTargetMarkers=null; }
  }

  // ==========================================================
  //  威胁范围
  // ==========================================================
  toggleThreatRange() {
    this.showingThreat ? this.clearThreatRange() : this.drawThreatRange();
  }
  drawThreatRange() {
    if (this.threatRangeGraphics) { this.threatRangeGraphics.destroy(); this.threatRangeGraphics=null; }
    this.threatRangeGraphics = this.add.graphics();
    const drawSet = new Set();
    for (const e of this.units) {
      if (e.side!=='enemy') continue;
      for (const rc of this.getReachableCellsForUnit(e))
        for (const ac of this.getAttackCellsFromPosition(e,rc.col,rc.row))
          drawSet.add(`${ac.col},${ac.row}`);
    }
    for (const k of drawSet) {
      const [c,r] = k.split(',').map(Number);
      const {x,y}=this.cellToPixel(c,r);
      this.threatRangeGraphics.fillStyle(COLOR_THREAT_RANGE,0.3);
      this.threatRangeGraphics.fillRect(x+1,y+1,CELL_SIZE-2,CELL_SIZE-2);
      this.threatRangeGraphics.lineStyle(1,COLOR_THREAT_BORDER,0.5);
      this.threatRangeGraphics.strokeRect(x+1,y+1,CELL_SIZE-2,CELL_SIZE-2);
    }
    this.showingThreat=true; if (this.threatBtn) this.threatBtn.setText('隐藏威胁');
  }
  clearThreatRange() {
    if (this.threatRangeGraphics) { this.threatRangeGraphics.destroy(); this.threatRangeGraphics=null; }
    this.showingThreat=false; if (this.threatBtn) this.threatBtn.setText('显示威胁');
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          状 态 清 理                                 ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  clearAllPlayerState() {
    this.selectedUnit = null;
    this.selectedMoveCells = null;
    this.selectedAttackCells = null;
    this.pendingAttackTarget = null;
    this.clearUnitHighlight();
    this.clearHighlight();
    this.clearMoveHighlights();
    this.clearAttackHighlights();
    this.clearAttackTargetMarkers();
    this.hideAttackConfirmUI();
  }

  // ==========================================================
  //  攻击确认 UI
  // ==========================================================
  showAttackConfirm(target) {
    this.pendingAttackTarget = target;
    this.hideAttackConfirmUI();
    this.infoLine1.setText(`是否攻击 ${target.name}？`);
    this.infoLine1.setColor('#C0392B');

    this.attackBtnBg = this.add.graphics();
    this.attackBtnBg.fillStyle(0xC0392B);
    this.attackBtnBg.fillRoundedRect(110,548,64,28,6);
    this.attackBtn = this.add.text(142,562,'攻击',{
      fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'14px',color:'#ffffff',fontStyle:'bold',
    }).setOrigin(0.5).setInteractive({useHandCursor:true});
    this.attackBtn.on('pointerdown',()=>this.confirmAttack());

    this.cancelBtnBg = this.add.graphics();
    this.cancelBtnBg.fillStyle(0x888888);
    this.cancelBtnBg.fillRoundedRect(186,548,64,28,6);
    this.cancelBtn = this.add.text(218,562,'取消',{
      fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'14px',color:'#ffffff',fontStyle:'bold',
    }).setOrigin(0.5).setInteractive({useHandCursor:true});
    this.cancelBtn.on('pointerdown',()=>this.cancelAttack());

    this.setHint('请点击「攻击」确认，或点击「取消」','#C0392B');
  }
  hideAttackConfirm() { this.pendingAttackTarget=null; this.hideAttackConfirmUI(); }
  hideAttackConfirmUI() {
    if (this.attackBtn)    { this.attackBtn.destroy();    this.attackBtn=null; }
    if (this.attackBtnBg)  { this.attackBtnBg.destroy();  this.attackBtnBg=null; }
    if (this.cancelBtn)    { this.cancelBtn.destroy();    this.cancelBtn=null; }
    if (this.cancelBtnBg)  { this.cancelBtnBg.destroy();  this.cancelBtnBg=null; }
  }
  confirmAttack() {
    if (!this.pendingAttackTarget||!this.selectedUnit) return;
    const t=this.pendingAttackTarget; this.hideAttackConfirm();
    this.attackUnit(this.selectedUnit,t);
  }
  cancelAttack() {
    const u=this.selectedUnit; this.hideAttackConfirm();
    if (u) {
      this.infoLine1.setText(`${u.name} | 我方 | HP ${u.hp}/${u.maxHp}`);
      this.infoLine1.setColor('#4A90D9');
      this.setHint('请选择攻击目标，或点击空格放弃攻击','#8a8a8a');
    }
  }

  // ==========================================================
  //  战斗日志
  // ==========================================================
  addBattleLog(text) {
    this.battleLogs.push(text);
    if (this.battleLogs.length>4) this.battleLogs.shift();
    this.updateBattleLogUI();
  }
  updateBattleLogUI() {
    if (this.logLines) this.logLines.forEach(t=>t.destroy());
    this.logLines=[];
    for (let i=0; i<this.battleLogs.length; i++)
      this.logLines.push(this.add.text(180,578+i*14,this.battleLogs[i],{
        fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'11px',color:'#8a8a8a',
      }).setOrigin(0.5));
  }

  // ==========================================================
  //  操作提示
  // ==========================================================
  setHint(text, color) { if (this.hintText) { this.hintText.setText(text); this.hintText.setColor(color||'#8a8a8a'); } }

  // ==========================================================
  //  伤害 & 特效
  // ==========================================================
  calculateDamage(a,d) { return Math.max(1, a.atk-d.def); }

  playHitEffect(unit) {
    const {cx,cy}=this.cellCenter(unit.col,unit.row);
    const f1=this.add.graphics(); f1.fillStyle(0xFFFFFF,0.7); f1.fillCircle(cx,cy,UNIT_RADIUS+3);
    this.time.delayedCall(80,()=>{
      f1.destroy(); const f2=this.add.graphics();
      f2.fillStyle(0xFF4444,0.5); f2.fillCircle(cx,cy,UNIT_RADIUS+3);
      this.time.delayedCall(80,()=>f2.destroy());
    });
  }

  // 伤害飘字
  showDamageNumber(col, row, damage) {
    const {cx,cy}=this.cellCenter(col,row);
    const t=this.add.text(cx,cy-16,`-${damage}`,{
      fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'22px',
      color:'#FF4444',fontStyle:'bold',stroke:'#000000',strokeThickness:2,
    }).setOrigin(0.5).setDepth(100);
    this.tweens.add({ targets:t, y:cy-50, alpha:0, duration:700, ease:'Power2',
      onComplete:()=>t.destroy() });
  }

  // 死亡淡出
  playDeathEffect(unit) {
    const {cx,cy}=this.cellCenter(unit.col,unit.row);
    const g=this.add.graphics(); g.fillStyle(0xFF4444,0.5); g.fillCircle(cx,cy,UNIT_RADIUS+6);
    this.tweens.add({ targets:g, alpha:0, duration:400, onComplete:()=>g.destroy() });
  }

  removeDeadUnit(unit) {
    const i=this.units.indexOf(unit); if (i!==-1) this.units.splice(i,1);
  }

  executeAttack(attacker, defender, markActed=true) {
    const dmg=this.calculateDamage(attacker,defender);
    defender.hp = Math.max(0, defender.hp-dmg);
    const isDead = defender.hp<=0;

    this.playHitEffect(defender);
    this.showDamageNumber(defender.col, defender.row, dmg);

    if (isDead) {
      this.playDeathEffect(defender);
      this.removeDeadUnit(defender);
    }
    if (markActed) this.markUnitActed(attacker);
    this.clearUnitHighlight();
    this.drawUnits();
    return {damage:dmg, isDead};
  }

  attackUnit(attacker, defender) {
    const {damage,isDead}=this.executeAttack(attacker,defender,true);
    this.clearAllPlayerState();
    this.addBattleLog(`${attacker.name} → ${defender.name}，${damage} 点伤害`);
    if (isDead) { this.addBattleLog(`${defender.name} 被击败`); }
    else { this.addBattleLog(`${defender.name} HP：${defender.hp}/${defender.maxHp}`); }
    this.showBattleResult(attacker,defender,damage,isDead);
    if (isDead) this.checkBattleEnd();
    else this.setHint('请选择下一个单位行动','#8a8a8a');
  }

  showBattleResult(a,d,dmg,dead) {
    if (dead) {
      this.infoLine1.setText(`${a.name} 击败了 ${d.name}`); this.infoLine1.setColor('#C0392B');
      this.infoLine2.setText(`造成 ${dmg} 点伤害 💥`); this.infoLine2.setColor('#3a3a3a');
      this.infoLine3.setText('');
    } else {
      this.infoLine1.setText(`${a.name} 攻击 ${d.name}，造成 ${dmg} 点伤害`);
      this.infoLine1.setColor('#3a3a3a');
      this.infoLine2.setText(`${d.name} HP：${d.hp}/${d.maxHp}`); this.infoLine2.setColor('#C0392B');
      this.infoLine3.setText('');
    }
  }

  // ==========================================================
  //  绘制单位
  // ==========================================================
  drawUnit(g, unit) {
    const {cx,cy}=this.cellCenter(unit.col,unit.row);
    const bw=24,bh=3,bx=cx-bw/2,by0=cy-UNIT_RADIUS-7;
    g.fillStyle(COLOR_HP_BG); g.fillRect(bx,by0,bw,bh);
    const r=unit.hp/unit.maxHp;
    let hc; if (r>0.5) hc=COLOR_HP_HIGH; else if (r>0.25) hc=COLOR_HP_MID; else hc=COLOR_HP_LOW;
    g.fillStyle(hc); g.fillRect(bx,by0,bw*r,bh);

    const cc = unit.hasActed ? COLOR_ACTED
      : (unit.side==='player'?COLOR_PLAYER:COLOR_ENEMY);
    const alpha = unit.hasActed ? 0.55 : 1;
    g.fillStyle(cc, alpha); g.fillCircle(cx,cy,UNIT_RADIUS);
    g.lineStyle(1.5,0x333333,alpha); g.strokeCircle(cx,cy,UNIT_RADIUS);

    return this.add.text(cx,cy+1,unit.label,{
      fontFamily:'"Microsoft YaHei","PingFang SC",sans-serif',
      fontSize:'14px',color:'#ffffff',fontStyle:'bold',
    }).setOrigin(0.5).setAlpha(unit.hasActed?0.5:1);
  }
  drawUnits() {
    if (this.unitGraphics) this.unitGraphics.destroy();
    if (this.unitLabels) this.unitLabels.forEach(t=>t.destroy());
    this.unitGraphics=this.add.graphics(); this.unitLabels=[];
    for (const u of this.units) this.unitLabels.push(this.drawUnit(this.unitGraphics,u));
  }

  // ==========================================================
  //  光环 / 选中
  // ==========================================================
  highlightUnit(unit) {
    if (this.unitSelectGraphics) this.unitSelectGraphics.destroy();
    this.unitSelectGraphics=this.add.graphics();
    const {cx,cy}=this.cellCenter(unit.col,unit.row);
    this.unitSelectGraphics.lineStyle(3,0xFFD700); this.unitSelectGraphics.strokeCircle(cx,cy,UNIT_RADIUS+4);
  }
  clearUnitHighlight() {
    if (this.unitSelectGraphics) { this.unitSelectGraphics.destroy(); this.unitSelectGraphics=null; }
  }
  selectUnit(unit) {
    this.selectedUnit=unit; this.selectedAttackCells=null;
    this.clearAttackHighlights(); this.clearAttackTargetMarkers(); this.hideAttackConfirm();
    if (unit.hasActed) {
      this.selectedMoveCells=null; this.clearUnitHighlight(); this.clearMoveHighlights();
    } else {
      this.selectedMoveCells=this.calculateMoveRange(unit);
      this.clearUnitHighlight(); this.highlightUnit(unit);
      this.drawMoveRange(this.selectedMoveCells);
      this.setHint('请选择移动位置，或再次点击单位原地待命','#8a8a8a');
    }
  }
  markUnitActed(unit) { unit.hasActed=true; }

  endActionWithoutAttack(unit) {
    this.markUnitActed(unit); this.clearUnitHighlight(); this.drawUnits();
    this.clearAllPlayerState();
    this.infoLine1.setText(`${unit.name} 结束行动`); this.infoLine1.setColor('#3a3a3a');
    this.infoLine2.setText(''); this.infoLine3.setText('');
    this.setHint('请选择下一个单位行动','#8a8a8a');
  }
  enterAttackPhase(unit, msg) {
    this.selectedMoveCells=null; this.clearMoveHighlights();
    this.selectedAttackCells=this.calculateAttackRange(unit);
    this.drawAttackRange(this.selectedAttackCells);
    this.highlightAttackTargets(unit,this.selectedAttackCells);
    this.setHint(msg,'#8a8a8a');
  }
  moveSelectedUnitTo(col,row) {
    const u=this.selectedUnit; u.col=col; u.row=row;
    this.clearUnitHighlight(); this.drawUnits();
    this.showMoveResult(u,col,row);
    this.enterAttackPhase(u,'请选择攻击目标，或点击空格放弃攻击');
  }

  showMoveResult(u,c,r) {
    this.infoLine1.setText(`${u.name} 移动到：(${c}, ${r})`); this.infoLine1.setColor('#3a3a3a');
    this.infoLine2.setText(''); this.infoLine3.setText('');
  }
  showUnitInfo(u) {
    const sn=u.side==='player'?'我方':'敌方', sc=u.side==='player'?'#4A90D9':'#C0392B';
    this.infoLine1.setText(`${u.name} | ${sn} | HP ${u.hp}/${u.maxHp}`); this.infoLine1.setColor(sc);
    this.infoLine2.setText(`ATK ${u.atk} | DEF ${u.def} | MOVE ${u.move} | RANGE ${u.range}`);
    this.infoLine2.setColor('#3a3a3a');
    this.infoLine3.setText(`位置：(${u.col}, ${u.row})`); this.infoLine3.setColor('#6a6a6a');
  }
  showCellInfo(c,r) {
    const tn=this.mapData[r][c]===TILE_BLOCK?'障碍':'平地';
    this.infoLine1.setText(`当前格子：${c}, ${r}（${tn}）`); this.infoLine1.setColor('#3a3a3a');
    this.infoLine2.setText(''); this.infoLine3.setText('');
  }

  // ==========================================================
  //  点击处理
  // ==========================================================
  handleClick(pointer) {
    // 防御：UI 未就绪 或 战斗未开始 或 非玩家回合 或 游戏结束 → 忽略
    if (!this.battleStarted || !this.infoLine1 || this.currentTurn!=='player' || this.isGameOver) return;
    const {col,row}=this.pixelToCell(pointer.x,pointer.y);
    if (!this.isInBounds(col,row)) return;
    this.selectedCol=col; this.selectedRow=row; this.highlightCell(col,row);
    const u=this.getUnitAtCell(col,row);

    if (u) {
      if (u.side==='player') {
        if (u.hasActed) {
          this.clearAllPlayerState();
          this.showUnitInfo(u); this.infoLine2.setText('该单位本回合已行动'); this.infoLine2.setColor('#8a8a8a');
          this.setHint('该单位本回合已行动','#8a8a8a');
        } else if (this.selectedUnit===u) {
          this.hideAttackConfirm();
          this.enterAttackPhase(u,'请选择攻击目标，或点击空格放弃攻击');
        } else if (this.isInAttackPhase()) {
          this.infoLine2.setText('请先完成当前单位的攻击，或点击空格放弃攻击');
          this.infoLine2.setColor('#C0392B');
        } else {
          this.selectUnit(u); this.showUnitInfo(u);
        }
      } else {
        if (this.isInAttackPhase() && this.isCellInAttackRange(col,row)) {
          this.showAttackConfirm(u);
        } else { this.showUnitInfo(u); }
      }
    } else {
      if (this.pendingAttackTarget) { this.cancelAttack(); return; }
      if (this.selectedUnit && this.selectedMoveCells && this.isCellInMoveRange(col,row)) {
        this.moveSelectedUnitTo(col,row);
      } else if (this.isInAttackPhase()) {
        this.endActionWithoutAttack(this.selectedUnit);
      } else {
        this.clearAllPlayerState(); this.showCellInfo(col,row);
        this.setHint('请选择一个我方单位','#8a8a8a');
      }
    }
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          回 合 管 理                                 ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  startPlayerTurn() {
    this.currentTurn='player'; this.resetPlayerActions(); this.drawUnits();
    this.updateTurnUI(); this.updateEndTurnBtn(true);
    this.addBattleLog('── 玩家回合 开始 ──');
    this.infoLine1.setText('你的回合，请选择单位行动'); this.infoLine1.setColor('#3a3a3a');
    this.infoLine2.setText(''); this.infoLine3.setText('');
    this.setHint('请选择一个我方单位','#8a8a8a'); this.clearThreatRange();
  }
  resetPlayerActions() { for (const u of this.units) if (u.side==='player') u.hasActed=false; }

  endPlayerTurn() {
    if (this.currentTurn!=='player'||this.isGameOver) return;
    this.clearAllPlayerState(); this.clearThreatRange(); this.updateEndTurnBtn(false);
    this.startEnemyTurn();
  }
  startEnemyTurn() {
    this.currentTurn='enemy'; this.updateTurnUI();
    this.addBattleLog('── 敌方回合 开始 ──');
    this.infoLine1.setText('敌方行动中……'); this.infoLine1.setColor('#C0392B');
    this.infoLine2.setText(''); this.infoLine3.setText('');
    this.setHint('敌方行动中……','#C0392B');
    this.time.delayedCall(300,()=>this.runEnemyTurn());
  }
  runEnemyTurn() { const es=this.units.filter(u=>u.side==='enemy'); this.processEnemyAI(0,es); }
  processEnemyAI(i,es) {
    if (this.isGameOver) return;
    if (i>=es.length) { this.time.delayedCall(300,()=>this.finishEnemyTurn()); return; }
    const e=es[i]; this.infoLine2.setText(`敌方行动：${e.name}`); this.infoLine2.setColor('#C0392B');
    this.enemyTakeAction(e);
    this.time.delayedCall(450,()=>this.processEnemyAI(i+1,es));
  }
  enemyTakeAction(e) {
    const t=this.findNearestPlayerUnit(e); if (!t) return;
    const ac=this.calculateAttackRange(e);
    if (ac.some(c=>c.col===t.col&&c.row===t.row)) { this.enemyAttack(e,t); return; }
    const mc=this.calculateMoveRange(e); if (!mc.length) return;
    let best=null,bd=Infinity;
    for (const c of mc) { const d=Math.abs(c.col-t.col)+Math.abs(c.row-t.row); if (d<bd){bd=d;best=c;} }
    if (!best) return;
    e.col=best.col; e.row=best.row; this.drawUnits();
    this.time.delayedCall(150,()=>{});
    const nc=this.calculateAttackRange(e);
    if (nc.some(c=>c.col===t.col&&c.row===t.row)) this.enemyAttack(e,t);
  }
  enemyAttack(e,t) {
    const {damage,isDead}=this.executeAttack(e,t,false);
    this.infoLine3.setText(`${e.name} 攻击 ${t.name}，${damage} 点伤害`); this.infoLine3.setColor('#C0392B');
    this.addBattleLog(`${e.name} → ${t.name}，${damage} 点伤害`);
    if (isDead) { this.addBattleLog(`${t.name} 被击败`); this.checkBattleEnd(); }
  }
  findNearestPlayerUnit(e) {
    const ps=this.units.filter(u=>u.side==='player'); if (!ps.length) return null;
    let n=ps[0],md=Math.abs(n.col-e.col)+Math.abs(n.row-e.row);
    for (const p of ps) { const d=Math.abs(p.col-e.col)+Math.abs(p.row-e.row); if (d<md){md=d;n=p;} }
    return n;
  }
  finishEnemyTurn() { if (this.isGameOver) return; this.turnNumber++; this.clearHighlight(); this.startPlayerTurn(); }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          胜 负 判 断                                 ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  checkBattleEnd() {
    if (this.isGameOver) return;
    if (!this.units.find(u=>u.id==='shaoye')) { this.addBattleLog('少将军 阵亡！'); this.showBattleEndOverlay('lose'); return; }
    if (!this.units.filter(u=>u.side==='enemy').length) { this.addBattleLog('敌军全部被击退！'); this.showBattleEndOverlay('win'); }
  }
  showBattleEndOverlay(result) {
    this.isGameOver=true; this.clearAllPlayerState(); this.clearThreatRange();
    this.updateEndTurnBtn(false); this.hideAttackConfirmUI();

    const mask=this.add.graphics(); mask.fillStyle(0x000000,0.6); mask.fillRect(0,0,360,640);

    const isWin=result==='win';
    const msg=isWin?'胜利！敌军已被击退':'失败！主将阵亡';
    const color=isWin?'#FFD700':'#FF4444';
    this.add.text(180,260,msg,{
      fontFamily:'"Microsoft YaHei","PingFang SC",sans-serif',fontSize:'24px',color,fontStyle:'bold',
    }).setOrigin(0.5);
    this.add.text(180,300,`共 ${this.turnNumber} 回合`,{
      fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'14px',color:'#cccccc',
    }).setOrigin(0.5);

    // 重新开始按钮 → 回到开场界面
    this.createButton(140,360,80,36,0x4A90D9,'重新开始',()=>this.scene.restart());

    this.infoLine1.setText(isWin?'战斗胜利！':'战斗失败……'); this.infoLine1.setColor(color);
    this.infoLine2.setText(''); this.infoLine3.setText('');
    this.setHint(isWin?'胜利！':'失败……',color);
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          开 场 界 面                                 ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  showOpeningScreen() {
    this.battleStarted = false;

    const bg = this.add.graphics();
    bg.fillStyle(0xF5F0E1); bg.fillRect(0,0,360,640);
    bg.fillStyle(0x3a2a1a,0.08); bg.fillRect(20,50,320,540);

    // 标题
    this.add.text(180,120,'墨阵三国',{
      fontFamily:'"Microsoft YaHei","KaiTi",serif',fontSize:'36px',
      color:'#3a2a1a',fontStyle:'bold',
    }).setOrigin(0.5);

    // 关卡信息
    this.add.text(180,190,'第一关：渡口伏兵',{
      fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'18px',color:'#5a4a3a',fontStyle:'bold',
    }).setOrigin(0.5);

    // 背景故事
    this.add.text(180,240,'敌军斥候突袭渡口，\n请率小队击退来敌。',{
      fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'14px',color:'#6a5a4a',
      align:'center',lineSpacing:6,
    }).setOrigin(0.5);

    // 胜利/失败条件
    const condStyle = { fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'12px',color:'#8a7a6a',align:'center' };
    this.add.text(180,310,'胜利条件：击败所有敌军\n失败条件：主将阵亡',condStyle).setOrigin(0.5);

    // 开始按钮
    this.createButton(115,420,130,44,0x4A90D9,'开始战斗',()=>this.startBattle());

    // 版本信息
    this.add.text(180,600,'Demo v1.0 · Phaser',{
      fontFamily:'sans-serif',fontSize:'10px',color:'#c4b5a5',
    }).setOrigin(0.5);
  }

  startBattle() {
    this.battleStarted = true;
    // 清除开场界面（所有 children 中非持久化的）
    this.children.removeAll(true);
    // 重新创建游戏 UI
    this.drawBoard();
    this.drawUnits();
    this.createTopUI();
    this.createEndTurnButton();
    this.createThreatButton();
    this.createBottomUI();
    this.createTurnUI();
    this.startPlayerTurn();
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          通 用 按 钮 工 具                           ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  createButton(x,y,w,h,color,text,callback) {
    const bg=this.add.graphics();
    bg.fillStyle(color); bg.fillRoundedRect(x-w/2,y-h/2,w,h,8);
    const btn=this.add.text(x,y,text,{
      fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'16px',color:'#ffffff',fontStyle:'bold',
    }).setOrigin(0.5).setInteractive({useHandCursor:true});
    btn.on('pointerdown',callback);
    btn.on('pointerover',()=>{ bg.clear(); bg.fillStyle(color,0.8); bg.fillRoundedRect(x-w/2,y-h/2,w,h,8); });
    btn.on('pointerout',()=>{ bg.clear(); bg.fillStyle(color); bg.fillRoundedRect(x-w/2,y-h/2,w,h,8); });
    return {bg,btn};
  }

  // ==========================================================
  //  ╔══════════════════════════════════════════════════════╗
  //  ║          UI 创 建                                    ║
  //  ╚══════════════════════════════════════════════════════╝
  // ==========================================================
  createTopUI() {
    this.add.text(180,32,'第一关：渡口伏兵',{
      fontFamily:'"Microsoft YaHei","PingFang SC",sans-serif',fontSize:'20px',
      color:'#3a2a1a',fontStyle:'bold',
    }).setOrigin(0.5);

    this.turnText = this.add.text(180,58,'',{
      fontFamily:'"Microsoft YaHei","PingFang SC",sans-serif',fontSize:'14px',color:'#3a3a3a',
    }).setOrigin(0.5);
    this.turnNumText = this.add.text(180,78,'',{
      fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'12px',color:'#8a7a6a',
    }).setOrigin(0.5);

    const g=this.add.graphics(); g.lineStyle(1,COLOR_SEPARATOR); g.lineBetween(40,100,320,100);
  }
  createTurnUI() { this.currentTurn='player'; this.turnNumber=1; this.isGameOver=false; this.updateTurnUI(); }
  updateTurnUI() {
    if (!this.turnText||!this.turnNumText) return;
    this.turnText.setText(`当前回合：${this.currentTurn==='player'?'玩家回合':'敌方回合'}`);
    this.turnNumText.setText(`第 ${this.turnNumber} 回合`);
  }

  createEndTurnButton() {
    this.endTurnBtnBg=this.add.graphics();
    this.endTurnBtnBg.fillStyle(0x4A90D9);
    this.endTurnBtnBg.fillRoundedRect(268,110,76,30,7);
    this.endTurnBtn=this.add.text(306,125,'结束回合',{
      fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'14px',color:'#ffffff',fontStyle:'bold',
    }).setOrigin(0.5).setInteractive({useHandCursor:true});
    this.endTurnBtn.on('pointerdown',()=>this.endPlayerTurn());
  }
  updateEndTurnBtn(v) { if(this.endTurnBtnBg)this.endTurnBtnBg.setVisible(v); if(this.endTurnBtn)this.endTurnBtn.setVisible(v); }

  createThreatButton() {
    this.threatBtnBg=this.add.graphics();
    this.threatBtnBg.fillStyle(0xAB47BC);
    this.threatBtnBg.fillRoundedRect(16,110,76,30,7);
    this.threatBtn=this.add.text(54,125,'显示威胁',{
      fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'14px',color:'#ffffff',fontStyle:'bold',
    }).setOrigin(0.5).setInteractive({useHandCursor:true});
    this.threatBtn.on('pointerdown',()=>this.toggleThreatRange());
  }

  createBottomUI() {
    this.hintText=this.add.text(180,470,'',{
      fontFamily:'"Microsoft YaHei",sans-serif',fontSize:'11px',color:'#8a8a8a',
    }).setOrigin(0.5);

    this.infoLine1=this.add.text(180,488,'',{
      fontFamily:'"Microsoft YaHei","PingFang SC",sans-serif',fontSize:'14px',color:'#3a3a3a',
    }).setOrigin(0.5);
    this.infoLine2=this.add.text(180,510,'',{
      fontFamily:'"Microsoft YaHei","PingFang SC",sans-serif',fontSize:'13px',color:'#3a3a3a',
    }).setOrigin(0.5);
    this.infoLine3=this.add.text(180,532,'',{
      fontFamily:'"Microsoft YaHei","PingFang SC",sans-serif',fontSize:'13px',color:'#6a6a6a',
    }).setOrigin(0.5);

    this.logLines=[];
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

    // 先显示开场界面
    this.showOpeningScreen();

    // 点击监听（始终监听，但 handleClick 内部会判断 battleStarted）
    this.input.on('pointerdown',(pointer)=>this.handleClick(pointer));
  }
}
