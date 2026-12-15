// Hiragi's south port. The previous camera path drives both renderers.
import { GLTFLoader } from './hiragi-gltf159.js?v=0125';

const T = window.THREE;
const loader = new GLTFLoader();
const read = name => loader.loadAsync('models/hiragi-' + name + '.glb?v=0125')
    .then(file => file.scene).catch(() => null);

let loading;
export function preload() {
    loading ??= Promise.all([read('city'),read('fortress')]).then(([city,fortress])=>{
        if (city) window.HiragiCoast = { create: view => create(city,view) };
        if (fortress) window.HiragiCitadel = fortress;
    });
    return loading;
}

function seeded(seed) {
    return () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0) / 4294967296);
}

function create(library, viewAt) {
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(56,1,1,1000);
    scene.background = new T.Color('#97b3c3');
    scene.fog = new T.Fog('#bdd5e4',215,655);
    const sun = new T.DirectionalLight(0xffefdb,2.4);
    sun.position.set(-95,170,63);
    scene.add(new T.HemisphereLight(0xe4f4ff,0x949bad,1.85),sun);
    const parts = new Map();
    const cladding = new T.MeshLambertMaterial({map:library.children[0].material.map,vertexColors:true});
    library.traverse(o => { if(o.isMesh) parts.set(o.name,[o.geometry,cladding]); });
    const matte = new T.MeshLambertMaterial();
    parts.set('cube',[new T.BoxGeometry(),matte]);
    parts.set('leaf',[new T.IcosahedronGeometry(.5,0),matte]);
    const dummy = new T.Object3D();
    const tint = new T.Color();
    const blocks = new Map();
    const pools = new Map();
    const plane = new T.PlaneGeometry(1680,280).rotateX(-Math.PI/2);
    const sea = new T.ShaderMaterial({
        uniforms:{clock:{value:0}},
        vertexShader:`varying vec3 p;
            void main(){p=(modelMatrix*vec4(position,1.)).xyz;
            gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader:`varying vec3 p;uniform float clock;
        void main(){
            vec2 q=p.xz;
            float v=sin(q.y*2.1+sin(q.x*.57+clock)*1.9+clock)+sin(q.y*3.7+q.x*.35-clock)+sin(q.y*.7+q.x*.1+clock);
            float sun=exp(-.0006*pow(abs(q.x+34.+14.*sin(q.y*.034)),2.));
            vec3 base=mix(vec3(.016,.14,.24),vec3(.025,.42,.48),smoothstep(-30.,12.,q.x));
            gl_FragColor=vec4(base*(1.+v*.065)+vec3(.53,.71,.8)*sun*smoothstep(1.65,3.,v),1.);
            #include <colorspace_fragment>
        }`
    });
    function block(i) {
        const rand = seeded(15319+i*371);
        const z = -280*i;
        const harbor=i<3, high=i>=3&&i<7, suburb=i>=7&&i<12;
        const group=new T.Group();
        const props=[];
        const tile=document.createElement('canvas');
        tile.width=1024; tile.height=512;
        const g=tile.getContext('2d');
        g.scale(512/280,512/280);
        g.translate(280,140);
        const rect=(x,y,w,h,color)=>{
            g.fillStyle=color; g.fillRect(x-w/2,y-h/2,w,h);
        };
        const add=(key,x,y,h,w,t,d,color='#ffffff',rotation=0)=>{
            props.push([key,x,h,z+y,w,t,d,color,rotation]);
        };
        const box=(...p)=>add('cube',...p);
        function shade(x,y,w,d,h) {
            const a=h*.37,b=h*.27;
            g.fillStyle='rgba(18,39,65,.42)';
            g.beginPath();
            for(const [dx,dy] of [[-w/2,d/2],[-w/2,-d/2],[-w/2+a,-d/2-b],[w/2+a,-d/2-b],[w/2+a,d/2-b],[w/2,d/2]])g.lineTo(x+dx,y+dy);
            g.fill();
        }
        function tree(x,y) {
            const size=3+rand()*2.5;
            rect(x+1.7,y-1.1,size,size*.8,'#3f584d');
            add('leaf',x,y,size*.76,size,size*1.27,size,rand()<.5?'#619655':'#438067');
        }
        rect(0,0,560,280,'#596570');
        const road=harbor?60:0;
        // Curbs, median stripes, cross streets and pedestrian crossings.
        for(let x=road-240;x<=280;x+=60) {
            const w=x===road?21:9;
            rect(x,0,w+3,280,'#adb0aa');
            rect(x,0,w,280,'#3d4954');
            rect(x,0,.45,280,'#d6b37d');
            if(w>10)for(let k=-140;k<140;k+=8)for(const s of [-1,1])rect(x+5*s,k,.52,4,'#d2d7d2');
        }
        for(let y=-140;y<=140;y+=70){
            rect(0,y,560,14,'#aeaba1');
            rect(0,y,560,11,'#414e5b');
            for(let k=-280;k<280;k+=8)rect(k,y,4,.5,'#d2d7d2');
            for(const s of [-1,1])for(let k=-9;k<10;k+=2)rect(road+k,y+s*8,1.15,3.5,'#d7d8d3');
        }
        for(let col=-4;col<=4;col++){
            const x=road+col*60+30;
            if(harbor&&col<0)continue;
            for(let row=-2;row<2;row++){
                const y=row*70+35;
                const arena=i>=15&&i<=17&&Math.abs(x)<115;
                if(arena)continue;
                rect(x,y,43,54,'#9ba3a4');
                if((i+row+col*3)%7===0&&!harbor){
                    rect(x,y,40,50,'#6c9c63');
                    rect(x,y,3,50,'#c6bda1');
                    rect(x,y,40,3,'#c6bda1');
                    rect(x+9,y+9,13,10,'#529ba3');
                    for(let k=0;k<10;k++)tree(x+rand()*35-17,y+rand()*43-21);
                    continue;
                }
                if(suburb&&rand()<.48){
                    for(const s of [-1,1])for(const f of [-1,1]){
                        const h=.7+rand()*.58;
                        shade(x+s*10,y+f*12,13,15,9*h);
                        add('House',x+s*10,y+f*12,0,1,h,1,rand()<.5?'#fff5d9':'#c7e2ff');
                    }
                    tree(x,y);
                    continue;
                }
                const pick=a=>a[Math.floor(rand()*a.length)];
                const key=harbor?pick(['Depot','Depot','Refinery']):high?pick(['Arc','Terrace','Spire']):suburb?pick(['School','Flats','Market']):pick(['Flats','Depot','Market']);
                const scale=high?.68+rand()*.55:.78+rand()*.56;
                const wide=.85+rand()*.23;
                const length=high?.94:1.28;
                const h=high?72*scale:16*scale;
                const offset=x+(col===-1?-2:2);
                rect(x,y+21,31,8,'#555f68');
                for(let j=-14;j<=14;j+=3){
                    rect(x+j,y+21,.4,6,'#c5c7bd');
                    if(rand()<.35)rect(x+j+1.5,y+21,2,4,pick(['#c7d1d8','#38485a','#bd684c']));
                }
                shade(offset,y-4,wide*29,32,h);
                add(key,offset,y-4,0,wide,scale,length,pick(['#fff6ea','#d1e9ff','#efefff','#ffffff']),rand()<.5?0:Math.PI);
                tree(x+18,y+16);tree(x-18,y-9);
            }
        }
        if(harbor){
            const water=new T.Mesh(new T.PlaneGeometry(301,280).rotateX(-Math.PI/2),sea);
            water.position.set(-129.5,.12,z);
            group.add(water);
            box(33,0,1,25,2,280,'#9eabb1');
            for(let j=-135;j<140;j+=10){
                box(22,j,2.2,1,1,4,'#efbc6a');
                box(37,j,2,3,1,7,'#748291');
            }
            for(const y of [-54,70]){
                box(2,y,1,47,2,56,'#94a3ae');
                add('Crane',-12,y+8,2,.89,.94,.86);
                for(let k=0;k<22;k++){
                    const color=['#c35e42','#2b687b','#d09950','#557996'][Math.floor(rand()*4)];
                    box(0+k%5*4.5,y-21+Math.floor(k/5)*9,4+rand(),3.8,4,8,color);
                }
            }
            if(i===1){
                box(-110,0,12,340,2,15,'#637784');
                // Connect the span to the east-west street with a sloped approach.
                const incline=-Math.atan2(13,120);
                box(120,0,5.5,121,2,12,'#687886');
                props[props.length-1].push(incline);
                for(const x of [24,51,88,120]){
                    const h=x<60?11:(180-x)*13/120-2;
                    box(x,0,h/2,3,h,9,'#95a8b3');
                }
                for(let j=-275;j<60;j+=10)box(j,0,13.1,5,.1,.42,'#ffdc87');
                for(const s of [-1,1]){
                    box(-110,s*7,13,340,1,1,'#e7e1d2');
                    box(120,s*5.8,6.65,121,.65,.6,'#d5dadb');
                    props[props.length-1].push(incline);
                    for(const x of [-120,-39]){
                        box(x,s*7,23,3,46,3,'#e7e1d2');
                        for(let k=-3;k<=3;k++)if(k){
                            const cable=[x+6*k,s*7,30,1,Math.hypot(32,k*12),1,'#d1d7da'];
                            box(...cable);props[props.length-1].push(Math.atan2(k*12,32));
                        }
                    }
                }
            }
        }
        if(high){
            for(const s of [-1,1])box(s*5,0,12,1,1.6,280,'#b2c4cb');
            box(0,0,11,10,1.8,280,'#617381');
            for(let j=-124;j<140;j+=28){
                box(0,j,5,2,10,3,'#adb5bc');
                box(0,j,12,.5,.1,11,'#f3d8a2');
            }
        }
        if(i>=15&&i<=17){
            rect(0,0,211,280,'#69727c');
            for(let a=-96;a<=96;a+=16)for(let b=-126;b<=126;b+=28)
                rect(a,b,15.6,27.6,rand()<.5?'#848b90':'#7c848a');
            for(const s of [-1,1]){
                rect(s*84,0,9,280,'#404d5c');
                rect(s*84,0,.7,280,'#d0aa69');
                for(let k=-126;k<140;k+=28){
                    box(s*94,k,4,11,8,20,'#8593a2');
                    box(s*94,k,8,8,1,15,'#536479');
                }
            }
            for(const side of [-1,1]){
                rect(side*64,0,11,280,'#505866');
                rect(side*70,0,.9,280,'#d3ac65');
                for(let j=-126;j<140;j+=28){
                    rect(side*64,j,1,9,'#ded7ca');
                    box(side*77,j,2,5,4,19,'#c4c7c1');
                    box(side*77,j,4.1,4,.4,15,'#566578');
                }
                for(let j=-136;j<140;j+=8){
                    rect(side*53,j,3,5,'#4a5661');
                    rect(side*56,j,1,3,'#ffbc5a');
                }
            }
            if(i===15||i===16){
                for(const side of [-1,1]){
                    for(let j=0;j<4;j++){
                        const y=j*35+12;
                        rect(side*38,y,20,30,'#57616e');
                        for(let n=-4;n<=4;n++)rect(side*38,y+n*3,17,1.5,'#8b939a');
                        box(side*49,y,1.2,2,2.4,30,'#a4afba');
                    }
                    for(let j=0;j<3;j++){
                        const y=j*42+23;
                        g.strokeStyle='#c1c2bb';
                        g.lineWidth=1.6;
                        g.beginPath();
                        g.moveTo(14*side,y+5);
                        g.lineTo(8*side,y);
                        g.lineTo(2*side,y+5);
                        g.stroke();
                    }
                }
            }
            if(i===16||i===17){
                g.save();
                g.translate(0,(i-16)*280-11);
                for(let k=0;k<32;k++){
                    g.save();
                    g.translate(0,-106);
                    g.rotate(k*Math.PI/16);
                    rect(0,49,1.1,37,'#394252');
                    rect(0,60,6,8,'#4c5360');
                    rect(0,62,4,1,'#eecb89');
                    g.restore();
                }
                rect(0,-106,2,91,'#313f4c');
                rect(0,-106,91,2,'#313f4c');
                for(const r of [72,66,49,46,38]){
                    g.beginPath();g.arc(0,-106,r,0,Math.PI*2);
                    g.lineWidth=r===66?5:1.6;g.strokeStyle=r===49?'#ddae65':'#404958';g.stroke();
                }
                for(let k=-3;k<=3;k++){
                    rect(k*18,-67,12,3,'#d8a865');
                    rect(k*18,-53,12,1,'#4e5962');
                }
                g.restore();
            }
        }
        // Grain breaks up uniformly lit concrete at low altitude.
        for(let k=0;k<5200;k++)rect(rand()*560-280,rand()*280-140,.9,.9,'#202d3c26');
        const map=new T.CanvasTexture(tile);
        map.colorSpace=T.SRGBColorSpace;
        map.wrapS=T.RepeatWrapping;
        map.repeat.x=3;
        const ground=new T.Mesh(plane,new T.MeshBasicMaterial({map}));
        ground.position.z=z;
        group.add(ground);
        scene.add(group);
        return {group,props,map,ground};
    }
    // Translucent wisps sit between the rooftops and the flight camera.
    const haze=document.createElement('canvas');
    haze.width=haze.height=256;
    const brush=haze.getContext('2d'), mist=seeded(650);
    for(let j=0;j<85;j++){
        const x=40+mist()*176,y=75+mist()*105;
        const glow=brush.createRadialGradient(x,y,0,x,y,15+23*mist());
        glow.addColorStop(0,'rgba(237,248,255,.34)');
        glow.addColorStop(1,'rgba(237,248,255,0)');
        brush.fillStyle=glow;
        brush.fillRect(0,0,256,256);
    }
    const cloudMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(haze),transparent:true,opacity:.38,depthWrite:false});
    const sheet=new T.PlaneGeometry(182,120).rotateX(-Math.PI/2);
    for(let j=0;j<15;j++){
        const cloud=new T.Mesh(sheet,cloudMat);
        cloud.position.set(108*Math.cos(j*2.26),111,-j*260-65);
        scene.add(cloud);
    }
    let last=-99, lastZ=Infinity, lastAspect=0;
    const frustum=new T.Frustum(), bounds=new T.Sphere(), matrix=new T.Matrix4();
    // Pad for motion between visibility updates, including the moving look-at target.
    function inView([key,x,y,z,w,h,d]){
        const geo=parts.get(key)[0];
        if(!geo.boundingSphere)geo.computeBoundingSphere();
        bounds.center.set(x,y+geo.boundingSphere.center.y*h,z);
        bounds.radius=42+geo.boundingSphere.radius*Math.max(w,h,d);
        return frustum.intersectsSphere(bounds);
    }
    function refresh(index){
        for(const [k,b] of blocks)if(k<index-1||k>index+3){
            scene.remove(b.group);
            b.map.dispose();
            b.ground.material.dispose();
            b.group.children.forEach(o=>{if(o.geometry!==plane)o.geometry.dispose()});
            blocks.delete(k);
        }
        camera.updateMatrixWorld();
        frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
        const batches=new Map();
        for(let k=index-1;k<=index+3;k++){
            if(!blocks.has(k))blocks.set(k,block(k));
            for(const item of blocks.get(k).props){
                if(!inView(item))continue;
                if(k>=index+2&&['leaf','cube'].includes(item[0]))continue;
                if(!batches.has(item[0]))batches.set(item[0],[]);
                batches.get(item[0]).push(item);
            }
        }
        for(const mesh of pools.values())mesh.visible=false;
        for(const [key,list] of batches){
            let mesh=pools.get(key);
            if(!mesh||mesh.instanceMatrix.count<list.length){
                if(mesh){scene.remove(mesh);mesh.dispose()}
                mesh=new T.InstancedMesh(...parts.get(key),Math.max(64,list.length*2));
                scene.add(mesh);
                pools.set(key,mesh);
            }
            mesh.visible=true;
            mesh.count=list.length;
            list.forEach(([,x,y,z,w,h,d,color,ry,rz],j)=>{
                dummy.position.set(x,y,z);
                dummy.scale.set(w,h,d);
                dummy.rotation.set(0,ry,rz||0);
                dummy.updateMatrix();
                mesh.setMatrixAt(j,dummy.matrix);
                mesh.setColorAt(j,tint.set(color));
            });
            mesh.instanceMatrix.needsUpdate=true;
            mesh.instanceColor.needsUpdate=true;
            mesh.computeBoundingSphere();
        }
    }
    return {draw(renderer,timer,w,h){
        const view=viewAt(timer);

        sea.uniforms.clock.value=timer*.024;
        camera.position.set(view.x,view.y,view.z);
        camera.lookAt(view.tx,0,view.tz);
        camera.aspect=w/h;
        camera.updateProjectionMatrix();
        if(last!==view.index||Math.abs(lastZ-view.z)>18||camera.aspect!==lastAspect){
            refresh(view.index);
            last=view.index;
            lastZ=view.z;
            lastAspect=camera.aspect;
        }
        renderer.render(scene,camera);
    }};
}
