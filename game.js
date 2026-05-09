const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const TILE_SIZE = 40;
const COLS = 20;
const ROWS = 15;

const DIRECTIONS = {
    UP: 0,
    RIGHT: 1,
    DOWN: 2,
    LEFT: 3
};

const DIRECTION_VECTORS = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 }
];

class Tank {
    constructor(x, y, isPlayer = false) {
        this.x = x;
        this.y = y;
        this.width = 36;
        this.height = 36;
        this.direction = DIRECTIONS.UP;
        this.speed = isPlayer ? 3 : 1.5;
        this.isPlayer = isPlayer;
        this.color = isPlayer ? '#4CAF50' : '#f44336';
        this.bulletColor = isPlayer ? '#00ff88' : '#ff6b6b';
        this.bulletSpeed = isPlayer ? 6 : 3;
        this.shootCooldown = 0;
        this.shootInterval = isPlayer ? 15 : 90;
        this.alive = true;
        this.moveTimer = 0;
        this.moveInterval = Math.random() * 60 + 30;
    }

    update() {
        if (this.shootCooldown > 0) this.shootCooldown--;

        if (!this.isPlayer && this.alive) {
            this.moveTimer++;
            if (this.moveTimer >= this.moveInterval) {
                this.moveTimer = 0;
                this.moveInterval = Math.random() * 60 + 30;
                if (Math.random() < 0.7) {
                    this.direction = Math.floor(Math.random() * 4);
                }
                if (Math.random() < 0.4) {
                    this.shoot();
                }
            }

            const dir = DIRECTION_VECTORS[this.direction];
            this.move(dir.x, dir.y);
        }
    }

    move(dx, dy) {
        const newX = this.x + dx * this.speed;
        const newY = this.y + dy * this.speed;

        if (dx > 0) this.direction = DIRECTIONS.RIGHT;
        else if (dx < 0) this.direction = DIRECTIONS.LEFT;
        else if (dy > 0) this.direction = DIRECTIONS.DOWN;
        else if (dy < 0) this.direction = DIRECTIONS.UP;

        if (this.canMoveTo(newX, newY)) {
            this.x = newX;
            this.y = newY;
        }
    }

    canMoveTo(x, y) {
        if (x < 0 || x > canvas.width - this.width || y < 0 || y > canvas.height - this.height) {
            return false;
        }

        const corners = [
            { x: x + 2, y: y + 2 },
            { x: x + this.width - 2, y: y + 2 },
            { x: x + 2, y: y + this.height - 2 },
            { x: x + this.width - 2, y: y + this.height - 2 }
        ];

        for (const corner of corners) {
            const col = Math.floor(corner.x / TILE_SIZE);
            const row = Math.floor(corner.y / TILE_SIZE);
            if (game.map[row] && game.map[row][col] && game.map[row][col].type === 'brick') {
                return false;
            }
        }

        for (const tank of game.tanks) {
            if (tank !== this && tank.alive && this.rectCollides(x, y, tank)) {
                return false;
            }
        }

        return true;
    }

    rectCollides(x, y, other) {
        return x < other.x + other.width &&
               x + this.width > other.x &&
               y < other.y + other.height &&
               y + this.height > other.y;
    }

    shoot() {
        if (this.shootCooldown > 0) return;
        this.shootCooldown = this.shootInterval;

        const dir = DIRECTION_VECTORS[this.direction];
        const bulletX = this.x + this.width / 2 - 4;
        const bulletY = this.y + this.height / 2 - 4;
        game.bullets.push(new Bullet(bulletX, bulletY, this.direction, this.isPlayer, this.bulletSpeed));
    }

    draw() {
        if (!this.alive) return;

        ctx.save();

        ctx.fillStyle = this.color;
        ctx.fillRect(this.x + 4, this.y + 4, this.width - 8, this.height - 8);

        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.strokeRect(this.x + 4, this.y + 4, this.width - 8, this.height - 8);

        const cx = this.x + this.width / 2;
        const cy = this.y + this.height / 2;
        ctx.translate(cx, cy);
        ctx.rotate(this.direction * Math.PI / 2);

        ctx.fillStyle = this.isPlayer ? '#2e7d32' : '#c62828';
        ctx.fillRect(-6, -14, 12, 14);

        ctx.fillStyle = '#fff';
        ctx.fillRect(-2, -20, 4, 8);

        ctx.restore();

        ctx.fillStyle = '#333';
        ctx.fillRect(this.x + 10, this.y + 10, 6, 6);
        ctx.fillRect(this.x + 20, this.y + 10, 6, 6);
        ctx.fillRect(this.x + 10, this.y + 20, 6, 6);
        ctx.fillRect(this.x + 20, this.y + 20, 6, 6);
    }

    hit() {
        this.alive = false;
        game.createExplosion(this.x + this.width / 2, this.y + this.height / 2);
    }
}

class Bullet {
    constructor(x, y, direction, isPlayer, speed) {
        this.x = x;
        this.y = y;
        this.direction = direction;
        this.isPlayer = isPlayer;
        this.speed = speed;
        this.width = 8;
        this.height = 8;
        this.alive = true;
    }

