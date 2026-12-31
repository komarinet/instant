export const VER_AUDIO = "0.6.0"; // バージョン更新（精神世界・ゾンビ山・オロチ戦のBGM4曲を追加）

export const soundManager = {
    bgm: {},
    se: {},
    currentBGM: null,
    isMuted: false, // ミュート状態管理

    init: function() {
        // --- UI・システム系 BGM ---
        this.bgm['title'] = new Audio('bgm/title.ogg');
        this.bgm['title'].loop = true;
        this.bgm['title'].volume = 0.4;

        this.bgm['gameover'] = new Audio('bgm/gameover.ogg');
        this.bgm['gameover'].loop = true;
        this.bgm['gameover'].volume = 0.4;

        this.bgm['clear'] = new Audio('bgm/clear.ogg');
        this.bgm['clear'].loop = true;
        this.bgm['clear'].volume = 0.4;

        // エンディング BGM
        this.bgm['ending'] = new Audio('bgm/ending.ogg');
        this.bgm['ending'].loop = true;
        this.bgm['ending'].volume = 0.4;

        // --- ADV（会話）パート用 BGM ---
        this.bgm['relax'] = new Audio('bgm/relax.ogg');
        this.bgm['relax'].loop = true;
        this.bgm['relax'].volume = 0.4;

        this.bgm['dark'] = new Audio('bgm/dark.ogg');
        this.bgm['dark'].loop = true;
        this.bgm['dark'].volume = 0.4;

        // --- STAGE 1: 各務 栞 ---
        this.bgm['stage_kagami'] = new Audio('bgm/stage_kagami.ogg');
        this.bgm['stage_kagami'].loop = true;
        this.bgm['stage_kagami'].volume = 0.4;

        this.bgm['boss_kagami'] = new Audio('bgm/boss_kagami.ogg');
        this.bgm['boss_kagami'].loop = true;
        this.bgm['boss_kagami'].volume = 0.4;

        // --- STAGE 2: 柊 千華 ---
        this.bgm['stage_hiragi'] = new Audio('bgm/stage_hiragi.ogg');
        this.bgm['stage_hiragi'].loop = true;
        this.bgm['stage_hiragi'].volume = 0.4;

        this.bgm['boss_hiragi'] = new Audio('bgm/boss_hiragi.ogg');
        this.bgm['boss_hiragi'].loop = true;
        this.bgm['boss_hiragi'].volume = 0.4;

        // --- STAGE 3: 椎名 護 ---
        this.bgm['stage_shiina'] = new Audio('bgm/stage_shiina.ogg');
        this.bgm['stage_shiina'].loop = true;
        this.bgm['stage_shiina'].volume = 0.4;

        this.bgm['boss_shiina'] = new Audio('bgm/boss_shiina.ogg');
        this.bgm['boss_shiina'].loop = true;
        this.bgm['boss_shiina'].volume = 0.4;

        // --- STAGE 4: 神宮寺 恒成 ---
        this.bgm['stage_jingu'] = new Audio('bgm/stage_jingu.ogg');
        this.bgm['stage_jingu'].loop = true;
        this.bgm['stage_jingu'].volume = 0.4;

        this.bgm['boss_jingu'] = new Audio('bgm/boss_jingu.ogg');
        this.bgm['boss_jingu'].loop = true;
        this.bgm['boss_jingu'].volume = 0.4;

        // --- STAGE 5: G・O・D・A・I ---
        this.bgm['stage_godai'] = new Audio('bgm/stage_godai.ogg');
        this.bgm['stage_godai'].loop = true;
        this.bgm['stage_godai'].volume = 0.4;

        this.bgm['boss_godai'] = new Audio('bgm/boss_godai.ogg');
        this.bgm['boss_godai'].loop = true;
        this.bgm['boss_godai'].volume = 0.4;

        // --- STAGE 6: FINAL ---
        this.bgm['stage_final'] = new Audio('bgm/stage_cap.ogg');
        this.bgm['stage_final'].loop = true;
        this.bgm['stage_final'].volume = 0.4;

        this.bgm['boss_final'] = new Audio('bgm/boss_cap.ogg');
        this.bgm['boss_final'].loop = true;
        this.bgm['boss_final'].volume = 0.4;

        // 衛二ステージ BGM
        this.bgm['eiji'] = new Audio('bgm/eiji.ogg');
        this.bgm['eiji'].loop = true;
        this.bgm['eiji'].volume = 0.4;
        
        // インベーダーステージ BGM
        this.bgm['stage_invader'] = new Audio('bgm/stage_invader.ogg');
        this.bgm['stage_invader'].loop = true;
        this.bgm['stage_invader'].volume = 0.4;

        // ★追加：精神世界ステージ BGM
        this.bgm['stage_mind'] = new Audio('bgm/stage_mental.ogg');
        this.bgm['stage_mind'].loop = true;
        this.bgm['stage_mind'].volume = 0.4;

        // ★追加：ゾンビ山・オロチ戦ステージ BGM
        this.bgm['stage_zonbi'] = new Audio('bgm/stage_zonbi.ogg');
        this.bgm['stage_zonbi'].loop = true;
        this.bgm['stage_zonbi'].volume = 0.4;

        this.bgm['boss_zonbi'] = new Audio('bgm/boss_zonbi.ogg');
        this.bgm['boss_zonbi'].loop = true;
        this.bgm['boss_zonbi'].volume = 0.4;

        this.bgm['boss_zonbi2'] = new Audio('bgm/boss_zonbi2.ogg');
        this.bgm['boss_zonbi2'].loop = true;
        this.bgm['boss_zonbi2'].volume = 0.4;

        for (const id of ["adv_hiragi_flight","adv_hiragi_love","stage_hiragi_city","boss_hiragi_city","adv_control","adv_arctic","stage_hiragi_ice","boss_hiragi_ice","adv_witch_village", "adv_amelia", "stage_hiragi_briar", "stage_hiragi_cave", "boss_hiragi_briar"]) {
            const track = this.bgm[id] = new Audio();
            track.preload = 'none';
            track.src = 'bgm/' + id + '.ogg';
            track.loop = true;
            track.volume = id.startsWith('adv_') && id !== 'adv_hiragi_flight' ? .31 : .4;
        }
        for (const id of ["airport_ambient","airport_chime","cabin_ambient","cabin_chime","missile_incoming","plane_explosion","plane_burning","magic_rewrite","magic_reverse","broom_flyby","sky_wind","missile_pass","missile_launch","fighter_pass","drone_fly","enemy_gun","control_radio","fortress_rumble","fortress_rise","fortress_engine","fortress_cannon","fortress_charge","fortress_alarm","falling_debris","fortress_explosion","fortress_collapse","blizzard","arctic_wave","ice_rumble","ice_pillar","ice_bird_roar","ice_wing","ice_splash","ice_shot","ice_break","ice_boss_break","hir_magic_shot","hir_magic_power","hir_magic_hit","hir_damage","hir_powerup","hir_time_stop","hir_time_resume","hir_bomb_finish","witch_village_ambient", "church_bell", "broom_land", "queen_rumble", "amelia_scheme", "magic_forest_ambient", "magic_tree_move", "magic_leaf_rush", "magic_moth_wing", "magic_wasp_fly", "magic_creature_break", "amelia_shot", "amelia_hit", "amelia_spin", "magic_cave_ambient", "magic_bat_swarm", "magic_iris_open", "magic_enemy_shot", "slime_bounce", "slime_dragon_roar", "slime_spit", "slime_shot", "slime_rage", "slime_dragon_break"]) {
            const sound = this.se[id] = new Audio();
            sound.preload = 'none';
            const revision = ['magic_rewrite', 'magic_reverse'].includes(id) ? '?v=solemn1' : '';
            sound.src = 'se/' + id + '.ogg' + revision;
            sound.volume = /^(amelia_shot|magic_enemy_shot|magic_creature_break|slime_shot|hir_magic|enemy_gun|ice_shot|ice_break)/.test(id) ? .17 : .44;
        }

        for (const [name, volume] of [['hir_tick', 0.45], ['hir_tock', 0.5], ['hir_whoosh', 0.4]]) {
            this.se[name] = new Audio(`se/${name}.ogg`);
            this.se[name].volume = volume;
        }

        // --- SE（効果音） ---
        this.se['smallb'] = new Audio('se/smallb.ogg');
        this.se['smallb'].volume = 0.6;
    },
    
    // ミュート切り替え
    toggleMute: function() {
        this.isMuted = !this.isMuted;
        for (let key in this.bgm) {
            this.bgm[key].muted = this.isMuted;
        }
        for (let key in this.se) {
            this.se[key].muted = this.isMuted;
        }
        return this.isMuted;
    },
    
    beds: [],
    ambience(ids = []) {
        for (const id of this.beds) {
            if (!ids.includes(id)) this.se[id].pause();
        }
        for (const id of ids) {
            const s = this.se[id];
            if (!s || !s.paused) continue;
            s.loop = true;
            s.volume = .26;
            s.muted = this.isMuted;
            s.play().catch(() => {});
        }
        this.beds = ids;
    },
    playBGM: function(id, offset = 0) {
        this.ambience(({adv_witch_village:['witch_village_ambient'],
            stage_hiragi_briar:['magic_forest_ambient'], stage_hiragi_cave:['magic_cave_ambient'],
            boss_hiragi_briar:['magic_cave_ambient'], stage_hiragi_ice:['arctic_wave'], boss_hiragi_ice:['arctic_wave'],
            boss_hiragi_city:['fortress_engine'], adv_arctic:['blizzard']})[id] || []);
        if (this.currentBGM) {
            this.currentBGM.pause();
            this.currentBGM.currentTime = 0;
        }
        if (this.bgm[id]) {
            this.currentBGM = this.bgm[id];
            if (offset > 0) this.currentBGM.currentTime = offset;
            this.currentBGM.muted = this.isMuted;
            this.currentBGM.play().catch(e => console.log("BGM play failed:", e));
        }
    },
    
    stopBGM: function() {
        this.ambience();
        for (let key in this.bgm) {
            this.bgm[key].pause();
            this.bgm[key].currentTime = 0;
        }
        this.currentBGM = null;
    },
    
    lastFX: {},
    playSE: function(id) {
        if (this.isMuted) return;
        const wait = ({amelia_shot:190,magic_enemy_shot:230,magic_creature_break:240,
            magic_bat_swarm:2600,magic_moth_wing:1700,magic_wasp_fly:1900,magic_iris_open:1800,
            slime_shot:225,hir_magic_shot:150,hir_magic_hit:180,hir_magic_power:175,ice_break:180,
            ice_shot:250,ice_splash:450,ice_pillar:500,enemy_gun:220,missile_launch:350,
            fighter_pass:1100,drone_fly:850})[id];
        const now = performance.now();
        if (wait && now - this.lastFX[id] < wait) return;
        this.lastFX[id] = now;
        if (this.se[id]) {
            const se = this.se[id].cloneNode();
            se.volume = this.se[id].volume;
            se.muted = this.isMuted;
            se.play().catch(e => console.log("SE play failed:", e));
        }
    }
};
