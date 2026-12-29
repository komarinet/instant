(() => {
    const stage='hiragi_ice', bossAt=3840, tau=Math.PI*2;
    const gfx=window.IceVisuals;
    const types={
        fish:{size:29,hp:3},tern:{size:31,hp:4},horn:{size:39,hp:11},bell:{size:37,hp:15},
        king:{size:125,hp:510,isBoss:true,imgSrc:'ice_king.webp'},
        spire:{size:26,hp:8}
    };
    const crops={fish:[21,15,556,436],tern:[580,75,667,377],horn:[13,463,626,760],bell:[678,510,532,647]};
    const clamp=x=>Math.min(1,Math.max(0,x));
    function spawn(s,type,x,y,delay=0,dir=1){
        if (!delay) window.soundManager?.playSE(type==='king'?'ice_bird_roar':type==='spire'?'ice_pillar':'ice_splash');
        const e=new Enemy(type,x,y,s.player.charData,s.advManager,stage);
        e.moveTimer=-delay; e.dir=dir;e.scale=0;e.isEmerging=true;
        s.enemies.push(e);return e;
    }
    function iceDraw(c){
        c.save();c.translate(this.x,this.y);c.rotate(Math.atan2(this.vy,this.vx));
        c.strokeStyle='#321855';c.lineWidth=2.3;c.fillStyle=this.color;
        c.beginPath();c.moveTo(-9,0);c.lineTo(0,-4.6);c.lineTo(7,0);c.lineTo(0,4.6);c.closePath();c.stroke();c.fill();
        c.fillStyle='white';c.fillRect(-3,-1,6,2);c.restore();
    }
    function fan(s,x,y,angle,count,step,speed,color='#ff79c2'){
        window.soundManager?.playSE('ice_shot');
        for(let i=0;i<count;i++){
            const a=angle+(i-(count-1)*.5)*step;
            const shot=new Bullet(x,y,speed*Math.cos(a),speed*Math.sin(a),color);
            shot.draw=iceDraw;s.enemyBullets.push(shot);
        }
    }
    function wings(s,e){
        const rage=e.hp<e.maxHp*.46;
        const time=e.moveTimer, beat=time%360;
        const aim=Math.atan2(s.player.y-e.y,s.player.x-e.x);
        e.charge=beat>265&&beat<302?(beat-265)/75:0;
        if(beat===45) window.soundManager?.playSE('ice_wing');
        if(beat===45||beat===90||beat===135){
            for(let side of [-1,1]){
                fan(s,e.x+side*e.size*.66,e.y,Math.PI/2+side*(beat-90)*.008,rage?6:4,.24,3.05,'#91faff');
            }
        }
        if(beat>=168&&beat<=240&&beat%12===0){
            fan(s,e.x,e.y,Math.PI/2+Math.sin((beat-168)/72*Math.PI*2)*.73,3,.31,3.35);
        }
        if(beat===302 || (rage&&beat===318)){
            fan(s,e.x,e.y,aim,9,.218,4.1,'#ff9dd2');
            s.shakeTimer=8;window.soundManager?.playSE('hir_whoosh');
        }
        if(rage&&beat===20)fan(s,e.x,e.y,time*.025,16,tau/16,2.05);
    }
    function spray(c,e,t){
        const q=t/37;
        if(q<0||q>1)return;
        c.save();c.translate(e.startX,e.startY+e.size*Math.min(.53,t*.06));
        c.globalAlpha*=1-q;
        c.strokeStyle='#bafaff';c.lineWidth=2;c.beginPath();
        c.ellipse(0,0,e.size*(.8+1.2*q),4+q*9,0,0,tau);c.stroke();
        for(let i=0;i<25;i++){
            const side=i%2?1:-1;
            const dx=side*e.size*(.34+q*(.4+i%7*.25));
            const dy=e.size*(q*q*2.6-q*(1.5+i%9*.26));
            c.fillStyle=i%3?'#e5ffff':'#7cd5fa';
            c.beginPath();c.ellipse(dx,dy,1+i%2,2+i%5,side*.53,0,tau);c.fill();
        }
        c.restore();
    }
    function shardBurst(c,e){
        const t=(e.deathTimer-146)/86;
        if(t<0||t>=1)return;
        c.save();c.globalAlpha=1-t;
        for(let j=0;j<56;j++){
            const a=j*2.4, r=e.size*(.18+t*(1+j%6*.34));
            c.save(); c.translate(r*Math.cos(a),r*Math.sin(a)*.68+t*t*86);
            c.rotate(j+t*7);c.fillStyle=j%2?'#60d6ff':'#efffff';
            c.beginPath();c.moveTo(-4,1);c.lineTo(3,-4);c.lineTo(0,12+j%9);c.fill();c.restore();
        }
        c.restore();
    }
    function fallback(c,e){
        const pic=e.advManager.assets[e.isBoss?'ice_king.webp':'ice_pack.webp'];
        if(!pic?.naturalWidth)return;
        let [x,y,w,h]=e.isBoss?[0,0,1536,1024]:crops[e.type];
        const k=pic.width/(e.isBoss?1536:1254), f=e.size*2*e.scale/Math.max(w,h);
        c.drawImage(pic,k*x,k*y,w*k,h*k,-w*f/2,-h*f/2,w*f,h*f);
    }
    window.StageConfigs[stage]={
        bossDefeatFrames:260,
        getEnemyData:type=>types[type],
        drawBackground(s,c,w,h){
            const t=s.stageTimer;
            gfx.ocean(s,c,w,h,t);
            for(const e of s.enemies){
                if(e.isHidden||e.type==='tern'||e.isBoss||e.moveTimer<0)continue;
                if(e.moveTimer<42){
                    const u=e.moveTimer/42;
                    c.save(); c.translate(e.startX,e.startY);
                    c.fillStyle='rgba(0,18,44,.67)';c.beginPath();
                    c.ellipse(0,0,e.size*(.32+u*.41),e.size*.34,-.22,0,tau);c.fill();
                    c.lineWidth=1.7;c.strokeStyle='#7efaff';
                    for(let i=0;i<2;i++){
                        c.beginPath();c.ellipse(0,0,e.size*(u+.45+i*.38),e.size*(u+.45+i*.38)*.38,0,0,tau);c.stroke();
                    }
                    c.restore();
                }else spray(c,e,e.moveTimer-42);
            }
        },
        drawEnemy(e,c){
            if(e.type==='spire'){
                if(e.scale>0)gfx.spire(c,0,e.size*1.24,e.size*1.8,e.size*2.65*e.scale,.17);
            }else if(!e.rendered&&e.scale>0&&e.deathTimer<180)fallback(c,e);
            if(e.isDying)shardBurst(c,e);
            return true;
        },
        updateWaves(s,t,w,h){
            if(t>=bossAt){
                if(!s.bossSpawned&&s.bombState==='READY'){
                    s.enemies=[];s.enemyBullets=[];s.player.bullets=[];
                    spawn(s,'king',w/2,h*.249);
                }
                return;
            }
            const dir=Math.floor(t/300)%2?1:-1;
            if([105,680,1340,2010,2740,3360].includes(t))s.items.push(new Item('power',w/2,28));
            if(t>3520)return;
            if(t%202===18&&!(t>1320&&t<1850)){
                for(let i=0;i<3;i++)spawn(s,'fish',w*(.5+dir*(i-1)*.29),h*(.33+.046*i),13*i,dir);
            }
            if(t>320&&t%275===80){
                for(let i=0;i<4;i++)spawn(s,'tern',w*(.19+.205*i),-40,10*i,dir);
            }
            if(t>820&&t%357===173){
                spawn(s,'horn',w*(dir>0?.25:.75),h*.295,0,dir);
                if(t>2200)spawn(s,'horn',w*(dir>0?.75:.25),h*.28,45,-dir);
            }
            if(t>1210&&t%480===32)spawn(s,'bell',w*(.5+.18*dir),h*.32);
            if(t>1100&&t%391===24){
                const gap=Math.floor(t/391)%4;
                for(let i=0;i<4;i++)if(i!==gap)spawn(s,'spire',w*(.14+i*.24),h*.23,9*i);
            }
        },
        updateEnemy(e,canvas,p){
            const w=canvas.width/devicePixelRatio,h=canvas.height/devicePixelRatio;
            const t=++e.moveTimer;
            if(t<=0)return;
            if(e.isBoss){
                e.size=Math.min(178,w*.355,h*.215);
                e.hitHalfWidth=e.size*.64;e.hitHalfHeight=e.size*.38;e.hpBarY=-e.size*.71-16;
                e.x=w*.5+Math.sin(t*.017)*Math.min(w*.31,w*.48-e.size);
                e.y=h*.26+Math.sin(t*.041)*h*.032;
                e.scale=.36+.64*clamp(t/40);e.isEmerging=t<40;
                e.yaw=Math.sin(t*.035)*.21;e.pitch=Math.cos(t*.054)*.12;
                return;
            }
            if(e.type==='tern'){
                e.scale=1;e.isEmerging=false;
                e.y=-35+3.1*t;e.x=e.startX+Math.sin(t*.041)*w*.109*e.dir;
                e.yaw=e.dir*Math.cos(t*.041)*.38;
                return;
            }
            const a=t-42;
            if(a<0)return;
            e.scale=.24+.76*clamp(a/20);e.isEmerging=a<14;
            e.pitch=-.84*(1-clamp(a/24));
            const lift=Math.sin(clamp(a/46)*Math.PI*.5)*Math.min(h*.13,94);
            switch(e.type){
                case 'fish':
                    e.x=e.startX+e.dir*Math.sin(a*.035)*w*.124;
                    e.y=e.startY-lift+Math.max(0,a-29)*3.52;
                    e.yaw=.34*Math.sin(a*.062);break;
                case 'horn':
                    e.y=e.startY-lift*.62;
                    if(a===54){
                        const angle=Math.atan2(Math.max(90,p.y-e.y),p.x-e.x);
                        e.vx=5.6*Math.cos(angle);e.vy=5.6*Math.sin(angle);
                    }
                    if(a>54){e.x+=e.vx;e.y+=e.vy*(a-54);e.yaw=e.vx*.07;}
                    e.charge=a>28&&a<55?.35:0;break;
                case 'bell':
                    e.y=e.startY-lift*.5+Math.max(0,a-162)*2.6;
                    e.x=e.startX+Math.sin(a*.033)*w*.17;e.scale*=1+.058*Math.sin(a*.1);break;
                case 'spire':
                    e.y=e.startY+a*2.35;
                    e.hitHalfWidth=e.size*.63;e.hitHalfHeight=e.size;break;
            }
        },
        shootEnemy(e,s){
            const t=e.moveTimer, aim=Math.atan2(s.player.y-e.y,s.player.x-e.x);
            if(e.isBoss)wings(s,e);
            if(e.type==='fish'&&t===89)fan(s,e.x,e.y,aim,1,0,3.15);
            if(e.type==='tern'&&t===69)fan(s,e.x,e.y,aim,3,.32,2.85,'#99ffff');
            if(e.type==='bell'&&(t===92||t===160))fan(s,e.x,e.y,t*.029,12,tau/12,2.25);
        }
    };
})();
