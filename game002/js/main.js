import { GAME_VERSION, combatImages, fighterImages, imagesToPreload3D } from './config.js?v=0130';
import { soundManager } from './audio.js';
import * as ui from './ui.js';
import * as st from './soundtrack.js?v=ha52';
import './player_hiragi.js?v=ha52';

window.VER_MAIN = GAME_VERSION;

window.soundManager = soundManager; 

const getGlobal = (varName, fallback) => {
    try {
        const val = new Function(`return typeof ${varName} !== 'undefined' ? ${varName} : null;`)();
        return val !== null ? val : fallback;
    } catch(e) {
        return fallback;
    }
};

// --- グローバル変数 ---
let selectedCharId = 'igari';
window.selectedCharId = selectedCharId; 

let currentStage = 1;
window.currentStage = currentStage; 

let gameState = 'UI'; 
let transitionTimer = 0; 

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const advManager = new ADVManager();
window.advManager = advManager;
const autoButton = document.getElementById('adv-auto');
function setAuto(enabled) {
    advManager.setAutoPlay(enabled);
    autoButton.setAttribute('aria-pressed', String(enabled));
    autoButton.textContent = enabled ? 'AUTO ON' : 'AUTO OFF';
}
autoButton.addEventListener('click', () => setAuto(!advManager.autoPlay)); 

const sizeButton = document.getElementById('portrait-size');
const portraitSizes = [100, 115, 130, 145];
const sizeKey = 'recauses.portraitSize';
let portraitSize = 130;
try {
    const saved = Number(localStorage.getItem(sizeKey));
    if (portraitSizes.includes(saved)) portraitSize = saved;
} catch { /* Storage can be disabled. */ }
function applyPortraitSize() {
    advManager.portraitZoom = portraitSize / 100;
    sizeButton.textContent = "立ち絵サイズ";
}
applyPortraitSize();
sizeButton.addEventListener('click', () => {
    portraitSize = portraitSizes[(portraitSizes.indexOf(portraitSize) + 1) % portraitSizes.length];
    applyPortraitSize();
    try { localStorage.setItem(sizeKey, String(portraitSize)); } catch { /* Session only. */ }
});

let stgManager = null;
window.getBattleStage = () => stgManager;
let bgManager3D = null;
let dpr = window.devicePixelRatio || 1;
let gameLoopId;
let backgroundReady;
let stageRequest = 0;
let stageGuideSeen = false;
let stageGuideContinuation = null;

let lastFrameTime = performance.now();
const TARGET_FPS = 60;
const FRAME_INTERVAL = 1000 / TARGET_FPS;

// --- 画面遷移の外部公開 ---
window.changeScreen = function(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
    if(screenId) document.getElementById(screenId).classList.remove('hidden');
    
    const skipBtn = document.getElementById('skip-btn');
    if (skipBtn) {
        if (gameState.includes('ADV') || gameState.includes('DIALOGUE')) {
            skipBtn.classList.remove('hidden');
        } else {
            skipBtn.classList.add('hidden');
        }
    }
    ui.updateGameUI(gameState, selectedCharId, stgManager);
    if (screenId === 'char-select-screen') warmSelectedRoute();
    if (screenId === 'title-screen' || screenId === 'char-select-screen') {
        soundManager.stopBGM();
        soundManager.playBGM('title'); 
    }
};

window.openSoundtrack = function() {
    soundManager.stopBGM(); 
    window.changeScreen('soundtrack-screen');
    st.initSoundtrack(); 
};

window.closeSoundtrack = function() {
    st.forceStop(); 
    window.changeScreen('title-screen');
};

window.confirmCharacter = function() {
    if (selectedCharId === 'hiragi') {
        void window.startGame(1);
        return;
    }
    ui.initStageListTexts(selectedCharId);
    window.changeScreen('stage-select-screen'); 
};

window.skipADV = function() {
    if (gameState === 'MID_STG_ADV') {
        advManager.isActive = false;
        gameState = 'STG_PLAY';
        const skipBtn = document.getElementById('skip-btn');
        if (skipBtn) skipBtn.classList.add('hidden');
        if (advManager.onComplete) advManager.onComplete();
        return;
    }

    advManager.isActive = false;
    
    if (gameState === 'ADV' || gameState === 'PRE_STG_DIALOGUE') {
        if (!stgManager) {
            const charData = getGlobal('characters', []).find(c => c.id === selectedCharId);
            const stage = getGlobal('scenarios', {})[selectedCharId]?.[currentStage];
            stgManager = new STGManager(canvas, charData, stage?.stgId || 'kagami');
        }
        beginStageCombat();
    } else if (gameState === 'POST_STG_DIALOGUE' || gameState === 'ENDING_DIALOGUE') {
        gameState = 'STAGE_CLEAR_TEXT';
        transitionTimer = 90;
    } else {
        gameState = 'STAGE_START_TEXT';
        transitionTimer = 90;
    }
    
    const skipBtn = document.getElementById('skip-btn');
    if (skipBtn) skipBtn.classList.add('hidden');
};