    update() {
        const dir = DIRECTION_VECTORS[this.direction];
        this.x += dir.x * this.speed;
        this.y += dir.y * this.speed;

        if (this.x < 0 || this.x > canvas.width || this.y < 0 || this.y > canvas.height) {
            this.alive = false;
            return;
        }

        const col = Math.floor((this.x + this.width / 2) / TILE_SIZE);
        const row = Math.floor((this.y + this.height / 2) / TILE_SIZE);

        if (game.map[row] && game.map[row][col] && game.map[row][col].type === 'brick') {
            this.alive = false;
            game.map[row][col] = null;
            game.createExplosion(col * TILE_SIZE + TILE_SIZE / 2, row * TILE_SIZE + TILE_SIZE / 2, true);
            return;
        }

        for (const tank of game.tanks) {
            if (tank.alive && tank !== this.owner) {
                if (this.x < tank.x + tank.width &&
                    this.x + this.width > tank.x &&
                    this.y < tank.y + tank.height &&
                    this.y + this.height > tank.y) {
                    this.alive = false;

                    if (this.isPlayer && !tank.isPlayer) {
                        tank.hit();
                        game.addScore(100);
                    } else if (!this.isPlayer && tank.isPlayer) {
                        tank.hit();
                        game.playerHit();
                    }
                    return;
                }
            }
        }
    }

    draw() {
        ctx.fillStyle = this.isPlayer ? '#00ff88' : '#ff6b6b';
        ctx.shadowBlur = 8;
        ctx.shadowColor = ctx.fillStyle;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.shadowBlur = 0;
    }
}

class Explosion {
    constructor(x, y, small = false) {
        this.x = x;
        this.y = y;
        this.life = 20;
        this.maxLife = 20;
        this.small = small;
        this.particles = [];
        const count = small ? 8 : 15;
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: 0,
                y: 0,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8,
                size: Math.random() * 6 + 2,
                color: small ? '#d4a574' : `hsl(${Math.random() * 60 + 10}, 100%, 50%)`
            });
        }
    }

    update() {
        this.life--;
        for (const p of this.particles) {
            p.x += p.vx;
            p.y += p.vy;
            p.size *= 0.92;
        }
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        for (const p of this.particles) {
            ctx.fillStyle = p.color;
            ctx.globalAlpha = this.life / this.maxLife;
            ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
        ctx.restore();
    }
}

class Game {
    constructor() {
        this.map = [];
        this.tanks = [];
        this.bullets = [];
        this.explosions = [];
        this.player = null;
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.paused = false;
        this.gameOver = false;
        this.enemySpawnTimer = 0;
        this.enemySpawnInterval = 180;
        this.maxEnemies = 4;
        this.enemiesKilled = 0;
        this.enemiesToSpawn = 5;

        this.keys = {};
        this.setupInputs();
        this.generateMap();
        this.spawnPlayer();
    }

    setupInputs() {
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;

            if (e.key === ' ' && this.player && this.player.alive) {
                e.preventDefault();
                this.player.shoot();
            }
            if (e.key.toLowerCase() === 'p') {
                this.paused = !this.paused;
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
    }

    generateMap() {
        this.map = [];
        for (let row = 0; row < ROWS; row++) {
            this.map[row] = [];
            for (let col = 0; col < COLS; col++) {
                if (row === 0 || row === ROWS - 1 || col === 0 || col === COLS - 1) {
                    this.map[row][col] = { type: 'steel' };
                } else if (Math.random() < 0.15 &&
                           (row > 3 || col < 5 || col > COLS - 6)) {
                    this.map[row][col] = { type: 'brick' };
                } else {
                    this.map[row][col] = null;
                }
            }
        }

        const centerRows = [ROWS - 2, ROWS - 1];
        const centerCols = [Math.floor(COLS / 2) - 1, Math.floor(COLS / 2)];
        for (const r of centerRows) {
            for (const c of centerCols) {
                if (r >= 0 && r < ROWS && c >= 0 && c < COLS) {
                    this.map[r][c] = null;
                }
            }
        }
    }

    spawnPlayer() {
        this.player = new Tank(canvas.width / 2 - 18, canvas.height - 60, true);
        this.tanks.push(this.player);
    }

    spawnEnemy() {
        const spawnPoints = [
            { x: 40, y: 40 },
            { x: canvas.width / 2 - 18, y: 40 },
            { x: canvas.width - 80, y: 40 }
        ];
        const point = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];

        let blocked = false;
        for (const tank of this.tanks) {
            if (tank.alive && Math.abs(tank.x - point.x) < 50 && Math.abs(tank.y - point.y) < 50) {
                blocked = true;
                break;
            }
        }

        if (!blocked) {
            const enemy = new Tank(point.x, point.y, false);
            enemy.speed = 1 + this.level * 0.3;
            enemy.bulletSpeed = 3 + this.level * 0.5;
            this.tanks.push(enemy);
        }
    }

