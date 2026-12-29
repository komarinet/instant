(() => {
    const stage = 'hiragi_city';
    const visuals = window.HiragiCityVisuals;
    const bossFrame = 4000;
    const types = {
        missile: { imgSrc: 'hir_enemy_missile.webp', size: 15, hp: 2 },
        drone: { imgSrc: 'hir_enemy_drone.webp', size: 19, hp: 4 },
        fighter: { imgSrc: 'hir_enemy_fighter.webp', size: 23, hp: 6 },
        interceptor: { imgSrc: 'hir_enemy_interceptor.webp', size: 27, hp: 9 },
        fortress: {
            imgSrc: 'hir_fortress_boss.webp', size: 101, hp: 375, isBoss: true,
            init(enemy) {
                enemy.riseFrame = 0;
                enemy.isEmerging = true;
            }
        }
    };

    function spawn(stg, type, x, y, vx = 0, vy = 0) {
        if (type === 'fighter' || type === 'drone') window.soundManager?.playSE(type === 'fighter' ? 'fighter_pass' : 'drone_fly');
        const enemy = new Enemy(type, x, y, stg.player.charData, stg.advManager, stage);
        enemy.vx = vx;
        enemy.vy = vy;
        stg.enemies.push(enemy);
        return enemy;
    }

    function formation(stg, type, w, offsets, y = -50) {
        offsets.forEach((fraction, index) => spawn(stg, type, w * fraction, y - index * 18));
    }

    function fire(stg, e, speed, color, angles) {
        window.soundManager?.playSE('enemy_gun');
        const target = Math.atan2(stg.player.y - e.y, stg.player.x - e.x);
        for (const offset of angles) {
            const angle = target + offset;
            stg.enemyBullets.push(new Bullet(e.x, e.y, Math.cos(angle) * speed, Math.sin(angle) * speed, color));
        }
    }

    function launchMissile(stg, x, y, angle) {
        window.soundManager?.playSE('missile_launch');
        const missile = spawn(stg, 'missile', x, y, Math.cos(angle) * 4, Math.sin(angle) * 4);
        missile.rotation = angle - Math.PI / 2;
        missile.launched = true;
    }

    function fortressFire(stg, e) {
        if (e.moveTimer % 180 === 22) window.soundManager?.playSE('fortress_charge');
        if (e.moveTimer % 180 === 112) window.soundManager?.playSE('fortress_cannon');
        const late = e.hp < e.maxHp * 0.45;
        if (e.moveTimer % (late ? 125 : 180) === 24) {
            for (const side of [-1, 1]) {
                for (let i = 0; i < (late ? 3 : 2); i++) {
                    spawn(stg, 'fighter', e.x + side * e.size * (0.47 + i * 0.13),
                        e.y + e.size * 0.42 - i * 18, side * (1.3 + i * 0.55), 2.8 + i * 0.4);
                }
            }
        }
        if (e.moveTimer % (late ? 75 : 180) === (late ? 25 : 112)) {
            const angle = Math.atan2(Math.max(40, stg.player.y - e.y), stg.player.x - e.x);
            const offsets = late ? [-0.42, -0.21, 0, 0.21, 0.42] : [-0.24, 0, 0.24];
            for (const offset of offsets) launchMissile(stg, e.x + offset * 115, e.y + 35, angle + offset);
        }
    }

    function usesThree() {
        const background = window.bgManager3D;
        return background?.stageKey === stage && background.hiragiCity;
    }

    function fitFortress(e, width, height) {
        e.x = width / 2;
        e.y = height * 0.27;
        e.size = Math.min(106, width * 0.39, height * 0.29);
        e.hitHalfWidth = e.size * 0.94;
        e.hitHalfHeight = e.size * 0.53;
        e.hpBarY = -e.size * 0.72 - 12;
    }

    window.StageConfigs[stage] = {
        // Match the normal boss sequence: flashes, chained explosions, the final
        // destruction at frame 180, then the explosion's remaining 80 frames.
        bossDefeatFrames: 260,
        onBossAdvEnd(stg, cuts) {
            if (!cuts.some(cut => cut.effect === 'fortressRise')) return;
            // The fortress has already emerged in the ADV. Resume the real
            // encounter at its raised position, including when ADV is skipped.
            for (const boss of stg.enemies) {
                if (boss.type !== 'fortress') continue;
                boss.riseFrame = visuals.riseEnd;
                boss.isEmerging = false;
                boss.moveTimer = 0;
            }
        },
        drawBackground(stg, ctx, w, h) {
            // The scenic prelude moves the camera without moving the enemy schedule.
            const cameraTimer = stg.stageTimer + (stg.introTravelFrames || 0) * Math.max(0, 1 - stg.stageTimer / bossFrame);
            if (usesThree()) {
                const boss = stg.enemies.find(enemy => enemy.type === 'fortress' && !enemy.isHidden);
                window.bgManager3D.setHiragiFrame(cameraTimer, boss);
            } else {
                visuals.drawCityFallback(stg, ctx, w, h, cameraTimer);
            }
            ctx.fillStyle = 'rgba(16, 20, 40, 0.15)';
            ctx.fillRect(0, 0, w, h);
        },

        drawEnemy(enemy, ctx) {
            return enemy.type === 'fortress' && visuals.drawFortress(ctx, enemy, usesThree());
        },

        getEnemyData: type => types[type],

        updateWaves(stg, timer, w, h) {
            if (timer >= bossFrame && !stg.bossSpawned && stg.bombState === 'READY') {
                stg.enemies = [];
                stg.enemyBullets = [];
                const boss = spawn(stg, 'fortress', w / 2, h * 0.27);
                fitFortress(boss, w, h);
                return;
            }
            if (timer >= bossFrame) {
                const boss = stg.enemies.find(enemy => enemy.type === 'fortress');
                if (boss && !boss.isHidden && (boss.riseFrame === 0 || boss.riseFrame === 36)) {
                    stg.shakeTimer = 22;
                    window.soundManager?.playSE('smallb');
                }
                return;
            }

            if (timer < 1160 && timer % 92 === 40) formation(stg, 'missile', w, [0.23, 0.49, 0.76]);
            if (timer >= 390 && timer < 2460 && timer % 146 === 50) formation(stg, 'drone', w, [0.19, 0.39, 0.61, 0.8]);
            if (timer >= 1280 && timer < 3480 && timer % 135 === 45) formation(stg, 'fighter', w, [0.26, 0.52, 0.73]);
            if (timer >= 2220 && timer < 3610 && timer % 144 === 60) formation(stg, 'interceptor', w, [0.3, 0.7]);
            if (timer === 180 || timer === 950 || timer === 1730 || timer === 2480 || timer === 3230) {
                stg.items.push(new Item('power', w / 2, 24));
            }
        },

        updateEnemy(e, canvas, player) {
            const dpr = window.devicePixelRatio || 1;
            const w = canvas.width / dpr;
            const h = canvas.height / dpr;
            e.moveTimer++;
            if (e.type === 'fortress') {
                fitFortress(e, w, h);
                if (e.riseFrame < 226) e.riseFrame++;
                e.isEmerging = e.riseFrame < visuals.riseEnd;
                if (e.isEmerging) e.moveTimer = 0;

            } else if (e.type === 'missile') {
                e.x += e.vx;
                e.y += e.launched ? e.vy : 4.5;
            } else if (e.type === 'drone') {
                e.y += e.moveTimer < 85 || e.moveTimer > 185 ? 2.25 : 0.16;
                e.x = e.startX + Math.sin(e.moveTimer * 0.035) * 26;
            } else {
                e.y += e.vy || (e.type === 'fighter' ? 3.2 : 2.05);
                e.x += e.vx + (e.type === 'fighter' ? Math.sin(e.moveTimer * 0.04) * 1.16 : (player.x - e.x) * 0.006);
                e.rotation = -e.vx * 0.21;
            }
        },

        transformEnemy(e, ctx) {
            if (e.rotation) ctx.rotate(e.rotation);
        },

        shootEnemy(e, stg) {
            if (e.type === 'fortress') fortressFire(stg, e);
            if (e.type === 'drone' && e.moveTimer === 130) fire(stg, e, 3.5, '#77edff', [0]);
            if (e.type === 'fighter' && (e.moveTimer === 65 || e.moveTimer === 112)) fire(stg, e, 3.45, '#ffe0a9', [-0.2, 0, 0.2]);
            if (e.type === 'interceptor' && e.moveTimer === 78) {
                const angle = Math.atan2(Math.max(35, stg.player.y - e.y), stg.player.x - e.x);
                launchMissile(stg, e.x, e.y + 12, angle);
            }
        }
    };
})();
