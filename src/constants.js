export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 600;

// 2 cạnh trái/phải của playfield — vẽ bằng 1 line trắng ở mỗi bên.
export const WALL_LEFT = 1;
export const WALL_RIGHT = GAME_WIDTH - 1;

// Khoảng cách từ bottom edge lên tới tâm player khi spawn.
export const PLAYER_BOTTOM_MARGIN = 56;

export const PLAYER_MOVE_SPEED = 24; // px mỗi lần bước
export const PLAYER_MOVE_INTERVAL = 80; // ms giữa 2 lần bước
export const PLAYER_TEXTURE_KEY = 'player';

export const PROJECTILE_TEXTURE_KEY = 'projectile';
export const PROJECTILE_SPEED = 560;
export const PROJECTILE_DAMAGE = 1;
export const PROJECTILE_MAX = 10;

// Enemy.
export const ENEMY_TEXTURE_KEY = 'enemy';
export const ENEMY_HP = 1;
export const ENEMY_MOVE_SPEED = 18; // px mỗi lần bước ngang
export const ENEMY_VERTICAL_SPEED = 24; // px mỗi lần đi xuống khi chạm biên
export const ENEMY_HORIZONTAL_MOVE_INTERVAL = 600; // ms giữa 2 lần bước ngang
// Sau khi đi xuống, formation chờ interval này rồi mới đi ngang lại.
export const ENEMY_VERTICAL_MOVE_INTERVAL = 900;
export const ENEMY_HURTBOX_WIDTH = 32;
export const ENEMY_HURTBOX_HEIGHT = 24;

// Enemy spawner: 5 hàng x 11 con, căn giữa theo chiều ngang.
export const ENEMY_ROWS = 5;
export const ENEMY_COLS = 11;
export const ENEMY_SPACING_X = 64;
export const ENEMY_SPACING_Y = 56;
export const ENEMY_START_Y = 120;
