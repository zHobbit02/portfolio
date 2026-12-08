var K=Object.defineProperty;var Z=(i,t,e)=>t in i?K(i,t,{enumerable:!0,configurable:!0,writable:!0,value:e}):i[t]=e;var n=(i,t,e)=>Z(i,typeof t!="symbol"?t+"":t,e);import{W as ee,C as F,S as _,V as w,a as E,M as g,P as $,b as H,c as te,d as se,e as A,L as p,f as ie,F as ne,g as b,h as oe,i as O,j as re,R as Q,B as ae,I as D,E as le,k as X,Q as he,l as Y,A as ce,D as ue,m as de,n as me}from"./three.module-CPYWx6WL.js";const z=" .`-:;=+*ox%#@",pe=5,P=12;function ve(i){let t=i%2147483647;return()=>(t=t*16807%2147483647)/2147483647}const fe=1;function we(i,t){const e=ve(7),s=()=>-Math.log(1-e())-Math.log(1-e());i.fog=new ne(0,5,24);const o=new g(new $(80,80),new b({color:2754568}));o.rotation.x=-Math.PI/2,i.add(o);const a=new g(new oe(fe,96,48,0,Math.PI*2,0,Math.PI/2),new O({color:t.clone().lerp(new F(1,.75,.7),.35).multiplyScalar(1.5),fog:!1}));i.add(a);const v=new b({color:7215642});for(const[r,l]of[[1.3,.12],[1.6,.07],[1.9,.035]]){const h=new g(new re(r,r,l,96,1,!0),v);h.position.y=l/2,i.add(h);const c=new g(new Q(r-.3,r,96),v);c.rotation.x=-Math.PI/2,c.position.y=l,i.add(c)}const u=new ae(1,1,1),x=3400,M=new D(u,new b({color:13777466}),x),L=new X,S=new he,y=new le,f=new E,d=new E;let R=0;for(;R<x;){const r=R%5===0,l=r?2+e()*4.5:1.95+s()*.75;if(l>7.5)continue;const h=r?Math.PI/2+(e()-.5)*1.6:e()*Math.PI*2,c=Math.max(0,1-(l-2)/5);d.set(.05+e()*.16*(.6+c),.02+e()*e()*.3*(.4+c),.04+e()*.1),f.set(Math.cos(h)*l,d.y/2,Math.sin(h)*l),y.set((e()-.5)*1.1,-h+(e()-.5)*.5,(e()-.5)*1.1),M.setMatrixAt(R++,L.compose(f,S.setFromEuler(y),d))}i.add(M);const C=[];for(let r=-18;r<18;r+=.42)for(let l=-18;l<18;l+=.42){const h=r+(e()-.5)*.08,c=l+(e()-.5)*.08,m=Math.hypot(h,c);if(m<3.4||m>18)continue;const V=Math.min(1,Math.max(0,(6-m)/2.6));if(e()<.22+.5*V)continue;const W=(.15+e()*.85)*(1-.75*V)*(1+.7*e()**5);d.set(.16+e()*.14,W,.16+e()*.14),f.set(h,W/2,c),S.setFromEuler(y.set(0,(e()-.5)*.15,0)),!(c>4.4)&&C.push(new X().compose(f,S,d))}const k=new D(u,new b({color:9183778}),C.length);C.forEach((r,l)=>k.setMatrixAt(l,r)),i.add(k);const G=1500,q=new D(u,new b({color:13777466}),G);for(let r=0;r<G;r++){const l=3.6+e()*4.4,h=(e()-.5)*(2.4+(l-3.6)*1.1);d.set(.02+e()*.05,.01+e()*e()*.06,.02+e()*.04),f.set(h,d.y/2,l),y.set((e()-.5)*1.1,e()*Math.PI,(e()-.5)*1.1),q.setMatrixAt(r,L.compose(f,S.setFromEuler(y),d))}i.add(q);const B=new Y(t.clone().lerp(new F(1,.8,.75),.3),3.5,3.2,1.4);B.position.set(0,.9,5.6),i.add(B);const T=new Y(t.clone(),40,16,1.2);T.position.set(0,.7,0),i.add(T),i.add(new ce(16777215,.14));const I=new ue(16765136,.9);I.position.set(-4,7,3),i.add(I);const U=Array.from({length:3},()=>{const r=new g(new Q(.96,1,160),new O({color:t.clone().multiplyScalar(1.5),transparent:!0,blending:de,depthWrite:!1}));return r.rotation.x=-Math.PI/2,r.position.y=.02,i.add(r),r});return{pulse(r){U.forEach((l,h)=>{const c=(r*.32+h/U.length)%1,m=1.9+c*9;l.scale.set(m,m,m),l.material.opacity=(1-c)**1.6*.9}),T.intensity=34+10*Math.sin(r*2)}}}const j=`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
`,ge=`
  uniform sampler2D uSrc;
  uniform vec2 uDir;      // texel step
  uniform float uThreshold;
  varying vec2 vUv;
  void main() {
    vec3 acc = vec3(0.);
    float w[5]; w[0] = .227; w[1] = .195; w[2] = .122; w[3] = .054; w[4] = .016;
    for (int i = -4; i <= 4; i++) {
      vec3 c = texture2D(uSrc, vUv + uDir * float(i) * 2.).rgb;
      acc += max(c - uThreshold, 0.) * w[i < 0 ? -i : i];
    }
    gl_FragColor = vec4(acc, 1.);
  }
`,xe=`
  uniform sampler2D uScene;
  uniform sampler2D uGlow;
  uniform sampler2D uAtlas;
  uniform vec2 uRes;        // device px
  uniform float uCell;      // device px
  uniform float uUnit;      // device px of 10 CSS px: keeps the cursor effects the same size
  uniform float uGlyphs;
  uniform vec2 uMouse;      // device px, bottom-left origin
  uniform float uHole;
  uniform vec3 uRipples[RIPPLES]; // one per click: xy device px, z age s (<0 none)
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vUv;

  void main() {
    vec2 cell = floor(gl_FragCoord.xy / uCell);
    vec2 c = (cell + 0.5) * uCell;
    vec2 local = fract(gl_FragCoord.xy / uCell);
    vec2 o = vec2(uCell * 0.25) / uRes;
    vec3 sc = (texture2D(uScene, c / uRes + o).rgb + texture2D(uScene, c / uRes - o).rgb
             + texture2D(uScene, c / uRes + vec2(o.x, -o.y)).rgb + texture2D(uScene, c / uRes - vec2(o.x, -o.y)).rgb) * 0.25;
    float lum = max(sc.r, max(sc.g * 1.4, sc.b * 1.4));
    float level = clamp(pow(lum, 0.7) * 1.4, 0., 1.);
    level *= 0.94 + 0.06 * sin(uTime * 3. + dot(cell, vec2(12.9898, 78.233)));   // faint shimmer

    float md = length(c - uMouse) / uUnit;
    float hole = clamp(exp(-md * md / 30.) * uHole * (1. + 0.25 * sin(uTime * 14. + cell.x + cell.y)), 0., 1.);
    float ring = 0.;
    for (int i = 0; i < RIPPLES; i++) {
      vec3 r = uRipples[i];
      if (r.z < 0.) continue;
      float rd = length(c - r.xy) / uUnit;
      ring += exp(-pow(rd - r.z * 70., 2.) / 6.) * exp(-r.z * 1.2);
    }
    level = clamp(level * (1. - hole) + ring * 0.7, 0., 0.999);

    float g = texture2D(uAtlas, vec2((floor(level * uGlyphs) + local.x) / uGlyphs, local.y)).a;
    float hot = smoothstep(0.62, 1., level);
    vec3 col = mix(uColor * (0.55 + 0.9 * level), vec3(1., 0.78, 0.72), hot * 0.85);
    float ga = g * min(1., 0.35 + 0.8 * level);

    vec3 glow = texture2D(uGlow, vUv).rgb * 1.75 * (1. - hole);
    float gl = clamp(max(glow.r, max(glow.g, glow.b)), 0., 1.);
    vec3 glowCol = mix(uColor, vec3(1., 0.55, 0.45), 0.4) * gl;
    float a = ga + gl * 0.7 * (1. - ga);
    vec3 rgb = (col * ga + glowCol * 0.7 * (1. - ga)) / max(a, 1e-4);
    gl_FragColor = vec4(rgb, a);
  }
`;function J(i){const t=document.createElement("canvas");t.width=i*z.length,t.height=i;const e=t.getContext("2d");e.fillStyle="#fff",e.font=`600 ${Math.round(i*.9)}px "JetBrains Mono", ui-monospace, monospace`,e.textAlign="center",e.textBaseline="middle",[...z].forEach((o,a)=>e.fillText(o,a*i+i/2,i/2+1));const s=new me(t);return s.minFilter=p,s.generateMipmaps=!1,s}function N(i){const t=i<1?1+(1-i)*1.4:1;return{fov:48,position:[0,2.6*t,5.2*t],target:[0,-.7,0]}}class be{constructor(t,e){n(this,"renderer");n(this,"scene",new H);n(this,"view",new te(48,1,.1,60));n(this,"flat",new se);n(this,"sceneRT",new A(1,1,{minFilter:p,magFilter:p}));n(this,"blurA",new A(1,1,{minFilter:p,magFilter:p}));n(this,"blurB",new A(1,1,{minFilter:p,magFilter:p}));n(this,"blurMat");n(this,"asciiMat");n(this,"quad");n(this,"quadScene",new H);n(this,"atlas");n(this,"city");n(this,"dpr",Math.min(window.devicePixelRatio,2));n(this,"swingTarget",new w);n(this,"swing",new w);n(this,"mouseCss",new w(-9999,-9999));n(this,"hole",0);n(this,"holeVel",0);n(this,"lastMove",-10);n(this,"ripples",[]);n(this,"raf",0);n(this,"running",!1);n(this,"visible",!0);n(this,"clock",new ie);n(this,"observer");n(this,"height",1);n(this,"pan",0);n(this,"onMove",t=>{const[e,s,o]=this.local(t);this.mouseCss.set(e,s),this.toDevice(e,s,this.asciiMat.uniforms.uMouse.value),this.swingTarget.set((e/o.width-.5)*.24,(Math.min(s/o.height,1)-1)*.08),this.lastMove=this.clock.elapsedTime});n(this,"onDown",t=>{const[e,s,o]=this.local(t);e<0||s<0||e>o.width||s>o.height||(this.onMove(t),this.ripples.length>=P&&this.ripples.shift(),this.ripples.push({x:e,y:s,t:this.clock.elapsedTime}))});n(this,"tick",()=>{if(!this.running)return;const t=Math.min(this.clock.getDelta()||1/60,1/30),e=this.clock.elapsedTime;this.swing.lerp(this.swingTarget,.04),this.aim(e),this.city.pulse(e);const s=e-this.lastMove<.35?1:0;this.holeVel+=(90*(s-this.hole)-9*this.holeVel)*t,this.hole+=this.holeVel*t,this.ripples=this.ripples.filter(a=>e-a.t<=2.5);const o=this.asciiMat.uniforms;o.uTime.value=e,o.uHole.value=Math.max(this.hole,0),o.uRipples.value.forEach((a,v)=>{const u=this.ripples[v];if(!u){a.z=-1;return}this.toDevice(u.x,u.y,a),a.z=e-u.t}),this.draw(),this.raf=requestAnimationFrame(this.tick)});var o;this.canvas=t,this.opts=e,this.renderer=new ee({canvas:t,antialias:!1,alpha:!0}),this.renderer.setPixelRatio(this.dpr),this.renderer.setClearColor(0,0);const s=new F(e.color);this.city=we(this.scene,s),this.blurMat=new _({vertexShader:j,fragmentShader:ge,depthTest:!1,depthWrite:!1,uniforms:{uSrc:{value:null},uDir:{value:new w},uThreshold:{value:0}}}),this.atlas=J(64),this.asciiMat=new _({vertexShader:j,fragmentShader:xe,defines:{RIPPLES:P},transparent:!0,depthTest:!1,depthWrite:!1,uniforms:{uScene:{value:this.sceneRT.texture},uGlow:{value:this.blurB.texture},uAtlas:{value:this.atlas},uRes:{value:new w(1,1)},uCell:{value:Math.round(pe*this.dpr)},uUnit:{value:10*this.dpr},uGlyphs:{value:z.length},uMouse:{value:new w(-9999,-9999)},uHole:{value:0},uRipples:{value:Array.from({length:P},()=>new E(0,0,-1))},uTime:{value:0},uColor:{value:s}}}),this.quad=new g(new $(2,2),this.asciiMat),this.quad.frustumCulled=!1,this.quadScene.add(this.quad),this.observer=new ResizeObserver(()=>this.resize()),this.observer.observe(t),this.resize(),e.motion&&(window.addEventListener("pointermove",this.onMove,{passive:!0}),window.addEventListener("pointerdown",this.onDown,{passive:!0}),this.start()),(o=document.fonts)==null||o.ready.then(()=>{const a=J(64);this.asciiMat.uniforms.uAtlas.value=a,this.atlas.dispose(),this.atlas=a,this.draw()}),this.city.pulse(.8),this.draw()}aim(t){const{position:e,target:s}=N(this.view.aspect),o=this.swing.x+(this.opts.motion?Math.sin(t*.07)*.05:0),[a,v,u]=e,x=Math.cos(o),M=Math.sin(o);this.view.position.set(a*x+u*M,v+.16+this.swing.y*4,-a*M+u*x),this.view.lookAt(s[0],s[1],s[2])}toDevice(t,e,s){s.x=t*this.dpr,s.y=(this.height-e)*this.dpr}local(t){const e=this.canvas.getBoundingClientRect();return[t.clientX-e.left,t.clientY-e.top,e]}setPan(t){const e=Math.max(0,Math.round(t));e!==this.pan&&(this.pan=e,this.frame(),this.running||this.draw())}frame(){const{clientWidth:t}=this.canvas;this.pan>0?this.view.setViewOffset(t,this.height,0,this.pan,t,this.height):this.view.clearViewOffset()}setVisible(t){this.visible=t,t?this.start():this.stop()}start(){this.running||!this.opts.motion||!this.visible||(this.running=!0,this.raf=requestAnimationFrame(this.tick))}stop(){this.running=!1,cancelAnimationFrame(this.raf)}resize(){const{clientWidth:t,clientHeight:e}=this.canvas;!t||!e||(this.height=e,this.renderer.setSize(t,e,!1),this.view.aspect=t/e,this.view.fov=N(t/e).fov,this.frame(),this.aim(this.clock.elapsedTime),this.sceneRT.setSize(Math.ceil(t*.6),Math.ceil(e*.6)),this.blurA.setSize(Math.ceil(t/4),Math.ceil(e/4)),this.blurB.setSize(Math.ceil(t/4),Math.ceil(e/4)),this.asciiMat.uniforms.uRes.value.set(t*this.dpr,e*this.dpr),this.draw())}pass(t,e,s,o){const a=this.blurMat.uniforms;a.uSrc.value=t,a.uDir.value.set(s.x,s.y),a.uThreshold.value=o,this.quad.material=this.blurMat,this.renderer.setRenderTarget(e),this.renderer.render(this.quadScene,this.flat)}draw(){this.renderer.setRenderTarget(this.sceneRT),this.renderer.clear(),this.renderer.render(this.scene,this.view);const{width:t,height:e}=this.blurA;this.pass(this.sceneRT.texture,this.blurA,{x:1/t,y:0},.5),this.pass(this.blurA.texture,this.blurB,{x:0,y:1/e},0),this.quad.material=this.asciiMat,this.renderer.setRenderTarget(null),this.renderer.clear(),this.renderer.render(this.quadScene,this.flat)}dispose(){this.stop(),this.observer.disconnect(),window.removeEventListener("pointermove",this.onMove),window.removeEventListener("pointerdown",this.onDown),[this.sceneRT,this.blurA,this.blurB].forEach(t=>t.dispose()),this.blurMat.dispose(),this.asciiMat.dispose(),this.atlas.dispose(),this.scene.traverse(t=>{var o,a;const e=t;(o=e.geometry)==null||o.dispose();const s=e.material;(a=s==null?void 0:s.dispose)==null||a.call(s)}),this.renderer.dispose()}}export{pe as CELL_CSS_PX,z as GLYPHS,be as HeroScene,we as buildCity,N as cameraFor,ve as seeded};
