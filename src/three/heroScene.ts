import * as THREE from 'three';

export type SceneOptions = { motion: boolean; color: string };

/** Glyph ramp, dark to bright. A cell shows the glyph matching how much light the 3D scene has there. */
export const GLYPHS = ' .`-:;=+*ox%#@';
/** Size of one ASCII cell, CSS px. */
export const CELL_CSS_PX = 5;
/** Click waves alive at once. */
const RIPPLES = 12;

/** Deterministic random numbers, so the city is the same on every visit. */
export function seeded(seed: number) {
  let s = seed % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const DOME_R = 1;

/**
 * The Akira scene from the chest tattoo: a glowing red dome on a stepped platform, a field of broken
 * blocks blasted outward (also right in front of the camera), and a city of buildings around it.
 * Lit by the dome itself, fogged with distance: depth comes from real light and shadow.
 */
export function buildCity(scene: THREE.Scene, red: THREE.Color) {
  const rand = seeded(7);
  const gamma = () => -Math.log(1 - rand()) - Math.log(1 - rand()); // shape 2

  scene.fog = new THREE.Fog(0x000000, 5, 24);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshLambertMaterial({ color: 0x2a0808 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(DOME_R, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: red.clone().lerp(new THREE.Color(1, 0.75, 0.7), 0.35).multiplyScalar(1.5), fog: false }),
  );
  scene.add(dome);

  const stone = new THREE.MeshLambertMaterial({ color: 0x6e1a1a });
  for (const [r, h] of [[1.3, 0.12], [1.6, 0.07], [1.9, 0.035]] as const) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 96, 1, true), stone);
    step.position.y = h / 2;
    scene.add(step);
    const top = new THREE.Mesh(new THREE.RingGeometry(r - 0.3, r, 96), stone);
    top.rotation.x = -Math.PI / 2;
    top.position.y = h;
    scene.add(top);
  }

  // rubble: broken, tilted blocks thrown outward from the dome, densest near it, reaching the camera
  const box = new THREE.BoxGeometry(1, 1, 1);
  const RUBBLE = 3400;
  const rubble = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ color: 0xd23a3a }), RUBBLE);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const sc = new THREE.Vector3();
  let n = 0;
  while (n < RUBBLE) {
    const front = n % 5 === 0;                                   // one in five lands toward the camera
    const r = front ? 2 + rand() * 4.5 : 1.95 + gamma() * 0.75;
    if (r > 7.5) continue;
    const a = front ? Math.PI / 2 + (rand() - 0.5) * 1.6 : rand() * Math.PI * 2;
    const near = Math.max(0, 1 - (r - 2) / 5);
    sc.set(0.05 + rand() * 0.16 * (0.6 + near), 0.02 + rand() * rand() * 0.3 * (0.4 + near), 0.04 + rand() * 0.1);
    p.set(Math.cos(a) * r, sc.y / 2, Math.sin(a) * r);
    e.set((rand() - 0.5) * 1.1, -a + (rand() - 0.5) * 0.5, (rand() - 0.5) * 1.1);
    rubble.setMatrixAt(n++, m.compose(p, q.setFromEuler(e), sc));
  }
  scene.add(rubble);

  // city: blocks on a street grid, shorter and sparser near the crater
  const blocks: THREE.Matrix4[] = [];
  for (let gx = -18; gx < 18; gx += 0.42) {
    for (let gz = -18; gz < 18; gz += 0.42) {
      const x = gx + (rand() - 0.5) * 0.08;
      const z = gz + (rand() - 0.5) * 0.08;
      const r = Math.hypot(x, z);
      if (r < 3.4 || r > 18) continue;
      const damage = Math.min(1, Math.max(0, (6 - r) / 2.6));
      if (rand() < 0.22 + 0.5 * damage) continue;
      const h = (0.15 + rand() * 0.85) * (1 - 0.75 * damage) * (1 + 0.7 * rand() ** 5);
      sc.set(0.16 + rand() * 0.14, h, 0.16 + rand() * 0.14);
      p.set(x, h / 2, z);
      q.setFromEuler(e.set(0, (rand() - 0.5) * 0.15, 0));
      if (z > 4.4) continue; // under the camera: out of the hero frame, would only show as huge slabs below it
      blocks.push(new THREE.Matrix4().compose(p, q, sc));
    }
  }
  const city = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ color: 0x8c2222 }), blocks.length);
  blocks.forEach((b, i) => city.setMatrixAt(i, b));
  scene.add(city);

  // near field: the ground right below the camera, only seen when the view pans down past the hero.
  // Small debris (it is close, so it reads big) lit by a short-range light that never reaches the hero frame.
  const NEAR = 1500;
  const near = new THREE.InstancedMesh(box, new THREE.MeshLambertMaterial({ color: 0xd23a3a }), NEAR);
  for (let i = 0; i < NEAR; i++) {
    const z = 3.6 + rand() * 4.4;
    const x = (rand() - 0.5) * (2.4 + (z - 3.6) * 1.1);
    sc.set(0.02 + rand() * 0.05, 0.01 + rand() * rand() * 0.06, 0.02 + rand() * 0.04);
    p.set(x, sc.y / 2, z);
    e.set((rand() - 0.5) * 1.1, rand() * Math.PI, (rand() - 0.5) * 1.1);
    near.setMatrixAt(i, m.compose(p, q.setFromEuler(e), sc));
  }
  scene.add(near);
  const underfoot = new THREE.PointLight(red.clone().lerp(new THREE.Color(1, 0.8, 0.75), 0.3), 3.5, 3.2, 1.4);
  underfoot.position.set(0, 0.9, 5.6);
  scene.add(underfoot);

  // light: the dome glows on everything around it; a faint cold key from behind shapes the tops
  const glow = new THREE.PointLight(red.clone(), 40, 16, 1.2);
  glow.position.set(0, 0.7, 0);
  scene.add(glow);
  scene.add(new THREE.AmbientLight(0xffffff, 0.14));
  const key = new THREE.DirectionalLight(0xffd0d0, 0.9);
  key.position.set(-4, 7, 3);   // from above-front-left: lights the faces the camera sees
  scene.add(key);

  // shockwave rings rolling out along the ground
  const rings = Array.from({ length: 3 }, () => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1, 160),
      new THREE.MeshBasicMaterial({ color: red.clone().multiplyScalar(1.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    scene.add(ring);
    return ring;
  });

  return {
    /** Advance the pulse: rings expand and fade, the dome's light breathes with them. */
    pulse(t: number) {
      rings.forEach((ring, i) => {
        const k = ((t * 0.32 + i / rings.length) % 1);
        const s = 1.9 + k * 9;
        ring.scale.set(s, s, s);
        (ring.material as THREE.MeshBasicMaterial).opacity = (1 - k) ** 1.6 * 0.9;
      });
      glow.intensity = 34 + 10 * Math.sin(t * 2.0);
    },
  };
}

