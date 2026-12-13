import {
  ENEMY_TEXTURE_KEY,
  ENEMY_HP,
  ENEMY_MOVE_SPEED,
  ENEMY_HORIZONTAL_MOVE_INTERVAL,
  ENEMY_VERTICAL_MOVE_INTERVAL,
  ENEMY_HURTBOX_WIDTH,
  ENEMY_HURTBOX_HEIGHT,
  WALL_LEFT,
  WALL_RIGHT,
} from '../constants.js';

/**
 * Enemy object.
 *
 * Di chuyển theo kiểu "bước" theo nhịp của formation: nhích moveSpeed px
 * về phía direction. Formation chịu trách nhiệm kiểm tra biên, đổi hướng,
 * đi xuống và canh move interval cho cả nhóm; enemy chỉ báo "bước này có
 * vượt biên không" và thực hiện bước.
 */
export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  static ensureTexture(scene) {
    if (scene.textures.exists(ENEMY_TEXTURE_KEY)) return;

    const g = scene.add.graphics();

    // Thân alien.
    g.fillStyle(0xf87171, 1);
    g.fillRect(6, 0, 20, 4);
    g.fillRect(2, 4, 28, 12);
    g.fillRect(0, 8, 4, 4);
    g.fillRect(28, 8, 4, 4);
    g.fillRect(6, 16, 6, 8);
    g.fillRect(20, 16, 6, 8);
    g.fillRect(14, 16, 4, 4);

    // Mắt.
    g.fillStyle(0xffffff, 1);
    g.fillRect(9, 8, 5, 5);
    g.fillRect(18, 8, 5, 5);

    g.generateTexture(ENEMY_TEXTURE_KEY, 32, 24);
    g.destroy();
  }

  constructor(scene, x, y, options = {}) {
    Enemy.ensureTexture(scene);

    super(scene, x, y, ENEMY_TEXTURE_KEY);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(8);

    this.hp = options.hp ?? ENEMY_HP;
    this.moveSpeed = options.moveSpeed ?? ENEMY_MOVE_SPEED;
    this.horizontalMoveInterval =
      options.horizontalMoveInterval ?? ENEMY_HORIZONTAL_MOVE_INTERVAL;
    this.verticalMoveInterval =
      options.verticalMoveInterval ?? ENEMY_VERTICAL_MOVE_INTERVAL;
    this.direction = options.direction ?? 1;
    this.formation = options.formation ?? null;

    this.body.setAllowGravity(false);
    this.body.setSize(30, 20);
    this.body.setOffset(1, 4);

    // Hurtbox hình chữ nhật, dùng để nhận damage từ projectile.
    this.hurtbox = new Phaser.Geom.Rectangle(
      0,
      0,
      ENEMY_HURTBOX_WIDTH,
      ENEMY_HURTBOX_HEIGHT
    );
    this.syncHurtbox();
  }

  syncHurtbox() {
    this.hurtbox.setTo(
      this.x - this.hurtbox.width / 2,
      this.y - this.hurtbox.height / 2,
      this.hurtbox.width,
      this.hurtbox.height
    );
  }

  takeDamage(amount = 1) {
    this.hp -= amount;
    return this.hp <= 0;
  }

  /** Bước tiếp theo theo direction có vượt ra ngoài 2 cạnh không? */
  wouldExceed(direction = this.direction) {
    const halfColliderWidth = this.body.halfWidth;
    const nextX = this.x + direction * this.moveSpeed;

    return (
      nextX < WALL_LEFT + halfColliderWidth ||
      nextX > WALL_RIGHT - halfColliderWidth
    );
  }

  /** Thực hiện 1 bước theo hướng của formation. */
  step(direction = this.direction) {
    this.direction = direction;

    const halfColliderWidth = this.body.halfWidth;
    const nextX = this.x + direction * this.moveSpeed;

    this.x = Phaser.Math.Clamp(
      nextX,
      WALL_LEFT + halfColliderWidth,
      WALL_RIGHT - halfColliderWidth
    );

    this.syncHurtbox();
  }

  /** Đi xuống 1 khoảng khi formation chạm biên. */
  descend(distance) {
    this.y += distance;
    this.syncHurtbox();
  }
}
