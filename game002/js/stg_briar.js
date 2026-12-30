(() => {
    const id='hiragi_briar',split=2010,boss=3950,tau=Math.PI*2;
    const clamp=x=>Math.max(0,Math.min(1,x));
    const types={moth:{size:26,hp:3},wasp:{size:25,hp:4},bat:{size:33,hp:6},iris:{size:32,hp:12},dragon:{size:130,hp:580,isBoss:true}};
    function create(s,k,x,y,delay=0,side=1){
        const e=new Enemy(k,x,y,s.player.charData,s.advManager,id);
        e.moveTimer=-delay;e.side=side;e.scale=0;e.isEmerging=true;s.enemies.push(e);
    }
    function shot(s,e,angle,count,spread,v,color){
        window.soundManager?.playSE(e.isBoss?'slime_shot':'magic_enemy_shot');
        for(let i=0;i<count;i++){
            const a=angle+(i-(count-1)/2)*spread;
            const b=new Bullet(e.x,e.y,Math.cos(a)*v,Math.sin(a)*v,color);
            b.draw=function(c){
                c.fillStyle='#180d32';c.beginPath();c.arc(this.x,this.y,5.8,0,tau);c.fill();
                c.fillStyle=this.color;c.beginPath();c.arc(this.x,this.y,4.5,0,tau);c.fill();
                c.fillStyle='#fff';c.beginPath();c.arc(this.x-.75,this.y-.75,2.1,0,tau);c.fill();
            };s.enemyBullets.push(b);
        }
    }
    function escort(s,t,w,h){
        const a=s.escort;
        const target=s.enemies.filter(e=>e.y<a.y&&!e.isEmerging&&e.alive).sort((l,r)=>r.y-l.y)[0];
        const center=s.player.x>w*.5?w*.23:w*.77;
        const x=Math.max(28,Math.min(w-28,target?target.x*.48+center*.52:center));
        a.x+=Math.max(-4,Math.min(4,(x-a.x)*.047));
        a.y+=(h*.64+Math.sin(t*.041)*12-a.y)*.07;
        if(t%17===0&&target){
            window.soundManager?.playSE('amelia_shot');
            const angle=Math.atan2(target.y-a.y,target.x-a.x);
            const b=new Bullet(a.x,a.y-12,Math.cos(angle)*9,Math.sin(angle)*9,'#ff9de5');
            b.power=1;b.size=3;s.player.bullets.push(b);
        }
    }
    function flush(s){s.enemyBullets.length=s.enemies.length=s.player.bullets.length=0;}
    window.StageConfigs[id]={
        bossDefeatFrames:260,
        getEnemyData:k=>types[k],
        init(s,canvas){s.escort={x:canvas.width/(window.devicePixelRatio||1)*.75,y:canvas.height/(window.devicePixelRatio||1)+45};},
        drawBackground(s,c,w,h){
            const t=s.stageTimer;
            BriarView.draw(s,c,w,h,t);
            if(s.escort){
                const a=s.escort,img=s.advManager.assets['amelia_jiki.webp'];
                if(img?.naturalWidth){
                    const width=Math.min(43,62*img.width/img.height),height=width*img.height/img.width;
                    c.save();c.translate(a.x,a.y);c.rotate(Math.sin(t*.044)*.09);
                    c.drawImage(img,-width*.5,-height*.5,width,height);c.restore();
                }
            }
        },
        drawEnemy(e,c){
            if(e.rendered||e.scale<=0||e.deathTimer>=180)return true;
            if(e.isBoss){
                const atlas=e.advManager.assets['briar_dragon_motion.webp'];
                const img=e.advManager.assets['briar_dragon_combat.webp']||e.advManager.assets['briar_dragon.webp'];
                const r=e.size*e.scale*1.12,fade=1-clamp((e.deathTimer-95)/85);
                c.save();c.globalAlpha*=fade;
                if(atlas?.naturalWidth){
                    const frame=Math.round(2+2*Math.sin(e.moveTimer*.075)),cw=atlas.width/5;
                    c.drawImage(atlas,frame*cw,0,cw,atlas.height,-r,-r,2*r,2*r);
                }else if(img?.naturalWidth)c.drawImage(img,-r,-r,2*r,2*r);
                c.restore();
            }else{
                BriarBackdrop.insect(c,e.advManager.assets,e.type,0,0,e.size*e.scale*2.7,e.moveTimer,.15*Math.sin(e.moveTimer*.07));
            }
            return true;
        },
        updateWaves(s,t,w,h){
            if(s.escort&&t>=split){
                if(s.bombState!=='READY')return;
                flush(s);s.escort=null;s.splitTime=t;s.isTimeStopped=true;
                window.startMidStgADV(window.scenarios.hiragi[3].event_adv,()=>{
                    s.isTimeStopped=false;s.player.invincibleTimer=Math.max(s.player.invincibleTimer,85);
                    window.soundManager?.playBGM('stage_hiragi_cave');
                });
                return;
            }
            if(s.escort)escort(s,t,w,h);
            const elapsed=s.splitTime?t-s.splitTime+split:t;
            if(elapsed>=boss){
                if(!s.bossSpawned&&s.bombState==='READY'){flush(s);create(s,'dragon',w*.5,h*.248);}
                return;
            }
            if([120,595,1030,1535,2070,2720,3310].includes(elapsed))s.items.push(new Item('power',w*.5,16));
            if(elapsed===2510)s.items.push(new Item('recover',w*.5,16));
            if(elapsed===3500)s.items.push(new Item('bomb',w*.5,16));
            const hard=!s.escort;
            if((!hard&&t>split-160)||elapsed>boss-215)return;
            const n=hard?elapsed-split:elapsed,spacing=hard?133:196;
            if(n%spacing===22){
                const side=Math.floor(n/spacing)%2?-1:1;
                for(let i=0;i<(hard?5:4);i++){
                    create(s,hard?'bat':(n>1320?'wasp':'moth'),w*(.16+i*(hard?.17:.225)),-35,i*9,side);
                }
            }
            if(n%(hard?235:347)===109){
                for(const side of [-1,1])create(s,hard?'iris':'wasp',w*(.5+side*.26),-32,side>0?28:0,side);
            }
        },
        updateEnemy(e,canvas,p){
            const w=canvas.width/(window.devicePixelRatio||1),h=canvas.height/(window.devicePixelRatio||1),t=++e.moveTimer;
            if(t<1)return;
            if(t===1){
                const cue={moth:'magic_moth_wing',wasp:'magic_wasp_fly',bat:'magic_bat_swarm',iris:'magic_iris_open',dragon:'slime_dragon_roar'}[e.type];
                if(cue)window.soundManager?.playSE(cue);
            }
            e.scale=clamp(t/22);e.isEmerging=t<16;
            if(e.isBoss){
                e.size=Math.min(172,w*.37,h*.21);
                e.x=w*.5+Math.sin(t*.018)*w*.156;e.y=h*.25+Math.sin(t*.041)*h*.036;
                e.hitHalfWidth=e.size*.56;e.hitHalfHeight=e.size*.55;e.hpBarY=Math.max(46-e.y,-e.size*.82-12);
                e.scale=.35+.65*clamp(t/42);e.isEmerging=t<42;return;
            }
            if(e.type==='iris'){
                e.x=e.startX+w*.115*Math.sin(t*.029)*e.side;
                e.y=-32+(h*.26+32)*clamp(t/49)+Math.max(0,t-154)*3.3;
            }else{
                const bat=e.type==='bat';
                e.y=-32+t*(bat?3.42:e.type==='wasp'?3.1:2.55);
                e.x=e.startX+Math.sin(t*(bat?.066:.044))*w*.116*e.side;
            }
        },
        shootEnemy(e,s){
            const t=e.moveTimer, aim=Math.atan2(s.player.y-e.y,s.player.x-e.x);
            if(e.type==='moth'&&t===65)shot(s,e,aim,1,0,2.7,'#ff9e42');
            if(e.type==='wasp'&&t===63)shot(s,e,aim,3,.32,3,'#ff52a0');
            if(e.type==='bat'&&t===53)shot(s,e,aim,3,.25,3.1,'#ff7b54');
            if(e.type==='iris'&&[54,95,136].includes(t))shot(s,e,.027*t,11,tau/11,2.32,'#ff5cd9');
            if(e.isBoss){
                const phase=t%360,angry=e.hp<e.maxHp*.48;
                if(angry&&!e.rageHeard){e.rageHeard=true;window.soundManager?.playSE('slime_rage');}
                if(phase<155&&t%24===0)shot(s,e,t*.013,angry?17:13,tau/(angry?17:13),2.14,'#ff5ac1');
                if(phase>170&&phase<303&&phase%33===0)shot(s,e,aim,angry?7:5,.23,3.44,'#ffae39');
                if(angry&&phase===324)shot(s,e,aim,3,.39,4,'#ff8bd1');
            }
        }
    };
})();
