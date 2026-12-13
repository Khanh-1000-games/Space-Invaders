import {
  PROJECTILE_TEXTURE_KEY,
  PROJECTILE_SPEED,
  PROJECTILE_DAMAGE,
} from '../constants.js';

/**
 * Projectile bắn ra từ đầu player.
 *
 * Được quản lý bởi physics group trong GameScene (pooling), nên class này
 * không tự add vào scene mà để group làm việc đó.
 */
export default class Projectile extends Phaser.Physics.Arcade.Image {
  static ensureTexture(scene) {
    if (scene.textures.exists(PROJECTILE_TEXTURE_KEY)) return;

    const g = scene.add.graphics();

    // Viền cyan + lõi trắng.
    g.fillStyle(0x67e8f9, 1);
    g.fillRect(0, 0, 4, 12);
    g.fillStyle(0xffffff, 1);
    g.fillRect(1, 1, 2, 10);

    g.generateTexture(PROJECTILE_TEXTURE_KEY, 4, 12);
    g.destroy();
  }

  constructor(scene, x, y) {
    super(scene, x, y, PROJECTILE_TEXTURE_KEY);
    this.setDepth(9);
    this.damage = PROJECTILE_DAMAGE;
  }

  /** Bắn từ vị trí (x, y), bay thẳng lên trên. */
  fire(x, y) {
    this.enableBody(true, x, y, true, true);

    this.body.setAllowGravity(false);
    this.body.setSize(4, 10);
    this.body.setOffset(0, 1);

    this.setVelocity(0, -PROJECTILE_SPEED);
  }
}
