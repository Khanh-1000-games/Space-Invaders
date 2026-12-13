import {
  PLAYER_TEXTURE_KEY,
  PLAYER_MOVE_SPEED,
  PLAYER_MOVE_INTERVAL,
  WALL_LEFT,
  WALL_RIGHT,
} from '../constants.js';

/**
 * Player object.
 *
 * - Là Arcade physics sprite nên có sẵn body hình chữ nhật làm collider.
 * - Texture được vẽ bằng Graphics và generate ra lúc runtime (không cần asset).
 * - Di chuyển ngang bằng input, vị trí bị cap theo 2 cạnh trái/phải.
 */
export default class Player extends Phaser.Physics.Arcade.Sprite {
  // Vẽ texture con tàu 1 lần cho cả scene.
  static ensureTexture(scene) {
    if (scene.textures.exists(PLAYER_TEXTURE_KEY)) return;

    const g = scene.add.graphics();

    // Thân tàu.
    g.fillStyle(0x7dd3fc, 1);
    g.lineStyle(1, 0xe0f2fe, 1);
    g.beginPath();
    g.moveTo(18, 0);
    g.lineTo(24, 10);
    g.lineTo(35, 23);
    g.lineTo(26, 21);
    g.lineTo(22, 27);
    g.lineTo(14, 27);
    g.lineTo(10, 21);
    g.lineTo(1, 23);
    g.lineTo(12, 10);
    g.closePath();
    g.fillPath();
    g.strokePath();

    // Buồng lái.
    g.fillStyle(0xffffff, 1);
    g.fillCircle(18, 10, 2.5);

    g.generateTexture(PLAYER_TEXTURE_KEY, 36, 28);
    g.destroy();
  }

  constructor(scene, x, y) {
    Player.ensureTexture(scene);

    super(scene, x, y, PLAYER_TEXTURE_KEY);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(10);

    // Collider box: hình chữ nhật 36x20, nằm ở phần thân dưới của tàu.
    // Rộng bằng đúng bề ngang sprite để mép tàu chạm line 2 bên khi bị cap.
    this.body.setAllowGravity(false);
    this.body.setSize(36, 20);
    this.body.setOffset(0, 7);

    // Di chuyển theo bước, giống enemy: mỗi moveInterval nhích moveSpeed px.
    this.moveSpeed = PLAYER_MOVE_SPEED;
    this.moveInterval = PLAYER_MOVE_INTERVAL;
    this.moveTimer = 0;
  }

  /** Vị trí đầu tàu — nơi projectile xuất phát. */
  getMuzzlePosition() {
    return {
      x: this.x,
      y: this.y - this.height / 2 - 6,
    };
  }

  /**
   * @param {boolean} left  đang giữ phím trái
   * @param {boolean} right đang giữ phím phải
   * @param {number}  delta thời gian frame (ms)
   */
  move(left, right, delta) {
    this.moveTimer += delta;

    while (this.moveTimer >= this.moveInterval) {
      this.moveTimer -= this.moveInterval;
      this.moveStep(left, right);
    }
  }

  moveStep(left, right) {
    const direction = (right ? 1 : 0) - (left ? 1 : 0);

    // Không giữ phím nào thì không bước.
    if (direction === 0) return;

    this.x += direction * this.moveSpeed;

    // Cap vị trí theo 2 cạnh, tính thêm nửa bề ngang collider box
    // để body không bao giờ vượt qua line.
    const halfColliderWidth = this.body.halfWidth;
    this.x = Phaser.Math.Clamp(
      this.x,
      WALL_LEFT + halfColliderWidth,
      WALL_RIGHT - halfColliderWidth
    );
  }
}