// Bloom: bright parts of the render, blurred twice at quarter size.
const quadVertex = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
`;
const blurFragment = /* glsl */ `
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
`;

// ASCII: one glyph per cell from the scene's light there; bloom shows through behind the glyphs.
const asciiFragment = /* glsl */ `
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
`;

function glyphAtlas(cell: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = cell * GLYPHS.length;
  c.height = cell;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.font = `600 ${Math.round(cell * 0.9)}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [...GLYPHS].forEach((ch, i) => ctx.fillText(ch, i * cell + cell / 2, cell / 2 + 1));
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

/** Camera framing: elevated, looking past the dome so it sits high in the frame. Backs off on tall screens. */
export function cameraFor(aspect: number) {
  const k = aspect < 1 ? 1 + (1 - aspect) * 1.4 : 1;
  return { fov: 48, position: [0, 2.6 * k, 5.2 * k] as const, target: [0, -0.7, 0] as const };
}

/** The hero: a lit 3D Akira scene turned into pulsing red ASCII with bloom, reacting to the pointer. */
export class HeroScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private view = new THREE.PerspectiveCamera(48, 1, 0.1, 60);
  private flat = new THREE.Camera();
  private sceneRT = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  private blurA = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  private blurB = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  private blurMat: THREE.ShaderMaterial;
  private asciiMat: THREE.ShaderMaterial;
  private quad: THREE.Mesh;
  private quadScene = new THREE.Scene();
  private atlas: THREE.CanvasTexture;
  private city: ReturnType<typeof buildCity>;
  private dpr = Math.min(window.devicePixelRatio, 2);
  private swingTarget = new THREE.Vector2();
  private swing = new THREE.Vector2();
  private mouseCss = new THREE.Vector2(-9999, -9999);
  private hole = 0;
  private holeVel = 0;
  private lastMove = -10;
  /** Every click starts its own wave; spam-clicking stacks them (oldest is recycled past RIPPLES). */
  private ripples: { x: number; y: number; t: number }[] = [];
  private raf = 0;
  private running = false;
  private visible = true;
  private clock = new THREE.Clock();
  private observer: ResizeObserver;
  private height = 1;
  private pan = 0;

  constructor(private canvas: HTMLCanvasElement, private opts: SceneOptions) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setClearColor(0x000000, 0);
    const red = new THREE.Color(opts.color);
    this.city = buildCity(this.scene, red);

    this.blurMat = new THREE.ShaderMaterial({
      vertexShader: quadVertex,
      fragmentShader: blurFragment,
      depthTest: false,
      depthWrite: false,
      uniforms: { uSrc: { value: null }, uDir: { value: new THREE.Vector2() }, uThreshold: { value: 0 } },
    });
    this.atlas = glyphAtlas(64);
    this.asciiMat = new THREE.ShaderMaterial({
      vertexShader: quadVertex,
      fragmentShader: asciiFragment,
      defines: { RIPPLES },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uScene: { value: this.sceneRT.texture },
        uGlow: { value: this.blurB.texture },
        uAtlas: { value: this.atlas },
        uRes: { value: new THREE.Vector2(1, 1) },
        uCell: { value: Math.round(CELL_CSS_PX * this.dpr) },
        uUnit: { value: 10 * this.dpr },
        uGlyphs: { value: GLYPHS.length },
        uMouse: { value: new THREE.Vector2(-9999, -9999) },
        uHole: { value: 0 },
        uRipples: { value: Array.from({ length: RIPPLES }, () => new THREE.Vector3(0, 0, -1)) },
        uTime: { value: 0 },
        uColor: { value: red },
      },
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.asciiMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
    if (opts.motion) {
      window.addEventListener('pointermove', this.onMove, { passive: true });
      window.addEventListener('pointerdown', this.onDown, { passive: true });
      this.start();
    }
    document.fonts?.ready.then(() => {
      const fresh = glyphAtlas(64);
      this.asciiMat.uniforms.uAtlas.value = fresh;
      this.atlas.dispose();
      this.atlas = fresh;
      this.draw();
    });
    this.city.pulse(0.8);
    this.draw();
  }

  private aim(t: number) {
    const { position, target } = cameraFor(this.view.aspect);
    const yaw = this.swing.x + (this.opts.motion ? Math.sin(t * 0.07) * 0.05 : 0);
    const [px, py, pz] = position;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    // resting frame = the view with the pointer at the bottom edge (camera lifted); moving up lowers it
    this.view.position.set(px * c + pz * s, py + 0.16 + this.swing.y * 4, -px * s + pz * c);
    this.view.lookAt(target[0], target[1], target[2]);
  }

  /** CSS px (top-left origin) to device px (bottom-left origin), as gl_FragCoord sees it. */
  private toDevice(x: number, y: number, out: THREE.Vector2 | THREE.Vector3) {
    out.x = x * this.dpr;
    out.y = (this.height - y) * this.dpr;
  }

  private local(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top, r] as const;
  }

  private onMove = (e: PointerEvent) => {
    const [x, y, r] = this.local(e);
    this.mouseCss.set(x, y);
    this.toDevice(x, y, this.asciiMat.uniforms.uMouse.value);
    this.swingTarget.set((x / r.width - 0.5) * 0.24, (Math.min(y / r.height, 1) - 1) * 0.08);
    this.lastMove = this.clock.elapsedTime;
  };

  private onDown = (e: PointerEvent) => {
    const [x, y, r] = this.local(e);
    if (x < 0 || y < 0 || x > r.width || y > r.height) return;
    this.onMove(e);
    if (this.ripples.length >= RIPPLES) this.ripples.shift();
    this.ripples.push({ x, y, t: this.clock.elapsedTime });
  };

  /**
   * Slides the view down the scene by `px` CSS px, as if the screen were taller: the top of the frame stays
   * exactly as framed, and the ground in front of the camera comes into view below it.
   */
  setPan(px: number) {
    const pan = Math.max(0, Math.round(px));
    if (pan === this.pan) return;
    this.pan = pan;
    this.frame();
    if (!this.running) this.draw();
  }

  private frame() {
    const { clientWidth: w } = this.canvas;
    if (this.pan > 0) this.view.setViewOffset(w, this.height, 0, this.pan, w, this.height);
    else this.view.clearViewOffset();
  }

  setVisible(v: boolean) {
    this.visible = v;
    if (v) this.start();
    else this.stop();
  }

  private start() {
    if (this.running || !this.opts.motion || !this.visible) return;
    this.running = true;
    this.raf = requestAnimationFrame(this.tick);
  }

  private stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private tick = () => {
    if (!this.running) return;
    const dt = Math.min(this.clock.getDelta() || 1 / 60, 1 / 30);
    const t = this.clock.elapsedTime;
    this.swing.lerp(this.swingTarget, 0.04);
    this.aim(t);
    this.city.pulse(t);
    const goal = t - this.lastMove < 0.35 ? 1 : 0;
    this.holeVel += (90 * (goal - this.hole) - 9 * this.holeVel) * dt;
    this.hole += this.holeVel * dt;
    this.ripples = this.ripples.filter((r) => t - r.t <= 2.5);
    const u = this.asciiMat.uniforms;
    u.uTime.value = t;
    u.uHole.value = Math.max(this.hole, 0);
    (u.uRipples.value as THREE.Vector3[]).forEach((v, i) => {
      const r = this.ripples[i];
      if (!r) { v.z = -1; return; }
      this.toDevice(r.x, r.y, v);
      v.z = t - r.t;
    });
    this.draw();
    this.raf = requestAnimationFrame(this.tick);
  };

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.height = h;
    this.renderer.setSize(w, h, false);
    this.view.aspect = w / h;
    this.view.fov = cameraFor(w / h).fov;
    this.frame();
    this.aim(this.clock.elapsedTime);
    // the scene only needs a few texels per 5 px cell
    this.sceneRT.setSize(Math.ceil(w * 0.6), Math.ceil(h * 0.6));
    this.blurA.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
    this.blurB.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
    this.asciiMat.uniforms.uRes.value.set(w * this.dpr, h * this.dpr);
    this.draw();
  }

  private pass(src: THREE.Texture, dst: THREE.WebGLRenderTarget, dir: THREE.Vector2Like, threshold: number) {
    const u = this.blurMat.uniforms;
    u.uSrc.value = src;
    u.uDir.value.set(dir.x, dir.y);
    u.uThreshold.value = threshold;
    this.quad.material = this.blurMat;
    this.renderer.setRenderTarget(dst);
    this.renderer.render(this.quadScene, this.flat);
  }

  private draw() {
    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.clear();
    this.renderer.render(this.scene, this.view);
    const { width: bw, height: bh } = this.blurA;
    this.pass(this.sceneRT.texture, this.blurA, { x: 1 / bw, y: 0 }, 0.5);
    this.pass(this.blurA.texture, this.blurB, { x: 0, y: 1 / bh }, 0);
    this.quad.material = this.asciiMat;
    this.renderer.setRenderTarget(null);
    this.renderer.clear();
    this.renderer.render(this.quadScene, this.flat);
  }

  dispose() {
    this.stop();
    this.observer.disconnect();
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerdown', this.onDown);
    [this.sceneRT, this.blurA, this.blurB].forEach((t) => t.dispose());
    this.blurMat.dispose();
    this.asciiMat.dispose();
    this.atlas.dispose();
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      const mat = mesh.material as THREE.Material | undefined;
      mat?.dispose?.();
    });
    this.renderer.dispose();
  }
}
