import { soundManager } from './audio.js';
import { GAME_VERSION } from './config.js';
import { originalId, originalDraft, sceneChanged, makePlan, readPlan, toMarkdown } from './editor-plan.js';

window.soundManager = soundManager;

const routeNames = { igari: '猪狩 俊基', mamoru: '椎名 護', hiragi: '柊 千華', kagami: '各務 栞', jingu: '神宮寺 恒成', godai: 'G・O・D・A・I' };
const partNames = {
    opening: 'オープニング', kagami_arrival: '各務の登場', adv: 'ステージ前',
    pre_stg: 'シューティング直前', mid_stg: 'ボス前・戦闘中', post_stg: 'クリア後',
    event_adv: 'ステージ内イベント', loss_adv: '敗北時', ending: 'エンディング'
};
const fieldNames = {
    speaker: '話者', text: '台詞', bg: '背景', cloudSprite: '流れる雲', cloudReverse: '雲の流れを反転', cloudPlateStill: '背景を固定し雲だけ動かす', flightSprite: '飛行立ち絵', character: '主立ち絵',
    characterPosition: '主立ち位置', spriteIndex: '主表情',
    character2: '副立ち絵', characterPosition2: '副立ち位置', spriteIndex2: '副表情',
    character3: '第3立ち絵', characterPosition3: '第3立ち位置', spriteIndex3: '第3表情', item: 'アイテム', itemPosition: 'アイテムの位置',
    characterFlip: '主立ち絵の左右反転', characterFlip2: '副立ち絵の左右反転', characterFlip3: '第3立ち絵の左右反転',
    characterExit: '主立ち絵の退場方法', characterExit2: '副立ち絵の退場方法', characterExit3: '第3立ち絵の退場方法',
    characterExitFrames: '主立ち絵の退場時間', characterExitFrames2: '副立ち絵の退場時間', characterExitFrames3: '第3立ち絵の退場時間',
    itemScale: 'アイテムの大きさ（%）', itemFrame: 'アイテムの枠', effect: '演出',
    effectFrames: '演出の長さ（フレーム）', effectStrength: '演出の強さ（%）', maskBg: '背景の切替先',
    advanceMode: 'コマ送り', sound: '効果音', se: '振動・ビープ音', bgm: 'BGM',
    flyby: '柊の飛び去り', missileTurn: 'ミサイル反転', magicGlow: '魔法光を重ねる',
    place: '場所表示', time: '時刻表示', delay: '表示までの待ち時間', maskDelay: '背景切替の長さ',
    visualFrames: '自動送りの時間', isRight: '本編の左右指定'
};
const effectNames = {
    briarLand:'箒で降り立つ',briarHit:'アメリアに魔法生物が衝突',
    shake: '画面を揺らす', fadeIn: '立ち絵をフェードイン', slideOutLeft: '立ち絵が左へはける',
    whiteout: '白転', blackout: '暗転', fadeFromBlack: '暗転明け',
    flashRed: '赤フラッシュ', flashWhite: '白フラッシュ', pulse: 'ゆっくり点滅', stripeFade: '背景のストライプフェード', magicCutin: '柊・口元アップと魔法光', flightExitRight: '飛行立ち絵が右へ飛び去る', flightApproach: '飛行立ち絵が手前へ急接近', flightRecede: '飛行立ち絵が奥へ飛び去る', missilePass: 'ミサイルが至近を通過', fortressRise: '地割れ・要塞出現', fallingDebris: '瓦礫落下・地響き', fortressBlast: '要塞の爆発', fortressCollapse: '要塞の爆発・崩壊', flightEnterLeft: '飛行立ち絵が左から入る'
};
const weatherNames = { none: 'なし', snow: '降雪', blizzard: '吹雪', rain: '雨', fog: '霧' };
fieldNames.weather = '環境演出';
fieldNames.weatherStrength = '環境演出の強さ（%）';
const positions = { left: '左', center: '中央', right: '右' };
const itemNames = {
    'phone2.webp': '着信中の電話', 'phone3.webp': '電話', 'potable.webp': '受信機',
    'potable2.webp': '受信機の別カット', 'chain.webp': '鎖', 'calendar.webp': 'カレンダー',
    'mask.webp': '仮面', 'mask2.webp': '仮面の別カット', 'invader.webp': 'カジノの画像'
};
const bgms = new Set(['stop', 'relax', 'dark']);
const sounds = new Set(['hir_tick', 'hir_tock', 'hir_whoosh', 'smallb']);
const specialSounds = new Set(['vibration.mp3', 'alarm.mp3']);
const speakers = new Set();
const items = new Set();
const flightSprites = new Set();
const cloudSprites = new Set();
const selectFields = ['weather', 'bg', 'cloudSprite', 'item', 'itemPosition', 'effect', 'maskBg', 'advanceMode', 'bgm', 'sound', 'se'];
const checkFields = ['itemFrame', 'flyby', 'missileTurn', 'magicGlow', 'cloudReverse', 'cloudPlateStill'];
const numericFields = ['weatherStrength', 'itemScale', 'effectFrames', 'effectStrength'];
const ranges = { weatherStrength: [0,100], itemScale: [25, 150], effectFrames: [6, 900], effectStrength: [0, 100], delay: [0, 3600],
    maskDelay: [1, 3600], visualFrames: [1, 3600], flightEffectTarget: [1, 3] };
const flightLayoutFields = ['flightX','flightY','flightScale'];
for (const [i, suffix] of advFlightSuffixes.entries()) {
    fieldNames['flightSprite' + suffix] = '飛行立ち絵 ' + (i + 1);
    for (const [field, label, bounds] of [['flightX','横位置',[0,100]],['flightY','高さ',[0,100]],['flightScale','拡大率',[20,150]]]) {
        ranges[field + suffix] = bounds;
        fieldNames[field + suffix] = '飛行立ち絵 ' + (i + 1) + '・' + label + '（%）';
    }
}
fieldNames.flightEffectTarget = '飛行演出の対象';
const choices = { herbSprite:new Set(['briar_herb.webp']),impactSprite:new Set(['briar_bat.webp']),weather: new Set(Object.keys(weatherNames)), bg: null, maskBg: null, character: null, character2: null, flightSprite: flightSprites, cloudSprite: cloudSprites, item: items, effect: new Set(Object.keys(effectNames)),
    itemPosition: new Set(Object.keys(positions)), characterPosition: new Set(Object.keys(positions)),
    characterPosition2: new Set(Object.keys(positions)), advanceMode: new Set(['auto', 'manual']), bgm: bgms, sound: sounds, se: specialSounds };
