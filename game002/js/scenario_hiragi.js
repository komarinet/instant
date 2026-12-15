const VER_SCENARIO_HIRAGI = "0.2.0";

scenarios.hiragi = (() => {
    const witch = 'hiragi01.webp';
    const pilot = 'igari02.webp';
    const control = 'hir_control.webp';
    const sky = 'bluesky.webp';
    const receiver = 'potable.webp';
    const sokolov = 'hir_sokolov.webp';
    const shadow = 'hir_sokolov_shadow.webp';
    const flight = 'hir_flight.webp';
    const witchLine = (bg, spriteIndex, text) => ({ bg, character: witch, isRight: true, spriteIndex, speaker: '柊', text });
    const sokolovLine = (spriteIndex, text, speaker = 'ソコロフ') => ({
        bg: control, character: sokolov, spriteIndex, speaker, text
    });

    return {
        opening: [
            { ...witchLine('airport.webp', 15, '秒で帰ってくるからねー！　俊基ーー！'), character2: pilot, spriteIndex2: 0, place: 'Airport', time: '2026.04', bgm: 'relax' },
            { bg: 'airport02.webp', visualFrames: 42 },
            { bg: 'hir_cabin.webp', place: 'Cabin', speaker: '機内放送', text: '当機は間もなく離陸いたします。シートベルトをお締めください。' },
            { ...witchLine('hir_cabin.webp', 11, '『そこに私はいなかった』'), sound: 'hir_whoosh', bgm: 'stop' },
            { bg: 'hir_cabin.webp', visualFrames: 28 },
            { bg: 'breakplane.webp', place: 'Airport', effect: 'shake', sound: 'smallb', visualFrames: 36 },
            { bg: 'breakplane.webp', character: pilot, spriteIndex: 12, speaker: '猪狩', text: '千華！　千華ァーーーー！' }
        ],
        1: {
            stgId: 'hiragi_city',
            adv: [
                { bg: flight, place: 'Airport Sky', speaker: '柊', text: 'また誰か、私の命を狙ってるのね。' },
                { ...witchLine(sky, 13, '『あなたの主人を教えなさい』'), missileTurn: true, sound: 'hir_whoosh' }
            ],
            pre_stg: [
                { bg: control, character: shadow, place: 'Unknown', speaker: '？？？', text: 'お、おい。ミサイルが反転してきやがったぞ！', bgm: 'dark' },
                { bg: control, character: shadow, item: receiver, speaker: 'AI', text: 'ミサイルへの命令が書き換えられたようです。そちらへ向かっています。' },
                { bg: control, character: shadow, speaker: '？？？', text: '見りゃわかる！　撃退してくれ！' },
                { bg: control, item: receiver, speaker: 'AI', text: '了解しました。迎撃を開始します。' },
                { bg: flight, place: 'Airport Sky', visualFrames: 34 }
            ],
            mid_stg: [
                { bg: control, character: shadow, place: 'Control Room', speaker: '？？？', text: 'おい、ここまで来ちまったじゃねぇか！', bgm: 'dark' },
                { ...sokolovLine(0, ''), effect: 'fadeIn', visualFrames: 54 },
                { bg: control, character: sokolov, item: receiver, speaker: 'AI', text: 'これは想定外ですね。' },
                sokolovLine(0, '想定外で済むなら、秘密警察はいらねぇんだよ！'),
                { bg: control, item: receiver, speaker: 'AI', text: '大丈夫です、ヴィクトル。我々には奥の手があります。' },
                { ...witchLine('citysky.webp', 13, 'えっ！？　えっ！？　ええーーーーっ！？'), place: 'City', effect: 'shake' },
                { bg: 'hir_fortress_rise.webp', effect: 'shake', sound: 'smallb', visualFrames: 55 },
                { ...sokolovLine(0, 'はーっはっは。そうだ、こんなこともあろうかと用意しておいたんだ！'), bg: 'hir_fortress_rise.webp' },
                sokolovLine(0, '（いやー、助かった。もうだめかと思った）'),
                witchLine('hir_fortress_rise.webp', 11, 'あー、早く魔女王さまのとこに行かなきゃならないのにっ！'),
                { bg: 'hir_fortress_rise.webp', speaker: 'AI', text: '目標、魔女一体。殲滅します。' }
            ],
            post_stg: [
                { bg: flight, place: 'City Sky', speaker: '柊', text: 'ふう……やっば！　早く行かないと！' },
                { bg: sky, flyby: true, sound: 'hir_whoosh', visualFrames: 40 },
                { ...sokolovLine(1, '……様に連絡……を……'), place: 'Control Room', bgm: 'dark' },
                { bg: control, character: sokolov, spriteIndex: 1, item: receiver, speaker: 'AI', text: '連絡いたしました。ゆっくりお休み下さい。' },
                sokolovLine(1, 'ありがとう、優しいな。'),
                { bg: control, item: receiver, speaker: 'AI', text: '永遠に……' },
                sokolovLine(1, 'え？'),
                { bg: 'hir_fortress_blast.webp', place: 'City', bgm: 'stop', effect: 'shake', sound: 'smallb', visualFrames: 58 },
                { bg: flight, place: 'Sky', speaker: '柊', text: 'はー、ちこくちこく〜。' }
            ]
        }
    };
})();