    update() {
        if (this.paused || this.gameOver) return;

        if (this.player && this.player.alive) {
            let dx = 0, dy = 0;
            if (this.keys['w'] || this.keys['arrowup']) dy = -1;
            if (this.keys['s'] || this.keys['arrowdown']) dy = 1;
            if (this.keys['a'] || this.keys['arrowleft']) dx = -1;
            if (this.keys['d'] || this.keys['arrowright']) dx = 1;
            if (dx !== 0 || dy !== 0) {
                this.player.move(dx, dy);
            }
        }

        const activeEnemies = this.tanks.filter(t => !t.isPlayer && t.alive).length;
        if (activeEnemies < this.maxEnemies && this.enemiesToSpawn > 0) {
            this.enemySpawnTimer++;
            if (this.enemySpawnTimer >= this.enemySpawnInterval) {
                this.enemySpawnTimer = 0;
                this.spawnEnemy();
                this.enemiesToSpawn--;
            }
        }

        if (activeEnemies === 0 && this.enemiesToSpawn === 0) {
            this.nextLevel();
        }

        for (const tank of this.tanks) {
            tank.update();
        }

        for (const bullet of this.bullets) {
            bullet.update();
        }
        this.bullets = this.bullets.filter(b => b.alive);

        for (const exp of this.explosions) {
            exp.update();
        }
        this.explosions = this.explosions.filter(e => e.life > 0);

        this.tanks = this.tanks.filter(t => t.alive || t.isPlayer);
    }

    draw() {
        ctx.fillStyle = '#0f0f23';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        for (let row = 0; row < ROWS; row++) {
            for (let col = 0; col < COLS; col++) {
                const tile = this.map[row][col];
                if (!tile) continue;
                const x = col * TILE_SIZE;
                const y = row * TILE_SIZE;

                if (tile.type === 'brick') {
                    ctx.fillStyle = '#8B4513';
                    ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
                    ctx.fillStyle = '#A0522D';
                    ctx.fillRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
                    ctx.strokeStyle = '#654321';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
                    ctx.beginPath();
                    ctx.moveTo(x + 4, y + TILE_SIZE / 2);
                    ctx.lineTo(x + TILE_SIZE - 4, y + TILE_SIZE / 2);
                    ctx.moveTo(x + TILE_SIZE / 2, y + 4);
                    ctx.lineTo(x + TILE_SIZE / 2, y + TILE_SIZE - 4);
                    ctx.stroke();
                } else if (tile.type === 'steel') {
                    ctx.fillStyle = '#708090';
                    ctx.fillRect(x + 1, y + 1, TILE_SIZE - 2, TILE_SIZE - 2);
                    ctx.fillStyle = '#A9A9A9';
                    ctx.fillRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6);
                    ctx.strokeStyle = '#4a4a4a';
                    ctx.strokeRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6);
                }
            }
        }

        for (const tank of this.tanks) {
            tank.draw();
        }

        for (const bullet of this.bullets) {
            bullet.draw();
        }

        for (const exp of this.explosions) {
            exp.draw();
        }

        if (this.paused && !this.gameOver) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 48px Microsoft YaHei';
            ctx.textAlign = 'center';
            ctx.fillText('暂停', canvas.width / 2, canvas.height / 2);
        }
    }

    createExplosion(x, y, small = false) {
        this.explosions.push(new Explosion(x, y, small));
    }

    addScore(points) {
        this.score += points;
        this.enemiesKilled++;
        document.getElementById('score').textContent = this.score;
    }

    playerHit() {
        this.lives--;
        document.getElementById('lives').textContent = this.lives;

        if (this.lives <= 0) {
            this.endGame();
        } else {
            setTimeout(() => {
                if (!this.gameOver) {
                    this.spawnPlayer();
                }
            }, 1000);
        }
    }

    nextLevel() {
        this.level++;
        document.getElementById('level').textContent = this.level;
        this.enemiesToSpawn = 5 + this.level * 2;
        this.maxEnemies = Math.min(4 + Math.floor(this.level / 2), 8);
        this.enemySpawnInterval = Math.max(120, 180 - this.level * 10);
        this.generateMap();

        this.bullets = [];
        this.tanks = this.tanks.filter(t => t.isPlayer);
        if (this.player && this.player.alive) {
            this.player.x = canvas.width / 2 - 18;
            this.player.y = canvas.height - 60;
        }
    }

    endGame() {
        this.gameOver = true;
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('gameOver').style.display = 'block';
    }

    restart() {
        this.map = [];
        this.tanks = [];
        this.bullets = [];
        this.explosions = [];
        this.player = null;
        this.score = 0;
        this.lives = 3;
        this.level = 1;
        this.paused = false;
        this.gameOver = false;
        this.enemySpawnTimer = 0;
        this.maxEnemies = 4;
        this.enemiesKilled = 0;
        this.enemiesToSpawn = 5;

        document.getElementById('score').textContent = '0';
        document.getElementById('lives').textContent = '3';
        document.getElementById('level').textContent = '1';
        document.getElementById('gameOver').style.display = 'none';

        this.generateMap();
        this.spawnPlayer();
    }

    loop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }
}

const game = new Game();
game.loop();
