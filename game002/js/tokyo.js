// Shiba / Atago, Project PLATEAU. See models/shiba.md for attribution.
window.TokyoStage = (() => {
    const T = window.THREE;
    if (!T) return null;
    let city, loading, fleet;
    function mesh(parent, geometry, material, x=0, y=0, z=0) {
        const m = new T.Mesh(geometry, material);
        m.position.set(x,y,z);
        parent.add(m);
        return m;
    }
    const light = color => new T.MeshBasicMaterial({color});
    const metal = color => new T.MeshPhongMaterial({color, shininess:48, specular:0x8999ac});

    function tower(scene) {
        const red = light(0xff481a), ivory = light(0xffebaf);
        const points = [];
        for (let i=0; i<=16; i++) {
            const r = 5 + 42*(1-i/16)**3;
            const row = [-1,1].flatMap(x => [-1,1].map(z => new T.Vector3(x*r,i*16,z*r)));
            if (i) for (let j=0;j<4;j++) {
                const a = points[j], b = row[j];
                for (const end of [b,row[j^1],row[j^2]]) {
                    const mid = a.clone().lerp(end,0.5);
                    const beam = mesh(scene,new T.CylinderGeometry(end===b?2:0.75,end===b?2:0.75,a.distanceTo(end),5),
                        i%6<2 ? ivory : red,mid.x,mid.y,mid.z);
                    beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.clone().sub(a).normalize());
                }
            }
            points.splice(0,4,...row);
        }
        for (const [y,r] of [[150,28],[250,13]]) {
            mesh(scene,new T.CylinderGeometry(r,r,12,8),red,0,y);
            mesh(scene,new T.CylinderGeometry(r+1,r+1,5,8),ivory,0,y);
        }
        for (let i=0;i<8;i++) mesh(scene,new T.CylinderGeometry(3-i*.32,3.3-i*.32,10,8),i%2?red:ivory,0,260+i*10);
    }

    // One baked ground texture. The park and street layout are illustrative.
    function groundMap(data) {
        const tile = document.createElement('canvas');
        tile.width = tile.height = 2048;
        const g = tile.getContext('2d', {willReadFrequently:true});
        g.translate(1024,1024);
        let state = 7743;
        const rand = () => (state = Math.imul(1664525,state)+1013904223 >>> 0)/4294967296;
        g.fillStyle = '#c1bfaf';
        g.fillRect(-1024,-1024,2048,2048);
        // Reserve building footprints and their immediate surroundings.
        const occupied = new Uint8Array(256*256);
        const cell = (x,z) => Math.floor(x/8+128)+256*Math.floor(z/8+128);
        for(let i=0;i<data.length;i+=9) {
            const x=data[i]/10, z=-data[i+1]/10;
            occupied[cell(x,z)]=1;
            occupied[cell((x+(data[i+3]+data[i+6])/10)/3,(z-(data[i+4]+data[i+7])/10)/3)]=1;
        }
        function stroke(path,width,color,dash=[]) {
            g.lineWidth=width; g.strokeStyle=color; g.setLineDash(dash); g.stroke(path);
        }
        for(let i=0;i<10000;i++){
            const x=rand()*2048-1024, z=rand()*2048-1024;
            const park=Math.abs(x-90*Math.cos(z/135))<145 && Math.abs(z)<435;
            if(occupied[cell(x,z)] || (!park && rand()>.13))continue;
            g.fillStyle=park?'#a3bc72':'#adba83';
            g.beginPath();g.arc(x,z,12+rand()*32,0,Math.PI*2);g.fill();
            for(let j=0;j<12;j++){
                const a=x+rand()*48-24,b=z+rand()*48-24,r=3+rand()*6;
                g.fillStyle='#527859';g.beginPath();g.arc(a+3,b-2,r,0,Math.PI*2);g.fill();
                g.fillStyle=['#6b9851','#80ab55','#51845a','#91b65b'][j%4];
                g.beginPath();g.arc(a,b,r,0,Math.PI*2);g.fill();
            }
        }
        g.save();g.rotate(-.24);
        for(let axis=0;axis<2;axis++){
            for(let i=-15;i<=15;i++){
                const path=new Path2D();
                const x=i*93+28+rand()*20;
                path.moveTo(x,-1500);path.lineTo(x,1500);
                const width=i%4===0?15:7;
                stroke(path,width+4,'#e4decf');stroke(path,width,'#858c90');
                if(width>10)stroke(path,1,'#eee9d3',[6,6]);
            }
            g.rotate(Math.PI/2);
        }
        g.restore();
        // Baked shadows follow the actual PLATEAU triangles.
        const mask=document.createElement('canvas');
        mask.width=mask.height=2048;
        // Batch only one winding of the projected shells to avoid cancellation.
        const m=mask.getContext('2d',{willReadFrequently:true});
        m.translate(1024,1024);
        m.beginPath();
        for(let i=0;i<data.length;i+=9){
            const ax=(data[i]+.62*data[i+2])/10, az=(-data[i+1]-.38*data[i+2])/10;
            const bx=(data[i+3]+.62*data[i+5])/10, bz=(-data[i+4]-.38*data[i+5])/10;
            const cx=(data[i+6]+.62*data[i+8])/10, cz=(-data[i+7]-.38*data[i+8])/10;
            if((bx-ax)*(cz-az)-(bz-az)*(cx-ax)>.2){
                m.moveTo(ax,az);m.lineTo(bx,bz);m.lineTo(cx,cz);m.closePath();
            }
            if(i%2304===2295){m.fill();m.beginPath();}
        }
        m.fill();
        m.globalCompositeOperation='source-in';m.fillStyle='#244069';m.fillRect(-1024,-1024,2048,2048);
        g.globalAlpha=.36;g.drawImage(mask,-1024,-1024);g.globalAlpha=1;
        const map=new T.CanvasTexture(tile);
        map.colorSpace=T.SRGBColorSpace;
        return map;
    }

    function addExpressway(scene) {
        const route=new T.CatmullRomCurve3([[-800,460],[-240,220],[90,125],[175,-110],[350,-320],[790,-550]].map(([x,z])=>new T.Vector3(x,6,z)));
        const positions=[],uv=[],indices=[];
        route.getPoints(160).forEach((p,i)=>{
            const d=route.getTangent(i/160);
            for(const side of [-1,1]){
                positions.push(p.x+side*d.z*11,p.y,p.z-side*d.x*11);
                uv.push(side,i);
            }
            const a=i*2;
            if(i)indices.push(a-2,a-1,a,a,a-1,a+1);
        });
        const road=new T.BufferGeometry();
        road.setAttribute('position',new T.Float32BufferAttribute(positions,3));
        road.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
        road.setIndex(indices);
        mesh(scene,road,new T.ShaderMaterial({
            side:T.DoubleSide,
            vertexShader:`varying vec2 lane;
                void main(){lane=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
            fragmentShader:`varying vec2 lane;
                void main(){
                    float x=abs(lane.x);
                    float paint=max(step(.91,x),1.-smoothstep(.03,.085,x));
                    paint=max(paint,(1.-smoothstep(.02,.08,abs(x-.49)))*step(.48,fract(lane.y)));
                    gl_FragColor=vec4(mix(vec3(.32,.37,.43),vec3(.94,.91,.8),paint),1.);
                }`
        }));
    }

    async function load() {
        if (loading || !window.DecompressionStream) return;
        loading = true;
        try {
            const res = await fetch('models/shiba.bin.gz');
            if (!res.ok) throw Error(res.status);
            const stream = res.body.pipeThrough(new DecompressionStream('gzip'));
            const data = new Int16Array(await new Response(stream).arrayBuffer());
            const geometry = new T.BufferGeometry();
            geometry.setAttribute('position',new T.BufferAttribute(data,3));
            const scene = new T.Scene();
            scene.background = new T.Color(0x9ad8fa);
            const ground = mesh(scene,new T.PlaneGeometry(2048,2048),
                new T.MeshBasicMaterial({map:groundMap(data)}),0,-1);
            ground.rotation.x = -Math.PI/2;
            addExpressway(scene);
            // PLATEAU walls run from ground to eaves. Use the same eave height
            // on both triangles so facade style never changes across a diagonal.
            const heights=new Uint16Array(data.length/3);
            for(let i=0;i<data.length;i+=9){
                heights.fill(Math.max(data[i+2],data[i+5],data[i+8]),i/3,i/3+3);
            }
            geometry.setAttribute('eave',new T.BufferAttribute(heights,1));
            mesh(scene,geometry,new T.ShaderMaterial({
                side:T.DoubleSide,
                vertexShader:`
                    attribute float eave;
                    varying vec3 p;
                    varying float height;
                    void main(){
                        height=eave*.1;
                        p=position.xzy*vec3(.1,.1,-.1);
                        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
                    }`,
                fragmentShader:`
                    varying vec3 p;
                    varying float height;
                    float hash(vec2 v){return fract(sin(dot(v,vec2(17.,49.)))*4315.);}
                    float panel(vec2 v,vec2 halfSize){
                        vec2 edge=abs(fract(v)-.5);
                        vec2 aa=max(fwidth(v)*.5,vec2(.012));
                        vec2 mask=1.-smoothstep(halfSize-aa,halfSize+aa,edge);
                        return mask.x*mask.y;
                    }
                    void main(){
                        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
                        float sun=max(0.,dot(n,normalize(vec3(-.62,1.,.38))));
                        float style=fract(floor(height*10.+.5)*.618034);
                        vec3 wall=mix(vec3(.94,.91,.83),vec3(.73,.80,.84),style);
                        vec3 glass=mix(vec3(.18,.36,.48),vec3(.50,.74,.86),sun+.28);
                        vec2 uv=vec2(dot(p.xz,vec2(-n.z,n.x))/3.2,p.y/3.65);

                        float reflection=.07*sin(p.y*.14)+.04*sin(uv.x*1.2);
                        glass+=reflection+smoothstep(0.,100.,p.y)*.10;
                        vec2 opening=height>55.?vec2(.477,.405):style<.45?vec2(.34,.27):vec2(.49,.31);
                        float windows=panel(uv,opening);
                        float fade=smoothstep(.25,1.1,max(fwidth(uv.x),fwidth(uv.y)));
                        windows=mix(windows,4.*opening.x*opening.y,fade);
                        vec3 facade=mix(wall,glass,windows);
                        facade*=vec3(.69,.78,.88)+sun*vec3(.60,.49,.36);
                        facade*=.76+.24*smoothstep(0.,18.,p.y);
                        vec2 roofUV=p.xz/13.;
                        vec3 roof=mix(vec3(.74,.79,.80),vec3(.99,.95,.85),style);
                        if(height<18. && style<.29)roof=mix(vec3(.31,.5,.62),vec3(.78,.45,.33),style*3.5);
                        float vent=step(.67,hash(floor(roofUV)));
                        roof-=vent*panel(roofUV-vec2(.075,-.055),vec2(.19,.14))*.27;
                        roof=mix(roof,vec3(.95,.95,.91),vent*panel(roofUV,vec2(.17,.13)));
                        roof-=vent*panel(roofUV,vec2(.105,.065))*.32;
                        vec3 c=mix(facade,roof,smoothstep(.5,.96,abs(n.y)));
                        float haze=smoothstep(390.,1300.,distance(cameraPosition,p));
                        gl_FragColor=vec4(mix(c,vec3(.73,.87,.97),haze*.78),1.);
                    }`
            })).frustumCulled=false;
            tower(scene);
            city = {scene, camera:new T.PerspectiveCamera(55,1,1,2500)};
        } catch (error) {
            loading = false;
            console.warn('Tokyo scenery unavailable',error);
        }
    }

    function drawCity(renderer,stg) {
        if (!city || stg?.stgId !== 'kagami' || stg.player.id !== 'igari') return false;
        const {camera,scene} = city;
        const t = Math.min(1,stg.stageTimer/4800);
        // Ease the flight before reaching the northern edge of the survey.
        const x = -160 + 440*t, z = 830-1430*t+370*Math.max(0,(t-.38)/.62)**2;
        camera.aspect = renderer.domElement.width/renderer.domElement.height;
        camera.position.set(x,355+205*Math.exp(-(((t-.48)/.17)**2)),z);
        camera.lookAt(x+30,0,z-235);
        camera.updateProjectionMatrix();
        renderer.render(scene,camera);
        return true;
    }

    // One transparent atlas per game tick, shared by all instances of each type.
    function makeFleet() {
        const renderer = new T.WebGLRenderer({alpha:true,antialias:true});
        renderer.setClearColor(0x000000,0);
        renderer.setSize(768,512,false);
        const scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,.1,12);
        camera.position.z = 5;
        scene.add(new T.HemisphereLight(0xe8faff,0x445572,1.6));
        const key = new T.DirectionalLight(0xffebcb,3);
        key.position.set(-3,5,5);
        scene.add(key);
        const steel = metal(0x53647c), black = metal(0x14223a), silver = metal(0xc7d6de);
        const cyan = light(0x42eeff), amber = light(0xff802b);
        const box = new T.BoxGeometry(), sphere = new T.SphereGeometry(1,24,16);
        function plate(parent,mat,x,y,z,w,h,d) {
            const m = mesh(parent,box,mat,x,y,z);
            m.scale.set(w,h,d);
            return m;
        }
        function ring(parent,r,d,z,mat) {
            return mesh(parent,new T.TorusGeometry(r,d,8,48),mat,0,0,z);
        }
        const models = {};
        for (const [id,x,y,size] of [['typeboss',0,0,512],['typea',512,0,128],['typeb',640,0,128],['typec',512,128,128]]) {
            const root = new T.Group();
            scene.add(root);
            root.visible = false;
            models[id] = {root,x,y,size};
        }
        const fighter = models.typea.root, red = metal(0xf62416);
        for (const side of [-1,1]) {
            const wing = new T.Shape();
            wing.moveTo(0,-.65);
            wing.lineTo(.88*side,.92);
            wing.lineTo(0,.38);
            mesh(fighter,new T.ExtrudeGeometry(wing,{depth:.08,bevelThickness:.025,bevelSize:.025}),red);
            plate(fighter,steel,.33*side,.35,.14,.19,.86,.23);
            plate(fighter,cyan,.33*side,.82,.14,.15,.12,.17);
        }
        mesh(fighter,new T.ConeGeometry(.25,1.85,8),red,0,0,.15).rotation.z=Math.PI;
        mesh(fighter,sphere,black,0,.07,.36).scale.set(.14,.38,.14);
        for (const id of ['typeboss','typeb','typec']) {
            const {root} = models[id], boss = id==='typeboss', drone = id==='typec';
            const shell = metal(boss?0x75869b:drone?0xff7404:0x197bf9);
            const rotor = models[id].rotor = new T.Group();
            root.add(rotor);
            mesh(root,sphere,black).scale.set(.86,.86,.28);
            ring(root,.76,.093,.1,shell);
            ring(root,.48,.055,.24,steel);
            ring(root,.36,.022,.29,boss?amber:cyan);
            const count = boss?16:8;
            for (let i=0;i<count;i++) {
                const arm = new T.Group();
                rotor.add(arm);
                arm.rotation.z = i*Math.PI*2/count;
                plate(arm,shell,0,.64,.21,boss?.21:.41,.29,.14);
                plate(arm,boss?silver:shell,0,.62,.30,.12,.23,.045);
                plate(arm,i%2?cyan:amber,0,.70,.33,.09,.03,.02);
                if (boss) {
                    plate(arm,black,0,.83,.19,.12,.26,.16);
                    plate(arm,steel,0,.85,.28,.075,.25,.06);
                    if (i%2===0) plate(arm,cyan,0,.95,.315,.055,.055,.025);
                    plate(arm,silver,0,.43,.29,.08,.11,.07);
                }
            }
            if (id==='typeb') {
                root.scale.setScalar(.85);
                root.position.y=.16;
                for (const side of [-1,1]) {
                    plate(root,steel,side*.24,-.90,.26,.2,.78,.2);
                    plate(root,amber,side*.24,-1.23,.27,.21,.08,.22);
                }
            }
            ring(root,.26,.06,.32,silver);
            const core = models[id].core = mesh(root,sphere,drone?light(0xffdf43):cyan,0,0,.33);
            if (boss) {
                ring(root,.19,.026,.48,steel);
                mesh(root,sphere,light(0xf5ffff),0,0,.52).scale.setScalar(.10);
            }
        }
        return {renderer,models,scene,camera};
    }

    function drawEnemy(e,ctx) {
        if (fleet === false) return false;
        if (!fleet) {
            try { fleet = makeFleet(); }
            catch (error) { fleet = false; return false; }
        }
        const {renderer,models,scene,camera} = fleet;
        const model = models[e.type];
        if (!model || renderer.getContext().isContextLost()) return false;
        const stgManager = window.getBattleStage?.();
        const frame = stgManager?.frame ?? 0;
        if (fleet.frame !== frame || fleet.stage !== stgManager) {
            fleet.frame = frame;
            fleet.stage = stgManager;
            renderer.clear();
            renderer.autoClear = false;
            for (const [id,m] of Object.entries(models)) {
                if (id==='typeboss' && !stgManager?.bossSpawned) continue;
                m.root.visible = true;
                m.root.rotation.set(.19*Math.sin(frame*.042),.32*Math.sin(frame*.025),0);
                if (m.rotor) m.rotor.rotation.z = frame*(id==='typeboss'?-.01:.045);
                if (m.core) m.core.scale.setScalar(.225+.028*Math.cos(frame*Math.PI/10));
                renderer.setViewport(m.x,512-m.y-m.size,m.size,m.size);
                renderer.render(scene,camera);
                m.root.visible = false;
            }
        }
        const {x,y,size} = model;
        ctx.save();
        if (e.isDying) {
            const t = Math.min(1,e.deathTimer/180);
            ctx.globalAlpha *= 1-t*t;
            ctx.rotate(t*t*4);
        }
        ctx.shadowColor = '#000b';
        ctx.shadowBlur = 6;
        ctx.drawImage(renderer.domElement,x,y,size,size,-e.size,-e.size,2*e.size,2*e.size);
        ctx.restore();
        return true;
    }
    return {load,drawCity,drawEnemy};
})();
