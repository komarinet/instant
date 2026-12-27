const VER_ADV = "0.4.48";

// Sharpen each Igari expression once, preserving alpha and avoiding transparent edges.
const igariFrames = new WeakMap();
function igariFrame(image, index, x, y, w, h) {
    if (!igariFrames.has(image)) igariFrames.set(image, new Map());
    const frames = igariFrames.get(image);
    if (frames.has(index)) return frames.get(index);
    const cell = document.createElement('canvas');
    cell.width = w;
    cell.height = h;
    const ctx = cell.getContext('2d');
    ctx.drawImage(image, x, y, w, h, 0, 0, w, h);
    let pixels;
    try { pixels = ctx.getImageData(0, 0, w, h); }
    catch { frames.set(index, cell); return cell; }
    const out = pixels.data;
    const src = out.slice();
    const stride = w * 8;
    for (let row = 2; row < h - 2; row++) {
        for (let col = 2; col < w - 2; col++) {
            const i = 4 * (row * w + col);
            if (Math.min(src[i+3], src[i-5], src[i+11], src[i-stride+3], src[i+stride+3]) < 240) continue;
            for (let k = i; k < i + 3; k++) {
                const avg = (src[k-8] + src[k+8] + src[k-stride] + src[k+stride]) / 4;
                const detail = Math.max(-34, Math.min(24, (src[k] - avg) * 1.2));
                out[k] = (src[k] - 128) * 1.08 + 128 + detail;
            }
        }
    }
    ctx.putImageData(pixels, 0, 0);
    frames.set(index, cell);
    return cell;
}

// Global per-atlas calibration relative to Igari. Neutral sprites compared at
// equal cell widths, excluding hats/hair ornaments; non-human forms are visual estimates.
// Keep alternate forms paired, and do not change scale from cut to cut or by actor count.
const advPortraitScales = Object.freeze({
    'hiragi01.webp': 0.82,
    'igari02.webp': 1.00,
    'igari01.webp': 1.00,
    'kagami.webp': 0.90,
    'kagekagami.webp': 0.90,
    'shiina.webp': 1.02,
    'urashiina.webp': 1.02,
    'jingu.webp': 1.10,
    'kagejingu.webp': 1.10,
    'eiji.webp': 1.07,
    'uraeiji.webp': 1.07,
    'tadashige.webp': 1.20,
    'cap.webp': 1.06,
    'cap01.webp': 1.06,
    'casinoboss.webp': 1.38,
    'monban.webp': 1.09,
    'nurse.webp': 0.82,
    'hir_sokolov.webp': 1.00,
    'hir_sokolov_shadow.webp': 1.00,
    'godai.webp': 1.10,
    'godaimo.webp': 1.10,
    'yamata.webp': 1.10,
});

function advPortraitGrid(key) {
    if (key === 'hir_sokolov.webp') return { cols: 2, rows: 1 };
    if (key === 'hir_sokolov_shadow.webp') return { cols: 1, rows: 1 };
    if (key === 'yamata.webp') return { cols: 4, rows: 1 };
    if (key === 'nurse.webp') return { cols: 5, rows: 2 };
    if (['urashiina.webp', 'uraeiji.webp', 'monban.webp'].includes(key)) return { cols: 4, rows: 2 };
    if (['igari01.webp', 'godai.webp', 'godaimo.webp', 'eiji.webp', 'tadashige.webp', 'casinoboss.webp'].includes(key)) {
        return { cols: 4, rows: 3 };
    }
    return { cols: 4, rows: 4 };
}

const advSpeakers = [
    ['猪狩 俊基', 'いがり としき', '#ff3366', ['猪狩']],
    ['柊 千華', 'ひいらぎ ちか', '#cc33ff', ['柊']],
    ['各務 栞', 'かがみ しおり', '#33ff33', ['各務']],
    ['椎名 護', 'しいな まもる', '#33ccff', ['護', '護(裏)', '椎名', '裏椎名']],
    ['神宮寺 恒成', 'じんぐうじ つねなり', '#ffcc00', ['神宮寺']],
    ['椎名 衛二', 'しいな えいじ', '#00aaff', ['衛二', '衛二(裏)']],
    ['椎名 忠重', 'しいな ただしげ', '#0055ff', ['忠重']],
    ['桧山 ひより', 'ひやま ひより', '#ff99cc', ['桧山', '檜山', '看護師', 'ひやま']],
    ['G・O・D・A・I', '', '#aaaaaa', ['GODAI']],
    ['AI', '', '#dddddd', []],
    ['科学文明軍 隊長', 'たいちょう', '#ff6600', ['科学文明軍隊長', 'ジョン・サクラダ']],
    ['ヤマタノオロチ', '', '#ff0000', []]
];

