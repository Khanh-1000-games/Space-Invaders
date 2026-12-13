import Enemy from './Enemy.js';
import {
  GAME_WIDTH,
  ENEMY_ROWS,
  ENEMY_COLS,
  ENEMY_SPACING_X,
  ENEMY_SPACING_Y,
  ENEMY_START_Y,
  ENEMY_HORIZONTAL_MOVE_INTERVAL,
  ENEMY_VERTICAL_MOVE_INTERVAL,
  ENEMY_VERTICAL_SPEED,
} from '../constants.js';

/**
 * EnemyFormation.
 *
 * Giữ hướng đi chung của cả formation. Mỗi interval, formation kiểm tra
 * enemy ở mép trước (trái/phải tuỳ hướng): nếu bước tiếp theo của nó vượt
 * biên thì đổi hướng cho toàn bộ formation rồi mới cho tất cả cùng bước.
 */
export default class EnemyFormation {
  constructor(scene, options = {}) {
    this.scene = scene;

    this.rows = options.rows ?? ENEMY_ROWS;
    this.cols = options.cols ?? ENEMY_COLS;
    this.horizontalMoveInterval =
      options.horizontalMoveInterval ?? ENEMY_HORIZONTAL_MOVE_INTERVAL;
    this.verticalMoveInterval =
      options.verticalMoveInterval ?? ENEMY_VERTICAL_MOVE_INTERVAL;
    this.verticalSpeed = options.verticalSpeed ?? ENEMY_VERTICAL_SPEED;

    // Interval đang dùng cho lần bước kế tiếp (ngang hoặc sau khi xuống).
    this.currentMoveInterval = this.horizontalMoveInterval;
    this.moveTimer = 0;

    // Hướng ban đầu random, dùng chung cho cả formation.
    this.direction = Phaser.Math.Between(0, 1) === 0 ? -1 : 1;

    this.enemies = [];
    this.group = scene.physics.add.group();

    this.spawn();
  }

  /** Spawn rows x cols, căn giữa màn hình theo chiều ngang. */
  spawn() {
    const formationWidth = (this.cols - 1) * ENEMY_SPACING_X;
    const startX = (GAME_WIDTH - formationWidth) / 2;

    for (let row = 0; row < this.rows; row += 1) {
      for (let col = 0; col < this.cols; col += 1) {
        const enemy = new Enemy(
          this.scene,
          startX + col * ENEMY_SPACING_X,
          ENEMY_START_Y + row * ENEMY_SPACING_Y,
          {
            direction: this.direction,
            horizontalMoveInterval: this.horizontalMoveInterval,
            verticalMoveInterval: this.verticalMoveInterval,
            formation: this,
          }
        );

        this.enemies.push(enemy);
        this.group.add(enemy);
      }
    }
  }

  update(time, delta) {
    this.moveTimer += delta;

    while (this.moveTimer >= this.currentMoveInterval) {
      this.moveTimer -= this.currentMoveInterval;
      const descended = this.step();

      if (descended) {
        // Vừa đi xuống: lần di chuyển kế tiếp chờ vertical interval.
        this.currentMoveInterval = this.verticalMoveInterval;
        this.moveTimer = 0;
      } else {
        this.currentMoveInterval = this.horizontalMoveInterval;
      }
    }
  }

  /** @returns {boolean} true nếu vừa chạm biên và đi xuống. */
  step() {
    const edgeEnemy = this.getEdgeEnemy(this.direction);

    // Chạm biên: đổi hướng ngang → đi xuống. Tick này KHÔNG đi ngang;
    // sau vertical move interval mới đi ngang theo hướng mới.
    if (edgeEnemy && edgeEnemy.wouldExceed(this.direction)) {
      this.flipDirection();
      this.descend();
      return true;
    }

    for (const enemy of this.enemies) {
      if (enemy.active) enemy.step(this.direction);
    }

    return false;
  }

  /** Cả formation đi xuống 1 khoảng. */
  descend() {
    for (const enemy of this.enemies) {
      if (enemy.active) enemy.descend(this.verticalSpeed);
    }
  }

  /** Enemy xa nhất về phía đang di chuyển (trái hoặc phải). */
  getEdgeEnemy(direction) {
    let edgeEnemy = null;

    for (const enemy of this.enemies) {
      if (!enemy.active) continue;

      if (!edgeEnemy) {
        edgeEnemy = enemy;
      } else if (direction > 0 ? enemy.x > edgeEnemy.x : enemy.x < edgeEnemy.x) {
        edgeEnemy = enemy;
      }
    }

    return edgeEnemy;
  }

  /** Đổi hướng và thông báo cho toàn bộ enemy trong formation. */
  flipDirection() {
    this.direction *= -1;

    for (const enemy of this.enemies) {
      enemy.direction = this.direction;
    }
  }

  /** Xoá enemy khỏi formation (khi bị bắn chết). */
  removeEnemy(enemy) {
    const index = this.enemies.indexOf(enemy);
    if (index !== -1) this.enemies.splice(index, 1);

    this.group.remove(enemy, true, true);
  }
}