const $ = id => document.getElementById(id);
const route = $('route');
const scenePicker = $('scene');
const cutList = $('cuts');
const canvas = $('preview');
const ctx = canvas.getContext('2d');
const backgrounds = new Set(['red']);
const portraits = new Set();
const scenes = new Map();
let playlist;
let selected = 0;
const drafts = new Map();
const history = [];
let typing = null;
let nextId = 0;
const newCutId = () => playlist.id + '/new-' + (globalThis.crypto.randomUUID?.() ?? (Date.now().toString(36) + '-' + ++nextId));
const draft = () => drafts.get(playlist.id) ?? originalDraft(playlist);
const selectedCut = () => draft().cuts[selected];
let requestId = 0;
let frameId;
let manager = null;
let playing = false;
let weatherPreview = false;
let audioReady = false;

for (const [routeId, name] of Object.entries(routeNames)) {
    const entries = Object.entries(window.scenarios[routeId] ?? {});
    const stageParts = entries.filter(([key]) => /^\d+$/.test(key))
        .flatMap(([stage, data]) => Object.entries(data).map(([part, cuts]) => [Number(stage), part, cuts]));
    const routeParts = entries.filter(([, cuts]) => Array.isArray(cuts))
        .map(([part, cuts]) => [null, part, cuts]);
    const parts = [...routeParts, ...stageParts].filter(([, , cuts]) => Array.isArray(cuts) && cuts.length);
    const routeOption = new Option(parts.length ? name : name + '（ADV未収録）', routeId);
    routeOption.disabled = parts.length === 0;
    route.add(routeOption);
    for (const [stage, part, cuts] of parts) {
        const id = [routeId, stage ?? 'route', part].join('/');
        const label = (stage === null ? '' : 'ステージ ' + stage + ' / ') + (partNames[part] ?? part);
        scenes.set(id, { id, routeId, stage, part, label, cuts });
        for (const cut of cuts) {
            for (const key of [cut.bg, cut.maskBg]) if (key) backgrounds.add(key);
            for (const key of [cut.character, cut.character2, cut.character3]) if (key) portraits.add(key);
            if (cut.item) items.add(cut.item);
            for (const suffix of advFlightSuffixes) if (cut['flightSprite' + suffix]) flightSprites.add(cut['flightSprite' + suffix]);
            if (cut.cloudSprite) cloudSprites.add(cut.cloudSprite);
            if (cut.bgm) bgms.add(cut.bgm);
            if (cut.sound) sounds.add(cut.sound);
            if (cut.se) specialSounds.add(cut.se);
            if (cut.speaker) speakers.add(cut.speaker);
        }
    }
}

const addChoices = (select, keys, empty, names = {}) => {
    select.add(new Option(empty, ''));
    for (const key of [...keys].sort()) select.add(new Option(names[key] ? names[key] + ' · ' + key : key, key));
};
const portraitNames = {
    'amelia.webp':'アメリア','amelia_close.webp':'アメリア（会話）','amelia_treat.webp':'アメリア（おいしそう）',
    'hiragi01.webp': '柊 千華', 'igari02.webp': '猪狩 俊基', 'shiina.webp': '椎名 護',
    'urashiina.webp': '裏椎名', 'kagami.webp': '各務 栞', 'jingu.webp': '神宮寺 恒成',
    'godai.webp': 'G・O・D・A・I', 'hir_sokolov.webp': 'ソコロフ',
    'hir_sokolov_shadow.webp': 'ソコロフ（影）'
};
portraits.add('amelia.webp');portraits.add('amelia_close.webp');
for(const key of Object.keys(advAmeliaFlight))flightSprites.add(key);
choices.bg = backgrounds;
choices.maskBg = new Set([...backgrounds].filter(key => key !== 'red'));
choices.character = choices.character2 = choices.character3 = portraits;
choices.characterPosition3 = choices.characterPosition2;
addChoices($('bg'), backgrounds, '背景なし', { red: '赤画面', 'hir_flight_rear_sky.webp': '空・正面の消失点' });
// Also offer unused expressions, so future scripts can select them.
for (const key of Object.keys(advFrontFlightExpressions)) flightSprites.add(key);
choices.flightSprite2 = choices.flightSprite3 = new Set([...flightSprites].filter(key => key !== 'ice_king.webp'));
addChoices($('flightSprite'), flightSprites, '表示しない', {
    ...advFrontFlightExpressions,
    ...Object.fromEntries(Object.entries(advAmeliaFlight).map(([key,label])=>[key,'アメリア・飛行（'+label+'）'])),
    'amelia_flight.webp':'アメリア・飛行（会話）','amelia_plot.webp':'アメリア・飛行（企み）',
    'hir_flight_angry.webp': '柊・箒で飛行（怒り）',
    'hir_flight_front_00.webp': '柊・正面飛行（気づく）',
    'hir_flight_front_01.webp': '柊・正面飛行（笑顔）',
    'hir_flight_front_02.webp': '柊・正面飛行（怒り）',
    'hir_flight_rear.webp': '柊・後方からの飛行'
});
addChoices($('cloudSprite'), cloudSprites, '流れる雲なし', { 'hir_cloud_wisp.webp': '空・流れる雲' });
addChoices($('maskBg'), choices.maskBg, '背景切替なし');
addChoices($('item'), items, '表示しない', itemNames);
addChoices($('itemPosition'), choices.itemPosition, '中央（既定）', positions);
addChoices($('effect'), choices.effect, '演出なし', effectNames);
addChoices($('bgm'), bgms, '直前のBGMを引き継ぐ', { stop: '停止' });
addChoices($('sound'), sounds, '効果音なし', { smallb: '爆発', hir_whoosh: '飛行音', hir_tick: '時計音 1', hir_tock: '時計音 2' });
addChoices($('se'), specialSounds, '鳴らさない', { 'vibration.mp3': '振動音', 'alarm.mp3': '警報' });
const speakerOptions = new Map(advSpeakers.map(([name, ruby]) => [name, ruby]));
for (const name of speakers) {
    const style = advSpeakerStyle(name);
    if (!speakerOptions.has(style.name)) speakerOptions.set(style.name, style.ruby);
}
const speakerChoice = $('speaker-choice');
speakerChoice.add(new Option('自由入力・話者なし', ''));
for (const [name, ruby] of speakerOptions) {
    speakerChoice.add(new Option(ruby ? name + '（' + ruby + '）' : name, name));
}


