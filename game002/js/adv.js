const VER_ADV = "0.4.72";
// Forward flight uses a painted distant landscape and a scrolling perspective
// texture. The transparent Blender creature atlas has actual wing poses.
const BriarBackdrop = window.BriarBackdrop = (() => {
    const fract = v => v - Math.floor(v);
    const rand = n => fract(Math.sin(n*127.137 + 43.62)*43758.545);
    const clamp = n => Math.max(0, Math.min(1,n));
    const smooth = n => { const u=clamp(n); return u*u*(3-2*u); };
    const atlasCache = new WeakMap();
    function tiles(img) {
        if(atlasCache.has(img)) return atlasCache.get(img);
        const unit=320, canvas=document.createElement('canvas');
        canvas.width=unit*8;canvas.height=unit*3;
        const c=canvas.getContext('2d');
        // Alternate mirrored tiles: contiguous borders even with ordinary artwork.
        for(let j=0;j<3;j++) for(let i=0;i<8;i++){
            c.save();c.translate((i+(i%2))*unit,(j+(j%2))*unit);
            c.scale(i%2?-1:1,j%2?-1:1);c.drawImage(img,0,0,unit,unit);c.restore();
        }
        const value={canvas,unit};atlasCache.set(img,value);return value;
    }
    function cover(c,img,x,y,w,h,zoom=1,px=.5,py=.5){
        if(!img?.naturalWidth)return;
        const k=Math.max(w/img.width,h/img.height)*zoom;
        const dw=img.width*k,dh=img.height*k;
        c.drawImage(img,x+(w-dw)*px,y+(h-dh)*py,dw,dh);
    }
    function ground(c,img,x,y,w,h,t,cave){
        if(!img?.naturalWidth)return;
        const {canvas,unit}=tiles(img),horizon=cave?.48:.21;
        const top=h*horizon,height=h-top,steps=Math.max(40,Math.min(105,Math.ceil(height/5)));
        const baseAlpha=c.globalAlpha,speed=cave?.0105:.016, drift=.14*Math.sin(t*.0035);
        const depth=u=>(cave?.43:.68)/(u+.14);
        for(let i=0;i<steps;i++){
            const u=i/steps,v=(i+1)/steps;
            const alpha=smooth((u-(cave?.32:.11))/(cave?.60:.42))*(cave?.90:1);
            if(alpha<.015)continue;
            const span=Math.min(5.7,Math.max(.58,(cave?1.7:1.64)*w/h/(u+.14)));
            const sy=fract((-depth(u)-t*speed)/2)*unit*2;
            const sh=Math.max(.8,(depth(u)-depth(v))*unit);
            const sx=(4-span/2+drift)*unit;
            c.globalAlpha=baseAlpha*alpha;
            c.drawImage(canvas,sx,sy,span*unit,sh,x,y+top+height*u,w,height/steps+.15);
        }
        c.globalAlpha=baseAlpha;
    }
    function scene(c,assets,x,y,w,h,t,cave=false,motion=true){
        const img=assets[cave?'briar_cave_adv.webp':'briar_forest.webp'];
        c.save();const baseAlpha=c.globalAlpha;c.beginPath();c.rect(x,y,w,h);c.clip();
        c.fillStyle=cave?'#203c52':'#416d51';c.fillRect(x,y,w,h);
        if(cave&&motion){
            const p=fract(t/228),blend=smooth(p/.20);
            cover(c,img,x,y,w,h,1.03+.45*p,.53,.43);
            if(p<.20){
                c.globalAlpha=baseAlpha*(1-blend);
                cover(c,img,x,y,w,h,1.48+.45*p,.53,.43);
                c.globalAlpha=baseAlpha;
            }
        }else cover(c,img,x,y,w,h,1.01,.5,.5);
        if(motion)ground(c,assets[cave?'briar_stone_floor.webp':'briar_canopy.webp'],x,y,w,h,t,cave);
        c.restore();
    }
    function insect(c,assets,name,x,y,size,t,roll=0){
        const row=['moth','wasp','bat'].indexOf(name),atlas=assets['briar_wings.webp'];
        c.save();c.translate(x,y);c.rotate(roll);
        if(row>=0&&atlas?.naturalWidth){
            const phase=Math.round(2+2*Math.sin(t*.60)),cw=atlas.width/5,ch=atlas.height/3;
            c.drawImage(atlas,phase*cw,row*ch,cw,ch,-size/2,-size/2,size,size);
        }else{
            const img=assets['briar_'+name+'.webp'];
            if(img?.naturalWidth)c.drawImage(img,-size/2,-size/2,size,size);
        }
        c.restore();
    }
    function swarm(c,assets,x,y,w,h,t,cave=false,dense=false){
        const count=dense?17:cave?7:13,flies=[];
        for(let i=0;i<count;i++){
            const u=fract(rand(i+70)+t*(.0026+rand(i+20)*.0017)),side=i%2?1:-1;
            const z=.11+.89*u*u;
            const dx=(rand(i+91)*.74+.10)*side;
            const px=x+w*(.5+dx*(.18+1.28*u*u)+.065*Math.sin(t*.047+i*2.7));
            const py=y+h*((cave?.42:.205)+u*u*.71+.035*Math.sin(t*.074+i*2.1));
            const name=cave?(dense&&i%4===0?'iris':'bat'):(i%3?'moth':'wasp');
            flies.push({px,py,z,i,name});
        }
        flies.sort((a,b)=>a.z-b.z);
        c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
        for(const f of flies){
            c.globalAlpha=smooth(f.z/.23);
            insect(c,assets,f.name,f.px,f.py,Math.min(w,h)*(.035+.22*f.z),t+f.i*11,.18*Math.sin(t*.045+f.i));
        }
        c.restore();
    }
    return {scene,swarm,insect};
})();
function advBriarFlight(cut) {
    const bg=cut?.bg;
    return bg==='briar_forest.webp'?'forest':bg==='briar_cave_flight.webp'?'cave':bg==='briar_swarm.webp'?'swarm':null;
}


// Pixels measured on the transparent full-length portraits.
const advCast = Object.freeze({
    'amelia.webp': {cm: 161}, 'amelia_treat.webp': {cm: 161}, 'amelia_close.webp': {cm: 161},
    'igari02.webp': { cm: 178, center: 255, crown: 27, foot: 1230 },
    'kagami.webp': { cm: 165, center: 174, crown: 106, foot: 1231 },
    'hiragi01.webp': { cm: 158, center: 320, crown: 263, foot: 2047 },
    'shiina.webp': { cm: 174, center: 225, crown: 74, foot: 1217 },
    'eiji.webp': { cm: 172, center: 189, crown: 99, foot: 1217 },
    'tadashige.webp': { cm: 181, center: 224, crown: 51, foot: 1217 },
    'jingu.webp': { cm: 189, center: 235, crown: 38, foot: 1235 },
    'nurse.webp': { cm: 156, center: 167, crown: 213, foot: 1233 },
    'hir_sokolov.webp': { cm: 184, center: 232, crown: 52, foot: 1232 },
    'cap.webp': { cm: 177, center: 315, crown: 84, foot: 1010 },
    'monban.webp': { cm: 193, center: 229, crown: 22, foot: 1010 },
    'casinoboss.webp': { cm: 170, center: 268, crown: 111, foot: 1012 },
    'godai.webp': { cm: 205, center: 245, crown: 74, foot: 994 },
    'yamata.webp': { cm: null, center: 495, crown: 10, foot: 1007 },
});
const advVariants = {
    kagekagami: 'kagami', kagejingu: 'jingu', urashiina: 'shiina', uraeiji: 'eiji',
    hir_sokolov_shadow: 'hir_sokolov', cap01: 'cap', godaimo: 'godai', igari01: 'igari02'
};
// Approximate crown within each legacy expression cell, excluding hats.
const advCrown = {
    amelia:.068, amelia_close:.068, amelia_treat:.068, igari02:.035, hiragi01:.116, kagami:.035, shiina:.09, jingu:.065, eiji:.105,
    tadashige:.12, nurse:.105, hir_sokolov:.065, cap:.16, monban:.08,
    casinoboss:.255, godai:.06, yamata:0
};
// Approved ADV framing multipliers, compared against Shiina Mamoru at 100%.
// Do not change the cast's physical height or the lower horizontal anchor.
const advPortraitPercentages = Object.freeze({
    amelia: 108, amelia_close: 108, amelia_treat: 108, shiina: 100, tadashige: 95, nurse: 113, hir_sokolov: 100,
    kagami: 107, kagekagami: 107, hiragi01: 109, eiji: 112,
    jingu: 95, kagejingu: 95, cap: 97, cap01: 97, monban: 95,
    casinoboss: 95, godai: 84, godaimo: 84, yamata: 122,
});
function advPortraitPercent(key) {
    return advPortraitPercentages[key.replace(/\.webp$/, '')] ?? 100;
}
const advFloor = 70;
function advPixelsPerCm(width, height, zoom = 1.3) {
    return Math.min(Math.min(width / 100, height / 145) * zoom / 1.3, height / 139);
}