function collectSceneImages(value) {
    if (typeof value === 'string') return /\.webp$/i.test(value) ? [value] : [];
    if (!value || typeof value !== 'object') return [];
    return Object.values(value).flatMap(collectSceneImages);
}

function prepareStage(charId, stageNum) {
    const route = getGlobal('scenarios', {})[charId];
    const stage = route?.[stageNum];
    if (!stage) return Promise.resolve();
    return advManager.loadImages([
        ...(stage.stgId === 'hiragi_briar' ? ['amelia_jiki','briar_wood','briar_cave','briar_bat','briar_moth','briar_iris','briar_wasp','briar_dragon','briar_elder0','briar_crag'].map(k=>k+'.webp') : []),
        'baku01.webp',
        ...(fighterImages[charId] || []),
        ...(combatImages[stage.stgId || 'kagami'] || []),
        ...collectSceneImages(stage),
        ...(stageNum === 1 ? collectSceneImages([route.opening, route.kagami_arrival]) : [])
    ]);
}

function warmSelectedRoute() {
    const route = getGlobal('scenarios', {})[selectedCharId];
    const demoImages = selectedCharId === 'igari' ? ['igari_jiki.webp']
        : selectedCharId === 'mamoru' ? ['jikishi.webp', 'sans.webp', 'shiki.webp']
        : selectedCharId === 'hiragi' ? fighterImages.hiragi : [];
    void advManager.loadImages([...demoImages, ...collectSceneImages(route?.opening)]);
}

function prepareBackground() {
    if (typeof THREE === 'undefined') return Promise.resolve();
    if (!backgroundReady) {
        backgroundReady = new Promise(resolve => {
            const manager = new BGManager3D('bgCanvas');
            manager.preload(imagesToPreload3D, () => {
                try {
                    manager.init();
                    bgManager3D = manager;
                    window.bgManager3D = manager;
                } catch (error) {
                    window._bgManagerInstance = null;
                    manager.canvas.hidden = true;
                    console.warn('3D背景を初期化できませんでした。', error);
                }
                resolve();
            });
        });
    }
    return backgroundReady;
}

window.startGame = async function(stageNum) {
    const request = ++stageRequest;
    const loadingBack = document.getElementById('loading-back');
    loadingBack.textContent = selectedCharId === 'hiragi'
        ? 'キャラクター選択に戻る'
        : 'ステージ選択に戻る';
    gameState = 'LOADING';
    window.changeScreen('loading-screen');
    loadingBack.focus();
    const coast = selectedCharId === 'hiragi' && stageNum === 1 && typeof THREE !== 'undefined'
        ? import('./hiragi-coast.js?v=0125').then(m => m.preload()).catch(() => null)
        : null;
    await Promise.all([selectedCharId === 'hiragi' && stageNum === 3 ? Promise.race([window.BriarView.preload(),new Promise(resolve=>setTimeout(resolve,5000))]) : null, selectedCharId === 'hiragi' && stageNum === 2 ? window.IceVisuals.preload() : null, prepareStage(selectedCharId, stageNum), prepareBackground(), coast && Promise.race([coast, new Promise(resolve => setTimeout(resolve, 6500))])]);
    if (request !== stageRequest) return;
    if (selectedCharId === 'hiragi' && !getGlobal('scenarios', {}).hiragi?.[stageNum]?.stgId) {
        gameState = 'UI';
        window.changeScreen('char-select-screen');
        return;
    }
    if (selectedCharId === 'hiragi' && stageNum === 1) bgManager3D?.prepareHiragiCity(advManager.assets);
    executeStart(stageNum);
};

function showStageGuide(continuation) {
    stageGuideContinuation = continuation;
    gameState = 'STAGE_GUIDE';
    document.getElementById('stage-guide-bomb').hidden = !['igari', 'mamoru', 'hiragi'].includes(selectedCharId);
    window.changeScreen('stage-guide-screen');
    document.getElementById('stage-guide-start').focus();
}

