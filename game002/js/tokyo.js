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
            scene.background = new T.Color(0xb5ddfa);
            const ground = mesh(scene,new T.PlaneGeometry(6000,6000),light(0xa3aeaa),0,-1);
            ground.rotation.x = -Math.PI/2;
            // Project a continuous window grid onto vertical faces in metres.
            mesh(scene,geometry,new T.ShaderMaterial({
                side:T.DoubleSide,
                vertexShader:`
                    varying vec3 p;
                    void main(){
                        p = position.xzy * vec3(.1,.1,-.1);
                        gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
                    }`,
                fragmentShader:`
                    varying vec3 p;
                    void main(){
                        vec3 n = normalize(cross(dFdx(p),dFdy(p)));
                        vec2 uv = vec2(dot(p.xz,vec2(-n.z,n.x))/3.,p.y/3.6);
                        float seed = fract(sin(dot(floor(uv),vec2(17.,49.)))*4315.);
                        vec2 pane = smoothstep(vec2(.42),vec2(.49),abs(fract(uv)-.5));
                        float sun = max(0.,dot(n,normalize(vec3(-.8,1.,.45))));
                        vec3 concrete = vec3(.68,.73,.76)+sun*vec3(.38,.32,.24);
                        vec3 glass = mix(vec3(.27,.49,.64),vec3(.71,.86,.94),seed*.55+sun*.45);
                        vec3 wall = mix(glass,concrete,max(pane.x,pane.y));
                        vec3 roof = vec3(.83,.84,.82)+.105*sin(p.y*1.3);
                        vec3 c = mix(wall,roof,abs(n.y)) * (.77+.23*smoothstep(0.,35.,p.y));
                        gl_FragColor = vec4(mix(c,vec3(.69,.84,.97),smoothstep(420.,1050.,distance(cameraPosition,p))),1.);
                    }`
            })).frustumCulled = false;
            // Stylized expressway and white lane edges through the park.
            const route = new T.CatmullRomCurve3([[-590,350],[-240,220],[90,125],[175,-110],[350,-320],[600,-410]].map(([x,z])=>new T.Vector3(x,4,z)));
            for (const offset of [-9,0,9]) {
                const path = new T.CatmullRomCurve3(route.getPoints(80).map((p,i)=>{
                    const v = route.getTangent(i/80);
                    return p.add(new T.Vector3(v.z,0,-v.x).multiplyScalar(offset));
                }));
                mesh(scene,new T.TubeGeometry(path,100,offset ? 1 : 9,8,false),light(offset ? 0xede6d3 : 0x727f88)).scale.y = offset ? 1 : .24;
            }
            // Project the sun-facing skyline onto the ground.
            mesh(scene,geometry,new T.ShaderMaterial({
                side:T.DoubleSide,
                vertexShader:`void main(){
                    vec3 p = position.xzy * vec3(.1,.1,-.1);
                    p.xz += p.y * vec2(.8,-.45);
                    p.y = -.5;
                    gl_Position = projectionMatrix * viewMatrix * vec4(p,1.);
                }`,
                fragmentShader:`void main(){gl_FragColor=vec4(.38,.48,.54,1.);}`
            })).frustumCulled = false;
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
        const x = -160 + 440*t, z = 830-1430*t;
        camera.aspect = renderer.domElement.width/renderer.domElement.height;
        camera.position.set(x,355+205*Math.exp(-(((t-.48)/.17)**2)),z);
        camera.lookAt(x+30,0,z-195);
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
