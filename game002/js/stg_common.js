const VER_STG_COMMON = "0.1.5";

window.PlayerControllers = window.PlayerControllers || {};

// 全キャラ共通のプレイヤークラス（移動や被弾処理など共通のルールだけを持つ）
class Player {
    constructor(charData) {
        this.id = charData.id; this.name = charData.name; this.color = charData.color;
        this.x = 0; this.y = 0; this.size = 20; this.speed = 5; this.bullets = []; this.isEntering = true; 
        this.maxHp = 5; this.hp = this.maxHp; this.invincibleTimer = 0; this.powerLevel = 0; 
        this.bombs = 3; 
        this.score = 0; // ★完全追記：スコア変数を追加

        // ★追加：既存の初期化記述（上記）を一切消さずに、グローバルから引き継ぐ処理を追記
        if (typeof window.globalPlayerState === 'undefined') {
            window.globalPlayerState = { powerLevel: this.powerLevel, bombs: this.bombs, score: this.score }; // ★スコアを追加
        } else {
            // ステージ2以降は、上で「0」や「3」に初期化された数値をグローバル状態の数値で上書き（HPはそのまま全快）
            this.powerLevel = window.globalPlayerState.powerLevel;
            this.bombs = window.globalPlayerState.bombs;
            this.score = window.globalPlayerState.score || 0; // ★スコアを追加
        }

        // ★追加：以降のプレイ中の変動をグローバル変数に自動同期させる
        let _pw = this.powerLevel;
        let _bm = this.bombs;
        let _sc = this.score; // ★追記
        Object.defineProperty(this, 'powerLevel', {
            get: () => _pw,
            set: (val) => { _pw = val; window.globalPlayerState.powerLevel = val; }
        });
        Object.defineProperty(this, 'bombs', {
            get: () => _bm,
            set: (val) => { _bm = val; window.globalPlayerState.bombs = val; }
        });
        // ★完全追記：スコアのグローバル自動同期
        Object.defineProperty(this, 'score', {
            get: () => _sc,
            set: (val) => { _sc = val; window.globalPlayerState.score = val; }
        });
    }
    initPosition(canvas) { const dpr = window.devicePixelRatio || 1; this.x = canvas.width / dpr / 2; this.y = canvas.height / dpr + this.size * 2; }
   
    update(canvas) {
        const dpr = window.devicePixelRatio || 1;
        if (this.invincibleTimer > 0) this.invincibleTimer--;
        if (this.isEntering) {
            const tY = canvas.height / dpr * 0.8; this.y -= (this.y - tY) * 0.05;
            if (Math.abs(this.y - tY) < 1) { this.y = tY; this.isEntering = false; } return; 
        }
        if (this.x < this.size) this.x = this.size; if (this.x > canvas.width/dpr - this.size) this.x = canvas.width/dpr - this.size;
        if (this.y < this.size) this.y = this.size; if (this.y > canvas.height/dpr - this.size) this.y = canvas.height/dpr - this.size;
    }
   
    // 描画、射撃、ボムは「キャラ別コントローラー」に丸投げする（委譲）
    draw(ctx, advManager) {
        if (this.invincibleTimer > 0 && Math.floor(Date.now() / 100) % 2 === 0) return; 
       
        const controller = window.PlayerControllers[this.id];
        if (controller?.draw && controller.draw(this, ctx, advManager) !== false) return;

        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y - this.size);
        ctx.lineTo(this.x - this.size, this.y + this.size);
        ctx.lineTo(this.x + this.size, this.y + this.size);
        ctx.closePath();
        ctx.fill();
    }
   
    shoot() {
        if (this.isEntering) return;
        if (window.PlayerControllers[this.id] && window.PlayerControllers[this.id].shoot) {
            window.PlayerControllers[this.id].shoot(this);
        } else {
            // 専用ファイルが無いキャラのデフォルト射撃
            const bS = 10;
            this.bullets.push(new Bullet(this.x, this.y - this.size, 0, -bS, this.color, null, this.id));
        }
    }

    triggerBomb(stgManager) {
        if (window.PlayerControllers[this.id] && window.PlayerControllers[this.id].triggerBomb) {
            window.PlayerControllers[this.id].triggerBomb(this, stgManager);
        }
    }
    updateBomb(stgManager, sW, sH) {
        if (window.PlayerControllers[this.id] && window.PlayerControllers[this.id].updateBomb) {
            window.PlayerControllers[this.id].updateBomb(this, stgManager, sW, sH);
        }
    }
    drawBomb(stgManager, ctx, sW, sH, shakeX, shakeY) {
        if (window.PlayerControllers[this.id] && window.PlayerControllers[this.id].drawBomb) {
            window.PlayerControllers[this.id].drawBomb(this, stgManager, ctx, sW, sH, shakeX, shakeY);
        }
    }
}

