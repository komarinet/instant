import { HIRAGI_PLAYER_IMAGE } from './config.js';
import { soundManager } from './audio.js';

const CUT_IN = 42;
const CLOCK_RUN = 59;
const FREEZE = 120;
const TICKS = [0, 4, 9, 15, 22, 32, 44, 59];
const SPEED = [10, 11.5, 13, 14.5];
const LANE_SPACING = 18;
const FLAME_SWAY = 9;
const FLAME_WAVE_SCALE = 29;

const FIRE = { width: 5, tail: 27, edge: '#9e231d', body: '#ff8a21', tip: '#e5431b', core: '#fff2a4' };
const WITCH_FIRE = { width: 6.3, tail: 35, edge: '#622093', body: '#bc65ff', tip: '#7628c5', core: '#f8deff' };

function flameDraw(ctx) {
    const { width, tail, edge, body, tip, core } = this.flame;
    const phase = (this.flameOriginY - this.y) * 0.17 + this.x * 0.25;
    const sway = Math.sin(phase) * width * 0.55;
    const length = tail + Math.cos(phase) * 2.2;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(Math.atan2(this.vx, -this.vy));

    const heat = ctx.createLinearGradient(0, -6, 0, length);
    heat.addColorStop(0, body);
    heat.addColorStop(0.45, body);
    heat.addColorStop(1, tip);
    ctx.fillStyle = heat;
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.bezierCurveTo(width, -7, width * 1.2, 3, width * 0.76, 7);
    ctx.quadraticCurveTo(width * 0.34, length * 0.53, width * 0.82 + sway, length * 0.73);
    ctx.quadraticCurveTo(width * 0.25, length * 0.67, sway * 0.4, length * 0.51);
    ctx.quadraticCurveTo(width * -0.35, length * 0.77, sway - width * 0.48, length);
    ctx.bezierCurveTo(sway - width * 0.22, length * 0.62, -width * 1.18, 9, -width, 0);
    ctx.quadraticCurveTo(-width * 0.84, -6, 0, -7);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();

    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.bezierCurveTo(width * 0.76, -5, width * 0.66, 5, sway * 0.55, length * 0.58);
    ctx.bezierCurveTo(-width * 0.42, length * 0.37, -width * 0.77, 1, -width * 0.4, -2);
    ctx.quadraticCurveTo(-width * 0.23, -5, 0, -5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = tip;
    ctx.fillRect(sway + width * 0.3, length + 1.5, 1.6, 2.5);
    ctx.restore();
}

function updateWitchFire(canvas) {
    const nextDistance = this.flameOriginY - this.y - this.vy;
    const nextX = this.flameOriginX + FLAME_SWAY * Math.sin(nextDistance / FLAME_WAVE_SCALE);
    this.vx = nextX - this.x;
    Bullet.prototype.update.call(this, canvas);
}

function clock(ctx, w, h, progress, releasing) {
    const r = Math.min(w, h) * 0.33;
    ctx.translate(w / 2, h * 0.46);
    ctx.strokeStyle = '#c878ff';
    ctx.fillStyle = '#f7d8ff';
    ctx.shadowColor = '#a84bff';
    ctx.shadowBlur = 13;
    ctx.lineWidth = 2;
    for (const ring of [1, 0.91, 0.79]) {
        ctx.beginPath();
        ctx.arc(0, 0, r * ring, 0, Math.PI * 2);
        ctx.stroke();
    }
    for (let i = 0; i < 60; i++) {
        const a = i * Math.PI / 30;
        const from = i % 5 === 0 ? r * 0.76 : r * 0.86;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * from, Math.sin(a) * from);
        ctx.lineTo(Math.cos(a) * r * 0.91, Math.sin(a) * r * 0.91);
        ctx.stroke();
    }
    const easing = 1 - (1 - progress) ** 2;
    const hands = [
        [-Math.PI / 2 + easing * Math.PI * 8, r * 0.84],
        [-Math.PI / 2 + easing * Math.PI * 2, r * 0.59]
    ];
    for (const [angle, length] of hands) {
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(-r * 0.12, 0);
        ctx.lineTo(r * 0.15, -r * 0.035);
        ctx.lineTo(length, 0);
        ctx.lineTo(r * 0.15, r * 0.035);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
    if (releasing > 0) {
        ctx.globalAlpha *= Math.min(1, releasing / 18);
        for (let i = 0; i < 25; i++) {
            const a = (i * 2.4) % (Math.PI * 2);
            const radius = r * (0.54 + (i % 8) * 0.1 + (18 - releasing) * 0.02);
            ctx.fillRect(Math.cos(a) * radius, Math.sin(a) * radius, 2.5, 2.5);
        }
    }
}

window.PlayerControllers.hiragi = {
    draw(player, ctx, advManager) {
        const image = advManager?.assets?.[HIRAGI_PLAYER_IMAGE];
        if (!image?.naturalHeight) return false;

        const aspect = image.naturalWidth / image.naturalHeight;
        const width = Math.min(55, 86 * aspect);
        const height = width / aspect;
        const flight = player.hiragiFlight ??= { x: player.x, bank: 0 };
        const lateralTravel = player.x - flight.x;
        flight.x = player.x;
        const targetBank = Math.max(-0.22, Math.min(0.22, lateralTravel * 0.025));
        flight.bank += (targetBank - flight.bank) * 0.24;

        const phase = performance.now() / 185;
        const shaft = Math.floor(image.naturalHeight * 0.746);
        const pivotY = height * (shaft / image.naturalHeight - 0.5);
        ctx.save();
        ctx.translate(player.x, player.y + Math.sin(phase) * 1.4);
        ctx.rotate(flight.bank + Math.sin(phase * 0.7) * 0.028);

        // The lower broom follows the rider with a little drag through turns.
        ctx.save();
        ctx.translate(0, pivotY);
        ctx.rotate(-flight.bank * 0.36 + Math.sin(phase - 0.8) * 0.075);
        ctx.drawImage(image, 0, shaft, image.naturalWidth, image.naturalHeight - shaft,
            -width / 2, 0, width, height / 2 - pivotY);
        ctx.restore();
        const overlap = Math.ceil(image.naturalHeight * 0.012);
        ctx.drawImage(image, 0, 0, image.naturalWidth, shaft + overlap,
            -width / 2, -height / 2, width, height * (shaft + overlap) / image.naturalHeight);
        ctx.restore();

        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(player.x, player.y, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    },

    shoot(player) {
        const level = Math.min(7, Math.max(0, player.powerLevel));
        const lanes = 1 + Math.ceil(level / 2);
        const near = player.isCloseToDanger;
        for (let i = 0; i < lanes; i++) {
            const x = player.x + (i - (lanes - 1) / 2) * LANE_SPACING;
            const bullet = new Bullet(x, player.y - 17, 0, -SPEED[Math.floor(level / 2)], near ? '#bf5aff' : '#ff6a36', null, player.id);
            bullet.size = near ? 5.4 : 3.5;
            bullet.power = 1;
            bullet.piercing = near ? 1 : 0;
            bullet.flame = near ? WITCH_FIRE : FIRE;
            bullet.flameOriginY = bullet.y;
            if (near) {
                bullet.flameOriginX = x;
                bullet.update = updateWitchFire;
            }
            bullet.draw = flameDraw;
            player.bullets.push(bullet);
        }
    },

    triggerBomb(player, stg) {
        if (player.isEntering || player.bombs < 1 || stg.bombState !== 'READY') return;
        player.bombs--;
        stg.bombState = 'HIRAGI_CLOCK';
        stg.bombTimer = 0;
        stg.isBombCutIn = true;

        soundManager.playSE('hir_whoosh');
    },

    updateBomb(player, stg) {
        if (stg.bombState !== 'HIRAGI_CLOCK') return;
        const clockFrame = ++stg.bombTimer - CUT_IN;
        stg.isBombCutIn = clockFrame < 0;
        const tick = TICKS.indexOf(clockFrame);
        if (tick >= 0) soundManager.playSE(tick % 2 ? 'hir_tock' : 'hir_tick');
        if (clockFrame === CLOCK_RUN) {
            soundManager.playSE('hir_time_stop');
            stg.clockStopped = true;
            stg.freezeEnemies = true;
        }
        if (clockFrame === CLOCK_RUN + FREEZE) {
            for (const e of stg.enemies) {
                if (e.type === 'missile') {
                    e.alive = false;
                    stg.explosions.push(new Explosion(e.x, e.y, e.size * 2, stg.advManager));
                }
            }
            for (const b of stg.enemyBullets.slice(0, 24)) {
                stg.explosions.push(new Explosion(b.x, b.y, 12, stg.advManager));
            }
            stg.enemyBullets = [];
            stg.freezeEnemies = false;
            stg.clockStopped = false;
            soundManager.playSE('hir_time_resume');
            stg.clockRelease = true;
        }
        if (clockFrame === CLOCK_RUN + FREEZE + 12) soundManager.playSE('hir_bomb_finish');
        if (clockFrame >= CLOCK_RUN + FREEZE + 18) {
            stg.bombState = 'READY';
            stg.clockRelease = false;
        }
    },

    drawBomb(player, stg, ctx, w, h, shakeX, shakeY) {
        if (stg.bombState !== 'HIRAGI_CLOCK') return;
        ctx.save();
        ctx.translate(-shakeX, -shakeY);
        const t = stg.bombTimer;
        if (t < CUT_IN) {
            const img = stg.advManager?.assets?.['hiragibomb.webp'];
            const strip = h * 0.55;
            const y = (h - strip) / 2;
            const entrance = Math.min(1, t / 9);
            const exit = Math.max(0, (t - 31) / 11);
            const x = -w * (1 - entrance) ** 3 + w * exit ** 2;
            ctx.beginPath();
            ctx.rect(0, y, w, strip);
            ctx.clip();
            ctx.fillStyle = '#130922';
            ctx.fillRect(0, y, w, strip);
            if (img?.naturalWidth) {
                const scale = Math.max(w / img.naturalWidth, strip / img.naturalHeight);
                const dw = img.naturalWidth * scale;
                const dh = img.naturalHeight * scale;
                ctx.drawImage(img, (w - dw) / 2 + x, y + (strip - dh) * 0.39, dw, dh);
            }
            ctx.strokeStyle = '#d794ff';
            ctx.lineWidth = 3;
            ctx.strokeRect(0, y, w, strip);
        } else {
            const progress = Math.min(1, (t - CUT_IN) / CLOCK_RUN);
            const release = stg.clockRelease ? CLOCK_RUN + FREEZE + 18 - (t - CUT_IN) : 0;
            ctx.fillStyle = 'rgba(86, 17, 123, 0.14)';
            ctx.fillRect(0, 0, w, h);
            ctx.globalAlpha = stg.clockRelease ? release / 18 : (stg.clockStopped ? 0.78 : 1);
            clock(ctx, w, h, progress, release);
        }
        ctx.restore();
    }
};
