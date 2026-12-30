// 柊 第3話「手土産」　アメリアの独白は柊が先へ行った後だけ。
(() => {
    const route=window.scenarios.hiragi;
    const village='briar_village.webp',wood='briar_forest.webp',cave='briar_cave_adv.webp',caveFlight='briar_cave_flight.webp';
    const chika='柊',amelia='アメリア',dragon='スライムドラゴン';
    const flight=face=>'hir_flight_front_'+face+'.webp';
    const am='amelia_flight.webp';
    function meet(speaker,text,index=0,his=0,other={}) {
        return {bg:village,character:'hiragi01.webp',characterPosition:'left',spriteIndex:his,
            character2:'amelia.webp',characterPosition2:'right',spriteIndex2:index,speaker,text,...other};
    }
    function pair(bg,speaker,text,face='00',other={}) {
        return {bg,speaker,text,flightSprite:flight(face),flightSprite2:am,flightX:26,flightX2:74,flightY:50,flightY2:47,...other};
    }
    const line=(face,text,other={})=>({bg:cave,speaker:chika,text,flightSprite:flight(face),...other});
    const aside=(text,other={})=>({bg:cave,speaker:amelia,text,flightSprite:am,...other});
    const away={effect:'flightExitRight',effectFrames:44,advanceMode:'auto',sound:'hir_whoosh'};
    const boss=(text,other={})=>({bg:cave,speaker:dragon,text,flightSprite:'briar_dragon.webp',...other});
    route[3]={
        stgId:'hiragi_briar',
        adv:[
            {bg:village,place:'魔女の里',flightSprite:'hir_flight_side_relief.webp',effect:'briarLand',effectFrames:65,advanceMode:'auto',bgm:'adv_witch_village',sound:'broom_flyby',accent:'church_bell'},
            {bg:village,character:'hiragi01.webp',characterPosition:'left',spriteIndex:14,speaker:chika,sound:'broom_land',text:'遅刻遅刻〜〜'},
            meet(amelia,'チカ？',0,14),
            meet(chika,'アメリア、おひさー',0,9),
            meet(amelia,'そんなに慌てててどうしたの？',0,1),
            meet(chika,'実は魔女王さまに呼ばれちゃってさ',0,0),
            meet(chika,'でもカクカクシカジカで遅くなっちゃったのよ',0,1),
            meet(amelia,'……全然わかんないけど、魔女王さま待たせられるのアンタくらいよ',11,1),
            meet(chika,'待たせたわけじゃ無いんだけど',0,2),
            meet('','',0,14,{effect:'shake',effectFrames:38,advanceMode:'auto',sound:'queen_rumble',bgm:'stop'}),
            meet(chika,'あらー。ひょっとして怒ってるのかな',0,14),
            meet(amelia,'今朝からずっとそう。誰も近寄れないわよ',3,14),
            meet(chika,'やっば。どうしよ',0,14),
            meet('','',12,14,{bgm:'adv_amelia',beds:['witch_village_ambient'],advanceMode:'auto',visualFrames:36}),
            meet(amelia,'……そういや、魔女王さま。\n最近欲しがってる魔法薬草あったわ',1,14),
            meet(chika,'本当？　じゃあ手土産に持っていこうかな',0,9),
            meet(amelia,'案内するわ',1,9)
        ],
        pre_stg:[
            pair(wood,chika,'うわ、魔法生物がたくさん','00',{place:'魔法樹の森',bgm:'adv_hiragi_flight',sound:'magic_tree_move',beds:['magic_forest_ambient']}),
            pair(wood,amelia,'この先なんだけど、行くのが大変で――','00',{flightSprite2:'amelia_air_03.webp'}),
            pair(wood,chika,'よーし、早く行っちゃおう','laugh'),
            pair(wood,'','','laugh',{...away,accent:'magic_leaf_rush',flightEffectTarget:1}),
            {bg:wood,speaker:amelia,flightSprite:'amelia_air_07.webp',text:'怖くないの？\nちょ、ちょっと待ちなさいよ！'},
            {bg:wood,flightSprite:am,...away}
        ],
        event_adv:[
            pair(caveFlight,'','','00',{effect:'briarHit',effectFrames:45,advanceMode:'auto',place:'魔法樹の根洞',sound:'amelia_hit',bgm:'stop',beds:['magic_cave_ambient'],impactSprite:'briar_bat.webp'}),
            pair(caveFlight,amelia,'チカ〜〜！','panic',{effect:'shake',effectFrames:19,flightSprite2:'amelia_air_07.webp',flightY2:67,flightX2:86}),
            pair(caveFlight,'','','panic',{...away,sound:'amelia_spin',flightEffectTarget:2,flightY2:67,flightX2:86}),
            line('panic','アメリア！',{bg:caveFlight}),
            {bg:caveFlight,speaker:amelia,text:'私なら大丈夫！　先に行って！'},
            line('worried','わ、わかった',{bg:caveFlight}),
            {bg:caveFlight,flightSprite:'hir_flight_rear.webp',effect:'flightRecede',effectFrames:65,advanceMode:'auto',sound:'hir_whoosh'},
            aside('ふふふ。この先は危険指定の生物ばかりよ',{bg:caveFlight,bgm:'adv_amelia',bgmOffset:24*240/112,beds:['magic_cave_ambient'],sound:'amelia_scheme',flightSprite:'amelia_plot.webp'}),
            aside('一人だけいつも気に入られて。\n思い知るがいいわ',{bg:caveFlight,flightSprite:'amelia_plot.webp'}),
            aside('ははははっ',{bg:caveFlight,flightSprite:'amelia_air_11.webp'}),
            {bg:caveFlight,flightSprite:am,...away},
            line('serious','なんか、魔素の感じが変わった？',{bg:caveFlight,place:'洞窟深部'}),
            {bg:'briar_swarm.webp',effect:'flashRed',effectFrames:32,advanceMode:'auto',visualFrames:45,sound:'magic_bat_swarm',bgm:'stop',beds:['magic_cave_ambient']},
            line('02','どかないとぶつわよ！',{bg:'briar_swarm.webp'})
        ],
        mid_stg:[
            line('smile','あった！　あの白い花！',{place:'洞窟最深部',bgm:'stop'}),
            boss('ぷるん。',{sound:'slime_bounce',effect:'pulse',effectFrames:48,herbSprite:'briar_herb.webp'}),
            line('00','……あれ？　花が動いた。'),
            boss('ぷるるるる……',{sound:'slime_bounce',effect:'shake',effectFrames:30,herbSprite:'briar_herb.webp'}),
            line('pale','ちょっと！　お腹の中じゃない！'),
            line('serious','ねえ、その花だけ返してくれない？'),
            boss('……ぺっ。',{sound:'slime_spit',herbSprite:'briar_herb.webp'}),
            line('02','茎だけよこしてどうすんのよ！')
        ],
        post_stg:[
            {bg:cave,flightSprite:'briar_herb.webp',flightScale:42,place:'洞窟最深部',sound:'hir_tick'},
            line('smile','よしっ。花も無事！',{bgm:'relax'}),
            line('worried','……うわ、ぬるぬるする。'),
            line('00','そうだ、アメリア！'),
            line('panic','アメリアー！　どこー！？'),
            {bg:cave,flightSprite:'hir_flight_angry.webp',...away}
        ]
    };
})();