function advSpeakerKey(name) {
    return name.normalize('NFKC').replace(/\s+/g, '').toUpperCase();
}

const advSpeakerRegistry = new Map(advSpeakers.flatMap(([name, ruby, color, aliases]) =>
    [name, ...aliases].map(alias => [advSpeakerKey(alias), { name, ruby, color }])));

function advSpeakerStyle(name) {
    return advSpeakerRegistry.get(advSpeakerKey(name)) ?? { name, ruby: '', color: '#00ffff' };
}

const advEffectDurations = Object.freeze({
    shake: 30, slideOutLeft: 40, fadeIn: 60, whiteout: 50,
    blackout: 36, fadeFromBlack: 42, flashRed: 20, flashWhite: 20, pulse: 90
});

const advPortraitSuffixes = ['', '2', '3'];
const advDefaultExitFrames = 36;

function advExitDirection(cut, suffix) {
    const direction = cut['characterExit' + suffix];
    return cut['character' + suffix] && ['left', 'right', 'stripes'].includes(direction) ? direction : null;
}

const advStripeCount = 16;

// Shuffle once per cut/portrait; the same bands stay gone on every frame.
function advStripeOrder(cutIndex, suffix) {
    let seed = (Math.imul(cutIndex + 1, 0x9e3779b1) ^ Math.imul(Number(suffix || 1), 0x85ebca6b)) >>> 0;
    const order = Array.from({ length: advStripeCount }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const j = Math.floor(seed / 4294967296 * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
}

function advClipStripes(ctx, x, y, width, height, order, gone) {
    if (gone <= 0) return;
    const hidden = new Set(order.slice(0, gone));
    ctx.beginPath();
    // Adjacent visible bands share one rectangle to avoid seams.
    let start = 0;
    while (start < order.length) {
        if (hidden.has(start)) { start++; continue; }
        let end = start + 1;
        while (end < order.length && !hidden.has(end)) end++;
        ctx.rect(x + width * start / order.length, y, width * (end - start) / order.length, height);
        start = end;
    }
    ctx.clip();
}

function advExitFrames(cut, suffix) {
    return advExitDirection(cut, suffix) ? (cut['characterExitFrames' + suffix] ?? advDefaultExitFrames) : 0;
}

function advPortraitExitFrames(cut) {
    return Math.max(...advPortraitSuffixes.map(suffix => advExitFrames(cut, suffix)));
}

function advEffectFrames(cut) {
    const base = cut.effectFrames ?? (Math.max(advEffectDurations[cut.effect] ?? 0,
        cut.maskBg ? cut.maskDelay ?? 90 : 0, cut.flyby ? 40 : 0,
        cut.missileTurn ? 85 : 0, cut.visualFrames ?? 0) || 60);
    return Math.max(base, advPortraitExitFrames(cut));
}

function advBackgroundOnly(cut) {
    return Boolean(cut.bg || cut.maskBg) && !cut.text?.trim() && !cut.character
        && !cut.character2 && !cut.character3 && !cut.item;
}

function advPortraitActors(cut, route) {
    const right = cut.isRight ?? (
        ((!route || route === 'igari') && ['igari01.webp', 'igari02.webp'].includes(cut.character)) ||
        (['shiina', 'mamoru'].includes(route) && ['shiina.webp', 'urashiina.webp'].includes(cut.character))
    );
    const preferred = right ? ['right', 'left', 'center'] : ['left', 'right', 'center'];
    const charsToDraw = advPortraitSuffixes.map((suffix, i) => ({
        suffix,
        exit: advExitDirection(cut, suffix),
        exitFrames: advExitFrames(cut, suffix),
        key: cut['character' + suffix],
        spIndex: cut['spriteIndex' + suffix],
        position: cut['characterPosition' + suffix],
        flip: cut['characterFlip' + suffix] === true,
        fallback: preferred[i]
    })).filter(actor => actor.key);

    // Reserve explicit positions first. Keep older two-person cuts on opposite sides.
    const free = new Set(preferred);
    for (const actor of charsToDraw) {
        if (!free.delete(actor.position)) actor.position = null;
    }
    for (const actor of charsToDraw) {
        if (!actor.position) {
            actor.position = free.has(actor.fallback) ? actor.fallback : free.values().next().value;
            free.delete(actor.position);
        }
    }
    return charsToDraw;
}

class ADVManager {
    constructor({ routeId, audio = true } = {}) {
        this.routeId = routeId;
        this.audio = audio;
        this.autoPlay = false;
        this.currentScenario = [];
        this.index = 0;
        this.isActive = false;
        this.onComplete = null;
        this.assets = {};
        this.imageRequests = new Map(); 
        this.shakeAmount = 10; 
        this.fadeTimer = 0; 
        this.bgEffectTimer = 0;
        this.visualTimer = 0;
        this.audioCtx = null; 
    }

    loadImages(images) {
        return Promise.all([...new Set(images)].map(name => {
            if (!this.imageRequests.has(name)) {
                const request = new Promise(resolve => {
                    const image = new Image();
                    image.onload = () => {
                        this.assets[name] = image;
                        resolve();
                    };
                    image.onerror = () => {
                        console.warn(`[ADVManager] 画像読み込み失敗: img/${name}`);
                        resolve();
                    };
                    const version = ['hir_sokolov.webp', 'hir_sokolov_shadow.webp', 'hiragi01.webp', 'hir_flight.webp', 'hiragi_jiki.webp', 'hir_fortress_boss.webp'].includes(name)
                        ? '?v=2' : '';
                    image.src = `img/${name}${version}`;
                });
                this.imageRequests.set(name, request);
            }
            return this.imageRequests.get(name);
        }));
    }

    start(scenarioData, onCompleteCallback, startIndex = 0) {
        if (!scenarioData || scenarioData.length === 0) {
            if (onCompleteCallback) onCompleteCallback();
            return;
        }
        this.currentScenario = scenarioData;
        this.isActive = true;
        this.onComplete = onCompleteCallback;
        this.showCut(startIndex);
    }

    setAutoPlay(enabled) {
        this.autoPlay = enabled;
        this.autoFrames = 0;
    }

    showCut(index) {
        clearTimeout(this.transitionTimeout);
        this.index = index;
        this.stripeOrders = Object.fromEntries(advPortraitSuffixes.map(suffix => [suffix, advStripeOrder(index, suffix)]));
        this.page = 0;
        this.pageCount = 1;
        this.pageFrames = 0;
        this.autoFrames = 0;
        this.layout = null;
        this.fadeTimer = 0;
        this.transitionScheduled = false;
        this.bgEffectTimer = 0;
        this.visualTimer = 0;
        this.playSE();
    }

    next() {
        if (!this.isActive) return;
        if (this.page + 1 < this.pageCount) {
            clearTimeout(this.transitionTimeout);
            this.transitionScheduled = false;
            this.page++;
            this.pageFrames = 0;
            this.autoFrames = 0;
            return;
        }
        if (this.index + 1 >= this.currentScenario.length) {
            clearTimeout(this.transitionTimeout);
            this.isActive = false;
            this.onComplete?.();
        } else {
            this.showCut(this.index + 1);
        }
    }

    playSE() {
        if (!this.audio) return;
        const msg = this.currentScenario[this.index];
       
        if (msg?.sound) window.soundManager?.playSE(msg.sound);

        if (msg && msg.bgm) {
            if (typeof window.soundManager !== 'undefined') {
                if (msg.bgm === 'stop') {
                    window.soundManager.stopBGM();
                } else {
                    window.soundManager.playBGM(msg.bgm);
                }
            }
        }

        if (msg && msg.se) {
            if (msg.se === 'vibration.mp3' && navigator.vibrate) {
                navigator.vibrate([500, 200, 500]);
            }

            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                if (!this.audioCtx) this.audioCtx = new AudioContext();
                const ctx = this.audioCtx;

                if (msg.se === 'vibration.mp3') {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sawtooth'; 
                    osc.frequency.setValueAtTime(40, ctx.currentTime); 
                   
                    gain.gain.setValueAtTime(0.2, ctx.currentTime);
                    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
                   
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start();
                    osc.stop(ctx.currentTime + 0.6);
                } else if (msg.se === 'alarm.mp3') {
                    const playBeep = (delay) => {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'sine';
                        osc.frequency.setValueAtTime(880, ctx.currentTime + delay); 
                       
                        gain.gain.setValueAtTime(0.1, ctx.currentTime + delay);
                        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.1);
                       
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(ctx.currentTime + delay);
                        osc.stop(ctx.currentTime + delay + 0.1);
                    };
                    playBeep(0);
                    playBeep(0.15);
                    playBeep(0.3);
                }
            }
        }
    }

    draw(ctx, canvas, isTransparent = false, still = false) {
        if (!this.isActive) return;
        const currentMsg = this.currentScenario[this.index];
        const dpr = window.devicePixelRatio || 1;

        const cssWidth = canvas.width / dpr; 
        const cssHeight = canvas.height / dpr; 
       
        let gameHeight = cssHeight * 0.7; 
        let gameWidth = cssWidth * 0.95;
        if (gameWidth > cssWidth * 0.95) gameWidth = cssWidth * 0.95;
       
        const gameX = (cssWidth - gameWidth) / 2;
        const gameY = (cssHeight - gameHeight) / 2;

        const padding = 15;
        const dialogueWidth = gameWidth;
        const dialogueX = gameX;
       
        const safeText = currentMsg.text || '';
        ctx.font = '16px "Segoe UI", sans-serif';
        // Reserve the speaker row even for narration and empty cuts.
        const rows = Math.max(1, Math.min(4, Math.floor((gameHeight * 0.4 - 56) / 24)));
        const dialogueHeight = 56 + rows * 24;
        const wrapWidth = dialogueWidth - padding * 2;
        if (!this.layout || this.layout.width !== wrapWidth || this.layout.text !== safeText || this.layout.rows !== rows) {
            const lines = this.dialogueLines(safeText, wrapWidth, ctx);
            const start = this.page * (this.layout?.rows ?? rows);
            this.layout = { lines, width: wrapWidth, text: safeText, rows };
            this.pageCount = Math.ceil(lines.length / rows);
            this.page = Math.min(this.pageCount - 1, Math.floor(start / rows));
        }
        const pageLines = this.layout.lines.slice(this.page * rows, (this.page + 1) * rows);
        this.pageLength = pageLines.join('').length;
        const dialogueY = gameY + gameHeight - dialogueHeight; 
        const visualAreaHeight = gameHeight - dialogueHeight; 

        let currentPlace = '';
        let currentTime = '';
        for (let i = 0; i <= this.index; i++) {
            if (this.currentScenario[i].place !== undefined) currentPlace = this.currentScenario[i].place;
            if (this.currentScenario[i].time !== undefined) currentTime = this.currentScenario[i].time;
        }

        this.cyberMarginAlpha = this.isActive ? 1.0 : 0.2; 
        this.drawCyberMargin(ctx, cssWidth, cssHeight, gameX, gameY, gameWidth, gameHeight, currentPlace, currentTime, visualAreaHeight, dialogueHeight, isTransparent);

        ctx.save();
        ctx.beginPath();
        ctx.rect(gameX, gameY, gameWidth, gameHeight);
        ctx.clip();
       
        const frame = this.visualTimer;
        const duration = currentMsg.effectFrames ?? advEffectDurations[currentMsg.effect] ?? 60;
        const progress = Math.min(1, frame / duration);
        const strength = (currentMsg.effectStrength ?? 100) / 100;
        const backgroundOnly = advBackgroundOnly(currentMsg);
        const exitFrames = advPortraitExitFrames(currentMsg);
        const exitElapsed = Math.max(0, frame - (currentMsg.delay ?? 0));
        const exitComplete = !exitFrames || exitElapsed >= exitFrames;
        const canAdvance = !this.holdCut && exitComplete && !backgroundOnly && !still && currentMsg.advanceMode !== 'manual'
            && (this.pageCount === 1 || this.pageFrames >= Math.max(120, this.pageLength * 5));
        let shakeX = 0;
        let shakeY = 0;
        if (!still && currentMsg.effect === 'shake' && (backgroundOnly ? frame < (currentMsg.effectFrames ?? currentMsg.visualFrames ?? duration) : currentMsg.effectFrames === undefined || frame < duration)) {
            const amplitude = this.shakeAmount * strength;
            shakeX = (Math.random() - 0.5) * amplitude;
            shakeY = (Math.random() - 0.5) * amplitude;
        }

        let slideX = 0;
        if (!still && currentMsg.effect === 'slideOutLeft' && !exitFrames) {
            slideX = (currentMsg.effectFrames === undefined ? -15 * (frame + 1) : -gameWidth * 1.25 * progress) * strength;
        }

        if (this.assets[currentMsg.maskBg] && this.assets[currentMsg.bg]) {
            const topBg = this.assets[currentMsg.bg]; 
            const bottomBg = this.assets[currentMsg.maskBg]; 
            const delay = currentMsg.effectFrames ?? currentMsg.maskDelay ?? 90;

            if (topBg && bottomBg) {
                const bgRatio = topBg.width / topBg.height;
                const visualRatio = gameWidth / visualAreaHeight; 
                let drawW, drawH, drawX, drawY;

                if (visualRatio > bgRatio) {
                    drawW = gameWidth; drawH = gameWidth / bgRatio;
                    drawX = gameX; drawY = gameY + (visualAreaHeight - drawH) / 2; 
                } else {
                    drawW = visualAreaHeight * bgRatio; drawH = visualAreaHeight;
                    drawX = gameX + (gameWidth - drawW) / 2; drawY = gameY;
                }

                ctx.drawImage(bottomBg, drawX + shakeX, drawY + shakeY, drawW, drawH);

                const maskCanvas = document.createElement('canvas');
                maskCanvas.width = canvas.width; maskCanvas.height = canvas.height;
                const mCtx = maskCanvas.getContext('2d');
                mCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
                mCtx.drawImage(topBg, drawX + shakeX, drawY + shakeY, drawW, drawH);

                const progress = Math.min(1.0, this.bgEffectTimer / delay);
                const maxRadius = Math.max(gameWidth, gameHeight) * 1.5;
               
                mCtx.globalCompositeOperation = 'destination-out';
                mCtx.beginPath();
                mCtx.arc(gameX + gameWidth / 2, gameY + visualAreaHeight / 2, maxRadius * progress, 0, Math.PI * 2);
                mCtx.fill();
                mCtx.globalCompositeOperation = 'source-over';

                ctx.drawImage(maskCanvas, 0, 0, maskCanvas.width / dpr, maskCanvas.height / dpr);

                if (!still) this.bgEffectTimer++;
                if (canAdvance && !exitFrames && currentMsg.advanceMode === undefined && progress >= 1) this.scheduleNext();
            }
        } else if (currentMsg.bg) {
            if (currentMsg.bg === 'red') {
                ctx.fillStyle = '#aa0000';
                ctx.fillRect(gameX + shakeX, gameY + shakeY, gameWidth, visualAreaHeight);
            } else {
                const bgImg = this.assets[currentMsg.bg];
                if (bgImg && bgImg.naturalWidth > 0) {
                    const bgRatio = bgImg.width / bgImg.height;
                    const visualRatio = gameWidth / visualAreaHeight; 
                    let drawW, drawH, drawX, drawY;

                    if (visualRatio > bgRatio) {
                        drawW = gameWidth; drawH = gameWidth / bgRatio;
                        drawX = gameX; drawY = gameY + (visualAreaHeight - drawH) / 2; 
                    } else {
                        drawW = visualAreaHeight * bgRatio; drawH = visualAreaHeight;
                        drawX = gameX + (gameWidth - drawW) / 2; drawY = gameY;
                    }
                    ctx.drawImage(bgImg, drawX + shakeX, drawY + shakeY, drawW, drawH);
                }
            }
        }

        let isWaiting = false;
        let charAlpha = 1.0;
        if (!still && (currentMsg.delay || currentMsg.effect === 'fadeIn')) {
            const delay = currentMsg.delay || 0; 
            this.fadeTimer++;
            if (this.fadeTimer < delay) {
                isWaiting = true; charAlpha = 0;
            } else if (currentMsg.effect === 'fadeIn') {
                charAlpha = 1 - strength * (1 - Math.min(1, (this.fadeTimer - delay) / duration));
            }
        }
        ctx.globalAlpha = charAlpha; 

        const charsToDraw = advPortraitActors(currentMsg, this.routeId ?? window.selectedCharId);
        const column = { left: 0, center: 1, right: 2 };
        // Portraits may overlap like a visual novel; keep stable, evenly spaced anchors.
        const portraitWidth = Math.min(gameWidth * 0.63, visualAreaHeight * 0.61);
        const anchors = [0.25, 0.50, 0.75];
        ctx.save();
        ctx.beginPath();
        ctx.rect(gameX, gameY, gameWidth, visualAreaHeight);
        ctx.clip();
        charsToDraw.forEach(cData => {
            if (!cData.key) return;
            const charImg = this.assets[cData.key];
            if (charImg && charImg.naturalWidth > 0) {
                const { cols, rows } = advPortraitGrid(cData.key);
                const index = cData.spIndex || 0;
               
                const bleedX = 1, bleedTop = 3, bleedBottom = 1;
                const sx = Math.floor((index % cols) * (charImg.width / cols)) + bleedX;
                const sy = Math.floor(Math.floor(index / cols) * (charImg.height / rows)) + bleedTop;
                const sWidth = Math.floor(charImg.width / cols) - bleedX * 2;
                const sHeight = Math.floor(charImg.height / rows) - bleedTop - bleedBottom;

                const charScale = advPortraitScales[cData.key] ?? 1.0;
                const baseScale = Math.min(portraitWidth * charScale / sWidth, visualAreaHeight * 0.98 / sHeight);
                const scale = baseScale * (this.portraitZoom ?? 1);
                const drawHeight = sHeight * scale;
                const drawWidth = sWidth * scale;
                const drawX = gameX + anchors[column[cData.position]] * gameWidth - drawWidth / 2;

                let exitX = 0;
                let stripesGone = 0;
                if (cData.exit && !still) {
                    if (exitElapsed >= cData.exitFrames) return;
                    const t = exitElapsed / cData.exitFrames;
                    if (cData.exit === 'stripes') {
                        stripesGone = Math.floor(t * advStripeCount);
                    } else {
                        const destination = cData.exit === 'left' ? gameX - drawWidth : gameX + gameWidth;
                        exitX = (destination - drawX) * t;
                    }
                }
                const x = drawX + shakeX + slideX + exitX;
                const y = gameY + Math.max(0, visualAreaHeight - drawHeight) + shakeY;
                ctx.save();
                const igari = cData.key === 'igari02.webp';
                const source = igari ? igariFrame(charImg, index, sx, sy, sWidth, sHeight) : charImg;
                ctx.imageSmoothingEnabled = igari;
                if (igari) ctx.imageSmoothingQuality = 'high';
                if (stripesGone) advClipStripes(ctx, x, y, drawWidth, drawHeight,
                    this.stripeOrders[cData.suffix], stripesGone);
                // Flip the selected sprite cell about its own centre without moving its slot.
                if (cData.flip) {
                    ctx.translate(x + drawWidth, y);
                    ctx.scale(-1, 1);
                    ctx.drawImage(source, igari ? 0 : sx, igari ? 0 : sy, sWidth, sHeight, 0, 0, drawWidth, drawHeight);
                } else {
                    ctx.drawImage(source, igari ? 0 : sx, igari ? 0 : sy, sWidth, sHeight, x, y, drawWidth, drawHeight);
                }
                ctx.restore();
            }
        });
        ctx.restore();
        ctx.globalAlpha = 1.0; 

        {
            ctx.fillStyle = 'rgba(10, 10, 25, 0.7)'; 
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 4;
            ctx.lineJoin = "round";
           
            ctx.beginPath();
            if(ctx.roundRect) ctx.roundRect(dialogueX, dialogueY, dialogueWidth, dialogueHeight, 15);
            else ctx.rect(dialogueX, dialogueY, dialogueWidth, dialogueHeight);
            ctx.fill(); ctx.stroke();

            if (currentMsg.speaker && !isWaiting) {
                const { name: speakerName, ruby: speakerRuby, color: nameColor } = advSpeakerStyle(currentMsg.speaker);

                ctx.fillStyle = nameColor;
                if (speakerRuby !== "") {
                    ctx.font = '10px "Segoe UI", sans-serif';
                    ctx.fillText(speakerRuby, dialogueX + padding, dialogueY + 12);
                }
                ctx.font = 'bold 18px "Segoe UI", sans-serif';
                ctx.fillText(speakerName, dialogueX + padding, dialogueY + 30);
            }

            ctx.fillStyle = '#fff';
            ctx.font = '16px "Segoe UI", sans-serif';
           
            if (!isWaiting) {
                if (!still) this.pageFrames++;
                ctx.save();
                ctx.beginPath();
                ctx.rect(dialogueX + 5, dialogueY + 40, dialogueWidth - 10, Math.max(1, dialogueHeight - 41));
                ctx.clip();
                pageLines.forEach((line, i) => ctx.fillText(line, dialogueX + padding, dialogueY + 60 + i * 24));
                ctx.restore();

                if (this.pageCount > 1) {
                    ctx.save();
                    ctx.textAlign = 'right';
                    ctx.font = '12px sans-serif';
                    ctx.fillText((this.page + 1) + '/' + this.pageCount, dialogueX + dialogueWidth - 42, dialogueY + 23);
                    ctx.restore();
                }
                if (exitFrames ? currentMsg.advanceMode === 'manual' || (!this.autoPlay && currentMsg.advanceMode !== 'auto') : backgroundOnly ? !this.autoPlay || currentMsg.advanceMode === 'manual' : !currentMsg.visualFrames && currentMsg.advanceMode !== 'auto' && (!this.autoPlay || currentMsg.advanceMode === 'manual')) {
                    ctx.fillStyle = (Math.floor(Date.now() / 500) % 2 === 0) ? '#fff' : 'transparent';
                    ctx.fillText('▼', dialogueX + dialogueWidth - 35, dialogueY + 23);
                }
            }
        }

        if (currentMsg.item && this.assets[currentMsg.item]) {
            const itemImg = this.assets[currentMsg.item];
            const boxSize = Math.min(gameWidth, visualAreaHeight) * 0.6 * (currentMsg.itemScale ?? 100) / 100;
            const boxY = gameY + (visualAreaHeight - boxSize) / 2;
            const gutter = gameWidth * 0.045;
            let boxX = gameX + (gameWidth - boxSize) / 2;
            if (currentMsg.itemPosition === 'left') boxX = gameX + gutter;
            if (currentMsg.itemPosition === 'right') boxX = gameX + gameWidth - boxSize - gutter;

            if (currentMsg.itemFrame !== false) {
                ctx.fillStyle = 'rgba(10, 10, 25, 0.85)';
                ctx.beginPath();
                if (ctx.roundRect) ctx.roundRect(boxX, boxY, boxSize, boxSize, 10);
                else ctx.rect(boxX, boxY, boxSize, boxSize);
                ctx.fill();
                ctx.strokeStyle = '#00ffff';
                ctx.lineWidth = 2;
                ctx.shadowColor = 'rgba(0, 243, 255, 0.8)';
                ctx.shadowBlur = 15;
                ctx.stroke();
                ctx.shadowBlur = 0;
            }

            let imgW = itemImg.naturalWidth;
            let imgH = itemImg.naturalHeight;
            let drawW = boxSize * 0.8;
            let drawH = boxSize * 0.8;

            if (imgW > 0 && imgH > 0) {
                if (imgW > imgH) {
                    drawW = boxSize * 0.8; 
                    drawH = drawW * (imgH / imgW);
                } else {
                    drawH = boxSize * 0.8;
                    drawW = drawH * (imgW / imgH);
                }
            }

            const imgX = boxX + (boxSize - drawW) / 2;
            const imgY = boxY + (boxSize - drawH) / 2;

            ctx.imageSmoothingEnabled = true; 
            ctx.drawImage(itemImg, imgX, imgY, drawW, drawH);
        }

        if (!still && currentMsg.flyby) {
            const broom = this.assets['hiragi_jiki.webp'];
            if (broom?.naturalWidth) {
                const t = Math.min(1, frame / (currentMsg.effectFrames ?? currentMsg.visualFrames ?? 40));
                const length = Math.min(172, gameWidth * 0.36);
                const width = length * broom.naturalWidth / broom.naturalHeight;
                ctx.save();
                ctx.translate(gameX + gameWidth * (-0.17 + 1.55 * t ** 1.55),
                    gameY + visualAreaHeight * (0.64 - t * 0.28));
                ctx.rotate(Math.PI * 0.39);
                ctx.drawImage(broom, -width / 2, -length / 2, width, length);
                ctx.restore();
            }
        }
        if (!still && currentMsg.missileTurn) {
            const missile = this.assets['hir_enemy_missile.webp'];
            if (missile?.naturalWidth) {
                const t = Math.min(1, frame / (currentMsg.effectFrames ?? 85));
                ctx.save();
                ctx.translate(gameX + gameWidth * (0.05 + 2.03 * t - 1.72 * t ** 2),
                    gameY + visualAreaHeight * (0.56 - 0.30 * t));
                ctx.rotate(-Math.PI / 2 - Math.PI * Math.min(1, Math.max(0, (t - 0.49) * 7)));
                ctx.drawImage(missile, -14, -36, 28, 72);
                ctx.restore();
            }
        }
        if (!still) {
            const effect = currentMsg.effect;
            let opacity = 0;
            let color = '255, 255, 255';
            if (effect === 'whiteout' || effect === 'blackout') opacity = progress;
            // Return to the image instead of waiting on a completely blank screen.
            const flashBack = backgroundOnly && (effect === 'whiteout' || effect === 'blackout');
            if (flashBack) opacity = Math.max(0, 1 - Math.abs(frame / duration - 1));
            if (effect === 'fadeFromBlack') opacity = 1 - progress;
            if (effect === 'blackout' || effect === 'fadeFromBlack') color = '0, 0, 0';
            if (effect === 'flashRed' || effect === 'flashWhite') opacity = (1 - progress) * 0.64;
            if (effect === 'flashRed') color = '255, 38, 60';
            if (effect === 'pulse' && progress < 1) {
                const cycles = Math.max(1, Math.min(3, Math.floor(duration / 45)));
                opacity = (1 - Math.cos(progress * Math.PI * 2 * cycles)) * 0.16;
            }
            if (opacity > 0) {
                ctx.fillStyle = 'rgba(' + color + ', ' + opacity * strength + ')';
                ctx.fillRect(gameX, gameY, gameWidth, gameHeight);
            }
            this.visualTimer++;
            if (backgroundOnly) {
                // Legacy visualFrames describes the animation, never permission to leave the image.
                const end = Math.max(currentMsg.visualFrames ?? 0, currentMsg.effectFrames ?? 0,
                    effect ? duration * (flashBack ? 2 : 1) : 0,
                    currentMsg.maskBg ? currentMsg.maskDelay ?? 90 : 0,
                    currentMsg.flyby ? 40 : 0, currentMsg.missileTurn ? 85 : 0) + (currentMsg.delay ?? 0);
                if (this.autoPlay && currentMsg.advanceMode !== 'manual' && frame >= end
                    && ++this.autoFrames >= 120) this.next();
            } else if (canAdvance && exitFrames) {
                if (currentMsg.advanceMode === 'auto' && this.visualTimer >= advEffectFrames(currentMsg) + (currentMsg.delay ?? 0)) {
                    this.next();
                } else if (this.autoPlay && !isWaiting && ++this.autoFrames >= Math.max(120, this.pageLength * 5 + 48)) {
                    this.next();
                }
            } else if (canAdvance) {
                if (currentMsg.visualFrames && currentMsg.advanceMode !== 'auto' && this.visualTimer >= (currentMsg.effectFrames ?? currentMsg.visualFrames)) {
                    this.next();
                } else if (currentMsg.advanceMode === 'auto' && this.visualTimer >= advEffectFrames(currentMsg) + (currentMsg.delay ?? 0)) {
                    this.next();
                } else if (effect === 'whiteout' && currentMsg.advanceMode === undefined && progress >= 1) {
                    this.scheduleNext();
                } else if (this.autoPlay && !isWaiting && !currentMsg.visualFrames
                    && currentMsg.advanceMode !== 'auto' && !currentMsg.maskBg && effect !== 'whiteout'
                    && ++this.autoFrames >= Math.max(120, this.pageLength * 5 + 48, advEffectFrames(currentMsg))) {
                    this.next();
                }
            }
        }
        ctx.restore();
    }

    drawCyberMargin(ctx, cssWidth, cssHeight, gameX, gameY, gameWidth, gameHeight, placeText, timeText, visualAreaHeight, dialogueHeight, isTransparent) {
        if (!isTransparent) {
            ctx.fillStyle = '#0a0a0f'; ctx.fillRect(0, 0, cssWidth, cssHeight);
           
            ctx.strokeStyle = 'rgba(0, 243, 255, 0.15)'; ctx.lineWidth = 1; ctx.beginPath();
            for (let i = 0; i < cssWidth; i += 40) { ctx.moveTo(i, 0); ctx.lineTo(i, cssHeight); }
            for (let j = 0; j < cssHeight; j += 40) { ctx.moveTo(0, j); ctx.lineTo(cssWidth, j); }
            ctx.stroke();

            ctx.fillStyle = 'rgba(0, 243, 255, 0.1)'; ctx.font = '8px "Courier New"';
            for (let i = 0; i < cssWidth; i += 100) {
                for (let j = 0; j < cssHeight; j += 15) {
                    if (Math.random() > 0.3) {
                        const randomHex = Math.floor(Math.random() * 0xffff).toString(16).toUpperCase();
                        ctx.fillText(`${i.toString(16)}:${j.toString(16)} [${randomHex}]`, i, j);
                    }
                }
            }

            if (visualAreaHeight) {
                const borderY = gameY + visualAreaHeight;
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(gameX, borderY);
                ctx.lineTo(gameX + gameWidth, borderY);
                ctx.stroke();
            }
        }

        ctx.strokeStyle = '#00ffff'; ctx.lineWidth = 2;
        ctx.strokeRect(gameX, gameY, gameWidth, gameHeight);
        ctx.shadowColor = 'rgba(0, 243, 255, 0.8)'; ctx.shadowBlur = 10;
        ctx.strokeRect(gameX, gameY, gameWidth, gameHeight); ctx.shadowBlur = 0; 
       
        ctx.fillStyle = 'rgba(0, 243, 255, 0.3)'; ctx.font = '10px "Courier New"'; ctx.textAlign = 'left';
        ctx.fillText(`C:AUSES-REPORT:_${(new Date().toISOString())}`, 10, cssHeight - 10);
       
        if (placeText || timeText) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            ctx.fillRect(gameX + gameWidth - 140, gameY + visualAreaHeight - dialogueHeight - 10, 140, 50); 
            ctx.fillStyle = '#ff3366'; ctx.font = 'bold 12px "Courier New"'; ctx.textAlign = 'right';
            const infoX = gameX + gameWidth - 10;
            const infoPaddingY = gameY + visualAreaHeight - dialogueHeight - 10; 
            if (placeText) ctx.fillText(`Loc: ${placeText}`, infoX, infoPaddingY + 20); 
            if (timeText) ctx.fillText(`Time: ${timeText}`, infoX, infoPaddingY + 35); 
            ctx.textAlign = 'left'; 
        }
    }

    scheduleNext() {
        if (this.transitionScheduled) return;
        this.transitionScheduled = true;
        this.transitionTimeout = setTimeout(() => this.next(), 300);
    }

    dialogueLines(text, width, ctx) {
        const lines = [];
        for (const paragraph of text.split(/\r?\n/)) {
            let line = '';
            for (const character of paragraph) {
                if (line && ctx.measureText(line + character).width > width) {
                    // Keep closing punctuation off the next line, including page breaks.
                    const chars = Array.from(line);
                    let carry = '';
                    while (chars.length > 1 && (/[「『（【〈《]$/.test(chars.at(-1))
                        || /^[、。，．！？）」』】〉》…]/.test(carry || character))) {
                        const moved = chars.at(-1) + carry;
                        if (ctx.measureText(moved + character).width > width) break;
                        carry = chars.pop() + carry;
                    }
                    lines.push(chars.join(''));
                    line = carry;
                }
                line += character;
            }
            lines.push(line);
        }
        return lines;
    }
}
