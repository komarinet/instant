const VER_STG_CORE = "0.9.2"; // バージョン更新（一律ハードコーディングされていたigari分岐を完全撤廃し、選択キャラクターのstages配列マッピングによる動的制御に移行）

window.StageConfigs = window.StageConfigs || {};

class Enemy {
    constructor(type, x, y, charData, advManager, stgId) {
        this.type = type; this.x = x; this.y = y; this.startX = x; this.startY = y;
        this.charData = charData; this.alive = true; this.angle = 0; this.moveTimer = 0; 
        this.advManager = advManager; 
        
        this.isDying = false; 
        this.deathTimer = 0;
        
        if (!stgId) {
            // 選択中のキャラクターIDを取得（表記揺れ対策としてmamoruに統一化）
            let charId = (this.charData && this.charData.id) ? this.charData.id : (window.selectedCharId || 'igari');
            if (charId === 'shiina') charId = 'mamoru';

            if (typeof currentStage !== 'undefined') {
                let cStage = Number(currentStage);
                
                // data_core.js に新たに追記された各キャラクター定義の「stages」配列を参照する共通マッピングロジック
                let foundChar = null;
                if (typeof characters !== 'undefined') {
                    foundChar = characters.find(c => c.id === charId);
                }
                
                if (foundChar && foundChar.stages && foundChar.stages[cStage - 1]) {
                    stgId = foundChar.stages[cStage - 1]; // 各キャラの登録配列から自動アサイン
                } else {
                    stgId = 'kagami'; // 該当する枠が万が一ない場合の安全なフォールバック
                }
            } else { stgId = 'kagami'; }
        }
        this.config = window.StageConfigs[stgId] || {};

        let data = null;
        if (this.config.getEnemyData) { data = this.config.getEnemyData(type); }
        if (!data) { data = { imgSrc: null, size: 20, hp: 1, maxHp: 1 }; }

        this.imgSrc = data.imgSrc; 
        this.size = data.size || 20; 
        this.hp = data.hp || 1; 
        this.maxHp = data.maxHp || data.hp || 1;

        this.isBoss = data.isBoss === true || type.includes('boss') || (this.imgSrc && this.imgSrc.includes('boss')) || this.maxHp >= 100;

        this.advTriggered = false;
        this.isHidden = false;

        if(data.init) data.init(this);
    }
    
    update(canvas, player) {
        if(this.config.updateEnemy) this.config.updateEnemy(this, canvas, player);
        const dpr = window.devicePixelRatio || 1;
        if (this.y > canvas.height/dpr + this.size * 2 || (this.state === 'leave' && this.y < -this.size * 2)) this.alive = false;
    }
    
    draw(ctx) {
        const img = (this.advManager && this.advManager.assets) ? this.advManager.assets[this.imgSrc] : null;
        ctx.save(); ctx.translate(this.x, this.y);
        
        if (this.config.transformEnemy) this.config.transformEnemy(this, ctx);

        const customVisual = this.config.drawEnemy?.(this, ctx);
        if (!customVisual && img && img.naturalWidth > 0) {
            const ar = img.width / img.height; let dW, dH;
            if (ar > 1) { dW = this.size * 2; dH = dW / ar; } else { dH = this.size * 2; dW = dH * ar; }
            
            if (this.isDying && this.deathTimer >= 60) {
                const progress = (this.deathTimer - 60) / 120; 
                const block = Math.max(1, Math.floor(progress * 15)); 
                
                if (block > 1) {
                    if (!this.mosaicCanvas) {
                        this.mosaicCanvas = document.createElement('canvas');
                        this.mosaicCtx = this.mosaicCanvas.getContext('2d');
                    }
                    this.mosaicCanvas.width = Math.max(1, Math.floor(dW / block));
                    this.mosaicCanvas.height = Math.max(1, Math.floor(dH / block));
                    this.mosaicCtx.clearRect(0, 0, this.mosaicCanvas.width, this.mosaicCanvas.height);
                    this.mosaicCtx.drawImage(img, 0, 0, this.mosaicCanvas.width, this.mosaicCanvas.height);
                    
                    ctx.imageSmoothingEnabled = false; 
                    ctx.globalAlpha = Math.max(0, 1.0 - progress); 
                    ctx.drawImage(this.mosaicCanvas, -dW/2, -dH/2, dW, dH);
                    ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 1.0;
                } else {
                    ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 10; ctx.drawImage(img, -dW/2, -dH/2, dW, dH);
                }
            } else {
                ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 10; ctx.drawImage(img, -dW/2, -dH/2, dW, dH);
            }
        } else if (!customVisual) {
            ctx.fillStyle = this.isBoss ? '#ff00ff' : '#00ffff'; 
            ctx.beginPath(); ctx.arc(0, 0, this.size, 0, Math.PI * 2); ctx.fill(); 
        }

        if (this.isBoss && this.hp > 0 && !this.isDying && !this.isEmerging) {
            const bW = this.size * 1.5, bH = 10;
            const barY = this.hpBarY ?? -this.size - 20;
            ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-bW/2, barY, bW, bH);
            ctx.fillStyle = '#ff3366'; ctx.fillRect(-bW/2, barY, bW*(Math.max(0, this.hp)/this.maxHp), bH);
            ctx.strokeStyle = '#fff'; ctx.strokeRect(-bW/2, barY, bW, bH);
        }
        ctx.restore();
    }
}

