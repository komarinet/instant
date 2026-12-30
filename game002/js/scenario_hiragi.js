const VER_SCENARIO_HIRAGI = "0.4.0";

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

    const polar = (pose, text, extra = {}) => ({
        bg: 'ice_sea.webp', place: 'Arctic Ocean', speaker: '柊', text,
        flightSprite: 'hir_flight_' + pose + '.webp', ...extra
    });
    const stranger = (text, extra = {}) => ({
        bg: 'ice_sea.webp', place: 'Arctic Ocean', speaker: '？？？', text,
        flightSprite: 'ice_king.webp', ...extra
    });

    return {
        opening: [
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 0, spriteIndex2: 2, isRight: true, characterPosition2: "left", speaker: "猪狩 俊基", text: "魔女の里かー。俺も仕事じゃなきゃ行きたかったな", place: "Airport", time: "2026.04", bgm: "adv_hiragi_love", beds: ["airport_ambient"], sound: "airport_chime" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 9, spriteIndex2: 1, isRight: true, characterPosition2: "left", speaker: "柊 千華", text: "まあまあ、今回は修行で行くんだし" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 1, spriteIndex2: 1, isRight: true, characterPosition2: "left", speaker: "柊 千華", text: "一緒に行ってもどこへも行けないよ？" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 0, spriteIndex2: 3, isRight: true, characterPosition2: "left", speaker: "猪狩 俊基", text: "知的好奇心ってやつさ" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 0, spriteIndex2: 2, isRight: true, characterPosition2: "left", speaker: "猪狩 俊基", text: "この科学の時代に魔女の里だろ？" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 0, spriteIndex2: 10, isRight: true, characterPosition2: "left", speaker: "猪狩 俊基", text: "磁場とか放射線量とか測定してぇー" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 2, spriteIndex2: 10, isRight: true, characterPosition2: "left", speaker: "柊 千華", text: "でたよ、科学バカ・・・" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 6, spriteIndex2: 10, isRight: true, characterPosition2: "left", speaker: "柊 千華", text: "（小声）まあ、そんなとこも好きだけど・・・" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 6, spriteIndex2: 11, isRight: true, characterPosition2: "left", speaker: "猪狩 俊基", text: "なんか言ったか？" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 9, spriteIndex2: 11, isRight: true, characterPosition2: "left", speaker: "柊 千華", text: "ううん。じゃあ、行ってくる" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 9, spriteIndex2: 1, isRight: true, characterPosition2: "left", speaker: "猪狩 俊基", text: "ああ。気をつけて" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 0, spriteIndex2: 1, isRight: true, characterPosition2: "left", speaker: "柊 千華", text: "・・・あのさ、俊基" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 7, spriteIndex2: 1, isRight: true, characterPosition2: "left", speaker: "柊 千華", text: "一ヶ月で浮気とかしたら魂ごと滅ぼすから" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 7, spriteIndex2: 9, isRight: true, characterPosition2: "left", speaker: "猪狩 俊基", text: "だ、大丈夫だって" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 10, spriteIndex2: 9, isRight: true, characterPosition2: "left", speaker: "柊 千華", text: "冗談よ。じゃねー" },
            { bg: "airport.webp", character: witch, character2: pilot, spriteIndex: 10, spriteIndex2: 9, isRight: true, characterPosition: "right", characterPosition2: "left", characterExit: "right", characterExitFrames: 40, advanceMode: "auto", text: "" },
            { bg: "hir_cabin.webp", character: witch, spriteIndex: 0, beds: ["cabin_ambient"], sound: "cabin_chime", speaker: "フライトアテンダント", text: "まもなく当機は離陸態勢に入ります。\n座席のベルトをお確かめください。", place: "Cabin" },
            { bg: "hir_cabin.webp", place: "Cabin", speaker: "柊 千華", text: "待っててね、俊基", character: witch, spriteIndex: 9 },
            { bg: "hir_cabin.webp", character: witch, spriteIndex: 1, speaker: "柊 千華", text: "魔女王さまの修行なんて\n秒で終わらせちゃうんだから" },
            { bg: "hir_cabin.webp", character: witch, spriteIndex: 14, text: "ヒュルルルル・・・", bgm: "stop", sound: "missile_incoming" },
            { bg: "hir_cabin.webp", character: witch, spriteIndex: 14, speaker: "柊 千華", text: "えっ！？　何！？" },
            { bg: "hir_cabin_blast.webp", place: "Cabin", speaker: "柊 千華", text: "きゃあああっ！", effect: "shake", effectFrames: 36, sound: "plane_explosion", beds: ["plane_burning"] },
            { bg: "breakplane.webp", character: pilot, spriteIndex: 4, speaker: "猪狩 俊基", text: "・・・嘘だろ！？　千華！　千華ァ！！", place: "Airport" },
            { bg: "hir_cabin_charred.webp", place: "Cabin", sound: "hir_tock" },
            { speaker: "柊 千華", text: "『私は　そこに　いなかった』", bg: "hir_cabin_charred.webp", place: "Cabin", sound: "hir_tick", beds: [], accent: "magic_rewrite", effect: "magicCutin", effectFrames: 72, delay: 24 },
            { bg: "hir_cabin_charred.webp", maskBg: "hir_cabin_blast_empty.webp", effect: "stripeFade", effectFrames: 72, visualFrames: 72, sound: "magic_reverse", magicGlow: true },
            { bg: "bluesky.webp", flyby: true, place: "Airport Sky", effect: "flashWhite", effectFrames: 40, visualFrames: 40, sound: "broom_flyby", bgm: "adv_hiragi_flight", beds: ["sky_wind"] },
            { bg: "bluesky.webp", character: witch, spriteIndex: 5, speaker: "柊 千華", text: "あーもう！　誰よ！？　\n私を殺そうとしたのは！" },
            { bg: "bluesky.webp", character: witch, spriteIndex: 8, missileTurn: false, speaker: "柊 千華", text: "軍用ミサイルね。北北東、距離200か" },
            { bg: "hir_flight_bg.webp", flightSprite: "hir_flight_angry.webp", speaker: "柊 千華", text: "待ってなさい！\n今すぐ懲らしめてやるんだから！" },
            { bg: "hir_flight_bg.webp", flightSprite: "hir_flight_angry.webp", effect: "flightExitRight", effectFrames: 42, advanceMode: "auto", sound: "hir_whoosh" },
            { bg: "bluesky.webp", cloudSprite: "hir_cloud_wisp.webp", flightSprite: "hir_flight_front_phone.webp", speaker: "柊 千華", text: "そういえば。俊基に無事だって伝えないと" },
            { bg: "bluesky.webp", cloudSprite: "hir_cloud_wisp.webp", flightSprite: "hir_flight_front_smile.webp", speaker: "柊 千華", text: "ま、あとでいっか！" },
            { bg: "bluesky.webp", cloudSprite: "hir_cloud_wisp.webp", flightSprite: "hir_flight_front_02.webp", speaker: "柊 千華", text: "待ってなさいよ！　犯人め！" },
            { bg: "bluesky.webp", cloudSprite: "hir_cloud_wisp.webp", flightSprite: "hir_flight_front_02.webp", effect: "flightApproach", effectFrames: 38, advanceMode: "auto" },
            { bg: "hir_flight_rear_sky.webp", cloudSprite: "hir_cloud_wisp.webp", cloudReverse: true, flightSprite: "hir_flight_rear.webp", effect: "flightRecede", effectFrames: 84, advanceMode: "auto", sound: "hir_whoosh" }
        ],
        1: {
            stgId: 'hiragi_city',
            flightIntroFrames: 180,
            pre_stg: [
                { bg: 'hir_harbor_sky.webp', cloudSprite: 'hir_cloud_wisp.webp', cloudPlateStill: true, flightSprite: 'hir_flight_scout.webp', place: 'Harbor Sky', speaker: '柊', text: 'この辺りのはずよねぇ' },
                { bg: control, character: shadow, place: 'Control Room', speaker: '？？？', text: 'おい、どういうことだ！\n魔女がやってきたじゃねぇか！', bgm: 'adv_control', sound: 'control_radio' },
                { bg: control, character: shadow, item: receiver, speaker: 'AI', text: '飛ばしたミサイルの欠片を\n魔法で解析されたようで' },
                { bg: control, character: shadow, speaker: '？？？', text: 'げ、撃退はできるんだろうな？' },
                { bg: control, item: receiver, speaker: 'AI', text: 'もちろんです。\n迎撃を開始します' },
                { bg: 'hir_harbor_sky.webp', cloudSprite: 'hir_cloud_wisp.webp', cloudPlateStill: true, flightSprite: 'hir_flight_front_00.webp', place: 'Harbor Sky', effect: 'missilePass', effectFrames: 40, advanceMode: 'auto', sound: 'missile_pass', bgm: 'stop' },
                { bg: 'hir_harbor_sky.webp', cloudSprite: 'hir_cloud_wisp.webp', cloudPlateStill: true, flightSprite: 'hir_flight_front_panic.webp', place: 'Harbor Sky', speaker: '柊', text: 'うわっ、ミサイル！？' },
                { bg: 'hir_harbor_sky.webp', cloudSprite: 'hir_cloud_wisp.webp', cloudPlateStill: true, flightSprite: 'hir_flight_front_serious.webp', place: 'Harbor Sky', speaker: '柊', text: '・・・どうやら、当たりみたいね。\n行くわよ！' }
            ],
            mid_stg: [
                { bg: control, character: shadow, place: 'Control Room', speaker: '？？？', text: 'おい、ここまで来ちまったじゃねぇか！', bgm: 'adv_control', sound: 'control_radio' },
                sokolovLine(1, '一体どうすりゃいいんだよ！'),
                { bg: control, character: sokolov, spriteIndex: 1, item: receiver, itemPosition: 'right', itemScale: 80, speaker: 'AI', text: 'さすが、千年に一人と言われる魔女ですね' },
                sokolovLine(1, '感心してる場合か'),
                { bg: control, character: sokolov, spriteIndex: 1, item: receiver, itemPosition: 'right', itemScale: 80, speaker: 'AI', text: 'ご安心ください。奥の手があります' },
                { bg: 'hir_fortress_rise.webp', place: 'City', effect: 'fortressRise', effectFrames: 204, advanceMode: 'auto', sound: 'fortress_rise', accent: 'fortress_rumble' },
                { ...witchLine('hir_fortress_rise.webp', 15, 'えっ！？　えっ！？　ええーーーーっ！？'), place: 'City' },
                { ...sokolovLine(0, 'はーっはっは。そうだ、こんなこともあろうかと用意しておいたんだ！'), place: 'Control Room' },
                { bg: control, character: sokolov, spriteIndex: 0, item: receiver, itemPosition: 'right', itemScale: 80, speaker: 'AI', text: '嘘も方便とはよく言いますね' },
                sokolovLine(1, 'うるせぇ！'),
                { ...witchLine('hir_fortress_rise.webp', 5, 'あー、早く魔女王さまのとこに行かなきゃならないのにっ！'), place: 'City' },
                { bg: 'hir_fortress_rise.webp', speaker: 'AI', text: '目標、魔女一体。殲滅します。' }
            ],
            post_stg: [
                { ...sokolovLine(1, '……様に連絡……を……'), place: 'Control Room', bgm: 'adv_control', effect: 'fallingDebris', beds: ['fortress_alarm','falling_debris'] },
                { bg: control, character: sokolov, spriteIndex: 1, item: receiver, itemPosition: 'right', itemScale: 80, speaker: 'AI', text: 'ご心配なく。連絡しております', effect: 'fallingDebris' },
                { ...sokolovLine(1, 'ありがとう。優しいな'), effect: 'fallingDebris' },
                { bg: control, character: sokolov, spriteIndex: 1, item: receiver, itemPosition: 'right', itemScale: 80, speaker: 'AI', text: '今後も気に病む必要はありません', bgm: 'stop', effect: 'fallingDebris' },
                { bg: control, character: sokolov, spriteIndex: 1, item: receiver, itemPosition: 'right', itemScale: 80, speaker: 'AI', text: '永遠に……', effect: 'fallingDebris' },
                { ...sokolovLine(1, 'え？'), effect: 'fallingDebris' },
                { bg: 'hir_fortress_blast.webp', place: 'City', bgm: 'stop', effect: 'fortressBlast', effectFrames: 72, advanceMode: 'auto', sound: 'fortress_explosion' },
                { bg: 'hir_fortress_blast.webp', flightSprite: 'hir_flight_side_relief.webp', effect: 'flightEnterLeft', effectFrames: 48, advanceMode: 'auto', sound: 'hir_whoosh', place: 'City Sky' },
                { bg: 'hir_fortress_blast.webp', flightSprite: 'hir_flight_side_relief.webp', speaker: '柊', text: 'ふう・・・うっとおしかった・・・' },
                { bg: 'hir_fortress_blast.webp', flightSprite: 'hir_flight_side_phone.webp', speaker: '柊', text: 'やっば！　こんな時間じゃん！\n遅刻するーーーー！' },
                { bg: 'hir_fortress_blast.webp', flightSprite: 'hir_flight_side_phone.webp', effect: 'flightExitRight', effectFrames: 48, advanceMode: 'auto', sound: 'hir_whoosh' },
                { bg: 'hir_fortress_blast.webp', place: 'City', effect: 'fortressCollapse', effectFrames: 192, advanceMode: 'auto', sound: 'fortress_collapse' }
            ]
        },
        2: {
            stgId: 'hiragi_ice',
            pre_stg: [
                polar('front_panic', 'あーもう、北極ルート失敗したぁ', { bgm: 'adv_arctic' }),
                polar('front_worried', '前、見えないじゃない'),
                polar('front_00', '', { effect: 'shake', sound: 'ice_rumble', visualFrames: 32, effectFrames: 32, advanceMode: 'auto', bgm: 'stop' }),
                polar('front_00', 'えっ、何？'),
                stranger('我が縄張りを横切るのは誰だ？', { bgm: 'dark' }),
                polar('front_serious', '逆にアンタ誰よ'),
                stranger('・・・我を知らぬか。良かろう'),
                stranger('そのまま朽ち、消えるがいい！', { effect: 'shake' }),
                { bg: 'ice_host.webp', effect: 'flashWhite', sound: 'ice_splash', visualFrames: 90, effectFrames: 24, advanceMode: 'auto' },
                { bg: 'ice_sea.webp', speaker: '柊', text: 'あれ？　なんか逆鱗触れちゃった？', flightSprite: 'hir_flight_front_smile.webp' },
                polar('front_worried', '困ったなー。急いでるのに', { bgm: 'stop' })
            ],
            mid_stg: [
                stranger('眷属を全て倒すか。貴様、何者だ', { bgm: 'dark' }),
                polar('front_02', '人の名前聞く前に自分が名乗りなさい\n礼儀でしょー？'),
                stranger('・・・貴様に礼を教えられるいわれなどない'),
                polar('front_smug', 'あっそ。お互い名乗らずいきましょ'),
                polar('front_smug', 'そのほうが後腐れないもの'),
                stranger('最後まで無礼な・・・思い知れ', { effect: 'shake', bgm: 'stop' })
            ],
            post_stg: [
                polar('front_phone', 'やっば！　今何時・・・！？'),
                polar('side_phone', 'やばい・・・完全に怒られる'),
                polar('angry', '全速力ううううう', { effect: 'shake' }),
                polar('angry', '', { effect: 'flightExitRight', effectFrames: 45, advanceMode: 'auto', sound: 'hir_whoosh' })
            ]
        }
    };
})();