function advPortraitGrid(key) {
    if (key === 'amelia.webp') return {cols:4,rows:3};
    if (key === 'amelia_close.webp') return {cols:2,rows:1};
    if (key === 'amelia_treat.webp') return {cols:1,rows:1};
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

// Frame zero normally uses the same artist's pose as the expression sheet.
// Sokolov's revised 00 and unchanged 01 share one sprite sheet.
const advCustomPose = new Set();
// Per-expression framing corrections; preserve the character scale and bottom anchor.
// Hiragi 04/10 lean forward and 12 bows: keep their original pose height.
const advFrameScale = Object.freeze({
    hiragi01: Object.freeze({ 5: 1.03, 6: 1.04 }),
});
function advFrame(key, index, image, custom) {
    const id = key.replace(/\.webp$/, '');
    const base = advVariants[id] ?? id;
    const visible = (advCast[base + '.webp']?.cm ?? 165) - advFloor;
    if (!index && custom?.naturalWidth) {
        return { img: custom, sx: 0, sy: 0, sWidth: custom.width, sHeight: custom.height,
            cm: visible };
    }
    const { cols, rows } = advPortraitGrid(key);
    const sx = Math.floor((index % cols) * image.width / cols) + 1;
    const sy = Math.floor(Math.floor(index / cols) * image.height / rows) + 3;
    const sWidth = Math.floor(image.width / cols) - 2;
    const sHeight = Math.floor(image.height / rows) - (['igari02','kagami'].includes(id) ? 19 : 4);
    return { img: image, sx, sy, sWidth, sHeight, cm: visible / (1 - (advCrown[base] ?? .08)) * (advFrameScale[id]?.[index] ?? 1) };
}

const advAmeliaFaces=['通常','企み','笑顔','困り顔','泣き顔','号泣','青ざめ','焦り','照れ','目閉じ','真面目','馬鹿にする'];
const advAmeliaPortraits=[...advAmeliaFaces,'おいしそう（妖艶）','泣きモーション'];
const advAmeliaFlight=Object.fromEntries(advAmeliaFaces.map((label,i)=>['amelia_air_'+String(i).padStart(2,'0')+'.webp',label]));
const advSpeakers = [
    ['アメリア','','#ff90c9',[]],
    ['スライムドラゴン','','#73ffd8',[]],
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
    briarLand:65,briarHit:45,
    shake: 30, slideOutLeft: 40, fadeIn: 60, whiteout: 50,
    blackout: 36, fadeFromBlack: 42, flashRed: 20, flashWhite: 20, pulse: 90, stripeFade: 72, magicCutin: 72, flightExitRight: 42, flightApproach: 38, flightRecede: 84, missilePass: 40, fortressRise: 204, fortressBlast: 72, fortressCollapse: 192, fallingDebris: 60, flightEnterLeft: 48
});

// The Hiragi incantation uses a crop of the actual event CG, preserving the face
// and lighting instead of introducing a differently drawn close-up.
const advMagicFocus = Object.freeze({ x: .548, y: .367 });

