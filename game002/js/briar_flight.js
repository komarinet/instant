// Combat only. Keep the ADV/editor artwork and the stage clock independent.
window.BriarFlight = (() => {
    const names = ['canopy', 'grove', 'gate', 'grotto', 'rift', 'arena'];
    const images = [];
    let loading;
    function preload() {
        return loading ??= Promise.all(names.map(async (name, i) => {
            const image = new Image();
            image.src = 'img/briar_flight_' + name + '.webp';
            await image.decode();
            images[i] = image;
        })).catch(error => {
            loading = null;
            console.warn('Briar flight fallback', error);
        });
    }

    // [start transition, end transition]. The cave entrance spans 1260..1470.
    const cuts = [[320, 480], [1260, 1330], [1396, 1470], [2520, 2680], [3660, 3910]];
    const clamp = x => Math.max(0, Math.min(1, x));
    const smooth = x => x*x*(3-2*x);
    function frame(s, t, aspect) {
        // The conversation can be delayed by a bomb. Match updateWaves on resume.
        const clock = s.splitTime ? t - s.splitTime + 2010 : Math.min(t, 2010);
        let a = 0;
        while (a < cuts.length && clock >= cuts[a][1]) a++;
        const cut = cuts[a];
        const fade = cut ? smooth(clamp((clock-cut[0])/(cut[1]-cut[0]))) : 0;
        const b = fade ? a+1 : a;
        if (!images[a] || !images[b]) return null;
        return {a, b, fade, t:clock, aspect,
            dim:1-.62*smooth(clamp(1-Math.abs(clock-1426)/48))};
    }

    // Texture centre, horizontal field and perspective slope. Project a continuous
    // strip downwards; the near end travels faster than the distant treetops.
    function lens(i, t, aspect) {
        if (i === 2 || i === 5) {
            const gate = i === 2;
            const p = clamp((t-1260)/210);
            const zoom = gate ? 1.04+2.7*p*p*p : 1.13+.028*Math.sin(t*.016);
            const span = Math.min(1, aspect*images[i].height/images[i].width)/zoom;
            return [.5-(gate ? .11*p : .025*Math.sin(t*.011)), gate ? .5+.047*p : .5+.022*Math.cos(t*.015),span,0];
        }
        const period = [500, 405, 0, 357, 314][i];
        const width = Math.min(.68, aspect*(i===0 ? 1.19 : 1.28));
        return [.5+.039*Math.sin(t*.0087)+.014*Math.cos(t*.018),1-(t%period)/period,width,i===0?.32:.46];
    }

    // Canvas fallback uses the same projection. Split strips at the wrap edge.
    function canvas(c,w,h,f) {
        function layer(i,alpha) {
            const img=images[i], W=img.width, H=img.height;
            const [cx,cy,span,slope]=lens(i,f.t,f.aspect);
            c.globalAlpha=alpha;
            const rows=slope ? 64 : 1;
            const height=Math.min(1,span*W/(H*f.aspect));
            const v=y=>(cy+y*height/(1+slope*y))*H;
            for(let j=0;j<rows;j++) {
                const u=j/rows-.5, sw=W*span/(1+slope*(u+.5/rows));
                const sx=W*cx-sw/2, sy=(v(u)%H+H)%H, sh=v(u+1/rows)-v(u);
                const y=j*h/rows, dh=h/rows, part=Math.min(1,(H-sy)/sh);
                c.drawImage(img,sx,sy,sw,sh*part,0,y,w,dh*part+.4);
                if(part<1)c.drawImage(img,sx,0,sw,sh*(1-part),0,y+dh*part,w,dh*(1-part)+.4);
            }
        }
        layer(f.a,1);
        if(f.fade)layer(f.b,f.fade);
        c.globalAlpha=1-f.dim*.94;
        c.fillStyle='#06081a';
        c.fillRect(0,0,w,h);
        c.globalAlpha=1;
    }

    function build(gl) {
        const program=gl.createProgram();
        function add(type,src) {
            const shader=gl.createShader(type);
            gl.shaderSource(shader,src);
            gl.compileShader(shader);
            if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
            gl.attachShader(program,shader);
            gl.deleteShader(shader);
        }
        add(gl.VERTEX_SHADER,`
            attribute vec2 pos; varying vec2 screen;
            void main(){screen=pos*vec2(.5,-.5); gl_Position=vec4(pos,0.,1.);}`);
        add(gl.FRAGMENT_SHADER,`
            #ifdef GL_FRAGMENT_PRECISION_HIGH
            precision highp float;
            #else
            precision mediump float;
            #endif
            varying vec2 screen;
            uniform sampler2D first, second;
            uniform vec4 lensA,lensB;
            uniform vec2 heights;
            uniform float fade,dim,phase,wet;
            vec2 uv(vec4 lens,float h){
                vec2 p=lens.xy+screen*vec2(lens.z,h)/(1.+screen.y*lens.w);
                p.y=fract(p.y);
                return p;
            }
            void main(){
                vec2 a=uv(lensA,heights.x);
                vec3 rgb=texture2D(first,a).rgb;
                if(fade>0.)rgb=mix(rgb,texture2D(second,uv(lensB,heights.y)).rgb,fade);
                // Restrict the moving glints to the blue water, away from HUD white.
                float ripple=sin(phase+screen.y*94.+sin(screen.x*23.+phase)*1.7);
                float water=wet*smoothstep(.06,.32,rgb.b-rgb.r);
                rgb+=vec3(.01,.036,.045)*water*ripple;
                float shade=.98-.42*dot(screen,screen);
                gl_FragColor=vec4(rgb*shade*dim,1.);
            }`);
        gl.linkProgram(program);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
        const pos=gl.getAttribLocation(program,'pos');
        const quad=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,quad);
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
        const uniforms={};
        for(const name of ['first','second','lensA','lensB','heights','fade','dim','phase','wet'])
            uniforms[name]=gl.getUniformLocation(program,name);
        const textures=[];
        function bind(unit,i) {
            gl.activeTexture(gl.TEXTURE0+unit);
            if(textures[i]) { gl.bindTexture(gl.TEXTURE_2D,textures[i]); return; }
            const tex=textures[i]=gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D,tex);
            gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
            gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,images[i]);
        }
        return f=>{
            gl.useProgram(program);
            gl.disable(gl.DEPTH_TEST);
            gl.bindBuffer(gl.ARRAY_BUFFER,quad);
            gl.enableVertexAttribArray(pos);
            gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
            bind(0,f.a); bind(1,f.b);
            gl.uniform1i(uniforms.first,0);
            gl.uniform1i(uniforms.second,1);
            const a=lens(f.a,f.t,f.aspect), b=lens(f.b,f.t,f.aspect);
            const height=(i,l)=>Math.min(1,l[2]*images[i].width/(images[i].height*f.aspect));
            gl.uniform4fv(uniforms.lensA,a);
            gl.uniform4fv(uniforms.lensB,b);
            gl.uniform2f(uniforms.heights,height(f.a,a),height(f.b,b));
            gl.uniform1f(uniforms.fade,f.fade);
            gl.uniform1f(uniforms.dim,f.dim);
            gl.uniform1f(uniforms.phase,(f.t*.056)%(2*Math.PI));
            gl.uniform1f(uniforms.wet,f.a>=3?1:0);
            gl.drawArrays(gl.TRIANGLES,0,3);
            gl.disableVertexAttribArray(pos);
            gl.enable(gl.DEPTH_TEST);
        };
    }
    return {preload, frame, canvas, build};
})();