// ==========================================
// 共通オブジェクト（弾・アイテム・爆発）
// ==========================================
class Bullet {
    constructor(x, y, vx, vy, color, text = null, shooterId = null) {
        this.x = x; this.y = y; this.vx = vx; this.vy = vy; this.size = text ? 12 : 4; this.color = color; this.text = text; this.alive = true;
        this.shooterId = shooterId; 
    }
    update(canvas) {
        this.x += this.vx; this.y += this.vy; const dpr = window.devicePixelRatio || 1;
        if (this.y < -this.size * 4 || this.y > canvas.height/dpr + this.size * 4 || this.x < -this.size * 4 || this.x > canvas.width/dpr + this.size * 4) this.alive = false;
    }
    draw(ctx) {
        if (this.text) {
            ctx.fillStyle = this.color; ctx.font = 'bold 20px "Segoe UI"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            if (window.getBattleStage?.()?.stgId === "hiragi") {
                ctx.save();
                ctx.strokeStyle = "#210619";
                ctx.lineWidth = 3;
                ctx.lineJoin = "round";
                ctx.strokeText(this.text, this.x, this.y);
                ctx.restore();
            }
            ctx.shadowColor = 'rgba(255,255,255,0.8)'; ctx.shadowBlur = 5; ctx.fillText(this.text, this.x, this.y);
            ctx.shadowBlur = 0; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        } else {
            // 専用弾の描画はキャラ専用ファイルで行うため、ここは敵弾などのデフォルト丸弾
            ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2); ctx.fill();
        }
    }
}