function advMagicHalo(ctx, cx, cy, radius, frame, intensity) {
    if (intensity <= 0 || radius <= 0) return;
    ctx.save();
    const alpha = intensity * (.94 + .06 * Math.sin(frame * .12));
    const tint = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    tint.addColorStop(0, 'rgba(174,94,255,' + .22 * alpha + ')');
    tint.addColorStop(.5, 'rgba(106,54,255,' + .13 * alpha + ')');
    tint.addColorStop(1, 'rgba(110,66,255,0)');
    ctx.fillStyle = tint;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.globalCompositeOperation = 'screen';
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    halo.addColorStop(0, 'rgba(253,244,255,' + .75 * alpha + ')');
    halo.addColorStop(.16, 'rgba(228,201,255,' + .57 * alpha + ')');
    halo.addColorStop(.43, 'rgba(171,109,255,' + .26 * alpha + ')');
    halo.addColorStop(1, 'rgba(127,50,235,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    // Sparse motes spread outward from the incantation, with a cool color
    // distinct from the warm orange cabin fire.
    for (let i = 0; i < 12; i++) {
        const a = i * 2.39996 + frame * .009;
        const phase = (i / 12 + frame * .012) % 1;
        const r = radius * (.22 + .76 * phase);
        ctx.globalAlpha = alpha * Math.sin(phase * Math.PI) * .85;
        ctx.fillStyle = i % 3 === 0 ? '#fff7ff' : '#ca9dff';
        ctx.beginPath();
        const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r * .72;
        const size = Math.max(.8, radius * (.009 + .006 * (i % 3)));
        if (i % 4 === 0) {
            ctx.moveTo(px, py - size * 2.8);
            ctx.lineTo(px + size * .65, py - size * .6);
            ctx.lineTo(px + size * 2.1, py);
            ctx.lineTo(px + size * .65, py + size * .6);
            ctx.lineTo(px, py + size * 2.8);
            ctx.lineTo(px - size * .65, py + size * .6);
            ctx.lineTo(px - size * 2.1, py);
            ctx.lineTo(px - size * .65, py - size * .6);
            ctx.closePath();
        } else ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function advMagicCutin(ctx, img, x, y, w, h, frame, duration, strength) {
    if (!img?.naturalWidth || h <= 0 || strength <= 0) return;
    const reveal = Math.min(1, Math.max(0, frame / Math.min(18, duration)));
    const ease = 1 - (1 - reveal) ** 3;
    if (!ease) return;
    const bandW = w * .94;
    const bandH = Math.min(h * .46, bandW / 2.6);
    const left = x + (w - bandW) / 2;
    const top = y + h * .48 - bandH / 2;
    const cx = x + w / 2;
    const cy = top + bandH / 2;
    const sw = img.width * .29;
    const sh = sw * bandH / bandW;
    const sx = Math.max(0, Math.min(img.width - sw, img.width * advMagicFocus.x - sw / 2));
    const sy = Math.max(0, Math.min(img.height - sh, img.height * advMagicFocus.y - sh / 2));
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = 'rgba(7,3,17,' + .42 * ease * strength + ')';
    ctx.fillRect(x, y, w, h);
    ctx.beginPath();
    ctx.rect(cx - bandW * ease / 2, top, bandW * ease, bandH);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, left, top, bandW, bandH);
    const light = Math.min(1, Math.max(0, (frame - 18) / Math.max(1, duration - 18)));
    // Offset the bright core just below the mouth so the expression stays readable.
    advMagicHalo(ctx, cx, cy + bandH * .24, bandH * .85, frame, (.28 + light * .72) * ease * strength);
    ctx.globalAlpha = ease * strength;
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#e7d4ff';
    ctx.shadowColor = '#ad6dff';
    ctx.shadowBlur = 10;
    ctx.strokeRect(left + .75, top + .75, bandW - 1.5, bandH - 1.5);
    ctx.restore();
}

function advMagicDissolveLight(ctx, img, x, y, w, h, frame, progress, strength) {
    if (!img?.naturalWidth || h <= 0) return;
    const scale = Math.max(w / img.width, h / img.height);
    const cx = x + (w - img.width * scale) / 2 + img.width * scale * advMagicFocus.x;
    const cy = y + (h - img.height * scale) / 2 + img.height * scale * (advMagicFocus.y + .06);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    advMagicHalo(ctx, cx, cy, Math.min(w, h) * (.42 + progress * .25),
        frame, (1 - progress) * strength);
    ctx.restore();
}

// Independent illustration layer: keep the complete flying character and broom
// inside the visual area at every aspect ratio, without scaling the background.
const advFlightSuffixes = ['', '2', '3'];
function advFlightActors(cut) {
    return advFlightSuffixes.map((suffix, index) => ({
        suffix, slot: index + 1, key: cut['flightSprite' + suffix]
    })).filter(actor => actor.key && actor.key !== 'ice_king.webp');
}
function advFlightEffectSuffix(cut) {
    const actors = advFlightActors(cut);
    const requested = advFlightSuffixes[Number(cut.flightEffectTarget) - 1];
    return actors.some(actor => actor.suffix === requested) ? requested : actors[0]?.suffix ?? '';
}
function advFlightPlacement(cut, suffix, ratio, w, h) {
    const actors = advFlightActors(cut);
    const count = Math.max(1, actors.length);
    const index = Math.max(0, actors.findIndex(actor => actor.suffix === suffix));
    const baseWidth = Math.min(w * .94, h * .88 * ratio);
    const autoScale = count === 1 || !baseWidth ? 100 : Math.min(100, 100 * w * .92 / count / baseWidth);
    const number = (field, fallback, min, max) => {
        const value = cut[field + suffix];
        return typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
    };
    return {
        x: number('flightX', (index + .5) * 100 / count, 0, 100),
        y: number('flightY', 50, 0, 100),
        scale: number('flightScale', autoScale, 20, 150)
    };
}
function advFlightBounds(img, x, y, w, h, frame, duration, exiting, still, entering = false, placement = null) {
    const ratio = img.width / img.height;
    const width = Math.min(w * .94, h * .88 * ratio) * (placement?.scale ?? 100) / 100;
    const height = width / ratio;
    const left = x + w * (placement?.x ?? 50) / 100 - width / 2;
    const top = y + h * (placement?.y ?? 50) / 100 - height / 2;
    const bob = still || exiting || entering ? 0 : Math.sin(frame * Math.PI / 90) * Math.min(4, h * .009);
    if (entering && !still) {
        const t = Math.max(0, Math.min(1, frame / Math.max(1, duration - 1)));
        const eased = 1 - (1 - t) ** 2.7;
        const start = x - width - w * .03;
        return { x: start + (left - start) * eased, y: top + h * .07 * (1 - eased), width, height, gone: false };
    }
    const t = exiting && !still ? Math.min(1, frame / Math.max(1, duration - 1)) : 0;
    // Accelerate off the right edge, climbing slightly. At the final frame,
    // even the broom bristles are outside the visual region.
    const ease = t ** 1.65;
    return {
        x: left + (x + w + width * .04 - left) * ease,
        y: top + bob - h * .11 * ease,
        width, height, gone: t >= 1
    };
}

// A 204-frame illustrated emergence. The clean ground plate, isolated
// fortress, animated fissures, dust and debris are composed at viewport size.
// Keeping the fortress as a separate layer prevents portrait display cropping.
function advFortressClamp(n) { return Math.max(0, Math.min(1, n)); }
function advFortressEase(n) { const t = advFortressClamp(n); return t * t * (3 - 2 * t); }
function advFortressNoise(n) { return (Math.sin(n * 127.1 + 73.8) * 43758.5453) % 1 + 1; }
function advFortressRand(n) { const r = advFortressNoise(n); return r - Math.floor(r); }

function advFortressCover(ctx, img, x, y, w, h, overscan = 0) {
    const scale = Math.max((w + overscan * 2) / img.width, (h + overscan * 2) / img.height);
    const dw = img.width * scale, dh = img.height * scale;
    const bx = x + (w - dw) / 2, by = y + (h - dh) / 2;
    ctx.drawImage(img, bx, by, dw, dh);
    return { x: bx, y: by, width: dw, height: dh };
}

function advDrawFortressScene(ctx, assets, x, y, w, h, frame, duration, finished = false) {
    const final = assets['hir_fortress_rise.webp'];
    const ground = assets['hir_fortress_ground.webp'];
    const fortress = assets['hir_fortress_emerge.webp'];
    if (!ground?.naturalWidth || !fortress?.naturalWidth) {
        if (final?.naturalWidth) advFortressCover(ctx, final, x, y, w, h);
        return;
    }
    const t = finished ? 1 : advFortressClamp(frame / Math.max(1, duration - 1));
    const crack = advFortressEase(t / .30);
    const opening = advFortressEase((t - .09) / .27);
    const rise = advFortressEase((t - .27) / .51);
    const rumble = finished ? 0 : Math.sin(Math.PI * advFortressClamp(t / .82)) * Math.min(6, h * .015);
    const shakeX = Math.sin(frame * 1.76) * rumble;
    const shakeY = Math.cos(frame * 2.31) * rumble * .65;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.translate(shakeX, shakeY);
    const plate = advFortressCover(ctx, ground, x, y, w, h, 7);
    const cx = x + w / 2;
    const baseY = Math.min(y + h * .73, plate.y + plate.height * .65);
    const spriteRatio = fortress.height / fortress.width;
    // Fit the whole silhouette, including the antennae, in short wide ADV
    // windows. Portrait screens instead use nearly the entire visual width.
    const fw = Math.min(w * .87, plate.width * .78, (baseY - y - h * .055) / spriteRatio);
    const fh = fw * spriteRatio;
    const rx = fw * .49, ry = Math.min(h * .075, fw * .105);
    const crackY = baseY - ry * .38;
    // The aerial plate's ground begins well below the horizon. Limit all
    // fracture branches to the concrete, not the distant buildings or sky.
    const groundTop = Math.max(y + 1, plate.y + plate.height * .49);
    const groundBottom = Math.min(y + h - 1, plate.y + plate.height * .805);
    const up = Math.max(1, crackY - groundTop);
    const down = Math.max(1, groundBottom - crackY);

    // Angular fractures extend out from the foundation into the pavement.
    if (crack > 0) {
        const fracture = (points, growth, width) => {
            const segments = (points.length - 1) * growth;
            if (segments <= 0) return;
            ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
            for (let k = 0; k < Math.ceil(segments); k++) {
                const f = Math.min(1, segments - k);
                const [a, b] = [points[k], points[k+1]];
                ctx.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
            }
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.lineWidth = width * 1.8; ctx.strokeStyle = 'rgba(192,184,175,.45)'; ctx.stroke();
            ctx.lineWidth = width; ctx.strokeStyle = 'rgba(31,27,33,.93)'; ctx.stroke();
        };
        for (let k = 0; k < 12; k++) {
            const angle = k * Math.PI / 6 + .19;
            const points = [];
            for (let j = 0; j < 10; j++) {
                const r = .22 + j * .165;
                const a = angle + (advFortressRand(k * 11 + j + 2) - .5) * .20;
                const sin = Math.sin(a);
                const dy = sin * (sin < 0 ? up : down) * r / 1.85;
                points.push([cx + Math.cos(a) * rx * r, crackY + dy]);
            }
            const width = Math.max(.9, h * .0036) * (1 - k % 3 * .13);
            fracture(points, crack, width);
            const p = points[4], n = points[5];
            const boundY = n => Math.max(groundTop, Math.min(groundBottom, n));
            const branch = [p, [(p[0] + n[0]) / 2 + Math.sin(angle) * rx * .09, boundY((p[1] + n[1]) / 2 - Math.cos(angle) * ry * .4)],
                [n[0] + Math.sin(angle) * rx * .21, boundY(n[1] - Math.cos(angle) * ry * .72)]];
            fracture(branch, advFortressClamp((crack - .35) * 1.6), width * .52);
        }
    }

    // A jagged opening widens before the fortress rises through the ground.
    if (opening > 0) {
        ctx.save();
        ctx.beginPath();
        for (let k = 0; k <= 28; k++) {
            const index = k % 28, angle = index * Math.PI * 2 / 28;
            const jitter = .83 + .22 * advFortressRand(index + 49);
            const px = cx + Math.cos(angle) * rx * opening * jitter;
            const py = baseY - ry * .62 + Math.sin(angle) * ry * opening * jitter * (1 - rise * .34);
            if (!k) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        const pit = ctx.createLinearGradient(0, baseY - ry * 1.6, 0, baseY + ry * .4);
        pit.addColorStop(0, '#413b40'); pit.addColorStop(.62, '#29242b'); pit.addColorStop(1, '#544b50');
        ctx.fillStyle = pit; ctx.fill();
        ctx.lineWidth = Math.max(1.2, h * .005); ctx.strokeStyle = '#69616a'; ctx.stroke();
        ctx.restore();
    }
    if (rise > 0) {
        // The part still underground is masked. The fully raised fortress
        // retains its scale rather than sliding upward as a flat picture.
        ctx.save();
        ctx.beginPath(); ctx.rect(x - 8, y - 8, w + 16, baseY - y + 8); ctx.clip();
        ctx.drawImage(fortress, cx - fw / 2, baseY - rise * fh, fw, fh);
        ctx.restore();
    }

    // Soil and concrete plume: deterministic particles remain coherent as
    // they move across frames, without frame-to-frame random flicker.
    if (opening > 0) {
        for (let k = 0; k < 32; k++) {
            const life = advFortressClamp((t - .12 - .025 * (k % 9)) / .67);
            if (life <= 0) continue;
            const side = k % 2 ? -1 : 1;
            const spread = .12 + advFortressRand(k + 2) * .85;
            const px = cx + side * rx * spread * (.66 + life * .60);
            const py = baseY - ry * (.12 + advFortressRand(k + 14) * .44) - life * h * (.025 + advFortressRand(k + 22) * .095);
            const rad = Math.max(3, h * (.019 + advFortressRand(k + 12) * .036) * (.6 + life * 1.9));
            const alpha = (.34 + .12 * Math.sin(life * Math.PI)) * (1 - life * .64) * (1 - .56 * advFortressEase((t - .79) / .21));
            const mist = ctx.createRadialGradient(px, py, 0, px, py, rad);
            mist.addColorStop(0, 'rgba(201,192,182,' + alpha + ')');
            mist.addColorStop(.52, 'rgba(155,149,147,' + alpha * .65 + ')');
            mist.addColorStop(1, 'rgba(145,139,141,0)');
            ctx.fillStyle = mist; ctx.fillRect(px-rad, py-rad, rad*2, rad*2);
        }
        if (!finished && t < .77) {
            for (let k = 0; k < 26; k++) {
                const life = (t - .17 - .025 * (k % 7)) / .54;
                if (life <= 0 || life >= 1) continue;
                const side = k % 2 ? -1 : 1;
                const px = cx + side * rx * (.28 + advFortressRand(k + 62) * .74) * (.75 + life * .8);
                const py = baseY - h * (.035 + advFortressRand(k + 71) * .085) * Math.sin(life * Math.PI) + ry * life * .35;
                const size = Math.max(1.2, h * (.004 + .006 * advFortressRand(k + 80))) * (1 - life * .65);
                ctx.save(); ctx.translate(px, py); ctx.rotate(k + life * 5);
                ctx.globalAlpha = (1 - life) * .80;
                ctx.fillStyle = k % 2 ? '#5f5757' : '#887f78';
                ctx.beginPath(); ctx.moveTo(-size, size * .4); ctx.lineTo(size*.2, -size); ctx.lineTo(size, size*.7); ctx.closePath(); ctx.fill();
                ctx.restore();
            }
        }
    }
    ctx.restore();
}

// A near miss on the right flank. The source artwork points down.
// The control-room debris atlas is shared with the outdoor explosion.
// Each element uses a different atlas cell, depth, rotation and fall speed.
function advDrawDebrisPiece(ctx, atlas, index, px, py, size, angle, alpha = 1) {
    if (!atlas?.naturalWidth || size <= 0 || alpha <= 0) return;
    const cw = atlas.width / 3, ch = atlas.height / 2;
    const sx = (index % 3) * cw, sy = Math.floor((index % 6) / 3) * ch;
    const ratio = cw / ch, width = size * Math.min(1, ratio), height = size * Math.min(1, 1 / ratio);
    ctx.save(); ctx.translate(px, py); ctx.rotate(angle); ctx.globalAlpha *= alpha;
    ctx.drawImage(atlas, sx, sy, cw, ch, -width/2, -height/2, width, height);
    ctx.restore();
}
function advDrawFallingDebris(ctx, atlas, x, y, w, h, clock) {
    if (!atlas?.naturalWidth) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    for (let k = 0; k < 23; k++) {
        const cycle = 83 + 97 * advFortressRand(k + 125);
        const age = ((clock + 180 * advFortressRand(k + 93)) % cycle) / cycle;
        const size = Math.min(w, h) * (.055 + .14 * advFortressRand(k + 33));
        const start = advFortressRand(k + 200);
        const px = x + w * (start + (advFortressRand(k + 51) - .5) * .16 * age);
        const py = y - size + (h + 2 * size) * age ** 1.46;
        const alpha = .60 + .40 * advFortressRand(k + 242);
        advDrawDebrisPiece(ctx, atlas, k % 6, px, py, size,
            k * 2.14 + age * (advFortressRand(k + 92) > .5 ? 2.6 : -2.6), alpha);
    }
    // Finer dust is visible even between large fragments.
    ctx.fillStyle = 'rgba(205,192,196,.34)';
    for (let k = 0; k < 36; k++) {
        const age = ((clock * (.6 + advFortressRand(k + 310)) + k * 21) % 150) / 150;
        const px = x + w * advFortressRand(k + 367);
        const py = y + h * age;
        ctx.fillRect(px, py, 1.3 + 1.2 * advFortressRand(k + 10), 1.6 + 2.5 * advFortressRand(k + 29));
    }
    ctx.restore();
}

function advExplosionGlow(ctx, cx, cy, radius, power) {
    if (radius <= 0 || power <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const fire = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    fire.addColorStop(0, 'rgba(255,244,208,' + power + ')');
    fire.addColorStop(.17, 'rgba(255,176,69,' + power * .91 + ')');
    fire.addColorStop(.42, 'rgba(255,75,24,' + power * .52 + ')');
    fire.addColorStop(1, 'rgba(204,55,12,0)');
    ctx.fillStyle = fire;
    ctx.fillRect(cx-radius, cy-radius, radius*2, radius*2);
    ctx.restore();
}

function advDrawFortressBlast(ctx, img, x, y, w, h, frame, duration, still) {
    if (!img?.naturalWidth) return;
    const t = still ? 1 : advFortressClamp(frame / Math.max(1, duration - 1));
    const shake = (1 - t) ** 1.4 * Math.min(11, h * .025);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const plate = advFortressCover(ctx, img, x + Math.sin(frame * 1.91) * shake,
        y + Math.cos(frame * 2.13) * shake * .7, w, h, 12 * (1 - t));
    const px = plate.x + plate.width * .51, py = plate.y + plate.height * .30;
    advExplosionGlow(ctx, px, py, h * (.35 + t * .68), (1 - t) ** 1.6 * .92);
    // Very short ignition flash, followed by the illustrated explosion.
    const flash = .82 * (1 - advFortressClamp(t / .14)) ** 2;
    if (flash > 0) {
        ctx.fillStyle = 'rgba(255,239,205,' + flash + ')';
        ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
}

function advDrawFortressCollapse(ctx, assets, x, y, w, h, frame, duration, still) {
    const blast = assets['hir_fortress_blast.webp'];
    const ruins = assets['hir_fortress_ruins.webp'];
    const wall = assets['hir_fortress_emerge.webp'];
    const debris = assets['hir_control_debris.webp'];
    if (!blast?.naturalWidth) return;
    const t = still ? 1 : advFortressClamp(frame / Math.max(1, duration - 1));
    const shake = (1 - t) * Math.sin(Math.PI * advFortressClamp(t / .78)) * Math.min(10, h * .023);
    const dx = Math.sin(frame * 1.7) * shake, dy = Math.cos(frame * 2.21) * shake * .64;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const plate = advFortressCover(ctx, blast, x+dx, y+dy, w, h, Math.ceil(shake + 1));
    const transition = advFortressEase((t - .04) / .14);
    if (ruins?.naturalWidth) {
        ctx.save(); ctx.globalAlpha = transition;
        advFortressCover(ctx, ruins, x+dx, y+dy, w, h, Math.ceil(shake + 1)); ctx.restore();
    }
    const cx = plate.x + plate.width * .52, baseY = plate.y + plate.height * .59;
    const fw = plate.width * .73, fh = plate.height * .275;

    // Individual sections of the fortress break loose, tilt, and disappear
    // into their foundation. The final plate is completely destroyed.
    if (wall?.naturalWidth && transition > 0 && t < .79) {
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, Math.max(0, baseY + fh * .10 - y)); ctx.clip();
        const columns = 7, sy = Math.floor(wall.height * .38), sh = wall.height - sy;
        for (let k = 0; k < columns; k++) {
            const center = (columns - 1) / 2, side = Math.sign(k - center) || 1;
            const delay = .14 + Math.abs(k-center) * .044 + .045 * advFortressRand(k + 421);
            const progress = advFortressEase((t - delay) / .46);
            if (progress >= 1) continue;
            const sw = wall.width / columns, secW = fw / columns;
            const left = cx - fw / 2 + k * secW;
            const px = left + secW / 2 + side * progress * secW * .28;
            const py = baseY + fh * (progress * 1.22);
            ctx.save(); ctx.translate(px, py); ctx.rotate(side * progress * (.16 + .17 * advFortressRand(k + 57)));
            ctx.globalAlpha = transition * (1 - advFortressEase((progress - .72) / .28));
            ctx.drawImage(wall, k * sw, sy, sw, sh, -secW/2, -fh, secW + .8, fh);
            ctx.restore();
        }
        ctx.restore();
    }

    // Multiple bursts start near the center and run down the broken walls.
    for (let k = 0; k < 7; k++) {
        const begin = .025 + k * .077;
        const phase = (t - begin) / .24;
        if (phase < 0 || phase > 1) continue;
        const px = cx + (advFortressRand(k + 43) - .5) * fw * .87;
        const py = baseY - fh * (.71 - .50 * (k / 6));
        const power = Math.sin(Math.PI * phase) * (1 - .32 * t);
        advExplosionGlow(ctx, px, py, Math.max(30, h * (.1 + phase * .27)), power);
    }
    const ignition = .92 * Math.exp(-(((t - .085) / .044) ** 2));
    if (ignition > .01) {
        ctx.fillStyle = 'rgba(255,231,196,' + ignition + ')'; ctx.fillRect(x, y, w, h);
    }

    // Expanding smoke, dust, and ejected debris hide the lower foundation
    // while leaving the falling wall tops visible above the smoke.
    for (let k = 0; k < 32; k++) {
        const start = .10 + (k % 11) * .029, age = (t - start) / .76;
        if (age <= 0 || age >= 1) continue;
        const dir = k % 2 ? 1 : -1;
        const px = cx + dir * fw * (.05 + advFortressRand(k+700) * .43) * (.78 + age*.45);
        const py = baseY - h * (.015 + age * (.08 + advFortressRand(k+714) * .19));
        const radius = h * (.037 + advFortressRand(k+727) * .045) * (.75 + age * 2.2);
        const opacity = Math.sin(Math.PI * age) * (.45 + .16 * advFortressRand(k+677));
        const fog = ctx.createRadialGradient(px, py, 0, px, py, radius);
        fog.addColorStop(0, 'rgba(113,100,104,' + opacity + ')');
        fog.addColorStop(.48, 'rgba(111,95,104,' + opacity * .72 + ')');
        fog.addColorStop(1, 'rgba(95,81,92,0)');
        ctx.fillStyle = fog; ctx.fillRect(px-radius, py-radius, radius*2, radius*2);
    }
    for (let k = 0; k < 27; k++) {
        const a = (t - .13 - (k % 8) * .031) / .54;
        if (a <= 0 || a >= 1) continue;
        const dir = k % 2 ? 1 : -1;
        const px = cx + dir * fw * (.1 + advFortressRand(k+911) * .44) * (.65 + .72*a);
        const py = baseY - fh * .45 - Math.sin(Math.PI*a) * h * (.09 + advFortressRand(k+923) * .22) + h*a*.12;
        const size = Math.min(w,h) * (.027 + advFortressRand(k+960)*.071);
        advDrawDebrisPiece(ctx, debris, k % 6, px, py, size, k*.54 + dir*a*4, (1-a)**.5);
    }
    ctx.restore();
}

function advDrawMissilePass(ctx, img, x, y, w, h, frame, duration) {
    if (!img || !img.naturalWidth) return;
    const t = Math.max(0, Math.min(1, frame / Math.max(1, duration)));
    const flank = Math.min(w * .33, h * .35);
    const sweep = Math.min(w * .10, h * .12);
    const px = x + w / 2 + flank + sweep * (2 * t - 1);
    const py = y + h * (1.20 - 1.45 * t);
    const len = Math.min(126, Math.max(52, h * .22)) * (.70 + .50 * Math.sin(Math.PI * t));
    const width = len * img.width / img.height;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.translate(px, py);
    ctx.rotate(Math.atan2(-1.45 * h, 2 * sweep) - Math.PI / 2);
    const trail = ctx.createLinearGradient(0, -len * .5, 0, -len * 1.65);
    trail.addColorStop(0, 'rgba(255,252,221,.92)');
    trail.addColorStop(.23, 'rgba(255,183,91,.65)');
    trail.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(-width * .26, -len * .43);
    ctx.lineTo(0, -len * 1.65);
    ctx.lineTo(width * .26, -len * .43);
    ctx.closePath();
    ctx.fill();
    ctx.drawImage(img, -width / 2, -len / 2, width, len);
    ctx.restore();
}

// The red phone is tethered to the waist when both hands are occupied.
// Its local attachment points follow the exact sprite transform, including
// the camera pass, so existing artwork and the character's proportions stay intact.
// The complete front-flight expression set shares the original body and phone anchor.
const advFrontFlightExpressions = Object.freeze({
    'hir_flight_front_smile.webp': '柊・正面飛行（明るい笑顔）',
    'hir_flight_front_worried.webp': '柊・正面飛行（困り顔）',
    'hir_flight_front_cry.webp': '柊・正面飛行（泣き顔）',
    'hir_flight_front_cry_motion.webp': '柊・正面飛行（泣きモーション）',
    'hir_flight_front_pale.webp': '柊・正面飛行（青ざめ）',
    'hir_flight_front_panic.webp': '柊・正面飛行（焦り）',
    'hir_flight_front_blush.webp': '柊・正面飛行（照れ）',
    'hir_flight_front_closed.webp': '柊・正面飛行（目閉じ）',
    'hir_flight_front_serious.webp': '柊・正面飛行（真面目）',
    'hir_flight_front_smug.webp': '柊・正面飛行（小馬鹿にする）',
    'hir_flight_front_cry_wail.webp': '柊・正面飛行（泣き叫ぶ）',
    'hir_flight_front_laugh.webp': '柊・正面飛行（目を閉じて笑う）'
});
const advCryMotionKey = 'hir_flight_front_cry_motion.webp';
const advCryMotionFrames = Object.freeze([
    'hir_flight_front_cry.webp', advCryMotionKey,
    'hir_flight_front_cry_wail.webp'
]);
function advCryFrame(frame, still) {
    if (still) return advCryMotionKey;
    const phase = ((frame % 80) + 80) % 80;
    if (phase < 22 || phase >= 64) return advCryMotionFrames[0];
    if (phase < 36 || phase >= 51) return advCryMotionKey;
    return advCryMotionFrames[2];
}
const advFlightPhoneAnchors = Object.freeze({
    ...Object.fromEntries(Object.keys(advFrontFlightExpressions).map(key => [key, [.735, .513, .128]])),
    'hir_flight_angry.webp': [.468, .538, .137],
    'hir_flight_front_00.webp': [.735, .513, .128],
    'hir_flight_front_01.webp': [.735, .513, .128],
    'hir_flight_front_02.webp': [.735, .513, .128],
    'hir_flight_scout.webp': [.735, .514, .128]
});
function advDrawFlightPhone(ctx, phone, key, rect, x, y, w, h) {
    const anchor = advFlightPhoneAnchors[key];
    if (!anchor || !phone?.naturalWidth || !rect) return;
    const ph = rect.height * anchor[2], pw = ph * phone.width / phone.height;
    const px = rect.x + rect.width * anchor[0] - pw * .5;
    const py = rect.y + rect.height * anchor[1];
    if (px + pw < x || px > x + w || py + ph < y || py > y + h) return;
    ctx.drawImage(phone, px, py, pw, ph);
}

function advDrawFlightActor(ctx, img, x, y, w, h, frame, duration, exiting, still, entering = false, phone = null, key = null, sobFrame = null, placement = null) {
    if (!img?.naturalWidth || img.height <= 0 || w <= 0 || h <= 0) return;
    const rect = advFlightBounds(img, x, y, w, h, frame, duration, exiting, still, entering, placement);
    if (rect.gone) return;
    if (sobFrame !== null && !still && !entering && !exiting) {
        const phase = ((sobFrame % 80) + 80) % 80;
        const intensity = Math.sin(Math.PI * phase / 80) ** 2;
        rect.x += Math.sin(sobFrame * .58) * rect.width * .005 * intensity;
        rect.y -= Math.abs(Math.sin(sobFrame * .38)) * rect.height * .009 * intensity;
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, rect.x, rect.y, rect.width, rect.height);
    advDrawFlightPhone(ctx, phone, key, rect, x, y, w, h);
    ctx.restore();
}

// A two-shot camera pass, as in an aircraft fly-by. The first shot grows
// around the head until the visible frame is occluded, and the second shot
// starts equally close from behind before receding toward screen center.
const advFlightPassEffects = new Set(['flightApproach', 'flightRecede']);
const advLockedCinematicEffects = new Set(['briarLand','briarHit','flightApproach', 'flightRecede', 'flightEnterLeft', 'flightExitRight', 'missilePass', 'fortressRise', 'fortressBlast', 'fortressCollapse']);
const advAutoBackgroundEffects = new Set(['fortressRise', 'fortressBlast', 'fortressCollapse']);

function advFlightPassBounds(img, x, y, w, h, frame, duration, effect, cloudClock, still, placement = null) {
    const approaching = effect === 'flightApproach';
    const base = advFlightBounds(img, x, y, w, h, cloudClock, duration, false, still || !approaching, false, placement);
    if (still) return { ...base, opacity: 1 };
    const t = Math.max(0, Math.min(1, frame / Math.max(1, duration - 1)));
    // Both source sprites are translucent outside their silhouette. Zoom
    // tightly into the opaque head/hair, not just to its outer bounds.
    const focus = approaching ? { x: .52, y: .18 } : { x: .52, y: .16 };
    const cover = Math.max(w / (base.width * .10), h / (base.height * .10));
    const basePivotX = base.x + base.width * focus.x;
    const basePivotY = base.y + base.height * focus.y;
    const centerX = x + w / 2, centerY = y + h / 2;
    let zoom, mix, opacity = 1;
    if (approaching) {
        const accel = t ** 2.45;
        zoom = cover ** accel;
        mix = t ** 1.8;
    } else {
        const switchPoint = .25;
        if (t <= switchPoint) {
            const emerge = t / switchPoint;
            zoom = cover ** (1 - emerge);
            mix = (1 - emerge) ** 1.5;
        } else {
            const distance = (t - switchPoint) / (1 - switchPoint);
            zoom = .025 ** distance;
            mix = distance;
            const fade = Math.max(0, (t - .82) / .18);
            opacity = 1 - fade * fade * (3 - 2 * fade);
        }
    }
    const pivotX = basePivotX + (centerX - basePivotX) * mix;
    const pivotY = basePivotY + (centerY - basePivotY) * mix;
    const width = base.width * zoom, height = base.height * zoom;
    return {
        x: pivotX - width * focus.x, y: pivotY - height * focus.y,
        width, height, opacity, gone: !approaching && t >= 1
    };
}

function advDrawFlightPass(ctx, img, x, y, w, h, frame, duration, effect, cloudClock, still, phone = null, key = null, placement = null) {
    if (!img?.naturalWidth || img.height <= 0 || w <= 0 || h <= 0) return;
    const rect = advFlightPassBounds(img, x, y, w, h, frame, duration, effect, cloudClock, still, placement);
    if (rect.gone) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.globalAlpha = rect.opacity;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    // Restrict the source rectangle to the visible part before resampling.
    // This avoids very large temporary draws on high-DPI/mobile displays.
    const left = Math.max(x, rect.x), top = Math.max(y, rect.y);
    const right = Math.min(x + w, rect.x + rect.width), bottom = Math.min(y + h, rect.y + rect.height);
    if (right > left && bottom > top) {
        const sx = (left - rect.x) / rect.width * img.width;
        const sy = (top - rect.y) / rect.height * img.height;
        const sw = (right - left) / rect.width * img.width;
        const sh = (bottom - top) / rect.height * img.height;
        ctx.drawImage(img, sx, sy, Math.min(sw, img.width - sx), Math.min(sh, img.height - sy), left, top, right - left, bottom - top);
    }
    advDrawFlightPhone(ctx, phone, key, rect, x, y, w, h);
    ctx.restore();
}

function advPositiveModulo(value, modulus) {
    return ((value % modulus) + modulus) % modulus;
}

// Looking back at a character flying toward the camera: clouds pass the
// camera and recede toward the vanishing point. All clouds are behind actors.
const advCloudLanes = Object.freeze([
    [-.96, -.30, .04, .82, .0031],
    [ 1.00,  .14, .24, .90, .0034],
    [-.91,  .38, .47, .78, .0028],
    [ .87, -.39, .60, .69, .0032],
    [-.72, -.07, .82, .43, .0025],
    [ .69,  .42, .92, .46, .0026]
]);

function advCloudBounds(img, x, y, w, h, clock, lane, centered = false) {
    const [dx, dy, offset, size, speed] = lane;
    const phase = advPositiveModulo(offset + clock * speed, 1);
    const depth = (1 - phase) ** 1.25;
    const width = Math.min(w * 1.22, h * 2.1) * (.075 + size * depth);
    const height = width * img.height / img.width;
    const cx = x + w * ((centered ? .50 : .54) + dx * depth);
    const cy = y + h * ((centered ? .50 : .46) + dy * depth);
    // Fade both ends of each trajectory so a loop never pops in or out.
    const opacity = Math.min(1, phase / .12, (1 - phase) / .20) * (.38 + .62 * depth);
    return { x: cx - width / 2, y: cy - height / 2, width, height, opacity, flip: dx > 0 };
}

// Move the distant, illustrated sky as well as the nearer cloud layers.
// The second pass cross-fades into the beginning of the next zoom cycle.
function advDrawFlowingSky(ctx, img, x, y, w, h, clock, centered = false) {
    const base = Math.max(w / img.width, h / img.height);
    const baseW = img.width * base, baseH = img.height * base;
    const baseX = x + (w - baseW) / 2, baseY = y + (h - baseH) / 2;
    const focusX = Math.max(x + w * .15, Math.min(x + w * .85, baseX + baseW * (centered ? .50 : .70)));
    const focusY = Math.max(y + h * .15, Math.min(y + h * .85, baseY + baseH * (centered ? .50 : .45)));
    const phase = advPositiveModulo(clock, 240) / 240;
    const draw = (zoom, alpha) => {
        ctx.globalAlpha = alpha;
        ctx.drawImage(img, focusX + (baseX - focusX) * zoom, focusY + (baseY - focusY) * zoom,
            baseW * zoom, baseH * zoom);
    };
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    draw(1.29 - .29 * phase, 1);
    if (phase > .83) {
        const blend = (phase - .83) / .17;
        draw(1.29 + .29 * (1 - phase), blend * blend * (3 - 2 * blend));
    }
    ctx.restore();
}

function advDrawCloudFlow(ctx, img, x, y, w, h, clock, centered = false) {
    if (!img?.naturalWidth || img.height <= 0 || w <= 0 || h <= 0) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const clouds = advCloudLanes.map(lane => advCloudBounds(img, x, y, w, h, clock, lane, centered))
        .sort((a, b) => a.width - b.width);
    for (const cloud of clouds) {
        ctx.save();
        ctx.globalAlpha = cloud.opacity;
        if (cloud.flip) {
            ctx.translate(cloud.x + cloud.width, cloud.y);
            ctx.scale(-1, 1);
            ctx.drawImage(img, 0, 0, cloud.width, cloud.height);
        } else {
            ctx.drawImage(img, cloud.x, cloud.y, cloud.width, cloud.height);
        }
        ctx.restore();
    }
    ctx.restore();
}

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

// Delay each stripe slightly, then fade it rather than erasing it in one step.
function advStripeFadeOpacity(progress, rank, count) {
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;
    const start = 0.72 * rank / Math.max(1, count - 1);
    const t = Math.max(0, Math.min(1, (progress - start) / 0.28));
    return t * t * (3 - 2 * t);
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
        cut.maskBg ? cut.maskDelay ?? (cut.effect === 'stripeFade' ? 72 : 90) : 0, cut.flyby ? 40 : 0,
        cut.missileTurn ? 85 : 0, cut.visualFrames ?? 0) || 60);
    return Math.max(base, advPortraitExitFrames(cut));
}

function advBackgroundOnly(cut) {
    return Boolean(cut.bg || cut.maskBg) && !cut.text?.trim() && !cut.character
        && !cut.character2 && !cut.character3 && !cut.item && !advFlightSuffixes.some(suffix => cut['flightSprite' + suffix]);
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

// Resolve once per sequence so skipping, replaying and jumping to a cut agree.
function advDialogueLayouts(cuts, route) {
    const layouts = cuts.map(cut => advPortraitActors(cut, route));
    const dialogue = cut => cut?.character && cut.speaker && cut.text?.trim() &&
        !cut.maskBg && !cut.item && !advPortraitExitFrames(cut) && cut.effect !== 'slideOutLeft';
    const identity = cut => advSpeakerStyle(cut.speaker).name;
    // A mystery silhouette and its revelation are the same person, not conversational partners.
    const subject = key => key === 'hir_sokolov_shadow.webp' ? 'hir_sokolov.webp' : key;
    const opposite = side => side === 'right' ? 'left' : 'right';
    for (let i = 0; i < cuts.length; i++) {
        const cut = cuts[i];
        const actors = layouts[i];
        if (actors.length !== 1 || cut.characterPosition === 'center') continue;
        const actor = actors[0];
        const previous = cuts[i-1];
        const sameScene = previous && previous.bg === cut.bg && dialogue(previous);
        const prior = sameScene ? layouts[i-1] : [];
        const self = prior.find(a => subject(a.key) === subject(actor.key));
        const exit = actor.exit || cut.effect === 'slideOutLeft';
        if (!dialogue(cut) && !(exit && self)) continue;

        // Keep the listener's most recent expression. Never carry an exit across cuts.
        const others = prior.filter(a => subject(a.key) !== subject(actor.key) && a.position !== 'center');
        let listener = others.find(a => !a.listening) ?? others[0];
        if (listener && !self && identity(previous) === identity(cut)) listener = null;
        if (!listener && !exit) {
            // At the beginning of a conversation, use a neutral listening pose
            // instead of revealing a later reaction before its line.
            for (let j = i+1; j < cuts.length; j++) {
                const next = cuts[j];
                if (next.bg !== cut.bg || !dialogue(next) || next.effect === 'fadeIn' ||
                    next.characterPosition === 'center') break;
                if (next.character === actor.key) continue;
                if (subject(next.character) === subject(actor.key)) break;
                if (identity(next) !== identity(cut)) listener = {...layouts[j][0], spIndex:0};
                break;
            }
        }
        if (!listener) continue;
        if (!cut.characterPosition) {
            if (self && self.position !== 'center') actor.position = self.position;
            else if (prior.includes(listener)) actor.position = opposite(listener.position);
        }
        actors.unshift({...listener, position:opposite(actor.position), listening:true});
    }
    return layouts;
}

// Compare speaker identity independently of a portrait's slot or its left/right position.
const advCharacterSpeakers = Object.freeze({
    amelia:['アメリア'],amelia_close:['アメリア'],amelia_treat:['アメリア'],
    igari02: ['猪狩'], kagami: ['各務'], hiragi01: ['柊'], shiina: ['護'],
    eiji: ['衛二'], tadashige: ['忠重'], jingu: ['神宮寺'], nurse: ['桧山'],
    hir_sokolov: ['ソコロフ'], cap: ['ジョン・サクラダ'], monban: ['門番'],
    casinoboss: ['カジノオーナー'], godai: ['G・O・D・A・I', '量産型GODAI'], yamata: ['ヤマタノオロチ'],
});
const advMysteryPortraits = new Set(['kagekagami', 'kagejingu', 'hir_sokolov_shadow', 'cap01']);
function advSpeakerDrawOrder(actors, cut) {
    if (actors.length < 2 || !cut.speaker || !cut.text?.trim()) return actors;
    const canonical = name => advSpeakerKey(advSpeakerStyle(name.trim()).name);
    const names = new Set([cut.speaker, ...cut.speaker.split(/[・、]/)].filter(x => x.trim()).map(canonical));
    const mystery = /^[?？]+$/.test(cut.speaker.trim());
    const speaking = actor => {
        const id = actor.key.replace(/\.webp$/, '');
        if (mystery) return advMysteryPortraits.has(id);
        const base = advVariants[id] ?? id;
        return (advCharacterSpeakers[base] ?? []).some(name => names.has(canonical(name)));
    };
    // Stable partition: listeners first, speakers last. Never change positions/animation slots.
    const front = actors.filter(speaking);
    return front.length && front.length < actors.length ? [...actors.filter(actor => !speaking(actor)), ...front] : actors;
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
        this.cloudTimer = 0;
        this.debrisTimer = 0;
        this.briarTimer = 0;
        this.audioCtx = null; 
    }

    loadImages(images) {
        // The fortress shot is a layered illustration. Include its animation
        // plates for the game as well as the scenario editor's preview.
        const layers = [];
        if(images.includes('amelia.webp'))layers.push('amelia_treat.webp');
        if(images.some(name=>['briar_forest.webp','briar_cave_flight.webp','briar_swarm.webp','briar_cave_adv.webp'].includes(name))) layers.push('briar_forest.webp','briar_canopy.webp','briar_cave_adv.webp','briar_stone_floor.webp','briar_wings.webp','briar_bat.webp','briar_moth.webp','briar_wasp.webp','briar_iris.webp');
        if(images.includes('amelia_air_05.webp'))layers.push('amelia_air_04.webp');
        if (images.includes('hir_fortress_rise.webp')) layers.push('hir_fortress_ground.webp', 'hir_fortress_emerge.webp');
        if (images.includes('hir_fortress_blast.webp')) layers.push('hir_fortress_ruins.webp', 'hir_fortress_emerge.webp', 'hir_control_debris.webp');
        if (images.includes('hir_control.webp')) layers.push('hir_control_debris.webp');
        if (images.includes(advCryMotionKey)) layers.push(...advCryMotionFrames);
        if (images.some(key => Object.hasOwn(advFlightPhoneAnchors, key))) layers.push('hir_flight_phone_prop.webp');
        const sources = [...images, ...layers].flatMap(key => advCustomPose.has(key) ? [key, 'poses/' + key] : [key]);
        return Promise.all([...new Set(sources)].map(name => {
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
                    const version = /^(briar_|amelia\.webp$)/.test(name) ? '?v=depth2' : name === 'hiragi01.webp' ? '?v=5' : name === 'hir_sokolov.webp' ? '?v=4' : ['igari02.webp', 'kagami.webp'].includes(name) ? '?v=3' : ['hir_sokolov.webp', 'hir_sokolov_shadow.webp', 'hir_flight.webp', 'hiragi_jiki.webp', 'hir_fortress_boss.webp'].includes(name)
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
        this.cloudTimer = 0;
        this.debrisTimer = 0;
        this.briarTimer = 0;
        this.dialogueLayouts = advDialogueLayouts(scenarioData, this.routeId ?? window.selectedCharId);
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
        const previous = this.currentScenario[this.index];
        const incoming = this.currentScenario[index];
        if (index !== this.index + 1 || incoming?.effect !== 'fallingDebris' ||
            previous?.effect !== 'fallingDebris' || previous?.bg !== incoming.bg) this.debrisTimer = 0;
        // Preserve both cloud movement and the flying sprite's hover phase
        // across consecutive dialogue cuts using the same sky layers.
        if (index !== this.index + 1 || !incoming?.cloudSprite ||
            previous?.cloudSprite !== incoming.cloudSprite || previous?.bg !== incoming.bg) {
            this.cloudTimer = 0;
        }
        if(index!==this.index+1 || !advBriarFlight(incoming) || !advBriarFlight(previous)) this.briarTimer=0;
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
        const cut = this.currentScenario[this.index];
        // Keep cinematic actions intact even if the player taps during
        // the automatic action. The game's separate skip action is unchanged.
        if (advLockedCinematicEffects.has(cut?.effect) && cut.advanceMode === 'auto' &&
            this.visualTimer < advEffectFrames(cut) + (cut.delay ?? 0)) return;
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
                    window.soundManager.playBGM(msg.bgm, msg.bgmOffset);
                }
            }
        }

        if (msg?.beds) window.soundManager?.ambience(msg.beds);
        if (msg?.accent) window.soundManager?.playSE(msg.accent);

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
       
        const gameY = 54;
        const gameHeight = Math.max(126, cssHeight - gameY - 40);
        const gameWidth = Math.min(cssWidth * .96, 1120, gameHeight * 2.1);
        const gameX = (cssWidth - gameWidth) / 2;
        const wide = gameWidth > 650;
        const compact = gameHeight < 350;
        const padding = Math.min(28, Math.max(12, Math.round(gameWidth * .044)));
        const dialogueWidth = gameWidth;
        const dialogueX = gameX;

        const safeText = currentMsg.text || '';
        const textFont = wide ? 19 : 16;
        const lineHeight = wide ? 26 : 23;
        const headerHeight = 38;
        // Compact fixed-height panel so portraits/background never jump as the text changes.
        // Short viewports paginate instead of squeezing the type or clipping it.
        const rows = gameHeight < 235 ? 1 : compact || wide ? 2 : 3;
        const dialogueHeight = headerHeight + rows * lineHeight + 9;
        ctx.font = `${textFont}px sans-serif`;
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
        // Retain the approved on-screen sprite size and spacing when the dialogue panel shrinks.
        const previousRows = Math.max(1, Math.min(4, Math.floor((gameHeight * .34 - 56) / 24)));
        const portraitAreaHeight = Math.min(visualAreaHeight, gameHeight - (56 + previousRows * (wide ? 29 : 25))); 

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
        const briarFlight=advBriarFlight(currentMsg),briarClock=still?34:(this.briarTimer??0);
        const cloudTime = still ? 90 : this.cloudTimer;
        const cloudClock = currentMsg.cloudReverse ? 190 - cloudTime : cloudTime;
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

        if (!still && currentMsg.effect === 'fallingDebris') {
            const clock = this.debrisTimer;
            const tremor = 3.5 + 2.5 * (.5 + .5 * Math.sin(clock * .037));
            shakeX = Math.sin(clock * 1.73) * tremor;
            shakeY = Math.cos(clock * 2.29) * tremor * .65;
        }

        let slideX = 0;
        if (!still && currentMsg.effect === 'slideOutLeft' && !exitFrames) {
            slideX = (currentMsg.effectFrames === undefined ? -15 * (frame + 1) : -gameWidth * 1.25 * progress) * strength;
        }

        if(briarFlight){
            BriarBackdrop.scene(ctx,this.assets,gameX+shakeX,gameY+shakeY,gameWidth,visualAreaHeight,briarClock,briarFlight!=='forest');
            if(briarFlight==='forest'||briarFlight==='swarm') BriarBackdrop.swarm(ctx,this.assets,gameX,gameY,gameWidth,visualAreaHeight,briarClock,briarFlight!=='forest',briarFlight==='swarm');
        } else if (currentMsg.bg === 'hir_fortress_blast.webp' && currentMsg.effect === 'fortressCollapse') {
            advDrawFortressCollapse(ctx, this.assets, gameX, gameY, gameWidth, visualAreaHeight, frame, duration, still);
            if (!still && this.audio && [Math.round(duration * .22), Math.round(duration * .48)].includes(frame))
                window.soundManager?.playSE('smallb');
        } else if (currentMsg.bg === 'hir_fortress_blast.webp' && currentMsg.effect === 'fortressBlast') {
            advDrawFortressBlast(ctx, this.assets[currentMsg.bg], gameX, gameY, gameWidth, visualAreaHeight, frame, duration, still);
        } else if (currentMsg.effect === 'fallingDebris' && this.assets[currentMsg.bg]?.naturalWidth) {
            ctx.save();
            ctx.beginPath(); ctx.rect(gameX, gameY, gameWidth, visualAreaHeight); ctx.clip();
            advFortressCover(ctx, this.assets[currentMsg.bg], gameX + shakeX, gameY + shakeY, gameWidth, visualAreaHeight, 8);
            ctx.restore();
        } else if (currentMsg.bg === 'hir_fortress_rise.webp') {
            const animated = currentMsg.effect === 'fortressRise';
            advDrawFortressScene(ctx, this.assets, gameX, gameY, gameWidth, visualAreaHeight,
                frame, duration, still || !animated);
            if (animated && !still && this.audio && frame === Math.round(duration * .26)) {
                window.soundManager?.playSE('smallb');
            }
        } else if (this.assets[currentMsg.maskBg] && this.assets[currentMsg.bg]) {
            const topBg = this.assets[currentMsg.bg]; 
            const bottomBg = this.assets[currentMsg.maskBg]; 
            const delay = currentMsg.effectFrames ?? currentMsg.maskDelay ?? (currentMsg.effect === 'stripeFade' ? 72 : 90);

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
                if (currentMsg.effect === 'stripeFade') {
                    // Dissolve a complete illustration in staggered horizontal bands.
                    // The underlying match-cut image stays visible and stationary.
                    const order = advStripeOrder(this.index, 4);
                    for (let rank = 0; rank < order.length; rank++) {
                        const alpha = advStripeFadeOpacity(progress, rank, order.length);
                        if (alpha <= 0) continue;
                        mCtx.globalAlpha = alpha;
                        // Round shared edges in device pixels to prevent seams.
                        const top = Math.round((drawY + shakeY + drawH * order[rank] / order.length) * dpr) / dpr;
                        const bottom = Math.round((drawY + shakeY + drawH * (order[rank] + 1) / order.length) * dpr) / dpr;
                        mCtx.fillRect(drawX + shakeX, top, drawW, bottom - top);
                    }
                    mCtx.globalAlpha = 1;
                } else {
                    // Preserve the existing circular mask transition.
                    mCtx.beginPath();
                    mCtx.arc(gameX + gameWidth / 2, gameY + visualAreaHeight / 2, maxRadius * progress, 0, Math.PI * 2);
                    mCtx.fill();
                }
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
                    if (currentMsg.cloudSprite && !currentMsg.cloudPlateStill) {
                        advDrawFlowingSky(ctx, bgImg, gameX, gameY, gameWidth, visualAreaHeight,
                            cloudClock, currentMsg.cloudReverse);
                    } else {
                        ctx.drawImage(bgImg, drawX + shakeX, drawY + shakeY, drawW, drawH);
                    }
                }
            }
        }

        if (currentMsg.cloudSprite) {
            advDrawCloudFlow(ctx, this.assets[currentMsg.cloudSprite], gameX, gameY, gameWidth, visualAreaHeight,
                cloudClock, currentMsg.cloudReverse);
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

        const actors = this.dialogueLayouts?.[this.index] ?? advPortraitActors(currentMsg, this.routeId ?? window.selectedCharId);
        const charsToDraw = advSpeakerDrawOrder(actors, currentMsg);
        const column = { left: 0, center: 1, right: 2 };
        // Portraits may overlap like a visual novel; keep stable, evenly spaced anchors.
        const ameliaPair=actors.length>1 && actors.some(a=>a.key.startsWith('amelia')) && actors.some(a=>a.key==='hiragi01.webp');
        const density = advPixelsPerCm(gameWidth, portraitAreaHeight, this.portraitZoom ?? 1.3)*(ameliaPair?.91:1);
        const offset = Math.min(gameWidth * .24, portraitAreaHeight * .4);
        const anchors = [.5 - offset/gameWidth, .50, .5 + offset/gameWidth];
        ctx.save();
        ctx.beginPath();
        ctx.rect(gameX, gameY, gameWidth, visualAreaHeight);
        ctx.clip();
        charsToDraw.forEach(cData => {
            if (!cData.key) return;
            const treat=cData.key==='amelia.webp' && cData.spIndex===12;
            const sob=cData.key==='amelia.webp' && cData.spIndex===13;
            const portraitKey=treat?'amelia_treat.webp':cData.key;
            const sheet = this.assets[portraitKey];
            if (sheet?.naturalWidth) {
                const { img: charImg, sx, sy, sWidth, sHeight, cm } = advFrame(
                    portraitKey, treat?0:sob?(!still&&frame%78<38?4:5):cData.spIndex || 0, sheet, this.assets['poses/' + portraitKey]);
                const drawHeight = density * cm * advPortraitPercent(cData.key) / 100;
                const drawWidth = sWidth * drawHeight / sHeight;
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
                const x = drawX + shakeX + (cData.listening ? 0 : slideX) + exitX;
                const y = gameY + visualAreaHeight - drawHeight + 1 + shakeY - (sob&&!still?Math.abs(Math.sin(frame*.38))*2:0);
                ctx.save();
                ctx.imageSmoothingEnabled = true;
                ctx.imageSmoothingQuality = 'high';
                if (cData.listening && this.index > 0 && this.currentScenario[this.index-1].bg === currentMsg.bg &&
                    this.dialogueLayouts[this.index-1].some(a => a.key === cData.key && !a.exit)) {
                    ctx.globalAlpha = 1;
                }
                if (stripesGone) advClipStripes(ctx, x, y, drawWidth, drawHeight,
                    this.stripeOrders[cData.suffix], stripesGone);
                // Flip the selected sprite cell about its own centre without moving its slot.
                if (cData.flip) {
                    ctx.translate(x + drawWidth, y);
                    ctx.scale(-1, 1);
                    ctx.drawImage(charImg, sx, sy, sWidth, sHeight, 0, 0, drawWidth, drawHeight);
                } else {
                    ctx.drawImage(charImg, sx, sy, sWidth, sHeight, x, y, drawWidth, drawHeight);
                }
                ctx.restore();
            }
        });
        ctx.restore();
        ctx.globalAlpha = 1.0;

        if (currentMsg.effect === 'missilePass') {
            advDrawMissilePass(ctx, this.assets['hir_enemy_missile.webp'], gameX, gameY, gameWidth, visualAreaHeight,
                still ? duration * .46 : frame, duration);
        }

        // Each slot is independently placed; the existing flight effect targets slot 1 by default.
        const flyingActors = advFlightActors(currentMsg);
        const targetSuffix = advFlightEffectSuffix(currentMsg);
        if (advFlightPassEffects.has(currentMsg.effect)) {
            // A character approaching the camera must be drawn in front of its companions.
            flyingActors.sort((a, b) => Number(a.suffix === targetSuffix) - Number(b.suffix === targetSuffix));
        }
        for (const actor of flyingActors) {
            const crying = actor.key === advCryMotionKey;
            const ameliaSobs=actor.key==='amelia_air_05.webp'&&!still;
            const flightKey = crying ? advCryFrame(frame, still) : ameliaSobs&&frame%78<38?'amelia_air_04.webp':actor.key;
            const flightImg = this.assets[flightKey] || this.assets[actor.key];
            if (!flightImg?.naturalWidth) continue;
            const placement = advFlightPlacement(currentMsg, actor.suffix, flightImg.width / flightImg.height, gameWidth, visualAreaHeight);
            if(briarFlight && /^(hir_flight_|amelia_)/.test(actor.key)){
                if(actor.key.startsWith("amelia_"))placement.scale*=.87;
                if(!still){const p=briarClock*.065+(actor.suffix==="2"?2.4:0);placement.x+=1.25*Math.sin(p*.66);placement.y+=1.6*Math.sin(p)+.5*Math.cos(p*2.3);}
            }
            const effect = actor.suffix === targetSuffix ? currentMsg.effect : null;
            if(effect==='briarLand'){
                const u=still?1:Math.min(1,frame/Math.max(1,duration-1)),ease=1-(1-u)**2;
                placement.x=-48+78*ease;placement.y=14+48*ease;placement.scale=72;
            }
            if(currentMsg.effect==='briarHit'&&actor.suffix==='2'){
                const u=still?.58:progress;
                placement.x+=Math.max(0,u-.55)*26;
                placement.y+=Math.max(0,u-.55)*56;
            }
            if (advFlightPassEffects.has(effect)) {
                advDrawFlightPass(ctx, flightImg, gameX, gameY, gameWidth, visualAreaHeight,
                    frame, duration, effect, this.cloudTimer, still,
                    this.assets['hir_flight_phone_prop.webp'], actor.key, placement);
            } else {
                const entering = effect === 'flightEnterLeft';
                const exiting = effect === 'flightExitRight';
                advDrawFlightActor(ctx, flightImg, gameX, gameY, gameWidth, visualAreaHeight,
                    briarFlight && !exiting && !entering ? briarClock : currentMsg.cloudSprite && !exiting && !entering ? this.cloudTimer : frame,
                    duration, exiting, still, entering, this.assets['hir_flight_phone_prop.webp'], actor.key,
                    crying||ameliaSobs ? frame : null, placement);
            }
        }

        if(currentMsg.effect==='briarHit'||currentMsg.herbSprite){
            const collision=currentMsg.effect==='briarHit';
            const img=this.assets[collision?(currentMsg.impactSprite||'briar_bat.webp'):currentMsg.herbSprite];
            const u=still?.58:progress;
            const cx=gameX+gameWidth*(collision?1.18-.77*u:.50);
            const cy=gameY+visualAreaHeight*(collision?.04+.65*u:.57);
            const r=Math.min(gameWidth,visualAreaHeight)*(collision?.15:.082);
            ctx.save();ctx.beginPath();ctx.rect(gameX,gameY,gameWidth,visualAreaHeight);ctx.clip();
            if(img?.naturalWidth){
                if(!collision){ctx.shadowBlur=10;ctx.shadowColor='#99ffde';ctx.globalAlpha=.84;}
                ctx.drawImage(img,cx-r,cy-r,2*r,2*r);
            }
            if(collision&&u>.49&&u<.73){
                ctx.globalAlpha=Math.sin((u-.49)*Math.PI/.24);ctx.fillStyle='#fff8bc';ctx.beginPath();
                for(let i=0;i<20;i++){const a=i*Math.PI/10,k=i%2?r*.36:r*1.3;ctx.lineTo(cx+Math.cos(a)*k,cy+Math.sin(a)*k);}
                ctx.fill();
            }
            ctx.restore();
        }
        if (currentMsg.bg?.startsWith('ice_') || window.IceVisuals.weatherType(currentMsg) !== 'none') {
            window.IceVisuals.dialogue(ctx, currentMsg, this.assets, gameX, gameY,
                gameWidth, visualAreaHeight, still ? 0 : performance.now()/16.667);
        }
        if (currentMsg.effect === 'fallingDebris') {
            advDrawFallingDebris(ctx, this.assets['hir_control_debris.webp'], gameX, gameY, gameWidth, visualAreaHeight,
                still ? 70 : this.debrisTimer);
        }

        if (currentMsg.effect === 'magicCutin') {
            advMagicCutin(ctx, this.assets[currentMsg.bg], gameX, gameY, gameWidth, visualAreaHeight,
                still ? duration : frame, duration, strength);
        } else if (currentMsg.magicGlow && !still) {
            advMagicDissolveLight(ctx, this.assets[currentMsg.bg], gameX, gameY, gameWidth, visualAreaHeight,
                frame, progress, strength);
        }

        {
            const { name: speakerName, ruby: speakerRuby, color: accent } = advSpeakerStyle(currentMsg.speaker || '');
            const hasDialogue = Boolean(currentMsg.speaker || safeText.trim());
            const panel = ctx.createLinearGradient(0, dialogueY, 0, dialogueY + dialogueHeight);
            panel.addColorStop(0, hasDialogue ? '#142233' : '#111b29');
            panel.addColorStop(1, '#090e17');
            ctx.fillStyle = panel;
            ctx.fillRect(dialogueX, dialogueY, dialogueWidth, dialogueHeight);
            // Single crisp separator, small speaker-color rail, subtle header divider.
            ctx.fillStyle = '#527087';
            ctx.fillRect(dialogueX, dialogueY, dialogueWidth, 1);
            if (hasDialogue) {
                ctx.fillStyle = accent;
                ctx.fillRect(dialogueX + 1, dialogueY + 9, 3, dialogueHeight - 18);
                ctx.fillStyle = '#263b4d';
                ctx.fillRect(dialogueX + padding, dialogueY + headerHeight - 1, dialogueWidth - padding * 2, 1);
            }
            if (currentMsg.speaker && !isWaiting) {
                ctx.fillStyle = '#a5b9c9';
                ctx.font = '10px sans-serif';
                if (speakerRuby) ctx.fillText(speakerRuby, dialogueX + padding, dialogueY + 12, Math.max(40, dialogueWidth - padding * 2 - 62));
                ctx.fillStyle = '#f0f7ff';
                ctx.font = `600 ${wide ? 18 : 17}px sans-serif`;
                ctx.fillText(speakerName, dialogueX + padding, dialogueY + (speakerRuby ? headerHeight - 8 : headerHeight - 9),
                    Math.max(40, dialogueWidth - padding * 2 - 62));
            }

            ctx.fillStyle = '#f5f8fc';
            ctx.font = `${textFont}px sans-serif`;
            if (!isWaiting) {
                if (!still) this.pageFrames++;
                ctx.save();
                ctx.beginPath();
                ctx.rect(dialogueX + padding, dialogueY + headerHeight + 1, dialogueWidth - padding * 2, dialogueHeight - headerHeight - 2);
                ctx.clip();
                // Give the incantation a brief pause after "私は" before the rest appears.
                // The original text and wrapping stay unchanged, including in the still preview.
                let remaining = currentMsg.effect === 'magicCutin' && !still && this.page === 0 && frame < (currentMsg.delay ?? 0) + 20
                    ? 3 : Infinity;
                pageLines.forEach((line, i) => {
                    ctx.fillText(line.slice(0, remaining), dialogueX + padding, dialogueY + headerHeight + textFont + 2 + i * lineHeight);
                    remaining = Math.max(0, remaining - line.length);
                });
                ctx.restore();

                const right = dialogueX + dialogueWidth - padding;
                const indicatorY = dialogueY + headerHeight - 12;
                if (this.pageCount > 1) {
                    ctx.save();
                    ctx.textAlign = 'right';
                    ctx.font = '12px monospace';
                    ctx.fillStyle = '#9fb8cc';
                    ctx.fillText((this.page + 1) + ' / ' + this.pageCount, right - 24, indicatorY + 1);
                    ctx.restore();
                }
                if (exitFrames ? currentMsg.advanceMode === 'manual' || (!this.autoPlay && currentMsg.advanceMode !== 'auto') : backgroundOnly ? currentMsg.advanceMode === 'manual' || (!this.autoPlay && currentMsg.advanceMode !== 'auto') : !currentMsg.visualFrames && currentMsg.advanceMode !== 'auto' && (!this.autoPlay || currentMsg.advanceMode === 'manual')) {
                    ctx.strokeStyle = '#78e3e6';
                    ctx.lineWidth = 1.8;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(right - 13, indicatorY - 5);
                    ctx.lineTo(right - 7, indicatorY + 1);
                    ctx.lineTo(right - 1, indicatorY - 5);
                    ctx.stroke();
                    ctx.lineCap = 'butt';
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
            if(briarFlight) this.briarTimer=(this.briarTimer??0)+1;
            if (currentMsg.cloudSprite) this.cloudTimer += advFlightPassEffects.has(currentMsg.effect) ? 2.1 : 1;
            this.visualTimer++;
            if (effect === 'fallingDebris') this.debrisTimer++;
            if (backgroundOnly) {
                // Legacy visualFrames describes the animation, never permission to leave the image.
                const end = Math.max(currentMsg.visualFrames ?? 0, currentMsg.effectFrames ?? 0,
                    effect ? duration * (flashBack ? 2 : 1) : 0,
                    currentMsg.maskBg ? currentMsg.maskDelay ?? (effect === 'stripeFade' ? 72 : 90) : 0,
                    currentMsg.flyby ? 40 : 0, currentMsg.missileTurn ? 85 : 0) + (currentMsg.delay ?? 0);
                if ((advAutoBackgroundEffects.has(effect) || currentMsg.bg === 'briar_swarm.webp' || currentMsg.bg === 'ice_host.webp') && currentMsg.advanceMode === 'auto' && !this.holdCut &&
                    this.visualTimer >= (currentMsg.bg === 'ice_host.webp' ? currentMsg.visualFrames : advEffectFrames(currentMsg)) + (currentMsg.delay ?? 0)) {
                    this.next();
                } else if (this.autoPlay && currentMsg.advanceMode !== 'manual' && frame >= end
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
            const shell = ctx.createLinearGradient(0, 0, 0, cssHeight);
            shell.addColorStop(0, '#101c2b');
            shell.addColorStop(.5, '#080e18');
            shell.addColorStop(1, '#050a13');
            ctx.fillStyle = shell;
            ctx.fillRect(0, 0, cssWidth, cssHeight);
        }
        ctx.save();
        ctx.strokeStyle = '#4d6379';
        ctx.lineWidth = 1;
        ctx.strokeRect(gameX - .5, gameY - .5, gameWidth + 1, gameHeight + 1);
        const status = [placeText,timeText].filter(Boolean).join('  /  ');
        if (status) {
            const y = gameY + gameHeight + 22;
            ctx.fillStyle = '#75d7db';
            ctx.fillRect(gameX + 6, y - 9, 3, 10);
            ctx.fillStyle = '#b6cadb';
            ctx.font = '12px monospace';
            ctx.textAlign = 'left';
            ctx.fillText(status, gameX + 16, y, Math.max(1,gameWidth - 103));
        }
        ctx.restore();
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