const flyingChoice = '@hiragi-front';
const frontFlightLabels = Object.freeze({
    'hir_flight_front_00.webp': '気づく',
    'hir_flight_front_01.webp': '微笑み',
    'hir_flight_front_02.webp': '怒り',
    ...Object.fromEntries(Object.entries(advFrontFlightExpressions).map(([key, label]) =>
        [key, label.match(/（(.+)）$/)?.[1] ?? label])),
    'hir_flight_front_phone.webp': 'スマホを見る'
});
const ameliaFlightLabels={...advAmeliaFlight,'amelia_flight.webp':'会話','amelia_plot.webp':'企み・指先'};
const isFrontFlight = key => Object.hasOwn(frontFlightLabels, key);
const isFlightSlot = value => /^flight-portrait[23]?$/.test(value);
const flightSlotValue = suffix => 'flight-portrait' + suffix;
const flightSuffix = () => isFlightSlot($('character-slot').value) ? $('character-slot').value.slice('flight-portrait'.length) : '';
const flightSlotClear = suffix => Object.fromEntries(['flightSprite', ...flightLayoutFields].map(field => [field + suffix, null]));
const editFlight = asset => {
    const suffix = flightSuffix();
    if (asset === 'ice_king.webp' && suffix) return;
    edit(asset ? { ['flightSprite' + suffix]: asset } : flightSlotClear(suffix));
};
const portraitIds = ['main-portrait', 'second-portrait', 'third-portrait'];
const slots = ['', '2', '3'].map((suffix, index) => {
    const fieldset = $(portraitIds[index]);
    fieldset.append($('portrait-fields').content.cloneNode(true));
    fieldset.querySelector('legend').textContent = fieldNames['character' + suffix];
    const portrait = fieldset.querySelector('.portrait');
    const position = fieldset.querySelector('.position');
    const expression = fieldset.querySelector('.expression');
    const flip = fieldset.querySelector('.portrait-flip');
    const exit = fieldset.querySelector('.portrait-exit');
    const exitSpeed = fieldset.querySelector('.portrait-exit-speed');
    const grid = fieldset.querySelector('.expressions');
    addChoices(portrait, portraits, '表示しない', portraitNames);
    if (!suffix) portrait.add(new Option('柊 千華（正面飛行）', flyingChoice), 1);
    portrait.addEventListener('change', () => {
        const previous = selectedCut()?.data ?? {};
        const resetPortrait = { ['characterFlip' + suffix]: null, ['characterExit' + suffix]: null, ['characterExitFrames' + suffix]: null };
        if (!suffix && portrait.value === flyingChoice) {
            setCharacterSlot('flight-portrait');
            edit({ ...resetPortrait, character: null, spriteIndex: null, characterPosition: null,
                flightSprite: isFrontFlight(previous.flightSprite) ? previous.flightSprite : 'hir_flight_front_00.webp' });
            return;
        }
        const changes = { ...resetPortrait, ['character' + suffix]: portrait.value || null, ['spriteIndex' + suffix]: portrait.value ? 0 : null };
        // Switching the virtual main flight portrait back to a normal portrait replaces it.
        if (!suffix && !previous.character && isFrontFlight(previous.flightSprite)) Object.assign(changes, flightSlotClear(''));
        edit(changes);
    });
    position.addEventListener('change', () => edit({ ['characterPosition' + suffix]: position.value || null }));
    expression.addEventListener('change', () => edit({ ['spriteIndex' + suffix]: Number(expression.value) }));
    flip.addEventListener('change', () => edit({ ['characterFlip' + suffix]: flip.checked ? true : null }));
    exit.addEventListener('change', () => edit({ ['characterExit' + suffix]: exit.value || null, ...(!exit.value ? { ['characterExitFrames' + suffix]: null } : {}) }));
    exitSpeed.addEventListener('change', () => edit({ ['characterExitFrames' + suffix]: Number(exitSpeed.value) }));
    return { suffix, portrait, position, expression, grid, flip, exit, exitSpeed };
});

const sceneLabel = scene => routeNames[scene.routeId] + ' / ' + scene.label;

function setStatus(message = '') {
    const count = [...drafts].filter(([id, data]) => sceneChanged(scenes.get(id), data)).length;
    $('status').textContent = message || (count ? count + 'パートに下書きあり' : '変更なし');
    $('export-plan').disabled = $('export-markdown').disabled = count === 0;
}

function describeCut(cut) {
    const dialogue = cut.text?.trim();
    if (dialogue) return cut.speaker ? cut.speaker + '「' + dialogue + '」' : dialogue;
    return cut.speaker || cut.item && (itemNames[cut.item] || cut.item) ||
        (cut.visualFrames || cut.effect || cut.flyby || cut.missileTurn ? '演出カット' : '台詞なし');
}

function cutText(cut, index) {
    return (index + 1) + '  ' + describeCut(cut.data);
}

function updateSelection() {
    const current = draft();
    const count = current.cuts.length;
    for (const [index, item] of Array.from(cutList.children).entries()) {
        item.firstChild.setAttribute('aria-current', String(index === selected));
    }
    $('cut-picker').selectedIndex = selected;
    $('cut-picker').disabled = count === 0;
    $('previous').disabled = selected <= 0;
    $('next').disabled = selected >= count - 1;
    $('play').disabled = $('play-cut').disabled = !count;
    $('duplicate').disabled = $('delete').disabled = !count;
    $('reset').disabled = !count || selectedCut().id.includes('/new-');
    $('undo').disabled = history.length === 0;
    $('empty-cuts').hidden = count > 0;
    for (const tab of tabs) tab.disabled = !count && tab.id !== 'tab-note';
    if (!count && $('tab-note').getAttribute('aria-selected') !== 'true') selectTab($('tab-note'));
}

function renderCutList() {
    const cuts = draft().cuts;
    cutList.replaceChildren(...cuts.map((cut, index) => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = cutText(cut, index);
        button.addEventListener('click', () => selectCut(index));
        item.append(button);
        return item;
    }));
    $('cut-picker').replaceChildren(...cuts.map((cut, index) =>
        new Option(cutText(cut, index).slice(0, 43), cut.id)));
    updateSelection();
}

const thumbnails = new ADVManager({ audio: false });