function enterStagePlay() {
    gameState = 'STG_PLAY';
    soundManager.playBGM(`stage_${stgManager.stgId}`);
    void prepareStage(selectedCharId, currentStage + 1);
}

function beginStageCombat() {
    document.getElementById('skip-btn').classList.add('hidden');
    if (currentStage === 1 && !stageGuideSeen) {
        showStageGuide(beginStageCombat);
        return;
    }
    if (stgManager?.introFlightComplete) {
        stgManager.player.isEntering = false;
        enterStagePlay();
        return;
    }
    gameState = 'STAGE_START_TEXT';
    transitionTimer = 90;
}

function startPreStageDialogue(stageData) {
    gameState = 'PRE_STG_DIALOGUE';
    document.getElementById('skip-btn')?.classList.remove('hidden');
    advManager.start(stageData.pre_stg || [], beginStageCombat);
}

// Use the live stage renderer while holding the gameplay clock, enemies,
// shooting and input. Only the scenic camera advances during this prelude.
function startStageFlightIntro(stageData) {
    stgManager.introFlightTotal = Math.max(1, Math.round(stageData.flightIntroFrames));
    stgManager.introTravelFrames = 0;
    stgManager.player.isEntering = false;
    gameState = 'STG_FLIGHT_INTRO';
    document.getElementById('skip-btn')?.classList.add('hidden');
    soundManager.playBGM(`stage_${stgManager.stgId}`);
}

function handleStageFlightIntro() {
    const stg = stgManager;
    const w = canvas.width / dpr, h = canvas.height / dpr;
    const t = stg.introTravelFrames / stg.introFlightTotal;
    stg.player.x = w / 2;
    stg.player.y = h * .80 - Math.min(h * .075, 45) * Math.sin(Math.PI * t);
    stg.draw(ctx, false);
    stg.introTravelFrames++;
    if (stg.introTravelFrames >= stg.introFlightTotal) {
        stg.player.x = w / 2;
        stg.player.y = h * .80;
        stg.introFlightComplete = true;
        startPreStageDialogue(getGlobal('scenarios', {})[selectedCharId][currentStage]);
    }
}

function init() {
    const safeChars = getGlobal('characters', []);
    
    ui.initCharSelect(safeChars, selectedCharId, (id) => {
        selectedCharId = id;
        window.selectedCharId = id; 
        ui.updatePreview(safeChars, selectedCharId);
        warmSelectedRoute();
    });
    
    ui.createBombButton(() => {
        if (stgManager && gameState === 'STG_PLAY') stgManager.triggerBomb();
    });

    ui.createMuteButton(() => {
        return soundManager.toggleMute();
    });

    st.initSoundtrack();
    
    ui.showGameVersion(GAME_VERSION);
    
    resizeCanvas();

    soundManager.init();
    soundManager.bgm.stage_hiragi_briar=soundManager.bgm.stage_hiragi;
    soundManager.bgm.boss_hiragi_briar=soundManager.bgm.boss_hiragi;
    ui.updatePreview(safeChars, selectedCharId);
    ui.initStageListTexts(selectedCharId);
    soundManager.playBGM('title');

    document.getElementById('loading-back').addEventListener('click', () => {
        stageRequest++;
        gameState = 'UI';
        window.changeScreen(selectedCharId === 'hiragi' ? 'char-select-screen' : 'stage-select-screen');
    });
    document.getElementById('stage-guide-start').addEventListener('click', () => {
        stageGuideSeen = true;
        const resume = stageGuideContinuation || beginStageCombat;
        stageGuideContinuation = null;
        window.changeScreen('');
        resume();
    });
}

function resizeCanvas() {
    dpr = window.devicePixelRatio || 1;
    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
    canvas.width = width * dpr; canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const bgCanvas = document.getElementById('bgCanvas');
    if (bgCanvas) {
        bgCanvas.style.width = width + 'px'; bgCanvas.style.height = height + 'px';
        bgCanvas.width = width * dpr; bgCanvas.height = height * dpr;
        if (bgManager3D && bgManager3D.renderer) {
            bgManager3D.renderer.setSize(width, height, false);
            bgManager3D.camera.aspect = width / height;
            bgManager3D.camera.updateProjectionMatrix();
        }
    }
}

