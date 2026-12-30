export const VER_SOUNDTRACK = "0.3.0"; // バージョン更新（追加された4曲をリストに登録しナンバリングを調整）

// サントラに表示する曲のリスト
const trackList = [
    { id: 'title', name: '01. Title Theme', src: 'bgm/title.ogg' },
    { id: 'relax', name: '02. Daily Life (Relax)', src: 'bgm/relax.ogg' },
    { id: 'dark', name: '03. Tension (Dark)', src: 'bgm/dark.ogg' },
    { id: 'stage_kagami', name: '04. Stage 1 - Reboot', src: 'bgm/stage_kagami.ogg' },
    { id: 'boss_kagami', name: '05. Boss - Kagami', src: 'bgm/boss_kagami.ogg' },
    { id: 'stage_hiragi', name: '06. Stage 2 - Jealous Witch', src: 'bgm/stage_hiragi.ogg' },
    { id: 'boss_hiragi', name: '07. Boss - Hiragi', src: 'bgm/boss_hiragi.ogg' },
    { id: 'stage_shiina', name: '08. Stage 3 - Chronos Mask', src: 'bgm/stage_shiina.ogg' },
    { id: 'boss_shiina', name: '09. Boss - Shiina', src: 'bgm/boss_shiina.ogg' },
    { id: 'stage_jingu', name: '10. Stage 4 - ZINN Company', src: 'bgm/stage_jingu.ogg' },
    { id: 'boss_jingu', name: '11. Boss - Jingu', src: 'bgm/boss_jingu.ogg' },
    { id: 'stage_godai', name: '12. Stage 5 - Dark Side of the Moon', src: 'bgm/stage_godai.ogg' },
    { id: 'boss_godai', name: '13. Boss - G.O.D.A.I.', src: 'bgm/boss_godai.ogg' },
    { id: 'stage_cap', name: '14. Stage 6 - Final', src: 'bgm/stage_cap.ogg' },
    { id: 'boss_cap', name: '15. Boss - Final', src: 'bgm/boss_cap.ogg' },
    { id: 'clear', name: '16. Stage Clear', src: 'bgm/clear.ogg' },
    { id: 'ending', name: '17. Ending Theme', src: 'bgm/ending.ogg' }, 
    { id: 'eiji', name: '18. Stage - Eiji', src: 'bgm/eiji.ogg' }, 
    { id: 'stage_invader', name: '19. Stage - Invader', src: 'bgm/stage_invader.ogg' },
    { id: 'stage_mind', name: '20. Stage - Mind', src: 'bgm/stage_mental.ogg' }, // ★追加
    { id: 'stage_zonbi', name: '21. Stage - Zombie', src: 'bgm/stage_zonbi.ogg' }, // ★追加
    { id: 'boss_zonbi', name: '22. Boss - Yamata no Orochi', src: 'bgm/boss_zonbi.ogg' }, // ★追加
    { id: 'boss_zonbi2', name: '23. Boss - Counterattack', src: 'bgm/boss_zonbi2.ogg' }, // ★追加
    { id: 'gameover', name: '24. Game Over', src: 'bgm/gameover.ogg' },
    { id: 'adv_hiragi_flight', name: '25. Blue Sky Rewrite', src: 'bgm/adv_hiragi_flight.ogg' },
    { id: 'adv_hiragi_love', name: '26. Departures', src: 'bgm/adv_hiragi_love.ogg' },
    { id: 'stage_hiragi_city', name: '27. Port City', src: 'bgm/stage_hiragi_city.ogg' },
    { id: 'boss_hiragi_city', name: '28. Iron Citadel', src: 'bgm/boss_hiragi_city.ogg' },
    { id: 'adv_control', name: '29. Control Room', src: 'bgm/adv_control.ogg' },
    { id: 'adv_arctic', name: '30. Whiteout', src: 'bgm/adv_arctic.ogg' },
    { id: 'stage_hiragi_ice', name: '31. Crystal Current', src: 'bgm/stage_hiragi_ice.ogg' },
    { id: 'boss_hiragi_ice', name: '32. Crown of Frost', src: 'bgm/boss_hiragi_ice.ogg' },
    { id: 'adv_witch_village', name: '33. Hidden Village', src: 'bgm/adv_witch_village.ogg' },
    { id: 'adv_amelia', name: '34. Sweet Poison', src: 'bgm/adv_amelia.ogg' },
    { id: 'stage_hiragi_briar', name: '35. Enchanted Forest', src: 'bgm/stage_hiragi_briar.ogg' },
    { id: 'stage_hiragi_cave', name: '36. Forbidden Depths', src: 'bgm/stage_hiragi_cave.ogg' },
    { id: 'boss_hiragi_briar', name: '37. Gelatinous Tyrant', src: 'bgm/boss_hiragi_briar.ogg' },
];