function showFlightExpressions() {
    const grid = $('flight-expressions');
    const cut = selectedCut()?.data ?? {};
    const suffix = flightSuffix();
    const key = cut['flightSprite' + suffix] ?? '';
    const slotNumber = advFlightSuffixes.indexOf(suffix) + 1;
    $('flight-legend').textContent = '飛行立ち絵 ' + slotNumber;
    const picker = $('flightSprite');
    const king = [...picker.options].find(option => option.value === 'ice_king.webp');
    if (king) king.disabled = !!suffix;
    picker.value = key;
    $('flight-layout').hidden = !key || key === 'ice_king.webp';
    // Blank values are responsive automatic placement. Placeholders match the 360×640 preview.
    const previewWidth = 360 * .96, previewHeight = 640 - 54 - 40 - 116;
    const img = thumbnails.assets[key];
    const ratio = img?.naturalWidth ? img.width / img.height : 2/3;
    const autoCut = {...cut};
    for (const field of flightLayoutFields) delete autoCut[field + suffix];
    const auto = advFlightPlacement(autoCut, suffix, ratio, previewWidth, previewHeight);
    for (const [field, fallback] of [['flightX',auto.x],['flightY',auto.y],['flightScale',auto.scale]]) {
        $(field).value = cut[field + suffix] ?? '';
        $(field).placeholder = String(Math.round(fallback));
    }
    $('flight-motion-preview').hidden = key !== advCryMotionKey && key !== 'amelia_air_05.webp';
    const amelia=Object.hasOwn(ameliaFlightLabels,key);
    const family=amelia?'amelia':'hiragi';
    if (grid.dataset.family!==family) {
        grid.replaceChildren();grid.dataset.family=family;
        grid.setAttribute('aria-label',(amelia?'アメリア':'柊')+'の飛行表情');
        for (const [asset, label] of Object.entries(amelia?ameliaFlightLabels:frontFlightLabels)) {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.flight = asset;
            button.setAttribute('aria-label', label);
            button.title = (amelia?'アメリア':'柊')+'・正面飛行（' + label + '）';
            const thumb = document.createElement('canvas');
            thumb.width = thumb.height = 96;
            const text = document.createElement('span');
            text.textContent = label;
            button.append(thumb, text);
            button.addEventListener('click', () => editFlight(asset));
            grid.append(button);
            void thumbnails.loadImages([asset]).then(() => {
                const img = thumbnails.assets[asset];
                if(amelia&&img?.naturalWidth){
                    thumb.getContext('2d').drawImage(img,img.width*.32,img.height*.103,img.width*.52,img.width*.52,0,0,96,96);
                } else if (img?.naturalWidth) {
                    thumb.getContext('2d').drawImage(img, img.width * .3857, img.height * .1048,
                        img.width * .3429, img.height * .2286, 0, 0, 96, 96);
                }
            });
        }
    }
    for (const button of grid.children) button.setAttribute('aria-pressed', String(button.dataset.flight === key));
}
function setCharacterSlot(value) {
    $('character-slot').value = value;
    for (const id of portraitIds) $(id).hidden = id !== value;
    $('flight-portrait').hidden = !isFlightSlot(value);
    if (isFlightSlot(value) && playlist) showFlightExpressions();
}


async function showExpressions(slot, key, index) {
    const { grid, expression, position, suffix, flip, exit, exitSpeed } = slot;
    grid.replaceChildren();
    expression.replaceChildren();
    position.disabled = expression.disabled = flip.disabled = exit.disabled = !key;
    exitSpeed.disabled = !key || !exit.value;
    if (!key) return;
    const { cols, rows } = advPortraitGrid(key);
    const count = key==='amelia.webp'?advAmeliaPortraits.length:cols*rows;
    for (let frame = 0; frame < count; frame++) expression.add(new Option(key==='amelia.webp'?advAmeliaPortraits[frame]:'差分 ' + frame, String(frame)));
    if (index >= count) expression.add(new Option('元の差分 ' + index, String(index)));
    expression.value = String(index);
    const generation = requestId;
    await thumbnails.loadImages([key]);
    if (generation !== requestId || !thumbnails.assets[key]) return;

    const image = thumbnails.assets[key];
    const cellW = Math.floor(image.width / cols) - 2;
    const cellH = Math.floor(image.height / rows) - 4;
    for (let frame = 0; frame < count; frame++) {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', '差分 ' + frame);
        button.setAttribute('aria-pressed', String(index === frame));
        const thumb = document.createElement('canvas');
        thumb.width = 96;
        thumb.height = 80;
        const cropW = Math.min(cellW, Math.round(cellH * 0.58));
        const cropH = Math.max(1, Math.round(cellH * 0.48));
        const scale = Math.min(96 / cropW, 80 / cropH);
        const cell=key==='amelia.webp'&&frame===13?5:frame;
        const x = Math.floor((cell % cols) * image.width / cols) + 1 + (cellW - cropW) / 2;
        const y = Math.floor(Math.floor(cell / cols) * image.height / rows) + 3;
        const pose = frame === 0 && thumbnails.assets['poses/' + key];
        if(key==='amelia.webp'&&frame===12&&thumbnails.assets['amelia_treat.webp']){
            const treat=thumbnails.assets['amelia_treat.webp'];
            thumb.getContext('2d').drawImage(treat,treat.width*.13,treat.height*.04,treat.width*.72,treat.width*.60,0,0,96,80);
        }else if (pose) {
            const height = pose.width * 80 / 96;
            thumb.getContext('2d').drawImage(pose, 0, 0, pose.width, height, 0, 0, 96, 80);
        } else thumb.getContext('2d').drawImage(image, x, y, cropW, cropH,
            (96 - cropW * scale) / 2, (80 - cropH * scale) / 2, cropW * scale, cropH * scale);
        if (flip.checked) thumb.style.transform = 'scaleX(-1)';
        button.append(thumb, key==='amelia.webp'?advAmeliaPortraits[frame]:String(frame));
        button.addEventListener('click', () => edit({ ['spriteIndex' + suffix]: frame }));
        grid.append(button);
    }
}

const tabs = Array.from($('tabs').querySelectorAll('[role=tab]'));

function selectTab(tab, focus = false) {
    for (const candidate of tabs) {
        const active = candidate === tab;
        candidate.setAttribute('aria-selected', String(active));
        candidate.tabIndex = active ? 0 : -1;
        $(candidate.getAttribute('aria-controls')).hidden = !active;
    }
    document.querySelector('.panels-scroll').scrollTop = 0;
    if (focus) tab.focus();
}

for (const tab of tabs) {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', event => {
        const enabled = tabs.filter(candidate => !candidate.disabled);
        const current = enabled.indexOf(tab);
        const target = {
            ArrowLeft: enabled[(current - 1 + enabled.length) % enabled.length],
            ArrowRight: enabled[(current + 1) % enabled.length],
            Home: enabled[0], End: enabled.at(-1)
        }[event.key];
        if (target) {
            event.preventDefault();
            selectTab(target, true);
        }
    });
}

function showSpeakerColor(name) {
    const preview = $('speaker-color');
    preview.hidden = !name.trim();
    const style = advSpeakerStyle(name);
    $('speaker-name').textContent = style.name;
    $('speaker-ruby').textContent = style.ruby;
    $('speaker-ruby').hidden = !style.ruby;
    preview.style.color = style.color;
    speakerChoice.value = speakerOptions.has(style.name) ? style.name : '';
}