function executeStart(stageNum) {
    gameState = 'UI';
    window.changeScreen(''); 
    const skipBtn = document.getElementById('skip-btn');
    if (skipBtn) skipBtn.classList.remove('hidden');

    currentStage = stageNum;
    window.currentStage = currentStage;
    bgManager3D?.setStage(stageNum);

    stgManager = null;

    const safeChars = getGlobal('characters', []);
    const safeScenarios = getGlobal('scenarios', {});

    const charData = safeChars.find(c => c.id === selectedCharId);
    const charScenario = safeScenarios[selectedCharId];

    if (!charScenario || Object.keys(charScenario).length === 0) {
        alert(`【エラー】\nシナリオデータが読み込まれていません！`);
        window.changeScreen('title-screen');
        return;
    }

    if (stageNum === 1) {
        if (!charScenario['opening'] || !charScenario[1]) {
            alert(`【エラー】第1話のデータがありません。`);
            window.changeScreen('title-screen');
            return;
        }

        const stageData = charScenario[currentStage];
        const startOpening = () => {
            gameState = 'ADV';
            window.changeScreen('');
            advManager.start(charScenario['opening'], () => {
                const stgId = stageData.stgId || 'kagami';
                stgManager = new STGManager(canvas, charData, stgId);
                if (stageData.flightIntroFrames > 0) {
                    startStageFlightIntro(stageData);
                    return;
                }
                gameState = 'ADV';
                advManager.start(charScenario['kagami_arrival'] || [], () => {
                    gameState = 'ADV';
                    advManager.start(stageData.adv || [], () => startPreStageDialogue(stageData));
                });
            });
            cancelAnimationFrame(gameLoopId);
            lastFrameTime = performance.now();
            loop();
        };
        if (stageData.flightIntroFrames > 0 && !stageGuideSeen) showStageGuide(startOpening);
        else startOpening();

    } else {
        const stageData = charScenario[currentStage];
        if (!stageData) {
            alert(`【エラー】ステージ ${currentStage} のデータがありません。`);
            window.changeScreen('title-screen');
            return;
        }

        const stgId = stageData.stgId || 'kagami';
        stgManager = new STGManager(canvas, charData, stgId);
        
        gameState = 'ADV';
        advManager.start(stageData.adv || [], () => {
            gameState = 'PRE_STG_DIALOGUE';
            if (skipBtn) skipBtn.classList.remove('hidden');
            advManager.start(stageData.pre_stg || [], () => {
                beginStageCombat();
            });
        });
        cancelAnimationFrame(gameLoopId);
        lastFrameTime = performance.now();
        loop();
    }
}

// --- 入力制御 ---
let activeTouchId = null; 
let touchX = 0, touchY = 0, isTouching = false;

canvas.addEventListener('click', () => {
    if (['ADV', 'PRE_STG_DIALOGUE', 'MID_STG_ADV', 'POST_STG_DIALOGUE', 'ENDING_DIALOGUE'].includes(gameState)) {
        advManager.next();
    }
});

canvas.addEventListener('pointermove', e => {
    if (selectedCharId !== 'hiragi' || e.pointerType !== 'mouse' || gameState !== 'STG_PLAY') return;
    const rect = canvas.getBoundingClientRect();
    stgManager.player.x = e.clientX - rect.left;
    stgManager.player.y = e.clientY - rect.top;
});

canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    if (gameState === 'ADV' || gameState === 'PRE_STG_DIALOGUE' || gameState === 'POST_STG_DIALOGUE' || gameState === 'ENDING_DIALOGUE' || gameState === 'MID_STG_ADV') {
        advManager.next();
        return;
    }
    if (gameState === 'STG_PLAY' && !isTouching) {
        const touch = e.changedTouches[0];
        activeTouchId = touch.identifier;
        isTouching = true;
        touchX = touch.clientX;
        touchY = touch.clientY;
    }
}, { passive: false });

canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    if (gameState === 'STG_PLAY' && isTouching) {
        for (let i = 0; i < e.changedTouches.length; i++) {
            const touch = e.changedTouches[i];
            if (touch.identifier === activeTouchId) {
                let dx = touch.clientX - touchX;
                let dy = touch.clientY - touchY;
                
                if (dx > 40) dx = 40; if (dx < -40) dx = -40;
                if (dy > 40) dy = 40; if (dy < -40) dy = -40;

                stgManager.player.x += dx * 1.2;
                stgManager.player.y += dy * 1.2;
                touchX = touch.clientX;
                touchY = touch.clientY;
                break;
            }
        }
    }
}, { passive: false });

