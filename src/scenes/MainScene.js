import * as Phaser from 'phaser';

export default class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
  }

  create() {
    // 宣纸色背景
    this.cameras.main.setBackgroundColor('#F5F0E1');

    // 居中显示标题
    this.add.text(180, 300, '墨阵三国 Demo', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '28px',
      color: '#3a3a3a',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // 副标题
    this.add.text(180, 350, 'Phaser 4 · Vite', {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '14px',
      color: '#8a8a8a',
    }).setOrigin(0.5);
  }
}
