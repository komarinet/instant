export const GAME_VERSION = '0.13.0';
export const VER_CONFIG = "0.2.1";
export const HIRAGI_PLAYER_IMAGE = 'hiragi_jiki.webp';

export const combatImages = {
    hiragi_ice: ['ice_pack.webp', 'ice_king.webp'],
    hiragi_city: ['hir_enemy_missile.webp', 'hir_enemy_drone.webp', 'hir_enemy_fighter.webp', 'hir_enemy_interceptor.webp', 'hir_fortress_boss.webp', 'hiragi_stage1_build_top.webp', 'hiragi_stage1_build_side.webp'],
    kagami: ['typea.webp', 'typeb.webp', 'typec.webp', 'typeboss.webp'],
    hiragi: ['2typea.webp', '2typeb.webp', '2typec.webp', '2typeboss.webp'],
    shiina: ['mountain.webp', 'shiki.webp', 'sans.webp', 'shiinaboss.webp'],
    jingu: ['snow.webp', 'rei.webp', 'renji.webp', 'sui.webp', 'tv.webp', 'robot.webp'],
    godai: ['gtypea.webp', 'gtypeb.webp', 'gtypec.webp', 'gtypeboss.webp'],
    final: ['gtypea.webp', 'gtypeb.webp', 'gtypec.webp', 'gtyped.webp', 'gtypee.webp', 'gtypeboss.webp'],
    eiji: ['nightmtstg.webp', 'nightmt.webp', 'playereiji.webp', 'shiki.webp'],
    mind: ['sea.webp', 'torii.webp', 'jikishiina01.webp', 'jikishi.webp', 'shiinaboss.webp', 'urashiina.webp', 'sans.webp', 'shiki.webp'],
    zonbi: ['tsuti.webp', 'tree.webp', 'yamauro.webp', 'yamahead.webp', 'zonbi.webp', 'igari_jiki.webp']
};

export const fighterImages = {
    igari: ['igari_jiki.webp', 'igaribomb.webp'],
    mamoru: ['jikishi.webp', 'sans.webp', 'shiinabomb.webp'],
    hiragi: [HIRAGI_PLAYER_IMAGE, 'hiragibomb.webp']
};

export const imagesToPreload3D = [
    { key: 'sideatlas', src: 'build_side.webp' }, 
    { key: 'topatlas', src: 'build_top.webp' },
    { key: 'ground', src: 'ground01.webp' },
    { key: 'ground2', src: 'ground02.webp' }, 
    { key: 'candle', src: 'candle.webp' },
    { key: 'moon', src: 'moon.webp' } ,
    // ★最終ステージ用 追加分
    { key: 'trenchFloor', src: 'trench_floor.webp' },
    { key: 'trenchWall', src: 'trench_wall.webp' },
    { key: 'coreBg', src: 'core_bg.webp' },
    { key: 'coreReactor', src: 'core_reactor.webp' }
];