canvas.addEventListener('touchend', e => {
    for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchId) {
            isTouching = false;
            activeTouchId = null;
            break;
        }
    }
});
canvas.addEventListener('touchcancel', e => {
    for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === activeTouchId) {
            isTouching = false;
            activeTouchId = null;
            break;
        }
    }
});

// ==========================================
// メインループから呼び出す各状態の関数群
// ==========================================

function handleStageStartText() {
    stgManager.draw(ctx);
    ui.drawCenterText(ctx, canvas, dpr, `STAGE ${currentStage} START`, '#fff');
    transitionTimer--;
    if (transitionTimer <= 0) gameState = 'STG_ENTER';
}

function handleStgEnter() {
    stgManager.draw(ctx);
    if (stgManager.updateEntrance()) {
        enterStagePlay();
    }
}

function handleStgPlay() {
    const status = stgManager.updateGameplay();
    stgManager.draw(ctx);
    
    if (status === 'GAMEOVER') {
        gameState = 'UI';
        
        const savedPower = stgManager.player.powerLevel;
        const savedBombs = stgManager.player.bombs;
        const savedScore = stgManager.player.score;

        stgManager = null; 
        soundManager.stopBGM(); 
        soundManager.playBGM('gameover');
        
        const resTitle = document.getElementById('result-title');
        if(resTitle) {
            resTitle.innerText = "GAME OVER";
            resTitle.style.color = "#ff3366";
        }
        
        ui.setupGameOverButtons(
            () => { 
                window.globalPlayerState = { powerLevel: savedPower, bombs: savedBombs, score: savedScore };
                window.startGame(currentStage);
            },
            () => { 
                window.globalPlayerState = { powerLevel: 0, bombs: 3, score: 0 };
                window.startGame(currentStage);
            },
            () => { 
                window.globalPlayerState = { powerLevel: 0, bombs: 3, score: 0 };
                window.changeScreen('title-screen');
            }
        );

        window.changeScreen('result-screen');
    } else if (status === 'STAGE_CLEAR') {
        gameState = 'POST_STG_DIALOGUE';
        soundManager.stopBGM();
        if (stgManager.stgId !== 'hiragi_city') soundManager.playBGM('relax');
        
        const skipBtn = document.getElementById('skip-btn');
        if (skipBtn) skipBtn.classList.remove('hidden');
        
        const safeScenarios = getGlobal('scenarios', {});
        const charScenario = safeScenarios[selectedCharId];
        const postData = (charScenario && charScenario[currentStage]) ? (charScenario[currentStage].post_stg || []) : [];
        
        advManager.start(postData, () => {
            const endingData = (charScenario && charScenario[currentStage]) ? (charScenario[currentStage].ending || []) : [];
            if (endingData.length > 0) {
                gameState = 'ENDING_DIALOGUE';
                advManager.start(endingData, () => {
                    gameState = 'STAGE_CLEAR_TEXT';
                    transitionTimer = 90; 
                    if (skipBtn) skipBtn.classList.add('hidden');
                });
            } else {
                gameState = 'STAGE_CLEAR_TEXT';
                transitionTimer = 90; 
                if (skipBtn) skipBtn.classList.add('hidden');
            }
        });
    }
}

function handleStageClearText() {
    const ruins = stgManager?.stgId === 'hiragi_city' && advManager.assets['hir_fortress_ruins.webp'];
    if (['hiragi_ice','hiragi_briar'].includes(stgManager?.stgId)) {
        stgManager.config.drawBackground(stgManager, ctx, canvas.width/dpr, canvas.height/dpr);
    } else if (ruins?.naturalWidth) {
        const w = canvas.width / dpr, h = canvas.height / dpr;
        const scale = Math.max(w / ruins.width, h / ruins.height);
        ctx.drawImage(ruins, (w - ruins.width * scale) / 2, (h - ruins.height * scale) / 2, ruins.width * scale, ruins.height * scale);
        ctx.fillStyle = 'rgba(5,8,14,.31)';
        ctx.fillRect(0, 0, w, h);
    } else stgManager.draw(ctx);
    ui.drawCenterText(ctx, canvas, dpr, `STAGE ${currentStage} CLEAR`, '#00ffff');
    transitionTimer--;
    if (transitionTimer <= 0) {
        gameState = 'TRANSITION_FADE';
        transitionTimer = 60; 
    }
}

