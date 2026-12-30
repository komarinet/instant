// Shared by the game and the ADV preview. All coordinates are CSS pixels.
window.IceVisuals = (() => {
    const tau = 2*Math.PI;
    const fract = n => n-Math.floor(n);
    const seed = i => fract(Math.sin(137.17*i+4.8)*14379.93);
    function snow(c,w,h,t,dense,strength=1) {
        const gust = 1 + .35*Math.sin(t*.027);
        for (let n=0;n<3;n++) {
            const v = (1+n*.84)*(dense?1:.67);
            c.strokeStyle = 'rgba(225,250,255,'+((dense?.29:.14)+n*.09)+')';
            c.lineWidth = .62+n*.59;
            c.beginPath();
            for(let i=n*120;i<n*120+Math.ceil((dense?115:54)*strength);i++){
                const x=fract(seed(i)-v*(t*3.2+16*Math.sin(t*.035))/(w+50))*(w+50)-25;
                const y=fract(seed(i+780)+t*v*1.8/(h+30))*(h+30)-15;
                c.moveTo(x,y); c.lineTo(x-v*4*gust,y+2*v);
            }
            c.stroke();
        }
    }
    // Weather is a separate, continuous overlay; an absent choice keeps the original ice backgrounds.
    function weatherType(cut) {
        if (['none','snow','blizzard','rain','fog'].includes(cut.weather)) return cut.weather;
        return cut.bg === 'ice_sea.webp' ? 'blizzard' : cut.bg?.startsWith('ice_') ? 'snow' : 'none';
    }
    function weatherIntensity(cut) {
        return typeof cut.weatherStrength === 'number' && Number.isFinite(cut.weatherStrength)
            ? Math.max(0, Math.min(100,cut.weatherStrength))/100 : 1;
    }
    function rain(c,w,h,t,strength) {
        for(let n=0;n<3;n++){
            const v=1+n*.52;
            c.strokeStyle='rgba(192,221,245,'+(.23+n*.10)+')';
            c.lineWidth=.65+n*.42;
            c.beginPath();
            for(let i=0;i<Math.ceil((65+n*13)*strength);i++){
                const j=i+n*150+1600;
                const x=fract(seed(j)-t*v*1.1/(w+40))*(w+40)-20;
                const y=fract(seed(j+600)+t*v*9/(h+45))*(h+45)-22;
                const len=(9+seed(j+900)*7)*v;
                c.moveTo(x,y);c.lineTo(x-len*.13,y+len);
            }
            c.stroke();
        }
    }
    function fog(c,w,h,t,strength) {
        c.fillStyle='rgba(201,215,224,'+(.16*strength)+')';
        c.fillRect(0,0,w,h);
        // Wide, soft banks drift at different speeds and heights without a hard edge.
        for(let i=0;i<7;i++){
            const r=Math.max(w*.56,h*.36);
            const x=fract(seed(i+2600)+t*(.00016+i*.000035))*(w+2*r)-r;
            const y=h*(.3+seed(i+2800)*.65);
            c.save();c.translate(x,y);c.scale(1,.44+seed(i+2900)*.19);
            const g=c.createRadialGradient(0,0,0,0,0,r);
            g.addColorStop(0,'rgba(214,229,237,'+(.37*strength)+')');
            g.addColorStop(.55,'rgba(199,215,226,'+(.17*strength)+')');
            g.addColorStop(1,'rgba(192,211,223,0)');
            c.fillStyle=g;c.fillRect(-r,-r,r*2,r*2);c.restore();
        }
    }
    function weather(c,cut,x,y,w,h,t){
        const type=weatherType(cut), strength=weatherIntensity(cut);
        if(type==='none'||strength===0||w<=0||h<=0)return;
        c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
        c.globalAlpha*=.35+.65*strength;
        if(type==='fog')fog(c,w,h,t,strength);
        else if(type==='rain')rain(c,w,h,t,strength);
        else snow(c,w,h,t,type==='blizzard',strength);
        c.restore();
    }
    function spire(c,x,y,w,h,lean) {
        c.save(); c.translate(x,y); c.transform(w,0,lean*w,h,0,0);
        const rim=c.createLinearGradient(0,-1,0,0);
        rim.addColorStop(0,'#eaffff');rim.addColorStop(.47,'#76e4ff');rim.addColorStop(1,'#135383');
        function face(col,...p){
            c.fillStyle=col;c.beginPath();
            for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
            c.closePath(); c.fill();
        }
        face(rim,0,-1,-.42,-.41,-.53,-.04,-.27,0,.32,0,.5,-.12,.32,-.67);
        face('#175199bc',0,-1,.32,-.67,.5,-.12,.18,-.23);
        face('#d7ffffc9',0,-1,-.21,-.27,-.42,-.41);
        face('#24488ca8',-.21,-.27,.18,-.23,.32,0,-.27,0);
        face('#93f8ffcc',0,-1,.18,-.23,-.21,-.27);
        face('#edffff',0,-1,.05,-.42,.18,-.23);
        face('#b1faff9e',-.53,-.04,.18,-.23,-.27,0);
        c.restore();
    }
    function halo(c,x,y,r) {
        const g=c.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,'#b5ffffea');g.addColorStop(.54,'#3fcdff86');g.addColorStop(1,'#20caff00');
        c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    function dialogue(c,cut,assets,x,y,w,h,t){
        c.save(); c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
        if(cut.bg?.startsWith('ice_') && cut.flightSprite==='ice_king.webp'){
            c.fillStyle='#04184562'; c.fillRect(0,0,w,h);
            for(const side of [-1,1])for(let i=0;i<6;i++){
                let d=seed(i+side*25);
                spire(c,w*(.5+side*(.14+i*.068)),h*(.57+i*.065),w*(.075+i*.019),
                    h*(.19+i*.052+d*.21),side*(.4-d));
            }
            const a=assets[cut.flightSprite], r=Math.min(w*.49,h*.57);
            const cy=h*.44+Math.sin(t*.055)*h*.018;
            halo(c,w/2,cy,r*.97);
            if(a?.naturalWidth)c.drawImage(a,w*.5-r,cy-r/1.5,2*r,r*4/3);
        }
        c.restore();
        weather(c,cut,x,y,w,h,t);
    }

    // Displaced perspective grid. Re-sample the sea in world space while
    // keeping triangle density highest near the player.
    const seaVS = `
    attribute vec2 grid;
    uniform float ratio,clock;
    varying vec3 pos;
    varying vec3 norm;
    varying float foam;
    void swell(inout vec3 p,inout vec2 slope,vec2 d,float k,float a,float rate){
        float phase=dot(p.xz,d)*k-clock*rate;
        p.y+=sin(phase)*a;
        slope+=d*(cos(phase)*a*k);
        p.xz+=.52*d*a*cos(phase);
    }
    void main(){
        float z=5.0+grid.y*grid.y*108.;
        vec3 p=vec3(grid.x*ratio*z*.64,0.,z+clock*5.8);
        vec2 slope=vec2(0.);
        swell(p,slope,vec2(.34,.94),.77,.41,2.1);
        swell(p,slope,vec2(-.68,.73),1.13,.26,2.75);
        swell(p,slope,vec2(.85,.53),1.75,.145,3.25);
        swell(p,slope,vec2(-.19,.98),2.48,.081,4.1);
        swell(p,slope,vec2(.55,.84),3.57,.047,4.9);
        norm=vec3(-slope.x,1.,-slope.y);pos=p;
        foam=p.y+.28*length(slope);
        float depth=p.z-clock*5.8;
        gl_Position=vec4(p.x*1.83/ratio,depth*.91-1.83*(7.6-p.y),depth*.94-4.,depth);
    }`;
    const seaFS = `
    precision highp float;
    uniform float clock;
    uniform sampler2D detail;
    varying vec3 pos;
    varying vec3 norm;
    varying float foam;
    void main(){
        vec2 uv=pos.xz*vec2(.031,.061);
        vec3 a=texture2D(detail,uv+clock*vec2(.012,-.024)).rgb;
        vec3 b=texture2D(detail,uv.yx*1.87+clock*.033).rgb;
        vec3 n=normalize(norm+vec3(a.r+b.g-1.,0.,a.g+b.r-1.)*.45);
        vec3 v=normalize(vec3(0.,7.6,clock*5.8)-pos);
        vec3 r=reflect(-v,n);
        float fres=pow(1.-clamp(dot(n,v),0.,1.),3.);
        float dist=pos.z-clock*5.8;
        vec3 water=mix(vec3(.014,.073,.153),vec3(.043,.37,.46),smoothstep(-.52,.88,foam));
        vec3 sky=mix(vec3(.73,.89,1.),vec3(.115,.24,.43),smoothstep(-.18,.78,r.y));
        vec3 color=mix(water,sky,.11+.79*fres);
        float glint=max(0.,dot(r,normalize(vec3(.12,.45,1.))));
        color+=vec3(1.,.86,.59)*(.27*pow(glint,17.)+.83*pow(glint,180.));
        float cap=smoothstep(.65,.96,foam+(a.b+.6*b.b-.8)*.65);
        color=mix(color,vec3(.73,.91,.98),cap*.78);
        float haze=smoothstep(23.,107.,dist);
        color*=.73+.27*smoothstep(17.,75.,dist);
        gl_FragColor=vec4(mix(color,vec3(.51,.68,.79),haze*.78),1.-smoothstep(54.,106.,dist));
    }`;
    const actorVS=`
    attribute vec3 vertex; attribute vec3 paint;
    uniform vec4 rect;
    uniform vec4 pose;
    varying vec2 uv; varying vec3 surface;
    mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
    void main(){
        vec3 p=vertex/12000.;
        uv=paint.xy/12000.;
        float t=pose.x;
        if(paint.z==1.){
            float side=sign(p.x);
            vec2 hinge=vec2(side*.19,.04);
            p.xz=hinge+rot(side*pose.y)*(p.xz-hinge);
            p.y+=pose.y*.31*abs(p.x);
        }else if(paint.z==2.){
            p.xz=rot(sin(t)*.37)*p.xz;
            p.x+=.058*sin(t*1.3);
        }else if(paint.z==3.){
            p.x+=.12*sin(4.*p.y+t)*max(.0,.42-p.y);
            p.z+=.08*cos(5.*p.y+t);
        }
        p.xz=rot(pose.z)*p.xz;
        p.yz=rot(pose.w)*p.yz;
        surface=p;
        float depth=1.-p.z*.13;
        gl_Position=vec4(rect.xy*depth+p.xy*rect.zw,-p.z*.64,depth);
    }`;
    const actorFS=`
    #extension GL_OES_standard_derivatives : enable
    precision highp float;
    varying vec2 uv; varying vec3 surface;
    uniform sampler2D skin;
    uniform float flash, waterline;
    void main(){
        vec4 mat=texture2D(skin,uv);
        if(mat.a<.42 || gl_FragCoord.y<waterline)discard;
        vec3 n=normalize(cross(dFdx(surface),dFdy(surface)));
        vec3 light=normalize(vec3(-.44,.65,.72));
        float spec=pow(max(dot(n,normalize(light+vec3(0,0,1))),0.),32.);
        vec3 col=mat.rgb*(.84+.24*max(0.,dot(n,light)))+vec3(.25,.64,.83)*spec*.39;
        col+=vec3(.12,.37,.6)*pow(1.-abs(n.z),3.);
        gl_FragColor=vec4(mix(col,vec3(.92,1.,1.),flash),1.);
    }`;
    let payload, request, renderer;
    function preload(){
        const read=async file=>{
            const r=await fetch('models/ice.'+file+'?v=1');
            if(!r.ok)throw Error(r.status);
            return file==='json'?r.json():r.arrayBuffer();
        };
        return request??=Promise.all([read('json'),read('bin')]).then(a=>payload=a)
            .catch(e=>{request=null;console.warn('Ice model fallback',e);});
    }
    function build(assets){
        const layer=document.createElement('canvas');
        const gl=layer.getContext('webgl',{antialias:false,alpha:true,premultipliedAlpha:false});
        if(!gl||!gl.getExtension('OES_standard_derivatives'))return null;
        layer.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=null;});
        layer.addEventListener('webglcontextrestored',()=>{renderer=undefined;});
        function program(vs,fs){
            const p=gl.createProgram();
            for(const [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
                const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
                if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
                gl.attachShader(p,s);gl.deleteShader(s);
            }
            gl.linkProgram(p);
            if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
            return p;
        }
        function buffer(target,data){
            const b=gl.createBuffer();gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);return b;
        }
        function texture(img){
            const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
            gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
            if(img){
                for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
                gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
            }else{
                const bytes=new Uint8Array(128*128*4);
                for(let i=0;i<bytes.length;i++)bytes[i]=seed(i)*255;
                gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,128,128,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
                gl.generateMipmap(gl.TEXTURE_2D);
                gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
            }
            return tex;
        }
        const sea=program(seaVS,seaFS),actor=program(actorVS,actorFS);
        const clock=gl.getUniformLocation(sea,'clock'),ratio=gl.getUniformLocation(sea,'ratio');
        const grid=gl.getAttribLocation(sea,'grid'),pos=gl.getAttribLocation(actor,'vertex'),uv=gl.getAttribLocation(actor,'paint');
        const rect=gl.getUniformLocation(actor,'rect'),pose=gl.getUniformLocation(actor,'pose'),flash=gl.getUniformLocation(actor,'flash');
        const waterline=gl.getUniformLocation(actor,'waterline');
        const water=[],ids=[],nx=128,nz=160;
        for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
            water.push(2*i/nx-1,j/nz);
            const k=j*(nx+1)+i;
            if(i<nx&&j<nz)ids.push(k,k+1,k+nx+1,k+1,k+nx+2,k+nx+1);
        }
        const V=gl.ARRAY_BUFFER,I=gl.ELEMENT_ARRAY_BUFFER;
        const vbo=buffer(V,new Float32Array(water)),ibo=buffer(I,new Uint16Array(ids));
        const noise=texture(),king=texture(assets['ice_king.webp']),pack=texture(assets['ice_pack.webp']);
        const [table,bin]=payload;
        const mesh=buffer(V,new Int16Array(bin)),index=buffer(I,new Uint16Array(bin));
        return (stg,c,w,h,t)=>{
            const scale=Math.min(devicePixelRatio||1,1.6,Math.sqrt(940000/(w*h)));
            const W=Math.round(w*scale),H=Math.round(h*scale);
            if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H;gl.viewport(0,0,W,H);}
            gl.enable(gl.DEPTH_TEST);
            gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
            gl.useProgram(sea);gl.bindTexture(gl.TEXTURE_2D,noise);
            gl.uniform1f(ratio,w/h);gl.uniform1f(clock,t/60);
            gl.bindBuffer(V,vbo);gl.bindBuffer(I,ibo);
            gl.enableVertexAttribArray(grid);gl.vertexAttribPointer(grid,2,gl.FLOAT,false,0,0);
            gl.drawElements(gl.TRIANGLES,ids.length,gl.UNSIGNED_SHORT,0);
            gl.disableVertexAttribArray(grid);
            gl.clear(gl.DEPTH_BUFFER_BIT);
            gl.useProgram(actor);gl.bindBuffer(V,mesh);gl.bindBuffer(I,index);
            gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(uv);
            for(const e of stg.enemies){
                e.rendered=false;
                if(e.isHidden||e.deathTimer>=180||!table[e.type]||!e.scale)continue;
                const [offset,count,total]=table[e.type];
                gl.vertexAttribPointer(pos,3,gl.SHORT,false,12,offset);
                gl.vertexAttribPointer(uv,3,gl.SHORT,false,12,offset+6);
                gl.bindTexture(gl.TEXTURE_2D,e.isBoss?king:pack);
                const r=e.size*e.scale, phase=e.moveTimer*(e.isBoss?.083:.15);
                gl.uniform4f(rect,2*e.x/w-1,1-2*e.y/h,r*2/w,r*2/h);
                gl.uniform4f(pose,phase,Math.sin(phase)*(e.type==='tern'?.94:.54),
                    e.yaw||0,e.pitch||0);
                const rising=!e.isBoss && e.type!=='tern' && e.moveTimer<60;
                gl.uniform1f(waterline,rising ? (h-e.startY+e.size*(.24-.06*(e.moveTimer-42)))*scale : -1);
                gl.uniform1f(flash,e.isDying?.35+.31*Math.sin(e.deathTimer*.67):e.charge||0);
                gl.drawElements(gl.TRIANGLES,total,gl.UNSIGNED_SHORT,offset+count*12);
                e.rendered=true;
            }
            gl.disableVertexAttribArray(pos);gl.disableVertexAttribArray(uv);
            c.drawImage(layer,0,0,w,h);
        };
    }
    function ocean(s,c,w,h,t){
        const assets=s.advManager.assets, bg=assets['ice_sea.webp'];
        c.fillStyle='#113451';c.fillRect(-10,-10,w+20,h+20);
        if(bg?.naturalWidth){
            const shift=Math.sin(t*.016)*.012*w;
            c.drawImage(bg,-.04*w+shift,-h*.29,w*1.08,h*1.05);
            c.drawImage(bg,0,bg.height*.47,bg.width,bg.height*.53,-.04*w,h*.28,w*1.08,h*.78);
        }
        if(renderer===undefined&&payload){
            try{renderer=build(assets);}catch(e){renderer=null;console.warn('Ice WebGL fallback',e);}
        }
        if(renderer)renderer(s,c,w,h,t);
        else {
            for(const e of s.enemies)e.rendered=false;
            for(let i=0;i<42;i++){
                let a=fract(seed(i)+t*.003);
                c.strokeStyle='#96e8ff64';c.beginPath();
                c.ellipse(w*seed(i+20),h*(.19+.88*a*a),w*(.02+a*.09),h*.014,0,.08,2.89);c.stroke();
            }
        }
        snow(c,w,h,t,false);
    }
    return {preload,dialogue,ocean,spire,halo,weather,weatherType,weatherIntensity};
})();
