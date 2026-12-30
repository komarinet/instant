// Blender space: Z up, -Y facing camera. Transform each exported part once at load time.
window.BriarView=(()=>{
    let renderer,request;
    const clamp=x=>Math.min(1,Math.max(0,x));
    const seed=i=>{const v=Math.sin(i*27.31+17.4)*438.123;return v-Math.floor(v)};
    function bake(table,parts){
        const floats=[];
        for(const [key,hex,part,x,y,z,sx,sy,sz,rx,ry,rz] of parts){
            const [coords,ids]=table[key],points=[];
            const color=[0,2,4].map(k=>parseInt(hex.slice(k,k+2),16)/255);
            const joint={left:-1,right:1,bough:2}[part]||0;
            for(let i=0;i<coords.length;i+=3){
                let a=coords[i]*sx,b=coords[i+1]*sy,c=coords[i+2]*sz;
                [b,c]=[b*Math.cos(rx)-c*Math.sin(rx),b*Math.sin(rx)+c*Math.cos(rx)];
                [a,c]=[a*Math.cos(ry)+c*Math.sin(ry),c*Math.cos(ry)-a*Math.sin(ry)];
                points.push([x+a*Math.cos(rz)-b*Math.sin(rz),y+b*Math.cos(rz)+a*Math.sin(rz),z+c]);
            }
            for(let i=0;i<ids.length;i+=3){
                const a=points[ids[i]],b=points[ids[i+1]],c=points[ids[i+2]];
                const u=b.map((p,i)=>p-a[i]),v=c.map((p,i)=>p-a[i]);
                const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
                const len=(Math.hypot(...normal)||1)*Math.sign(sx*sy*sz);
                const n=normal.map(f=>f/len);
                for(const pt of [a,b,c])floats.push(...pt,...n,...color,joint);
            }
        }
        return new Float32Array(floats);
    }
    function build(data){
        const layer=document.createElement('canvas'),gl=layer.getContext('webgl',{alpha:true,antialias:true});
        if(!gl)return null;
        layer.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer=null;});
        layer.addEventListener('webglcontextrestored',()=>{renderer=build(data);});
        const program=gl.createProgram();
        function shader(type,src){
            const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);
            if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
            gl.attachShader(program,sh);gl.deleteShader(sh);
        }
        shader(gl.VERTEX_SHADER,`
            attribute vec3 vert,normal,tint;attribute float joint;
            uniform vec4 box,motion; uniform float aspect;
            varying vec3 color;
            void main(){
                vec3 p=vert;float phase=motion.x;
                bool actor=motion.y>0.5;
                float glow=0.;
                if(actor){
                    if(abs(joint)==1.){
                        float a=sin(phase)*.82;
                        p.y+=abs(p.x)*sin(a);p.x*=cos(a);p.z+=abs(p.x)*.15*sin(phase);
                    }
                    p.z*=1.+.042*sin(phase*1.42);
                    float a=motion.w;
                    p.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy;
                    gl_Position=vec4(box.x+p.x*box.z,box.y+p.z*box.w,p.y*.24,1.);
                    glow=.28*pow(max(0.,dot(normal,normalize(vec3(.32,-.78,.55)))),10.);
                }else{
                    if(joint==2.)p.x+=.65*sin(phase+p.z*.3)*max(0.,p.z-2.)*.22;
                    p.x+=motion.w*sin(phase*.53)*p.z*.08;
                    float d=box.y+p.y*box.w;
                    gl_Position=vec4((box.x+p.x*box.w)*1.47/aspect,d*.65+(box.z+p.z*box.w-9.)*1.47,d*.98-1.,d);
                }
                float light=max(0.,dot(normal,normalize(vec3(.45,-.57,.77))));
                color=tint*(.53+.52*light)+glow;
                if(actor)color+=tint*.17;
                else{
                    float haze=smoothstep(9.,74.,gl_Position.w);
                    color=mix(color,mix(vec3(.39,.62,.55),vec3(.09,.09,.22),motion.z),haze);
                    color*=.77;
                    if(tint.b>.88&&tint.g>.85)color+=vec3(.15,.31,.31);
                }
            }`);
        shader(gl.FRAGMENT_SHADER,'precision mediump float;varying vec3 color;void main(){gl_FragColor=vec4(color,1.);}');
        gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
        gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
        const attrs=['vert','normal','tint','joint'].map(n=>gl.getAttribLocation(program,n));
        attrs.forEach(a=>gl.enableVertexAttribArray(a));
        const [box,motion,aspect]=['box','motion','aspect'].map(n=>gl.getUniformLocation(program,n));
        const objects={};
        for(const name of ['elder0','elder1','elder2','crag','moth','wasp','bat','iris','dragon']){
            const verts=bake(data.meshes,data.models[name]),buf=gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,verts,gl.STATIC_DRAW);
            objects[name]={buf,n:verts.length/10};
        }
        function paint(key,x,y,z,k,time,actor,mix,turn){
            const {buf,n}=objects[key];gl.bindBuffer(gl.ARRAY_BUFFER,buf);
            attrs.forEach((a,i)=>gl.vertexAttribPointer(a,i===3?1:3,gl.FLOAT,false,40,i*12));
            gl.uniform4f(box,x,y,z,k);gl.uniform4f(motion,time,actor,mix,turn);
            gl.drawArrays(gl.TRIANGLES,0,n);
        }
        const flight=window.BriarFlight?.build(gl);
        return (s,c,w,h,t,mix,frame)=>{
            const quality=Math.min(window.devicePixelRatio||1,1.45,Math.sqrt(780000/(w*h)));
            const W=Math.round(w*quality),H=Math.round(h*quality);
            if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H;gl.viewport(0,0,W,H);}
            gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
            if(frame && flight){
                attrs.forEach(a=>gl.disableVertexAttribArray(a));
                flight(frame);
                attrs.forEach(a=>gl.enableVertexAttribArray(a));
            }
            gl.useProgram(program);
            gl.uniform1f(aspect,w/h);
            for(const e of s.enemies){
                e.rendered=false;
                if(e.isBoss||e.isHidden||!e.scale||e.deathTimer>=180)continue;
                const k=e.size*e.scale*(e.isBoss?.78:1)*(1-clamp((e.deathTimer-100)/80));
                paint(e.type,2*e.x/w-1,1-2*e.y/h,k*2/w,k*2/h,e.moveTimer*(e.isBoss?.076:.18),1,mix,.24*Math.sin(e.moveTimer*.052));
                e.rendered=true;
            }
            c.drawImage(layer,0,0,w,h);
        };
    }
    function preload(){
        const models=request??=fetch('models/briar.json?v=1').then(r=>{if(!r.ok)throw Error(r.status);return r.json();})
            .then(data=>{renderer=build(data)}).catch(e=>{renderer=null;request=null;console.warn('Briar: Blender stills',e)});
        return Promise.all([models,window.BriarFlight?.preload()]);
    }
    function draw(s,c,w,h,t){
        const mix=clamp((t-1260)/210),assets=s.advManager.assets;
        c.save();
        const frame=window.BriarFlight?.frame(s,t,w/h);
        if(!frame){
            BriarBackdrop.scene(c,assets,0,0,w,h,t,false,true);
            if(mix>0){
                c.globalAlpha=mix;
                BriarBackdrop.scene(c,assets,0,0,w,h,t,true,true);
                c.globalAlpha=1;
            }
        }else if(!renderer)BriarFlight.canvas(c,w,h,frame);
        if(renderer)renderer(s,c,w,h,t,mix,frame);
        else for(const e of s.enemies)e.rendered=false;
        c.restore();
    }
    return {preload,draw};
})();
