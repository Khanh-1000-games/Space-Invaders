import {
  GAME_WIDTH,
  GAME_HEIGHT,
  WALL_LEFT,
  WALL_RIGHT,
  PLAYER_BOTTOM_MARGIN,
  PROJECTILE_TEXTURE_KEY,
  PROJECTILE_MAX,
} from '../constants.js';
import Player from '../objects/Player.js';
import Projectile from '../objects/Projectile.js';
import EnemyFormation from '../objects/EnemyFormation.js';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('game');
  }

  create() {
    this.isGameOver = false;

    this.createStarfield();
    this.drawWalls();

    // Spawn bottom center, cách bottom edge 1 khoảng.
    this.player = new Player(
      this,
      GAME_WIDTH / 2,
      GAME_HEIGHT - PLAYER_BOTTOM_MARGIN
    );

    this.createProjectilePool();
    this.createEnemies();
    this.setupInput();

    this.add
      .text(WALL_LEFT + 14, 14, 'A / S — move\nSPACE — shoot\nB — collider', {
        fontFamily: 'ui-monospace, Menlo, monospace',
        fontSize: '13px',
        color: '#64748b',
        lineSpacing: 4,
      })
      .setDepth(20);
  }

  createProjectilePool() {
    Projectile.ensureTexture(this);

    // Pool projectile: tối đa PROJECTILE_MAX viên cùng lúc.
    this.projectiles = this.physics.add.group({
      classType: Projectile,
      maxSize: PROJECTILE_MAX,
      allowGravity: false,
    });
  }

  createEnemies() {
    this.enemyFormation = new EnemyFormation(this);
    this.enemies = this.enemyFormation.group;
  }

  setupInput() {
    const keyboard = this.input.keyboard;

    this.cursors = keyboard.createCursorKeys();
    this.keys = keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.S,
      rightAlt: Phaser.Input.Keyboard.KeyCodes.D,
    });
    this.debugKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.B);
    this.fireKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  drawWalls() {
    const walls = this.add.graphics().setDepth(5);
    walls.lineStyle(2, 0xffffff, 1);
    walls.lineBetween(WALL_LEFT, 0, WALL_LEFT, GAME_HEIGHT);
    walls.lineBetween(WALL_RIGHT, 0, WALL_RIGHT, GAME_HEIGHT);
  }

  createStarfield() {
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(1, 1, 1);
    g.generateTexture('star', 2, 2);
    g.destroy();

    this.stars = [];
    for (let i = 0; i < 90; i += 1) {
      const star = this.add
        .image(
          Phaser.Math.Between(0, GAME_WIDTH),
          Phaser.Math.Between(0, GAME_HEIGHT),
          'star'
        )
        .setAlpha(Phaser.Math.FloatBetween(0.15, 0.8))
        .setScale(Phaser.Math.FloatBetween(0.6, 1.8))
        .setDepth(0);

      this.stars.push({
        star,
        speed: Phaser.Math.FloatBetween(8, 35),
      });
    }
  }

  update(time, delta) {
    if (this.isGameOver) return;

    const left = this.keys.left.isDown || this.cursors.left.isDown;
    const right =
      this.keys.right.isDown ||
      this.keys.rightAlt.isDown ||
      this.cursors.right.isDown;

    this.player.move(left, right, delta);
    this.enemyFormation.update(time, delta);

    if (this.checkDefeat()) {
      this.triggerGameOver();
      return;
    }

    this.updateStarfield(delta);
    this.updateProjectiles();
    this.checkProjectileHits();

    if (Phaser.Input.Keyboard.JustDown(this.fireKey)) {
      this.fireProjectile();
    }

    if (Phaser.Input.Keyboard.JustDown(this.debugKey)) {
      this.toggleColliderDebug();
    }
  }

  fireProjectile() {
    const { x, y } = this.player.getMuzzlePosition();
    const projectile = this.projectiles.get(x, y, PROJECTILE_TEXTURE_KEY);

    // Pool đã đầy (đang có PROJECTILE_MAX viên bay).
    if (!projectile) return;

    projectile.fire(x, y);
  }

  updateProjectiles() {
    for (const projectile of this.projectiles.getChildren()) {
      if (projectile.active && projectile.y < -20) {
        projectile.disableBody(true, true);
      }
    }
  }

  /** Game over khi có enemy đi xuống tới ngang player (y = player.y). */
  checkDefeat() {
    return this.enemies
      .getChildren()
      .some((enemy) => enemy.active && enemy.y >= this.player.y);
  }

  triggerGameOver() {
    if (this.isGameOver) return;

    this.isGameOver = true;
    this.physics.pause();

    this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x05070f, 0.72)
      .setOrigin(0)
      .setDepth(30);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'GAME OVER', {
        fontFamily: 'ui-monospace, Menlo, monospace',
        fontSize: '48px',
        fontStyle: 'bold',
        color: '#f87171',
      })
      .setOrigin(0.5)
      .setDepth(31);
  }

  checkProjectileHits() {
    const enemies = this.enemies.getChildren().filter((enemy) => enemy.active);
    if (enemies.length === 0) return;

    const projectileRect = new Phaser.Geom.Rectangle();

    for (const projectile of this.projectiles.getChildren()) {
      if (!projectile.active) continue;

      projectileRect.setTo(
        projectile.body.x,
        projectile.body.y,
        projectile.body.width,
        projectile.body.height
      );

      const enemy = enemies.find(
        (target) =>
          target.active &&
          Phaser.Geom.Intersects.RectangleToRectangle(
            projectileRect,
            target.hurtbox
          )
      );

      if (!enemy) continue;

      projectile.disableBody(true, true);

      if (enemy.takeDamage(projectile.damage)) {
        this.enemyFormation.removeEnemy(enemy);
      }
    }
  }

  updateStarfield(delta) {
    const dt = delta / 1000;

    for (const { star, speed } of this.stars) {
      star.y += speed * dt;
      if (star.y > GAME_HEIGHT + 2) {
        star.y = -2;
        star.x = Phaser.Math.Between(0, GAME_WIDTH);
      }
    }
  }

  toggleColliderDebug() {
    const world = this.physics.world;
    world.drawDebug = !world.drawDebug;

    if (world.drawDebug && !world.debugGraphic) {
      world.createDebugGraphic();
    }

    if (world.debugGraphic) {
      world.debugGraphic.setVisible(world.drawDebug);
      if (!world.drawDebug) world.debugGraphic.clear();
    }
  }
}