function renderFields() {
    const row = selectedCut();
    const cut = row?.data ?? {};
    for (const key of [...selectFields, 'speaker', 'text']) $(key).value = cut[key] ?? '';
    for (const key of checkFields) $(key).checked = cut[key] ?? key === 'itemFrame';
    for (const key of numericFields) $(key).value = key === 'effectFrames' && cut[key] !== undefined
        ? Number((cut[key] / 60).toFixed(2)) : cut[key] ?? '';
    const automaticWeather = window.IceVisuals.weatherType({ bg: cut.bg });
    $('weather').options[0].textContent = '自動（' + weatherNames[automaticWeather] + '）';
    const activeWeather = window.IceVisuals.weatherType(cut);
    $('weatherStrength').disabled = activeWeather === 'none';
    $('weather-play').disabled = activeWeather === 'none' || window.IceVisuals.weatherIntensity(cut) === 0;
    $('effectFrames').placeholder = Number((advEffectFrames(cut) / 60).toFixed(2));
    $('cut-note').value = row?.note ?? '';
    $('cut-note').disabled = !row;
    $('scene-note').value = draft().note;
    showSpeakerColor(cut.speaker ?? '');
    for (const slot of slots) {
        const { suffix, portrait, position, flip, exit, exitSpeed } = slot;
        const key = cut['character' + suffix] ?? '';
        portrait.value = !suffix && !key && isFrontFlight(cut.flightSprite) ? flyingChoice : key;
        flip.checked = cut['characterFlip' + suffix] === true;
        exit.value = cut['characterExit' + suffix] ?? '';
        const frames = cut['characterExitFrames' + suffix] ?? advDefaultExitFrames;
        exitSpeed.querySelectorAll('option[data-custom]').forEach(option => option.remove());
        if (![...exitSpeed.options].some(option => Number(option.value) === frames)) {
            const option = new Option((frames / 60).toFixed(2) + '秒', String(frames));
            option.dataset.custom = 'true';
            exitSpeed.add(option);
        }
        exitSpeed.value = String(frames);
        position.value = cut['characterPosition' + suffix] ?? '';
        void showExpressions(slot, key, cut['spriteIndex' + suffix] ?? 0);
    }
    if (isFlightSlot($('character-slot').value)) showFlightExpressions();
    $('flightEffectTarget').value = cut.flightEffectTarget ?? '';
    $('flight-target-control').hidden = !['flightEnterLeft','flightExitRight','flightApproach','flightRecede'].includes(cut.effect);
    for (const [i, suffix] of advFlightSuffixes.entries()) {
        const option = [...$('character-slot').options].find(o => o.value === flightSlotValue(suffix));
        option.textContent = '飛行立ち絵 ' + (i + 1) + (cut['flightSprite' + suffix] ? '（表示中）' : '');
    }
}

function stopPreview() {
    requestId++;
    cancelAnimationFrame(frameId);
    if (manager) {
        manager.isActive = false;
        clearTimeout(manager.transitionTimeout);
        if (manager.audioCtx) void manager.audioCtx.close().catch(() => {});
    }
    if (playing && audioReady) soundManager.stopBGM();
    playing = false;
    weatherPreview = false;
    $('weather-play').textContent = '環境演出を再生';
    $('play').textContent = '再生';
    $('play').setAttribute('aria-label', 'ここから再生');
}

function drawPreview(still) {
    const dpr = window.devicePixelRatio || 1;
    const width = Math.round(360 * dpr);
    const height = Math.round(640 * dpr);
    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width / dpr, height / dpr);
    manager.draw(ctx, canvas, false, still);
}

async function preview(mode = 'still') {
    stopPreview();
    const edits = draft().cuts.map(cut => cut.data);
    if (!edits.length) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
    }
    const token = requestId;
    const play = mode !== 'still';
    const display = new ADVManager({ routeId: playlist.routeId, audio: play && mode !== 'weather' && $('audio').checked });
    display.holdCut = mode === 'weather' || mode === 'single' && (advPortraitExitFrames(edits[selected]) > 0 || ['flightExitRight', 'flightApproach', 'flightRecede', 'missilePass', 'fortressRise', 'flightEnterLeft', 'fortressBlast', 'fortressCollapse'].includes(edits[selected].effect));
    display.setAutoPlay(mode === 'sequence' && $('preview-auto').checked);
    display.assets = thumbnails.assets;
    display.imageRequests = thumbnails.imageRequests;
    manager = display;
    if (play) {
        playing = true;
        weatherPreview = mode === 'weather';
        if (weatherPreview) $('weather-play').textContent = '環境演出を停止';
        $('play').textContent = '停止';
        $('play').setAttribute('aria-label', '停止');
        if (display.audio && !audioReady) {
            soundManager.init();
            audioReady = true;
        }
    }
    const relevant = mode === 'sequence' ? edits.slice(selected) : [edits[selected]];
    const assets = relevant.flatMap(cut => [
        cut.bg, cut.maskBg, cut.impactSprite, cut.herbSprite, cut.character, cut.character2, cut.character3, cut.item, ...advFlightSuffixes.map(suffix => cut['flightSprite' + suffix]), cut.cloudSprite,
        cut.flyby && 'hiragi_jiki.webp', (cut.missileTurn || cut.effect === 'missilePass') && 'hir_enemy_missile.webp'
    ]).filter(name => name && name !== 'red');
    const layouts = advDialogueLayouts(edits, playlist.routeId);
    for (const actors of layouts.slice(selected, selected + relevant.length)) {
        for (const actor of actors) if (actor.listening) assets.push(actor.key);
    }
    await display.loadImages(assets);
    if (token !== requestId) return;
    const startIndex = selected;
    if (display.audio && !edits[selected].bgm) {
        const lastBgm = edits.slice(0, selected).findLast(cut => cut.bgm)?.bgm;
        if (lastBgm && lastBgm !== 'stop') soundManager.playBGM(lastBgm);
    }
    const rendered = mode === 'sequence' ? edits : edits.slice(0, startIndex + 1);
    display.start(rendered, () => {
        if (token === requestId && playing) selectCut(mode === 'sequence' ? edits.length - 1 : startIndex);
    }, selected);
    display.dialogueLayouts = layouts;
    if (!play) {
        drawPreview(true);
        return;
    }
    const interval = 1000 / 60;
    let nextFrame;
    let lastPage = 0;
    let lastIndex = selected;
    let cutStarted;
    function advance(time) {
        if (token !== requestId || !display.isActive) return;
        frameId = requestAnimationFrame(advance);
        if (nextFrame !== undefined && time + 0.5 < nextFrame) return;
        nextFrame = Math.max(time - interval, nextFrame ?? time) + interval;
        cutStarted ??= time;
        if (display.index !== lastIndex) {
            cutStarted = time;
            lastIndex = display.index;
            selected = lastIndex;
            updateSelection();
            renderFields();
        }
        const cut = edits[display.index];
        drawPreview(false);
        if (token !== requestId || display.index !== lastIndex) return;
        if (lastPage !== display.page) {
            lastPage = display.page;
            cutStarted = time;
        }
        const duration = advEffectFrames(cut);
        if (mode === 'single' && !display.holdCut && !advBackgroundOnly(cut) && display.pageCount === 1 && time - cutStarted >= (duration + (cut.delay ?? 0)) * interval + 330) selectCut(startIndex);
    }
    frameId = requestAnimationFrame(advance);
}

