// Igari II — the corridor bends into a ritual circle at the end of the wave.
window.createUnderworld = function(T, rock) {
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(60, 1, .2, 285);
    const tau = Math.PI * 2;
    let seed = 83;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const path = z => 6 * Math.sin(z / 43);
    scene.background = new T.Color(0x24091f);
    scene.fog = new T.FogExp2(scene.background, .012);
    const floorMap = rock?.clone();
    if (floorMap) {
        floorMap.wrapS = floorMap.wrapT = T.MirroredRepeatWrapping;
        floorMap.repeat.set(4, 24);
        floorMap.colorSpace = T.SRGBColorSpace;
        floorMap.needsUpdate = true;
    }
    const floor = new T.Mesh(new T.PlaneGeometry(480, 1440),
        new T.MeshBasicMaterial({map:floorMap || null, color:floorMap ? 0xd897a9 : 0x25101c}));
    floor.rotation.x = -Math.PI/2;
    floor.position.z = 520;
    scene.add(floor);

    // Batch by depth so the GPU only draws nearby sections of the procession.
    const candles = [];
    function candle(x,z,r,h,y=0,sign=1) {
        candles.push({x,z,r,h,y,sign});
    }
    for (let z=60; z<1100; z+=5) {
        for (const side of [-1,1]) {
            const x = path(z);
            candle(x+side*10,z,.38,2+random()*3);
            for (let j=0;j<4;j++) {
                const r = .55 + random()**2*2.6;
                candle(x+side*(14+13*j+random()*9),z+random()*5,r,r*(4+random()*6));
            }
            if (z%20===0) {
                candle(x+side*19,z,2.4,15+random()*6);
                candle(x+side*(8+random()*12),z,.85,6,22+random()*5,-1);
            }
        }
    }
    for (const [radius,count,r] of [[23,40,.65],[33,24,1.8],[48,48,2.4],[68,80,2]]) {
        for (let i=0;i<count;i++) {
            const a = tau*i/count;
            if (Math.cos(a)>.85 && radius>25) continue;
            candle(radius*Math.sin(a),radius*Math.cos(a),r,r*(i%3===0?8:5));
        }
    }
    const sections = [];
    for (let i=0; i<candles.length; i+=128) {
        const items=candles.slice(i,i+128);
        const group=new T.Group();
        scene.add(group);
        sections.push({items,group,min:Math.min(...items.map(c=>c.z)),max:Math.max(...items.map(c=>c.z))});
    }
    function batch(geo,mat,place) {
        for (const {items,group} of sections) {
            const mesh = new T.InstancedMesh(geo,mat,items.length);
            const obj = new T.Object3D();
            items.forEach((c,i)=>{
                place(obj,c,i);
                obj.updateMatrix();
                mesh.setMatrixAt(i,obj.matrix);
            });
            group.add(mesh);
        }
    }
    // Sculpt an uneven wax collar and long rivulets just below the rim.
    const profile = [[0,0],[1,0],[1,.66],[1,.92],[1.06,.93],[1.04,1],[.82,1],[.64,.963],[0,.96]];
    const wax = new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),32);
    const pos = wax.attributes.position, colors = [];
    for (let i=0;i<pos.count;i++) {
        const a = Math.floor(i/profile.length)*tau/32, row = i%profile.length;
        const ripple = .017*Math.sin(3*a)+.013*Math.cos(5*a);
        const drip = .19*Math.max(0,Math.cos(5*a))**6+.09*Math.max(0,Math.sin(7*a))**8;
        if (row===3 || row===4) pos.setY(i,pos.getY(i)-drip);
        if (row>=5 && row<8) pos.setY(i,pos.getY(i)+ripple);
        const color = new T.Color([0x241121,0x361328,0xa64c49,0xc16f51,0xf3a672,0xffdea1,0xffca65,0xff9c31,0xffefaa][row]);
        colors.push(color.r,color.g,color.b);
    }
    wax.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    wax.computeVertexNormals();
    const sun = new T.DirectionalLight(0xffd5bc,1.6);
    sun.position.set(-3,5,2);
    scene.add(sun,new T.HemisphereLight(0xffcc97,0x98345d,1.25));
    batch(wax,new T.MeshLambertMaterial({vertexColors:true}), (o,c,i)=>{
        o.position.set(c.x,c.y,c.z);
        o.rotation.set(0,i*1.7,c.sign<0?Math.PI:0);
        o.scale.set(c.r,c.h,c.r);
    });
    batch(new T.CylinderGeometry(.045,.065,1,5),new T.MeshBasicMaterial({color:0x391325}), (o,c)=>{
        o.position.set(c.x,c.y+c.sign*c.h,c.z);
        o.scale.set(c.r,c.r*.82,c.r);
    });

    const time = {value:0};
    const fire = new T.ShaderMaterial({
        side:T.DoubleSide,forceSinglePass:true,uniforms:{time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
        vertexShader:`
            uniform float time;
            varying vec2 p;
            varying float strength;
            void main(){
                vec4 v=modelViewMatrix*instanceMatrix[3];
                float phase=instanceMatrix[3].x*3.+instanceMatrix[3].z;
                float pulse=sin(phase+time*6.)*.09+sin(phase*3.+time*11.)*.05;
                strength=(1.+pulse)*smoothstep(-184.,-48.,v.z);
                p=position.xy*8.;
                p.x+=sin(time*5.+phase)*.13*max(p.y,0.);
                v.xy+=p.xy*vec2(instanceMatrix[0].x,instanceMatrix[1].y*(1.+pulse));
                p.x+=.075*sin(p.y*3.+time*6.+phase);
                gl_Position=projectionMatrix*v;
            }`,
        fragmentShader:`
            varying vec2 p;
            varying float strength;
            void main(){
                float halo=exp(-1.35*length(p))*(1.-smoothstep(3.,4.,length(p)));
                float d=length(vec2(p.x*(2.6+.95*p.y),p.y-.12));
                vec3 c=vec3(1.,.22,.035)*halo*1.7;
                c+=vec3(1.,.57,.1)*(1.-smoothstep(.63,1.,d));
                c+=vec3(1.,1.,.74)*(1.-smoothstep(.22,.66,d));
                gl_FragColor=vec4(c*strength,1.);
            }`
    });
    batch(new T.PlaneGeometry(),fire,(o,c)=>{
        o.position.set(c.x,c.y+c.sign*(c.h+c.r*1.07),c.z);
        o.scale.set(c.r,c.sign*c.r,1);
    });


    function sigil() {
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=1024;
        const ctx=canvas.getContext('2d');
        ctx.translate(512,512);
        ctx.strokeStyle='#ffc77c';
        ctx.shadowColor='#ff1945';
        ctx.shadowBlur=12;
        function circle(r,w,x=0) {
            ctx.beginPath();
            ctx.arc(x,0,r,0,tau);
            ctx.lineWidth=w;
            ctx.stroke();
        }
        for (const r of [82,99,278,359,370,441,450,485]) circle(r,r===450?6:2);
        for (let i=0;i<96;i++) {
            ctx.rotate(tau/96);
            ctx.beginPath();
            ctx.moveTo(456,0);
            ctx.lineTo(i%4===0?483:467,0);
            ctx.stroke();
            if (i%4===0) {
                circle(22,2,405);
                ctx.beginPath();
                ctx.moveTo(375,0);
                ctx.lineTo(405,13);
                ctx.lineTo(435,0);
                ctx.lineTo(405,-13);
                ctx.closePath();
                ctx.stroke();
            }
        }
        for (let i=0;i<8;i++) {
            ctx.rotate(tau/8);
            ctx.beginPath();
            ctx.moveTo(0,350);
            ctx.lineTo(245,-245);
            ctx.lineTo(-350,0);
            ctx.stroke();
            circle(12,3,347);
        }
        return new T.CanvasTexture(canvas);
    }
    const rune = new T.Mesh(new T.PlaneGeometry(44,44),new T.MeshBasicMaterial({
        map:sigil(),transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xff5575
    }));
    rune.rotation.order='YXZ';
    rune.rotation.x=-Math.PI/2;
    rune.position.y=.12;
    scene.add(rune);

    // Keep the ash local to the camera so the entire flight uses one draw call.
    const ash = new T.BufferGeometry();
    const sparks = new Float32Array(900*3);
    for(let i=0;i<sparks.length;i+=3) {
        sparks[i]=random()*100-50;
        sparks[i+1]=random()*52;
        sparks[i+2]=random()*120-100;
    }
    ash.setAttribute('position',new T.BufferAttribute(sparks,3));
    const dust = new T.Points(ash,new T.PointsMaterial({
        color:0xff8844,size:.18,transparent:true,opacity:.75,depthWrite:false,blending:T.AdditiveBlending
    }));
    scene.add(dust);
    let last=0;
    return (renderer,stage)=>{
        const tick=stage?.stgId==='hiragi' ? stage.stageTimer : 0;
        const t=Math.min(tick/2800,1);
        const arrival=T.MathUtils.smoothstep(t,.86,1);
        const z=1000*(1-t)*(1-arrival)+27;
        const aspect=renderer.domElement.width/renderer.domElement.height;
        const altitude=30+3*Math.sin(t*22)*(1-arrival);
        camera.aspect=aspect;
        camera.position.set(path(z-27),T.MathUtils.lerp(altitude,Math.max(49,47/aspect),arrival),z);
        camera.lookAt(path(z-48)*(1-arrival),0,-8*arrival+(z-48)*(1-arrival));
        camera.updateProjectionMatrix();
        time.value=tick/60;
        scene.fog.color.setRGB(.024+.078*t,.002,.018+.014*t);
        scene.background.copy(scene.fog.color);
        rune.rotation.y=time.value*.12;
        rune.material.opacity=arrival*(.73+.18*Math.sin(time.value*3));
        dust.position.z=z;
        const dt=Math.max(0,Math.min(tick-last,4));
        last=tick;
        for (let i=1;i<sparks.length;i+=3) sparks[i]=(sparks[i]+dt*(.035+.012*(i%7)))%52;
        ash.attributes.position.needsUpdate=true;
        for (const section of sections) {
            section.group.visible = section.max > z-210 && section.min < z+80;
        }
        renderer.render(scene,camera);
    };
};
