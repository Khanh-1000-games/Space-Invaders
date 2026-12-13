# AGENTS.md — context cho các session sau

## Tổng quan

- Game **Space Invaders 2D** viết bằng **Phaser 3.90 + Arcade Physics**, ES module thuần.
- **Không có Node/npm/build step.** Phaser được vendor sẵn ở `vendor/phaser.min.js`
  và nạp bằng `<script>` thường trước các module trong `index.html`.
- Chạy game:
  ```bash
  cd "/Users/kkhanh/Documents/Projects/Space Invaders"
  python3 -m http.server 8000
  ```
  Mở http://localhost:8000 — bắt buộc chạy qua HTTP vì dùng ES module.
- Remote: https://github.com/Khanh-1000-games/Space-Invaders (branch `main`).
- Code/comment dùng tiếng Việt, mỗi object là 1 class riêng trong `src/objects/`.

## File & trách nhiệm

| File | Trách nhiệm |
| --- | --- |
| `src/main.js` | Tạo `Phaser.Game` (AUTO renderer, Arcade physics, scale FIT). Gán `window.game` để debug. |
| `src/constants.js` | Toàn bộ thông số gameplay: kích thước, wall, tốc độ/interval, hp, spawn. |
| `src/objects/Player.js` | Player sprite, di chuyển theo bước, clamp 2 cạnh, muzzle position. |
| `src/objects/Projectile.js` | Projectile pool, texture, damage, bay lên. |
| `src/objects/Enemy.js` | Enemy sprite, hurtbox, takeDamage, bước ngang/xuống. |
| `src/objects/EnemyFormation.js` | Spawn formation, giữ direction chung, nhịp di chuyển, flip + descend, remove enemy. |
| `src/scenes/GameScene.js` | Lắp ráp object, input, va chạm đạn–enemy, defeat/game over, starfield, wall. |

## Thông số hiện tại (`src/constants.js`)

- Game: 800×600, wall trái/phải ở `x = 1` và `x = 799` (line trắng 2px).
- Player: spawn `(400, 544)`, collider 36×20 tại offset `(0, 7)`,
  `PLAYER_MOVE_SPEED = 24`, `PLAYER_MOVE_INTERVAL = 80ms`.
- Projectile: speed 560 px/s, damage 1, pool tối đa 10, collider 4×10.
- Enemy: hp 1, move speed 18, vertical speed 24, hurtbox 32×24, collider 30×20.
- Formation: 5 hàng × 11 cột, spacing 64×56, bắt đầu ở `y = 120`, căn giữa ngang.
- Interval: horizontal 600ms, vertical 900ms (dùng sau khi descend).

## Luồng & invariant quan trọng

### Player
- Di chuyển **theo bước**, không dùng velocity: mỗi `moveInterval` cộng dồn
  `moveSpeed` px theo input A/S (hỗ trợ thêm D/mũi tên).
- `x` clamp trong `[WALL_LEFT + body.halfWidth, WALL_RIGHT - body.halfWidth]`.
- Muzzle: `y = player.y - player.height / 2 - 6`.

### Projectile
- `Space` (JustDown) → lấy 1 viên từ pool (`physics.add.group` + `classType`).
- Bay thẳng lên; ra khỏi `y < -20` thì `disableBody(true, true)` để tái sử dụng.
- Va chạm dùng **hurtbox** của enemy, không dùng physics overlap.

### Enemy & formation
- Enemy **không tự chạy timer**. `EnemyFormation` giữ nhịp chung cho cả đội hình.
- Mỗi interval formation tìm enemy ở mép trước theo `direction`
  (`getEdgeEnemy`), nếu `wouldExceed`:
  1. `flipDirection()` → gán direction mới cho **mọi** enemy,
  2. `descend()` → tất cả `y += ENEMY_VERTICAL_SPEED`,
  3. `currentMoveInterval = verticalMoveInterval` (900ms), reset timer;
     tick này không đi ngang.
- Tick thường: tất cả cùng `step()` ngang 18px. Nhờ vậy khoảng cách formation
  luôn giữ nguyên (trước khi enemy bị bắn chết).
- `direction` random ±1 lúc spawn, dùng chung.
- Hurtbox được `syncHurtbox()` sau mỗi lần `step`/`descend`.
- Enemy chết: `enemyFormation.removeEnemy(enemy)` → splice khỏi array + xoá khỏi
  group/scene.

### Defeat
- Mỗi frame, sau `enemyFormation.update()`: nếu bất kỳ enemy active nào
  `enemy.y >= player.y` → `triggerGameOver()`.
- Game over: set `isGameOver`, `physics.pause()`, overlay tối + chữ `GAME OVER`;
  đầu `update()` return sớm nên input/gameplay bị đóng băng.

## Gotchas đã gặp (đừng lặp lại)

1. **Phaser y hướng xuống**: đi xuống = `y` tăng. Defeat là `enemy.y >= player.y`.
2. **Không gọi `body.updateFromGameObject()` sau khi tự set `x`** trong scene update:
   Arcade `Body.postUpdate` sẽ cộng thêm delta một lần nữa (đi x2). Cứ set `x`,
   body sẽ tự sync ở physics preUpdate frame sau.
3. **Physics group với `classType`**: constructor chạy *trước khi* group tạo body,
   nên không được đụng `this.body` trong constructor. Cấu hình body trong `fire()`.
4. Không thêm timer riêng cho từng enemy — sẽ làm formation lệch hàng. Nhịp nằm
   ở `EnemyFormation`.
5. Khi xoá enemy giữa lúc update, luôn lọc `enemy.active`; hit check dùng snapshot
   danh sách enemy.
6. Nút `B` chỉ hiển thị **physics body** (collider), không vẽ hurtbox.
7. `window.game` có sẵn để debug trong DevTools.

## Trạng thái hiện tại

Đã có: player, bắn đạn, enemy formation 5×11, damage/hp, hurtbox, descend khi
chạm biên, defeat + game over. **Chưa có:** restart, score, enemy bắn, âm thanh,
enemy chạm player (chỉ có defeat theo y), mobile control.

## Kiểm thử nhanh

- Mở DevTools Console, dùng `game.scene.getScene('game')` để truy cập scene.
- Không có test framework. Từng dùng WKWebView + `game.step(ts, 16)` để test
  logic tất định (server tĩnh + ép vị trí enemy/player).
- Kiểm tra syntax nhanh bằng JavaScriptCore:
  ```bash
  /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m src/main.js
  ```
  (lỗi `Phaser is not defined` = parse OK, chỉ thiếu runtime).