function selectCut(index) {
    typing = null;
    selected = index;
    const cut = selectedCut()?.data;
    const currentSlot = $('character-slot').value;
    if (currentSlot === 'main-portrait' || isFlightSlot(currentSlot)) {
        const firstFlight = advFlightSuffixes.find(suffix => cut?.['flightSprite' + suffix]);
        const preserveFlight = isFlightSlot(currentSlot) && cut?.['flightSprite' + flightSuffix()];
        setCharacterSlot(preserveFlight ? currentSlot : firstFlight !== undefined && !cut.character
            ? flightSlotValue(firstFlight) : 'main-portrait');
    }
    void preview();
    updateSelection();
    renderFields();
}

function remember(group) {
    if (!group || group !== typing) {
        history.push({ sceneId: playlist.id, index: selected, draft: draft() });
        if (history.length > 75) history.shift();
    }
    typing = group;
}

function storeDraft(data) {
    drafts.set(playlist.id, data);
    setStatus();
}

function edit(values, redrawFields = true, group = null) {
    const current = draft();
    const row = current.cuts[selected];
    if (!row) return;
    const data = { ...row.data };
    for (const [key, value] of Object.entries(values)) {
        if (value === null) delete data[key];
        else data[key] = value;
    }
    if (Object.entries(values).every(([key, value]) => (row.data[key] ?? null) === value)) return;
    remember(group);
    const cuts = current.cuts.slice();
    cuts[selected] = { ...row, data };
    storeDraft({ ...current, cuts });
    void preview();
    cutList.children[selected].firstChild.textContent = cutText(cuts[selected], selected);
    $('cut-picker').options[selected].textContent = cutText(cuts[selected], selected).slice(0, 43);
    updateSelection();
    if (redrawFields) renderFields();
    else {
        showSpeakerColor(data.speaker ?? '');
        for (const slot of slots) {
            if (!slot.grid.childElementCount) void showExpressions(slot, data['character' + slot.suffix], data['spriteIndex' + slot.suffix] ?? 0);
        }
    }
}

function replaceCuts(cuts, index) {
    remember(null);
    storeDraft({ ...draft(), cuts });
    selected = index;
    renderCutList();
    selectCut(index);
    $('cut-tools').open = false;
}

function insertCut(before, duplicate = false) {
    const cuts = draft().cuts.slice();
    const previous = selectedCut()?.data ?? {};
    const { bg, character, character2, spriteIndex, spriteIndex2, isRight, characterPosition, characterPosition2, character3, characterPosition3, spriteIndex3, characterFlip, characterFlip2, characterFlip3 } = previous;
    const layout = { bg, character, character2, spriteIndex, spriteIndex2, isRight, characterPosition, characterPosition2, character3, characterPosition3, spriteIndex3, characterFlip, characterFlip2, characterFlip3 };
    // Newly inserted dialogue keeps the sky and flight actor unless it has just left.
    const flightFields = advFlightSuffixes.flatMap(suffix => ['flightSprite', ...flightLayoutFields].map(field => field + suffix));
    for (const key of [...flightFields, 'cloudSprite', 'cloudReverse', 'cloudPlateStill', 'weather', 'weatherStrength']) {
        if (previous[key] !== undefined) layout[key] = previous[key];
    }
    if (!before && ['flightExitRight', 'flightRecede'].includes(previous.effect)) {
        const exited = advFlightEffectSuffix(previous);
        for (const key of ['flightSprite', ...flightLayoutFields]) delete layout[key + exited];
    }
    if (!before && advPortraitExitFrames(previous)) {
        for (const actor of advPortraitActors(previous, playlist.routeId)) {
            const suffix = actor.suffix;
            if (actor.exit) {
                for (const key of ['character', 'spriteIndex', 'characterPosition', 'characterFlip']) delete layout[key + suffix];
            } else {
                layout['characterPosition' + suffix] = actor.position;
            }
        }
    }
    const data = duplicate ? { ...previous } : Object.fromEntries(Object.entries(layout).filter(([, value]) => value !== undefined));
    const index = Math.max(0, selected + (before ? 0 : 1));
    cuts.splice(index, 0, { id: newCutId(), data, note: '' });
    replaceCuts(cuts, index);
}

function selectRoute() {
    const options = [...scenes.values()].filter(scene => scene.routeId === route.value)
        .map(scene => new Option(scene.label, scene.id));
    scenePicker.replaceChildren(...options);
    selectScene();
}

function selectScene() {
    playlist = scenes.get(scenePicker.value);
    selected = draft().cuts.length ? 0 : -1;
    renderCutList();
    selectCut(selected);
}

function download(name, type, content) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function validateCut(cut, original) {
    if (!cut || typeof cut !== 'object' || Array.isArray(cut)) throw Error('コマの内容を読み込めません。');
    for (const [key, value] of Object.entries(cut)) {
        if (Object.is(original[key], value)) continue;
        let valid;
        if (Object.hasOwn(choices, key)) valid = choices[key].has(value);
        else if (Object.hasOwn(ranges, key)) {
            const [min, max] = ranges[key];
            valid = Number.isInteger(value) && value >= min && value <= max;
        } else if (/^characterExit[23]?$/.test(key)) {
            valid = ['left', 'right', 'stripes'].includes(value);
        } else if (/^characterExitFrames[23]?$/.test(key)) {
            valid = Number.isInteger(value) && value >= 6 && value <= 900;
        } else if (/^spriteIndex[23]?$/.test(key)) {
            const portrait = cut[key.replace('spriteIndex', 'character')];
            const { rows, cols } = advPortraitGrid(portrait);
            valid = Boolean(portrait) && Number.isInteger(value) && value >= 0 && value < (cut[key.replace('spriteIndex','character')]==='amelia.webp'?advAmeliaPortraits.length:rows*cols);
        } else if (checkFields.includes(key) || key === 'isRight' || /^characterFlip[23]?$/.test(key)) valid = typeof value === 'boolean';
        else valid = ['speaker', 'text', 'place', 'time'].includes(key) && typeof value === 'string';
        if (!valid) throw Error('計画書の「' + (Object.hasOwn(fieldNames, key) ? fieldNames[key] : key) + '」に使えない値があります。');
    }
}

function openCut(sceneId, index) {
    const scene = scenes.get(sceneId);
    route.value = scene.routeId;
    selectRoute();
    scenePicker.value = scene.id;
    selectScene();
    selectCut(Math.min(index, draft().cuts.length - 1));
}