let currentAudio = null;
let currentIndex = 0;
let isPlaying = false;

// リピートモード: 'ALL_REPEAT'(全曲ループ), 'ONE_REPEAT'(1曲ループ), 'NO_REPEAT'(全曲再生して停止)
let playMode = 'ALL_REPEAT';

export function initSoundtrack() {
    const listDiv = document.getElementById('st-track-list');
    if (!listDiv) return;

    listDiv.innerHTML = '';
    trackList.forEach((track, index) => {
        const item = document.createElement('div');
        item.style.cssText = 'padding: 8px; cursor: pointer; border-bottom: 1px solid #333; transition: background 0.2s;';
        item.innerText = track.name;
        item.onclick = () => playTrack(index);
        item.id = `st-track-${index}`;
        listDiv.appendChild(item);
    });

    // ボタンのイベント紐付け
    document.getElementById('st-play-btn').onclick = togglePlay;
    document.getElementById('st-stop-btn').onclick = stopTrack;
    document.getElementById('st-prev-btn').onclick = playPrev;
    document.getElementById('st-next-btn').onclick = playNext;
    document.getElementById('st-mode-btn').onclick = toggleMode;

    updateUI();
}

function playTrack(index) {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.onended = null;
    }
    currentIndex = index;
    const track = trackList[currentIndex];
    
    // ゲーム本編とは独立したオーディオインスタンスを作成
    currentAudio = new Audio(track.src);
    
    currentAudio.play().then(() => {
        isPlaying = true;
        updateUI();
    }).catch(e => console.log(e));

    // 曲が終わった時の処理（モードに応じて分岐）
    currentAudio.onended = () => {
        if (playMode === 'ONE_REPEAT') {
            playTrack(currentIndex);
        } else if (playMode === 'ALL_REPEAT') {
            playNext();
        } else {
            if (currentIndex < trackList.length - 1) {
                playNext();
            } else {
                isPlaying = false;
                updateUI();
            }
        }
    };
}

function togglePlay() {
    if (!currentAudio && trackList.length > 0) {
        playTrack(currentIndex);
        return;
    }
    if (isPlaying) {
        currentAudio.pause();
        isPlaying = false;
    } else {
        currentAudio.play();
        isPlaying = true;
    }
    updateUI();
}

function stopTrack() {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
    }
    isPlaying = false;
    updateUI();
}

function playPrev() {
    currentIndex = (currentIndex - 1 + trackList.length) % trackList.length;
    playTrack(currentIndex);
}

function playNext() {
    currentIndex = (currentIndex + 1) % trackList.length;
    playTrack(currentIndex);
}

function toggleMode() {
    if (playMode === 'ALL_REPEAT') playMode = 'ONE_REPEAT';
    else if (playMode === 'ONE_REPEAT') playMode = 'NO_REPEAT';
    else playMode = 'ALL_REPEAT';
    updateUI();
}

function updateUI() {
    const titleLabel = document.getElementById('st-now-playing');
    const playBtn = document.getElementById('st-play-btn');
    const modeBtn = document.getElementById('st-mode-btn');

    if (titleLabel) {
        titleLabel.innerText = isPlaying ? `♪ ${trackList[currentIndex].name}` : (currentAudio ? `■ Paused: ${trackList[currentIndex].name}` : '--- SELECT TRACK ---');
    }

    if (playBtn) {
        playBtn.innerText = isPlaying ? '|| PAUSE' : '▶ PLAY';
        playBtn.style.color = isPlaying ? '#ff3366' : '#00ffff';
        playBtn.style.borderColor = isPlaying ? '#ff3366' : '#00ffff';
    }

    if (modeBtn) {
        if (playMode === 'ALL_REPEAT') modeBtn.innerText = 'MODE: ALL REPEAT';
        else if (playMode === 'ONE_REPEAT') modeBtn.innerText = 'MODE: 1-TRK REPEAT';
        else modeBtn.innerText = 'MODE: NO REPEAT';
    }

    // リストの色付け
    trackList.forEach((_, i) => {
        const item = document.getElementById(`st-track-${i}`);
        if (item) {
            if (i === currentIndex && (isPlaying || currentAudio)) {
                item.style.color = '#00ffff';
                item.style.fontWeight = 'bold';
                item.style.backgroundColor = 'rgba(0, 255, 255, 0.1)';
            } else {
                item.style.color = '#fff';
                item.style.fontWeight = 'normal';
                item.style.backgroundColor = 'transparent';
            }
        }
    });
}

export function forceStop() {
    stopTrack();
}