class STGManager {
    constructor(canvas, charData, stgId) {
        this.player = new Player(charData); this.player.initPosition(canvas);
        this.enemies = []; this.enemyBullets = []; this.items = []; this.explosions = []; this.frame = 0; this.bossSpawned = false;
        this.stageTimer = 0; this.isStageClear = false; 
        this.advManager = (typeof advManager !== 'undefined') ? advManager : null; 
        
        this.flashTimer = 0; this.shakeTimer = 0;

        this.bombState = 'READY'; 
        this.bombTimer = 0;
        this.bombData = null; 
        this.isTimeStopped = false; 
        
        this.stgId = stgId;
        if (!this.stgId) {
            let charId = (charData && charData.id) ? charData.id : (window.selectedCharId || 'igari');
            if (charId === 'shiina') charId = 'mamoru';

            if (typeof currentStage !== 'undefined') {
                let cStage = Number(currentStage);
                
                let foundChar = null;
                if (typeof characters !== 'undefined') {
                    foundChar = characters.find(c => c.id === charId);
                }
                
                if (foundChar && foundChar.stages && foundChar.stages[cStage - 1]) {
                    this.stgId = foundChar.stages[cStage - 1]; // 各キャラの登録配列から自動アサイン
                } else {
                    this.stgId = 'kagami'; 
                }
            } else { this.stgId = 'kagami'; }
        }
        
        this.bgmChanged = false;
        this.bossAdvTriggered = false;
        this.bossAdvCount = 0;

        this.config = window.StageConfigs[this.stgId] || {};
        if (this.config && this.config.init) this.config.init(this, canvas);
    }

    triggerBomb() {
        this.player.triggerBomb(this);
    }
    
    updateEntrance() { const c = document.getElementById('gameCanvas'); this.player.update(c); return !this.player.isEntering; }