// Tap the still preview to review every page without changing the selected cut.
canvas.addEventListener('click', () => {
    if (!manager?.isActive) return;
    if (playing) {
        if (weatherPreview) { selectCut(selected); return; }
        manager.next();
        return;
    }
    if (manager.pageCount < 2) return;
    manager.page = (manager.page + 1) % manager.pageCount;
    drawPreview(true);
});
$('preview-auto').addEventListener('change', () => {
    if (playing && !weatherPreview) manager.setAutoPlay($('preview-auto').checked);
});
route.addEventListener('change', selectRoute);
scenePicker.addEventListener('change', selectScene);
$('cut-picker').addEventListener('change', event => selectCut(event.target.selectedIndex));
$('previous').addEventListener('click', () => selectCut(selected - 1));
$('next').addEventListener('click', () => {
    if (!playing || weatherPreview || !manager?.isActive || manager.currentScenario.length !== draft().cuts.length) selectCut(selected + 1);
    else manager.next();
});
$('play').addEventListener('click', () => playing ? selectCut(selected) : void preview('sequence'));
$('play-cut').addEventListener('click', () => void preview('single'));
$('weather-play').addEventListener('click', () => weatherPreview ? selectCut(selected) : void preview('weather'));
$('audio').addEventListener('change', () => { if (playing) selectCut(selected); });
speakerChoice.addEventListener('change', () => {
    if (speakerChoice.value) edit({ speaker: speakerChoice.value });
    else $('speaker').focus();
});
for (const key of ['speaker', 'text']) {
    $(key).addEventListener('input', event => edit({ [key]: event.target.value }, false, key));
    $(key).addEventListener('blur', () => { typing = null; });
}
for (const key of selectFields) $(key).addEventListener('change', () => edit({ [key]: $(key).value || null }));
for (const key of checkFields) $(key).addEventListener('change', () => edit({ [key]: $(key).checked }));
for (const key of numericFields) $(key).addEventListener('change', () => {
    const input = $(key);
    const value = input.valueAsNumber;
    const [min, max] = ranges[key];
    edit({ [key]: Number.isNaN(value) ? null : Math.round(Math.max(min, Math.min(max, value * (key === 'effectFrames' ? 60 : 1)))) });
    renderFields();
});

