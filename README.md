# Space Invaders

Game 2D làm bằng [Phaser 3](https://phaser.io/) + Arcade Physics. Hiện tại có
player object, playfield, cơ chế bắn projectile, enemy formation, damage khi
projectile trúng enemy và defeat/game over.

> Ngữ cảnh kỹ thuật, invariant và các "gotcha" cho session sau:
> xem [AGENTS.md](./AGENTS.md).

## Chạy game

Không cần cài Node/npm — Phaser đã được vendor sẵn trong `vendor/phaser.min.js`.
Vì dùng ES module nên cần chạy qua HTTP server:

```bash
python3 -m http.server 8000
```

Mở http://localhost:8000

## Điều khiển

| Phím | Hành động |
| --- | --- |
| `A` (hoặc `←`) | Di chuyển trái |
| `S` (hoặc `D` / `→`) | Di chuyển phải |
| `Space` | Bắn projectile |
| `B` | Bật/tắt hiển thị collider box |

## Cấu trúc

```
index.html
vendor/phaser.min.js
src/
  main.js               # khởi tạo Phaser.Game
  constants.js          # kích thước, wall, speed...
  objects/Player.js     # player object
  objects/Projectile.js # projectile object
  objects/Enemy.js      # enemy object
  objects/EnemyFormation.js # quản lý hướng đi + spawn formation
  scenes/GameScene.js   # scene chính
```

## Player object

- Spawn ở bottom center, cách bottom edge 56px.
- Là `Phaser.Physics.Arcade.Sprite` với collider box hình chữ nhật 36×20
  (`body.setSize(36, 20)` + `setOffset(0, 7)`).
- 2 cạnh trái/phải được vẽ bằng line trắng tại `WALL_LEFT` / `WALL_RIGHT`.
- Vị trí `x` được cap theo 2 cạnh, cộng thêm `body.halfWidth`, nên mép collider
  không bao giờ vượt qua line.
- Di chuyển theo bước giống enemy: `PLAYER_MOVE_SPEED` 24px mỗi
  `PLAYER_MOVE_INTERVAL` 80ms (chỉ bước khi đang giữ phím trái/phải).

## Projectile

- Nhấn `Space` → bắn 1 viên từ đầu tàu (`player.getMuzzlePosition()`).
- Bay thẳng lên với speed 560 px/s (`setVelocity(0, -PROJECTILE_SPEED)`).
- `damage = 1` (`PROJECTILE_DAMAGE`).
- Dùng physics group làm pool (tối đa 10 viên); viên nào bay ra khỏi top sẽ
  được disable để tái sử dụng.
- Trúng enemy → disable viên đạn, gây damage vào hurtbox của enemy.

## Enemy

Thông số trong `src/constants.js`:

| Thông số | Giá trị | Ý nghĩa |
| --- | --- | --- |
| `ENEMY_HP` | 1 | Máu |
| `ENEMY_MOVE_SPEED` | 18 | Số px nhích mỗi lần bước ngang |
| `ENEMY_VERTICAL_SPEED` | 24 | Số px đi xuống mỗi lần chạm biên |
| `ENEMY_HORIZONTAL_MOVE_INTERVAL` | 600ms | Thời gian giữa 2 lần bước ngang |
| `ENEMY_VERTICAL_MOVE_INTERVAL` | 900ms | Chờ sau khi đi xuống rồi mới đi ngang lại |
| `ENEMY_ROWS` × `ENEMY_COLS` | 5 × 11 | Kích thước formation |

- Spawn 5 hàng × 11 enemy, cách nhau 64px theo chiều ngang và 56px theo chiều
  dọc, căn giữa màn hình.
- Tất cả enemy dùng chung hướng đi ban đầu, random trái hoặc phải.
- Formation giữ `direction` chung và điều khiển nhịp di chuyển. Mỗi
  `horizontalMoveInterval`, formation tìm enemy ở mép trước (trái/phải theo
  hướng đi): nếu bước tiếp theo của nó vượt ra ngoài `WALL_LEFT`/`WALL_RIGHT`
  (đã tính collider) thì:
  1. đổi hướng ngang cho **toàn bộ** formation,
  2. cả formation đi xuống `ENEMY_VERTICAL_SPEED` px,
  3. chờ hết `verticalMoveInterval` (900ms) rồi mới đi ngang lại theo hướng
     mới. Các lần đi ngang bình thường vẫn theo `horizontalMoveInterval`.
- Nhờ vậy cả hàng luôn giữ nguyên khoảng cách 64px và đổi hướng đồng bộ.
- Hurtbox hình chữ nhật 32×24 (`enemy.hurtbox`) dùng để nhận damage; khác với
  collider 30×20 dùng cho physics/cap biên. Khi projectile chạm hurtbox và
  `hp <= 0`, enemy bị xoá khỏi formation.

## Defeat condition

- Mỗi frame kiểm tra: nếu có enemy nào `enemy.y >= player.y` (trục y của Phaser
  hướng xuống, nên di chuyển xuống làm y tăng) thì game over.
- Điểm chặn tạm thời lấy bằng `player.y` (hiện là 544).
- Khi game over: dừng update, pause physics (đạn/enemy đứng yên), hiện overlay
  `GAME OVER`.