class Item {
    constructor(type, x, y) { this.type = type; this.x = x; this.y = y; this.size = 15; this.alive = true; this.vy = 2; this.angle = 0; }
    update(canvas) { this.y += this.vy; this.angle += 0.1; this.x += Math.sin(this.angle) * 1; if (this.y > canvas.height/(window.devicePixelRatio||1) + this.size) this.alive = false; }
    draw(ctx) {
        if (!Item.legacy && !new URLSearchParams(location.search).has('legacyItems')) {
            try {
                if (!Item.preview) Item.preview = Item.createPreview();
                const p = Item.preview, frames = p.frames[this.type];
                if (frames) {
                    const frame = frames[Math.floor(this.angle * 2.4) % frames.length];
                    ctx.drawImage(frame, this.x - 20, this.y - 20 + Math.sin(this.angle * .5)*1.5, 40, 40);
                    return;
                }
            } catch (e) { Item.legacy = true; console.warn('Item preview fallback', e); }
        }
        // ★修正：既存の三項演算子を拡張してボムの色（水色）を追加
        ctx.fillStyle = this.type === 'power' ? '#ffaa00' : (this.type === 'bomb' ? '#33ccff' : '#33ff33'); ctx.beginPath();
        if (this.type === 'power') {
            for (let i = 0; i < 5; i++) { const ang = i * Math.PI * 2 / 5 - Math.PI / 2; ctx.lineTo(this.x + Math.cos(ang) * this.size, this.y + Math.sin(ang) * this.size); }
        } else if (this.type === 'bomb') {
            // ★追加：ボムアイテムは丸い形にする
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        } else {
            ctx.rect(this.x - this.size, this.y - this.size / 3, this.size * 2, this.size / 1.5); ctx.fill(); ctx.beginPath(); ctx.rect(this.x - this.size / 3, this.y - this.size, this.size / 1.5, this.size * 2);
        }
        ctx.closePath(); ctx.fill(); ctx.fillStyle = '#000'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
       
        // ★修正：既存の三項演算子を拡張して 'B' の文字を追加
        ctx.fillText(this.type === 'power' ? 'P' : (this.type === 'bomb' ? 'B' : 'H'), this.x, this.y + 6); ctx.textAlign = 'left'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    }
    static createPreview() {
        const T = THREE, renderer = new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
        try {
            renderer.setSize(96,96,false);
            const scene = new T.Scene(), camera = new T.OrthographicCamera(-1.55,1.55,1.55,-1.55,.1,20);
            camera.position.set(0,2.2,5); camera.lookAt(0,0,0);
            scene.add(new T.HemisphereLight(0xffffff,0x35405a,2));
            const light = new T.DirectionalLight(0xffffff,3); light.position.set(-3,5,4); scene.add(light);
            const metal = new T.MeshStandardMaterial({color:0x9ba9bc,metalness:.65,roughness:.35});
            const white = new T.MeshBasicMaterial({color:0xffffff});
            const frames = {};
            for (const [type,color] of [['power',0xff781e],['recover',0x24e78a],['bomb',0x7975ff]]) {
                const group = new T.Group(); scene.add(group);
                const core = new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.65,roughness:.28});
                const add=(geo,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);group.add(m);return m;};
                if(type==='power'){
                    add(new T.CylinderGeometry(.84,.84,.42,6),metal).rotation.x=Math.PI/2;
                    for(const z of [-.24,.24]){
                        add(new T.CylinderGeometry(.65,.65,.16,6),core,0,0,z).rotation.x=Math.PI/2;
                        const bolt=new T.Shape();bolt.moveTo(.06,.45);bolt.lineTo(-.32,-.05);bolt.lineTo(-.06,-.05);bolt.lineTo(-.15,-.45);bolt.lineTo(.34,.12);bolt.lineTo(.07,.12);bolt.closePath();
                        add(new T.ShapeGeometry(bolt),new T.MeshBasicMaterial({color:0xfff5d5,side:T.DoubleSide}),0,0,z+Math.sign(z)*.09);
                    }
                }else if(type==='recover'){
                    add(new T.CylinderGeometry(.49,.49,1.25,16),core);
                    for(const y of [-.68,.68])add(new T.CylinderGeometry(.56,.56,.24,16),metal,0,y,0);
                    for(const z of [-.49,.49]){
                        add(new T.BoxGeometry(.16,.57,.05),white,0,0,z);
                        add(new T.BoxGeometry(.57,.16,.05),white,0,0,z);
                    }
                }else{
                    add(new T.SphereGeometry(.76,20,14),core);
                    for(let k=0;k<4;k++){
                        const ring=add(new T.TorusGeometry(.76,.075,6,24),metal);ring.rotation.y=k*Math.PI/4;
                    }
                    add(new T.CylinderGeometry(.25,.35,.23,12),metal,0,.79,0);
                    add(new T.SphereGeometry(.15,12,8),white,0,.93,0);
                }
                frames[type]=[];
                for(let i=0;i<24;i++){
                    group.rotation.y=i*Math.PI*2/24;
                    renderer.render(scene,camera);
                    const canvas=document.createElement('canvas');canvas.width=canvas.height=96;
                    const c=canvas.getContext('2d'),glow=c.createRadialGradient(48,48,15,48,48,46);
                    glow.addColorStop(0,'#'+color.toString(16).padStart(6,'0')+'28');glow.addColorStop(1,'transparent');
                    c.fillStyle=glow;c.fillRect(0,0,96,96);c.drawImage(renderer.domElement,0,0);frames[type].push(canvas);
                }
                scene.remove(group);group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==metal&&o.material!==white&&o.material!==core)o.material.dispose();});core.dispose();
            }
            metal.dispose();white.dispose();return {frames};
        } finally {renderer.dispose();renderer.forceContextLoss();}
    }
}

class Explosion {
    constructor(x, y, targetSize, advManager) {
        this.x = x; this.y = y; this.targetSize = targetSize * 1.5; 
        this.img = (advManager && advManager.assets) ? advManager.assets['baku01.webp'] : null;
        this.isDead = false; this.cols = 3; this.rows = 3; this.frameIndex = 0; this.totalFrames = 9; 
        this.timer = 0; this.interval = 3; 
        if (this.img && this.img.naturalWidth > 0) {
            this.sw = this.img.width / this.cols; this.sh = this.img.height / this.rows;
        } else { this.isDead = true; }
    }
    update() {
        if (this.isDead) return;
        this.timer++;
        if (this.timer >= this.interval) {
            this.timer = 0; this.frameIndex++;
            if (this.frameIndex >= this.totalFrames) this.isDead = true; 
        }
    }
    draw(ctx) {
        if (this.isDead || !this.img) return;
        const fx = this.frameIndex % this.cols, fy = Math.floor(this.frameIndex / this.cols);
        ctx.drawImage(this.img, fx * this.sw, fy * this.sh, this.sw, this.sh, this.x - this.targetSize / 2, this.y - this.targetSize / 2, this.targetSize, this.targetSize);
    }
}