$('character-slot').addEventListener('change', event => {
    setCharacterSlot(event.target.value);
});
$('flightSprite').addEventListener('change', () => editFlight($('flightSprite').value));
for (const field of flightLayoutFields) {
    $(field).addEventListener('change', () => {
        const key = field + flightSuffix();
        const value = $(field).valueAsNumber;
        const [min,max] = ranges[key];
        edit({ [key]: Number.isNaN(value) ? null : Math.round(Math.max(min,Math.min(max,value))) });
        showFlightExpressions();
    });
}
for (const button of $('flight-position-presets').querySelectorAll('[data-flight-x]')) {
    button.addEventListener('click', () => edit({ ['flightX' + flightSuffix()]: Number(button.dataset.flightX) }));
}
$('flight-auto-layout').addEventListener('click', () => edit(Object.fromEntries(flightLayoutFields.map(field => [field + flightSuffix(), null]))));
$('flightEffectTarget').addEventListener('change', () => edit({ flightEffectTarget: $('flightEffectTarget').value ? Number($('flightEffectTarget').value) : null }));
$('flight-motion-preview').addEventListener('click', () => void preview('single'));
$('insert-before').addEventListener('click', () => insertCut(true));
$('insert-after').addEventListener('click', () => insertCut(false));
$('duplicate').addEventListener('click', () => insertCut(false, true));
$('delete').addEventListener('click', () => {
    const cuts = draft().cuts.filter((_, index) => index !== selected);
    replaceCuts(cuts, Math.min(selected, cuts.length - 1));
});
$('reset').addEventListener('click', () => {
    const originalIndex = Number(selectedCut().id.split('/').at(-1)) - 1;
    const cuts = draft().cuts.slice();
    cuts[selected] = { ...cuts[selected], data: playlist.cuts[originalIndex] };
    replaceCuts(cuts, selected);
});
$('undo').addEventListener('click', () => {
    const previous = history.pop();
    if (!previous) return;
    drafts.set(previous.sceneId, previous.draft);
    setStatus();
    openCut(previous.sceneId, previous.index);
});
for (const id of ['cut-note', 'scene-note']) {
    $(id).addEventListener('input', event => {
        remember(id);
        const note = event.target.value;
        const current = draft();
        if (id === 'scene-note') storeDraft({ ...current, note });
        else {
            const cuts = current.cuts.slice();
            cuts[selected] = { ...cuts[selected], note };
            storeDraft({ ...current, cuts });
        }
        updateSelection();
    });
    $(id).addEventListener('blur', () => { typing = null; });
}
$('fields').addEventListener('submit', event => event.preventDefault());
$('backgrounds').addEventListener('click', () => {
    const dialog = $('background-dialog');
    const gallery = $('background-gallery');
    if (!gallery.childElementCount) {
        for (const key of ['', ...[...backgrounds].sort()]) {
            const button = document.createElement('button');
            button.type = 'button';
            if (key && key !== 'red') {
                const thumb = document.createElement('img');
                thumb.alt = '';
                thumb.loading = 'lazy';
                thumb.src = 'img/' + key + (key === 'hir_sokolov.webp' ? '?v=4' : key === 'hir_sokolov_shadow.webp' ? '?v=2' : '');
                button.append(thumb);
            }
            button.append(key === 'red' ? '赤画面' : key || '背景なし');
            button.addEventListener('click', () => {
                dialog.close();
                edit({ bg: key || null });
            });
            gallery.append(button);
        }
    }
    dialog.showModal();
});
const effectDialog = $('effect-dialog');
const effectGallery = $('effect-gallery');
let galleryGeneration = 0;
effectDialog.addEventListener('close', () => { if (!effectDialog.open) galleryGeneration++; });
function galleryCard(label, key, selectedValue, onSelect) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.value = key;
    button.setAttribute('aria-pressed', String(key === selectedValue));
    const thumb = document.createElement('canvas');
    thumb.width = 200; thumb.height = 120;
    thumb.setAttribute('aria-hidden','true');
    const title = document.createElement('span');
    title.textContent = label;
    button.append(thumb, title);
    button.addEventListener('click', () => {
        effectDialog.close();
        onSelect(key);
    });
    effectGallery.append(button);
    return thumb;
}
function galleryPlate(context, image, width, height, red = false) {
    const gradient = context.createLinearGradient(0,0,0,height);
    gradient.addColorStop(0,'#20354a'); gradient.addColorStop(1,'#7899ae');
    context.fillStyle = red ? '#aa0000' : gradient;
    context.fillRect(0,0,width,height);
    if (image?.naturalWidth) {
        const scale = Math.max(width/image.width,height/image.height);
        const w=image.width*scale,h=image.height*scale;
        context.drawImage(image,(width-w)/2,(height-h)/2,w,h);
    }
}
async function showWeatherGallery() {
    const cut = { ...selectedCut().data };
    const token = ++galleryGeneration;
    $('effect-title').textContent = '環境演出を画像で選ぶ';
    $('effect-hint').textContent = '現在の背景に強さ100%で重ねた見本です。';
    effectGallery.replaceChildren();
    const entries = [['','自動（'+weatherNames[window.IceVisuals.weatherType({bg:cut.bg})]+'）'], ...Object.entries(weatherNames)];
    const cards = entries.map(([key,label]) => [key,galleryCard(label,key,cut.weather ?? '',value=>edit({weather:value || null}))]);
    effectDialog.showModal();
    const render = () => {
        if (token !== galleryGeneration) return;
        for (const [key,thumb] of cards) {
            const surface=document.createElement('canvas');
            surface.width=350;surface.height=210;
            const context=surface.getContext('2d');
            galleryPlate(context, thumbnails.assets[cut.bg], surface.width,surface.height,cut.bg==='red');
            const sample={bg:cut.bg,weather:key||undefined};
            window.IceVisuals.weather(context,sample,0,0,surface.width,surface.height,80);
            thumb.getContext('2d').drawImage(surface,0,0,thumb.width,thumb.height);
        }
    };
    render();
    if (cut.bg && cut.bg !== 'red') { await thumbnails.loadImages([cut.bg]); render(); }
}
const effectExamples = new Map();
for (const scene of scenes.values()) for (const cut of scene.cuts) {
    if (cut.effect && !effectExamples.has(cut.effect)) effectExamples.set(cut.effect,{cut,routeId:scene.routeId});
}
function effectExample(effect) {
    const existing = effectExamples.get(effect);
    if (existing) return existing;
    return { routeId:'hiragi', cut: { bg:'bluesky.webp', character:'hiragi01.webp', spriteIndex:0,
        ...(effect ? {effect} : {}), speaker:'柊', text:'演出の見本' } };
}
async function drawEffectExample(thumb, effect, token) {
    const {cut:source,routeId} = effectExample(effect);
    const cut = {...source,advanceMode:'manual'};
    const names = [cut.bg,cut.maskBg,cut.impactSprite,cut.herbSprite,cut.character,cut.character2,cut.character3,cut.item,cut.cloudSprite,
        ...advFlightSuffixes.map(suffix=>cut['flightSprite'+suffix]),
        cut.flyby&&'hiragi_jiki.webp',(cut.missileTurn||effect==='missilePass')&&'hir_enemy_missile.webp'].filter(name=>name&&name!=='red');
    await thumbnails.loadImages(names);
    if(token!==galleryGeneration)return;
    const surface=document.createElement('canvas');
    const dpr=window.devicePixelRatio||1;
    surface.width=Math.round(360*dpr);surface.height=Math.round(640*dpr);
    const sc=surface.getContext('2d'), target=thumb.getContext('2d');
    const display=new ADVManager({routeId,audio:false});
    display.assets=thumbnails.assets;display.holdCut=true;display.start([cut],()=>{});
    const duration=advEffectFrames(cut);
    const f1 = ['flashWhite','flashRed','fadeFromBlack','fadeIn'].includes(effect) ? .04 : .12;
    const f2 = ['flashWhite','flashRed','fadeFromBlack','fadeIn'].includes(effect) ? .64 : .58;
    const frames=effect?[f1,f2]:[.4];
    // Crop only the game illustration, not dialogue or editor controls.
    for(const [index,fraction] of frames.entries()){
        const frame=Math.round(duration*fraction);
        display.visualTimer=display.cloudTimer=display.debrisTimer=frame;
        display.fadeTimer=display.bgEffectTimer=frame;
        sc.setTransform(dpr,0,0,dpr,0,0);
        sc.clearRect(0,0,360,640);
        display.draw(sc,surface,false,false);
        const tileW=thumb.width/frames.length;
        const sourceW=360*.96, sourceH=430;
        // Fit the entire sample scene in each tile (no cropping of animation endpoints).
        const scale=Math.min(tileW/sourceW,thumb.height/sourceH);
        const dw=sourceW*scale,dh=sourceH*scale;
        target.fillStyle='#101b27';target.fillRect(index*tileW,0,tileW,thumb.height);
        target.drawImage(surface,((360-sourceW)/2)*dpr,54*dpr,sourceW*dpr,sourceH*dpr,
            index*tileW+(tileW-dw)/2,(thumb.height-dh)/2,dw,dh);
    }
    display.isActive=false;clearTimeout(display.transitionTimeout);
}
async function showEffectGallery() {
    const token=++galleryGeneration;
    const current=selectedCut()?.data.effect??'';
    $('effect-title').textContent='演出を画像で選ぶ';
    $('effect-hint').textContent='ゲーム内の演出例です。選択しても現在の背景・立ち絵は変わりません。';
    effectGallery.replaceChildren();
    const cards=[['','演出なし'],...Object.entries(effectNames)].map(([key,label])=>[key,galleryCard(label,key,current,value=>edit({effect:value||null}))]);
    effectDialog.showModal();
    // Build samples progressively with a small bounded number of concurrent image loads.
    let nextCard=0;
    const worker=async()=>{
        while(token===galleryGeneration&&nextCard<cards.length){
            const [key,thumb]=cards[nextCard++];
            try { await drawEffectExample(thumb,key,token); }
            catch(error) { console.warn('演出見本:',key,error); }
            await new Promise(resolve=>requestAnimationFrame(resolve));
        }
    };
    await Promise.all([worker(),worker(),worker()]);
}
$('weather-images').addEventListener('click',()=>void showWeatherGallery());
$('effect-images').addEventListener('click',()=>void showEffectGallery());
const currentPlan = () => makePlan(GAME_VERSION, scenes, drafts);
$('export-plan').addEventListener('click', () => {
    $('plan-menu').open = false;
    download('RECAUSES_ADV_Plan.json', 'application/json', JSON.stringify(currentPlan(), null, 2));
});
$('export-markdown').addEventListener('click', () => {
    $('plan-menu').open = false;
    download('RECAUSES_ADV_Plan.md', 'text/markdown;charset=utf-8', toMarkdown(currentPlan(), scenes, sceneLabel, fieldNames));
});
$('open-plan').addEventListener('click', () => {
    $('plan-menu').open = false;
    $('plan-file').click();
});
$('plan-file').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    event.target.value = '';
    try {
        const plan = JSON.parse(await file.text());
        const imported = readPlan(plan, scenes, validateCut);
        const first = imported.entries().next().value;
        if (first) {
            for (const [id, data] of imported) {
                const scene = scenes.get(id);
                history.push({ sceneId: id, index: 0, draft: drafts.get(id) ?? originalDraft(scene) });
                drafts.set(id, data);
            }
            const [id, data] = first;
            const base = scenes.get(id);
            const firstEdit = data.cuts.findIndex((cut, index) => cut.note ||
                cut.id !== originalId(base, index) || Object.keys(cut.data).some(key => cut.data[key] !== base.cuts[index]?.[key]));
            openCut(id, Math.max(0, firstEdit));
        }
        setStatus('計画書を読み込みました。');
    } catch (error) {
        setStatus(error instanceof SyntaxError ? 'JSONを読み込めませんでした。' : error.message);
    }
});
window.addEventListener('pagehide', stopPreview);

selectTab($('tab-dialogue'));
route.value = 'hiragi';
selectRoute();
setStatus();