function handleTransitionFade() {
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
    transitionTimer--;
    if (transitionTimer <= 0) {
        
        const currentScore = stgManager && stgManager.player ? stgManager.player.score : 0;
        window.globalPlayerState = { powerLevel: 0, bombs: 3, score: currentScore };

        currentStage++;
        window.currentStage = currentStage; 

        const safeScenarios = getGlobal('scenarios', {});
        const charScenario = safeScenarios[selectedCharId];
        
        if (charScenario?.[currentStage]) {
            void window.startGame(currentStage);
        } else {
            gameState = 'UI';
            stgManager = null; 
            soundManager.playBGM('ending');
            
            const resTitle = document.getElementById('result-title');
            if (resTitle) {
                resTitle.innerHTML = selectedCharId === 'hiragi'
                    ? "STAGE 3 CLEAR!<br><span style='font-size:0.5em;color:#fff;'>つづく</span>"
                    : "ALL CLEAR!<br><br><span style='font-size:0.5em;color:#fff;'>制作 komarinet<br>thank you for playing</span>";
                resTitle.style.color = "#00ffff";
            }
            if (ui.resetResultButtons) ui.resetResultButtons(); 
            
            window.changeScreen('result-screen');
        }
    }
}

// --- メインループ ---
function loop(timestamp) {
    gameLoopId = requestAnimationFrame(loop);

    if (!timestamp) timestamp = performance.now();
    const elapsed = timestamp - lastFrameTime;

    if (elapsed < FRAME_INTERVAL) {
        return;
    }

    lastFrameTime = timestamp - (elapsed % FRAME_INTERVAL);

    const inEvent = advManager.isActive && (gameState.includes('ADV') || gameState.includes('DIALOGUE'));
    if (autoButton.hidden === inEvent) autoButton.hidden = sizeButton.hidden = !inEvent;
    if (!inEvent && advManager.autoPlay) setAuto(false);
    if (gameState === 'UI') return;
    
    ui.updateGameUI(gameState, selectedCharId, stgManager);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); 
    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr); 

    // ★追加: ステージ6（zonbi）の3D背景用アニメーションの更新フックを毎フレーム追加
    if (window.BGZonbiManager && window.BGZonbiManager.isActive) {
        window.BGZonbiManager.update(1 / 60);
    }

    switch (gameState) {
        case 'ADV':
            advManager.draw(ctx, canvas, false); 
            break;
            
        case 'STG_FLIGHT_INTRO':
            handleStageFlightIntro();
            break;

        case 'PRE_STG_DIALOGUE':
            if (stgManager?.introFlightComplete || ['hiragi_ice','hiragi_briar'].includes(stgManager?.stgId)) {
                advManager.draw(ctx, canvas, false);
                break;
            }
            // Other routes retain their existing transparent battle dialogue.
        case 'MID_STG_ADV':
            if (gameState === 'MID_STG_ADV' && ['hiragi_city', 'hiragi_ice', 'hiragi_briar'].includes(stgManager?.stgId)) {
                advManager.draw(ctx, canvas, false);
                break;
            }
            stgManager.draw(ctx);
            advManager.draw(ctx, canvas, true); 
            break;
            
        case 'STAGE_START_TEXT':
            handleStageStartText();
            break;
            
        case 'STG_ENTER':
            handleStgEnter();
            break;
            
        case 'STG_PLAY':
            handleStgPlay();
            break;
            
        case 'POST_STG_DIALOGUE':
            if (['hiragi_city', 'hiragi_ice', 'hiragi_briar'].includes(stgManager?.stgId)) {
                advManager.draw(ctx, canvas, false);
                break;
            }
            stgManager.draw(ctx); 
            advManager.draw(ctx, canvas, true); 
            break;

        case 'ENDING_DIALOGUE': 
            advManager.draw(ctx, canvas, false); 
            break;
            
        case 'STAGE_CLEAR_TEXT':
            handleStageClearText();
            break;
            
        case 'TRANSITION_FADE':
            handleTransitionFade();
            break;
    }
}

window.startMidStgADV = (scenarioData, onComplete) => {
    gameState = 'MID_STG_ADV';
    if(stgManager?.stgId==='hiragi_briar')document.getElementById('skip-btn')?.classList.remove('hidden');
    advManager.start(scenarioData, () => {
        if(stgManager?.stgId==='hiragi_briar')document.getElementById('skip-btn')?.classList.add('hidden');
        gameState = 'STG_PLAY';
        if (onComplete) onComplete();
    });
};

window.addEventListener('resize', resizeCanvas);
init();