    updateGameplay() {
        const canvas = document.getElementById('gameCanvas'), dpr = window.devicePixelRatio || 1, sW = canvas.width/dpr, sH = canvas.height/dpr;

        // ★完全追記：ボムの更新処理を時間停止の条件から独立させ、毎フレーム必ず実行する
        if (typeof this.player.updateBomb === 'function') {
            this.player.updateBomb(this, sW, sH);
        }

        if (this.isTimeStopped) {
            this.explosions.forEach(ex => ex.update());
            this.explosions = this.explosions.filter(ex => !ex.isDead);
            return 'PLAYING'; 
        }

        this.frame++;
        if (!this.freezeEnemies) this.stageTimer++;
        
        this.player.update(canvas);
        const cutIn = this.isBombCutIn;
        const protectPlayer = this.freezeEnemies || cutIn;
        
        if (!this.player.isEntering) {
            if (this.player.fireTimer === undefined) this.player.fireTimer = 0;
            
            let fireRate = 8;

            // ★修正：キャラ指定を外し、距離計算（TARGET CLOSE判定）を全キャラ共通で行う
            let minDist = Infinity;
            for (let e of this.enemies) {
                let d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
                if (d < minDist) minDist = d;
            }
            for (let eb of this.enemyBullets) {
                let d = Math.hypot(eb.x - this.player.x, eb.y - this.player.y);
                if (d < minDist) minDist = d;
            }
            
            // 150ピクセル以内でTARGET CLOSE状態にする
            if (minDist < 150) { 
                this.player.isCloseToDanger = true;
                if (this.player.id === 'igari') {
                    fireRate = 3; // 猪狩のみ接近時連射力アップ
                }
            } else {
                this.player.isCloseToDanger = false;
            }
            
            this.player.fireTimer++;
            if (this.player.fireTimer >= fireRate) {
                this.player.shoot();
                if (this.player.id === 'hiragi') window.soundManager?.playSE(this.player.powerLevel >= 5 ? 'hir_magic_power' : 'hir_magic_shot');
                this.player.fireTimer = 0;
            }
        }
        
        if(!this.freezeEnemies && this.config.updateBackground) this.config.updateBackground(this, sW, sH);
        if(!this.freezeEnemies && this.config.updateWaves) this.config.updateWaves(this, this.stageTimer, sW, sH);

        if (!this.bossSpawned && this.enemies.some(e => e.isBoss)) {
            this.bossSpawned = true;
        }

        let hasNewBoss = false;
        for (let e of this.enemies) {
            if (e.isBoss && !e.advTriggered) {
                hasNewBoss = true;
                e.advTriggered = true;
                e.isHidden = true; 
            }
        }

        if (hasNewBoss) {
            this.bossAdvTriggered = true;
            this.bossAdvCount++; 
            
            let midAdvData = [];
            try {
                let charId = this.player.id || 'igari';
                if (charId === 'shiina') charId = 'mamoru';
                
                let charScenario = null;
                if (typeof scenarios !== 'undefined') {
                    charScenario = scenarios[charId];
                } else if (window.scenarios) {
                    charScenario = window.scenarios[charId];
                }

                if (charScenario) {
                    for (let stageKey in charScenario) {
                        if (charScenario[stageKey] && charScenario[stageKey].stgId === this.stgId) {
                            let advKey = (this.bossAdvCount === 1) ? 'mid_stg' : 'mid_stg' + this.bossAdvCount;
                            if (charScenario[stageKey][advKey]) {
                                midAdvData = charScenario[stageKey][advKey];
                            }
                            break;
                        }
                    }
                }
            } catch(e) { console.warn("ADV取得エラー", e); }

            const onAdvEnd = () => {
                this.isTimeStopped = false; 
                this.config.onBossAdvEnd?.(this, midAdvData);
                this.enemies.forEach(e => { if (e.isBoss) e.isHidden = false; });
                if (!this.bgmChanged) {
                    this.bgmChanged = true;
                    if (typeof window.soundManager !== 'undefined') window.soundManager.playBGM('boss_' + this.stgId);
                }
            };

            if (midAdvData.length > 0 && typeof window.startMidStgADV === 'function') {
                this.isTimeStopped = true; 
                window.startMidStgADV(midAdvData, onAdvEnd);
            } else {
                onAdvEnd();
            }
        }

        this.player.bullets.forEach(b => b.update(canvas, this)); 
        if (!this.freezeEnemies) this.enemyBullets.forEach(b => b.update(canvas, this));
        this.player.bullets = this.player.bullets.filter(b => b.alive); this.enemyBullets = this.enemyBullets.filter(b => b.alive);
        this.items.forEach(it => it.update(canvas)); this.items = this.items.filter(it => it.alive);
        
        this.explosions.forEach(ex => ex.update()); this.explosions = this.explosions.filter(ex => !ex.isDead);

        for (let e of this.enemies) {
            if (e.isHidden) continue;

            if (e.isDying) {
                e.deathTimer++;
                if (e.deathTimer === 1 && this.stgId === 'hiragi_briar') window.soundManager?.playSE('slime_dragon_break');
                if (e.deathTimer === 1) this.flashTimer = 15;
                if (e.deathTimer === 30) this.flashTimer = 15;
                if (e.deathTimer === 60) { this.flashTimer = 20; this.shakeTimer = 120; }
                if (e.deathTimer >= 60 && e.deathTimer < 180) {
                    if (this.frame % 4 === 0) {
                        const exX = e.x + (Math.random() - 0.5) * e.size * 2.5; const exY = e.y + (Math.random() - 0.5) * e.size * 2.5;
                        this.explosions.push(new Explosion(exX, exY, (e.size * 2) * (Math.random() * 0.5 + 0.5), this.advManager));
                        if (this.stgId !== 'hiragi_briar' && typeof soundManager !== 'undefined') soundManager.playSE('smallb');
                    }
                }
                if (e.deathTimer === 180) {
                    this.explosions.push(new Explosion(e.x, e.y, e.size * 4, this.advManager));
                    if (this.stgId !== 'hiragi_briar' && typeof soundManager !== 'undefined') soundManager.playSE('smallb');
                }
                
                if (e.deathTimer >= (this.config.bossDefeatFrames ?? 260)) {
                    e.alive = false; 
                    if (!this.enemies.some(enemy => enemy.isBoss && enemy.alive && enemy !== e)) {
                        this.isStageClear = true;
                    }
                    if (this.phase !== undefined && this.phase < 4) {
                        this.isStageClear = false;
                    }
                }
                continue; 
            }

            if (!this.freezeEnemies) {
                e.update(canvas, this.player);
                if (e.alive && !e.isEmerging && !this.player.isEntering && this.config.shootEnemy) {
                    this.config.shootEnemy(e, this);
                }
            }
            if (e.isEmerging) continue;

            this.player.bullets.forEach(b => {
                if (!b.alive || !e.alive || e.isDying || b.hitEnemies?.has(e)) return;
                const hits = e.hitHalfWidth
                    ? Math.abs(b.x - e.x) < e.hitHalfWidth + b.size && Math.abs(b.y - e.y) < e.hitHalfHeight + b.size
                    : Math.hypot(b.x - e.x, b.y - e.y) < e.size + b.size;
                if (hits) {
                    if (b.piercing > 0 && !e.isBoss) {
                        b.hitEnemies ??= new Set();
                        b.hitEnemies.add(e);
                        b.piercing--;
                    } else {
                        b.alive = false;
                    }
                    if (this.player.id === 'hiragi') window.soundManager?.playSE('hir_magic_hit');
                    e.hp -= (b.power || 1);
                    if (e.hp <= 0 && this.stgId === 'hiragi_ice') window.soundManager?.playSE(e.isBoss ? 'ice_boss_break' : 'ice_break');
                    if (e.hp <= 0) {
                        this.player.score += e.isBoss ? 10000 : 100;
                        if (e.isBoss) {
                            e.isDying = true; e.deathTimer = 0; this.enemyBullets = []; 
                        } else {
                            e.alive = false; this.explosions.push(new Explosion(e.x, e.y, e.size * 2, this.advManager));
                            if (typeof soundManager !== 'undefined') soundManager.playSE(this.stgId === 'hiragi_briar' ? 'magic_creature_break' : 'smallb');
                            if(Math.random()<0.1) this.items.push(new Item('power', e.x, e.y)); else if(Math.random()<0.15) this.items.push(new Item('recover', e.x, e.y));
                            else if(Math.random()<0.03) this.items.push(new Item('bomb', e.x, e.y)); 
                        }
                    }
                }
            });
            
            const hiragiCenter = this.player.id === 'hiragi';
            const bodyHit = hiragiCenter && e.hitHalfWidth
                ? Math.abs(e.x - this.player.x) < e.hitHalfWidth && Math.abs(e.y - this.player.y) < e.hitHalfHeight
                : Math.hypot(e.x - this.player.x, e.y - this.player.y) <
                    (hiragiCenter ? e.size * 0.65 : (e.size + this.player.size) / 2);
            if (!protectPlayer && e.alive && (!hiragiCenter || !e.isDying) &&
                !this.player.isEntering && this.player.invincibleTimer === 0 && bodyHit) {
                this.player.hp--; this.player.invincibleTimer = 180;
                if (this.player.id === 'hiragi') window.soundManager?.playSE('hir_damage');
                if (this.player.hp <= 0) return 'GAMEOVER';
            }
        }
        this.enemies = this.enemies.filter(e => e.alive);
        
        for (let eb of this.enemyBullets) {
            const hitRadius = this.player.id === 'hiragi' ? eb.size : (eb.size + this.player.size) / 2;
            if (!protectPlayer && eb.alive && !this.player.isEntering && this.player.invincibleTimer === 0 &&
                Math.hypot(eb.x - this.player.x, eb.y - this.player.y) < hitRadius) {
                eb.alive = false; this.player.hp--; this.player.invincibleTimer = 180;
                if (this.player.id === 'hiragi') window.soundManager?.playSE('hir_damage');
                if (this.player.hp <= 0) return 'GAMEOVER';
            }
        }
        
        this.items.forEach(it => {
            if (it.alive && !this.player.isEntering && Math.sqrt((it.x-this.player.x)**2 + (it.y-this.player.y)**2) < it.size + this.player.size) {
                it.alive = false;
                
                if (it.type === 'power' && this.player.id === 'hiragi') window.soundManager?.playSE('hir_powerup');
                if (it.type === 'power') this.player.score += (this.player.powerLevel >= 8) ? 1000 : 100;
                if (it.type === 'recover') this.player.score += (this.player.hp >= this.player.maxHp) ? 1000 : 100;
                if (it.type === 'bomb') this.player.score += (this.player.bombs >= 5) ? 1000 : 100;

                if (it.type === 'power') this.player.powerLevel = Math.min(8, this.player.powerLevel + 1);
                else if (it.type === 'recover') this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
                else if (it.type === 'bomb') this.player.bombs = Math.min(5, this.player.bombs + 1);
            }
        });

        if (this.isStageClear) return 'STAGE_CLEAR';
        return 'PLAYING';
    }

    draw(ctx, showHUD = true) {
        const c = document.getElementById('gameCanvas'), dpr = window.devicePixelRatio || 1, sW = c.width/dpr, sH = c.height/dpr;
        ctx.save();
        
        let shakeX = 0, shakeY = 0;
        if (this.shakeTimer > 0) {
            shakeX = (Math.random() - 0.5) * 15; shakeY = (Math.random() - 0.5) * 15;
            ctx.translate(shakeX, shakeY);
            if (!this.isTimeStopped) this.shakeTimer--;
        }

        if (this.config && this.config.drawBackground) { this.config.drawBackground(this, ctx, sW, sH); } 
        else {
            ctx.fillStyle = '#000'; ctx.fillRect(0, 0, sW, sH);
            ctx.fillStyle = '#ff3366'; ctx.font = 'bold 16px sans-serif'; ctx.fillText("【エラー】ステージデータが読み込まれていません！", 20, 60);
        }

        this.player.bullets.forEach(b => b.draw(ctx)); 
        this.enemies.forEach(e => { if (!e.isHidden) e.draw(ctx); });
        this.explosions.forEach(ex => ex.draw(ctx)); 
        this.enemyBullets.forEach(eb => eb.draw(ctx)); 
        this.items.forEach(it => it.draw(ctx)); 
        
        this.player.draw(ctx, this.advManager); 
        this.player.drawBomb(this, ctx, sW, sH, shakeX, shakeY);

        if (this.flashTimer > 0) {
            ctx.fillStyle = `rgba(255, 255, 255, ${this.flashTimer / 20})`; 
            ctx.fillRect(-shakeX, -shakeY, sW + Math.abs(shakeX)*2, sH + Math.abs(shakeY)*2);
            if (!this.isTimeStopped) this.flashTimer--;
        }
        ctx.restore();
        
        if (!showHUD) return;
        const pHP = Math.max(0, this.player.hp);
        ctx.fillStyle = 'rgba(10, 10, 25, 0.7)'; ctx.fillRect(10, sH - 50, 310, 40); 
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(10, sH - 50, 310, 40);
        
        ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif'; 
        ctx.fillText(`HP: ${pHP}/${this.player.maxHp}`, 20, sH - 25);
        
        ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(90, sH - 37, 100, 15);
        ctx.fillStyle = '#33ff33'; ctx.fillRect(90, sH - 37, 100 * (pHP / this.player.maxHp), 15);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.strokeRect(90, sH - 37, 100, 15);
        
        ctx.fillStyle = '#fff'; ctx.fillText(`POWER: ${this.player.powerLevel}/8`, 205, sH - 25);

        ctx.font = 'bold 20px "Segoe UI", sans-serif'; 
        ctx.textAlign = 'right';
        ctx.fillText(`SCORE: ${this.player.score}`, sW - 20, 35);
        ctx.textAlign = 'left';
    }
}
