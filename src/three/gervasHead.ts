// Gervas Face on the page, ported from the desktop app (gervas-face/renderer/face.js + emotes.js):
// the same voxel head, the same chrome, the same emotes (accessories from the 3D models and face effects),
// the same assemble / disassemble. Red replaces the app's orange accent.
import * as THREE from 'three';

export type Voxels = { count: number; res: number; pos: Float32Array; shade: Float32Array; nrm: Float32Array };

function readVoxels(v: DataView, o: number, count: number, res: number): Voxels {
  const pos = new Float32Array(count * 3), nrm = new Float32Array(count * 3), shade = new Float32Array(count);
  for (let i = 0; i < count; i++, o += 7) {
    for (let k = 0; k < 3; k++) {
      pos[i * 3 + k] = v.getInt8(o + k) / res;
      nrm[i * 3 + k] = v.getInt8(o + 4 + k) / 127;
    }
    shade[i] = v.getUint8(o + 3) / 255;
  }
  return { count, res, pos, shade, nrm };
}

/** scripts/gervas_voxels.py: uint32 count, uint16 res, then per voxel int8 xyz, uint8 shade, int8 normal. */
export function parseVoxels(buf: ArrayBuffer): Voxels {
  const v = new DataView(buf);
  const count = v.getUint32(0, true);
  const res = v.getUint16(4, true);
  if (count === 0 || buf.byteLength < 6 + count * 7) throw new Error(`voxel file truncated: ${buf.byteLength}`);
  return readVoxels(v, 6, count, res);
}

/** scripts/gervas_props.py: uint8 n; per prop: uint8 idLen, id, uint16 res, uint32 count, voxels. */
export function parseProps(buf: ArrayBuffer): Record<string, Voxels> {
  const v = new DataView(buf);
  const out: Record<string, Voxels> = {};
  let o = 1;
  for (let p = v.getUint8(0); p > 0; p--) {
    const len = v.getUint8(o);
    const id = String.fromCharCode(...new Uint8Array(buf, o + 1, len));
    o += 1 + len;
    const res = v.getUint16(o, true);
    const count = v.getUint32(o + 2, true);
    o += 6;
    if (buf.byteLength < o + count * 7) throw new Error(`props file truncated at ${id}`);
    out[id] = readVoxels(v, o, count, res);
    o += count * 7;
  }
  return out;
}

/** Emotes that are effects on the face itself (no accessory), as in emotes.js. */
export const FACE_FX: Record<string, string> = { terminal: 'matrix', memory: 'memory', look: 'scan', error: 'glitch', bye: 'tilt' };
/** Every emote the app has: accessories, then face effects. */
export const EMOTE_IDS = ['read', 'listen', 'write', 'calendar', 'mail', 'web', 'message', 'reminder', 'code', 'cursor', 'delegate', 'terminal', 'memory', 'look', 'error', 'bye'] as const;
export type EmoteId = (typeof EMOTE_IDS)[number];
export type Mode = 'listening' | 'thinking' | 'speaking';
/** A beat of the demo: the head's state plus an optional emote. `key` names it for the caption. */
export type Beat = { key: string; mode: Mode; emote: EmoteId | null };
/** The big head walks through what Gervas does. */
export const MAIN_BEATS: Beat[] = [
  { key: 'hearing', mode: 'listening', emote: null },
  { key: 'thinking', mode: 'thinking', emote: null },
  { key: 'speaking', mode: 'speaking', emote: null },
  { key: 'calendar', mode: 'listening', emote: 'calendar' },
  { key: 'mail', mode: 'listening', emote: 'mail' },
  { key: 'look', mode: 'listening', emote: 'look' },
  { key: 'listen', mode: 'listening', emote: 'listen' },
  { key: 'read', mode: 'thinking', emote: 'read' },
  { key: 'memory', mode: 'listening', emote: 'memory' },
  { key: 'reminder', mode: 'listening', emote: 'reminder' },
];
export type HeadLabel = { id: number; key: string; x: number; y: number; main: boolean };
export type Rect = { x: number; y: number; w: number; h: number };
/**
 * Live layout in viewport px: `spots` are the empty areas the big head may travel through (it follows the
 * reader down each one), `avoid` is text to keep clear, `spawn` is where small heads may appear.
 */
export type StageLayout = { spots: Rect[]; avoid: Rect[]; spawn: Rect | null };

/**
 * Where the big head should be (viewport px). Its path runs through the empty spots in page order: inside a
 * spot it rides at reading height (half the screen). Leaving a spot it stays pinned to that spot's end and
 * `hidden` asks it to fly apart; as the next spot arrives it is pinned to that spot's start and assembles
 * again. Before the first spot and after the last it stays pinned to that spot, so it scrolls with the page
 * in both directions.
 */
export function headTarget(spots: Rect[], vw: number, vh: number): { x: number; y: number; size: number; hidden?: boolean } {
  const list = spots.filter((s) => s.w > 160 && s.h > 160).sort((a, b) => a.y - b.y);
  if (!list.length) return { x: vw - 120, y: vh + 400, size: 200 };
  if (vw < 768) {
    // phones: pinned to the centre of the first spot, scrolling with the page like any other content
    const s = list[0];
    return { x: s.x + s.w / 2, y: s.y + s.h / 2, size: Math.min(s.w * 0.92, s.h * 0.9, vh * 0.78, 560) };
  }
  const seg = list.map((s) => {
    const size = Math.min(s.w * 0.92, s.h * 0.9, vh * 0.78, 560);
    const x = Math.max(s.x + size * 0.5, Math.min(s.x + s.w - size * 0.55, vw - size * 0.55));
    const top = s.y + size * 0.55, bottom = Math.max(top, s.y + s.h - size * 0.5);
    return { x, top, bottom, size };
  });
  const reader = vh / 2;
  if (reader <= seg[0].top) return { x: seg[0].x, y: seg[0].top, size: seg[0].size };
  for (let i = 0; i < seg.length; i++) {
    const a = seg[i];
    if (reader <= a.bottom) return { x: a.x, y: reader, size: a.size };
    const b = seg[i + 1];
    if (!b) return { x: a.x, y: a.bottom, size: a.size };
    if (reader < b.top) {
      // over content (cards, columns): fly apart right after leaving a spot, assemble just before the next
      const left = reader - a.bottom, ahead = b.top - reader;
      if (ahead < vh * 0.45) return { x: b.x, y: b.top, size: b.size, hidden: false };   // next spot rising into view
      return left < ahead ? { x: a.x, y: a.bottom, size: a.size, hidden: left > vh * 0.15 } : { x: b.x, y: b.top, size: b.size, hidden: true };
    }
  }
  const last = seg[seg.length - 1];
  return { x: last.x, y: last.bottom, size: last.size };
}

const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t * t * t;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Chrome: what a reflected ray "sees" in a dark studio (face.js). */
function chromeAt(rx: number, ry: number) {
  const sky = ry > 0 ? Math.pow(Math.min(1, ry / 0.6), 1.4) * 0.55 : 0;
  const hz = Math.exp(-(((ry - 0.06) / 0.05) ** 2)) * 0.95;
  const ground = ry < 0 ? 0.04 + 0.1 * Math.min(1, -ry) : 0;
  const strip = rx > 0 ? Math.pow(rx, 14) * 0.85 : 0;
  return Math.min(1, sky + hz + ground + strip);
}

type PoseFn = (t: number) => { pos?: number[]; rotY?: number; rotZ?: number; scale?: number };
type Prop = { pts: number[][]; anchor: number[]; pose?: PoseFn; tone?: 'dark'; cube: number };

const MOUTH_Y = -0.215;
const EYE_Y = 0.036, EYE_X = 0.075;
const SIDE_R = 0.47, SIDE_L = -0.47;
const ASSEMBLE = 1.2, DISASSEMBLE = 0.8;
/** World height of one head (neck to top, accessories included), used to size heads from pixels. */
const HEAD_SPAN = 1.15;

/** Accessories: the 3D models with their placement and motion from emotes.js (MODEL_CFG), plus the mini-head. */
function buildProps(head: Voxels, models: Record<string, Voxels>): Record<string, Prop> {
  const cell = 1 / head.res;
  let zEye = -Infinity;
  for (let i = 0; i < head.count; i++) {
    const [x, y, z] = [head.pos[i * 3], head.pos[i * 3 + 1], head.pos[i * 3 + 2]];
    if (Math.abs(Math.abs(x) - EYE_X) < 0.02 && Math.abs(y - EYE_Y) < 0.02) zEye = Math.max(zEye, z);
  }
  if (zEye === -Infinity) zEye = 0.3;
  const cfg: Record<string, { scale: number; anchor: number[]; rot?: number[]; pose?: PoseFn; tone?: 'dark' }> = {
    read: { scale: 0.4, anchor: [0, EYE_Y, zEye + 0.05 - 0.19], tone: 'dark' },
    listen: { scale: 0.82, anchor: [0, 0.17, 0] },
    write: { scale: 0.3, anchor: [SIDE_R, 0.02, 0.15], rot: [0, 0, -0.55], pose: (t) => ({ pos: [Math.sin(t * 7) * 0.012, Math.cos(t * 7) * 0.008, 0], rotZ: Math.sin(t * 3.5) * 0.1 }) },
    calendar: { scale: 0.26, anchor: [SIDE_L, 0.06, 0.12], rot: [0, -Math.PI / 2, 0], pose: (t) => ({ rotY: 0.35 + Math.sin(t * 1.3) * 0.15, pos: [0, Math.sin(t * 2) * 0.01, 0] }) },
    mail: { scale: 0.27, anchor: [SIDE_R, 0.06, 0.12], pose: (t) => ({ rotY: -0.3 + Math.sin(t * 1.6) * 0.2, rotZ: Math.sin(t * 2.2) * 0.06 }) },
    web: { scale: 0.23, anchor: [SIDE_R, 0.1, 0.05], pose: (t) => ({ rotY: t * 1.2, rotZ: 0.4 }) },
    message: { scale: 0.27, anchor: [0.42, 0.33, 0.1], pose: (t) => ({ pos: [0, Math.sin(t * 2) * 0.012, 0], rotY: -0.25 + Math.sin(t * 1.4) * 0.1 }) },
    reminder: { scale: 0.27, anchor: [SIDE_L, 0.06, 0.08], pose: (t) => { const ph = (t / 2.6) % 1; return { rotZ: Math.PI * (Math.floor(t / 2.6) + easeInOut(clamp01((ph - 0.75) / 0.25))), rotY: 0.3 }; } },
    code: { scale: 0.27, anchor: [SIDE_R, 0.08, 0.1], pose: (t) => ({ rotY: -0.35 + Math.sin(t * 0.9) * 0.35 }) },
    cursor: { scale: 0.22, anchor: [0.44, -0.2, 0.18], rot: [Math.PI / 2, 0, 0.5], pose: (t) => { const k = Math.pow(Math.max(0, Math.sin(t * 4)), 8); return { pos: [-0.02 * k, 0.02 * k, 0], scale: 1 - 0.12 * k, rotY: -0.3 }; } },
  };
  const rot = (x: number, y: number, z: number, r: number[]) => {
    if (r[0]) { const c = Math.cos(r[0]), s = Math.sin(r[0]); [y, z] = [y * c - z * s, y * s + z * c]; }
    if (r[1]) { const c = Math.cos(r[1]), s = Math.sin(r[1]); [x, z] = [x * c + z * s, -x * s + z * c]; }
    if (r[2]) { const c = Math.cos(r[2]), s = Math.sin(r[2]); [x, y] = [x * c - y * s, x * s + y * c]; }
    return [x, y, z];
  };
  const props: Record<string, Prop> = {};
  for (const [id, c] of Object.entries(cfg)) {
    const m = models[id];
    if (!m) continue;
    const r = c.rot ?? [0, 0, 0];
    const pts: number[][] = [];
    for (let i = 0; i < m.count; i++) {
      const [x, y, z] = rot(m.pos[i * 3], m.pos[i * 3 + 1], m.pos[i * 3 + 2], r);
      const n = rot(m.nrm[i * 3], m.nrm[i * 3 + 1], m.nrm[i * 3 + 2], r);
      pts.push([x * c.scale, y * c.scale, z * c.scale, 0, m.shade[i], n[0], n[1], n[2]]);
    }
    props[id] = { pts, anchor: c.anchor, pose: c.pose, tone: c.tone, cube: c.scale / m.res / cell };
  }
  // mini-head (delegate to another agent): the head itself at 30%, deduped on the grid
  const seen = new Set<string>(), mini: number[][] = [];
  const step = cell * 0.95, s = 0.3;
  for (let i = 0; i < head.count; i++) {
    const p = [head.pos[i * 3] * s, head.pos[i * 3 + 1] * s, head.pos[i * 3 + 2] * s];
    const k = p.map((v) => Math.round(v / step)).join(',');
    if (!seen.has(k)) { seen.add(k); mini.push([p[0], p[1], p[2], 0]); }
  }
  props.delegate = { pts: mini, anchor: [0.47, 0.02, 0], pose: (t) => ({ pos: [0, Math.sin(t * 1.8) * 0.015, 0] }), cube: 1 };
  return props;
}

/** One head with its accessories: the face.js frame loop, per head. */
class GervasRig {
  group = new THREE.Group();
  private head = new THREE.Group();
  private mesh: THREE.InstancedMesh;
  private propGroup = new THREE.Group();
  private propMesh: THREE.InstancedMesh;
  private idx: Int32Array;
  private scatter: Float32Array;
  private outward: Float32Array;
  private delayIn: Float32Array;
  private delayOut: Float32Array;
  private jaw: Float32Array;
  private lip: Float32Array;
  private shed: Float32Array;
  private drift: Float32Array;
  private spin: THREE.Vector3[] = [];
  private yMin = Infinity;
  private yMax = -Infinity;
  private zFront = 0;
  private fx: Record<string, number> = { matrix: 0, memory: 0, scan: 0, glitch: 0, tilt: 0 };
  private fxWanted = new Set<string>();
  private current: string | null = null;
  private wanted: string | null = null;
  private amt = 0;
  private hearAmt = 0;
  private lastT = 0;
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private qW = new THREE.Quaternion();
  private p3 = new THREE.Vector3();
  private s3 = new THREE.Vector3();
  private nv = new THREE.Vector3();
  private ax = new THREE.Vector3(1, 1, 0).normalize();
  private color = new THREE.Color();
  look = new THREE.Vector2();
  /** 0 = assembled, 1 = flown apart. Eases toward dissolveTarget (the app's disassemble, then assemble). */
  dissolve = 0;
  dissolveTarget = 0;
  mode: Mode = 'listening';
  beatKey = 'hearing';
  /** Screen footprint (CSS px) used to keep heads apart. */
  px = { x: 0, y: 0, r: 0 };

  constructor(
    readonly id: number,
    private vox: Voxels,
    private props: Record<string, Prop>,
    mat: THREE.Material,
    private mats: Record<'light' | 'dark', THREE.Material>,
    private red: THREE.Color,
    stride: number,
    readonly born: number,
    readonly life: number,
  ) {
    const list: number[] = [];
    for (let i = 0; i < vox.count; i += stride) list.push(i);
    this.idx = Int32Array.from(list);
    const n = this.idx.length;
    const cell = 1 / vox.res;
    const size = cell * (stride > 1 ? 1.2 : 0.86);
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(size, size, size), mat, n);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.head.add(this.mesh);
    const maxProp = Math.max(...Object.values(props).map((p) => p.pts.length));
    this.propMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(cell * 0.82, cell * 0.82, cell * 0.82), mats.light, maxProp);
    this.propMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.propMesh.frustumCulled = false;
    this.propMesh.count = 0;
    this.propGroup.add(this.propMesh);
    this.head.add(this.propGroup);
    this.group.add(this.head);

    this.scatter = new Float32Array(n * 3);
    this.outward = new Float32Array(n * 3);
    this.delayIn = new Float32Array(n);
    this.delayOut = new Float32Array(n);
    this.jaw = new Float32Array(n);
    this.lip = new Float32Array(n);
    this.shed = new Float32Array(n);
    this.drift = new Float32Array(n);
    let zMin = Infinity, zMax = -Infinity;
    for (const i of this.idx) {
      this.yMin = Math.min(this.yMin, vox.pos[i * 3 + 1]); this.yMax = Math.max(this.yMax, vox.pos[i * 3 + 1]);
      zMin = Math.min(zMin, vox.pos[i * 3 + 2]); zMax = Math.max(zMax, vox.pos[i * 3 + 2]);
    }
    this.zFront = zMin + (zMax - zMin) * 0.45;
    const sd = id * 311;
    this.idx.forEach((i, k) => {
      const [x, y, z] = [vox.pos[i * 3], vox.pos[i * 3 + 1], vox.pos[i * 3 + 2]];
      const l = Math.hypot(x, y * 0.7, z) || 1;
      this.outward.set([x / l, (y * 0.7) / l, z / l], k * 3);
      const th = hash(i + 1 + sd) * Math.PI * 2, ph = Math.acos(2 * hash(i + 7 + sd) - 1), r = 1.4 + hash(i + 13 + sd) * 1.6;
      this.scatter.set([Math.sin(ph) * Math.cos(th) * r, Math.cos(ph) * r * 0.8, Math.sin(ph) * Math.sin(th) * r - 0.6], k * 3);
      const hy = (y - this.yMin) / (this.yMax - this.yMin);
      this.delayIn[k] = hy * 0.5 + hash(i + 3) * 0.18;
      this.delayOut[k] = (1 - hy) * 0.45 + hash(i + 5) * 0.2;
      const front = z > this.zFront;
      if (front && Math.abs(x) < 0.17 && y < MOUTH_Y && y > MOUTH_Y - 0.2) this.jaw[k] = clamp01((MOUTH_Y - y) / 0.03) * clamp01((0.17 - Math.abs(x)) / 0.05);
      if (front && Math.abs(x) < 0.08 && y >= MOUTH_Y && y < MOUTH_Y + 0.03) this.lip[k] = 1;
      this.shed[k] = clamp01((this.yMin + 0.09 - y) / 0.08);
      this.drift[k] = x > 0.12 && hash(i + 11) < 0.22 ? 0.3 + hash(i + 17) : 0;
      this.spin.push(new THREE.Vector3(hash(i + 19) - 0.5, hash(i + 23) - 0.5, hash(i + 29) - 0.5).normalize());
    });
  }

  /** Play a beat: head state + emote (accessory or face effect), with the app's ease in/out. */
  play(beat: Beat) {
    this.mode = beat.mode;
    this.beatKey = beat.key;
    this.fxWanted.clear();
    this.wanted = null;
    if (beat.emote && FACE_FX[beat.emote]) this.fxWanted.add(FACE_FX[beat.emote]);
    else if (beat.emote && this.props[beat.emote]) this.wanted = beat.emote;
  }

  done(t: number) { return t - this.born > this.life; }

  update(t: number) {
    const tl = t - this.born;
    const dt = Math.max(0, Math.min(0.1, this.lastT ? t - this.lastT : 0.016));
    this.lastT = t;
    this.dissolve += (this.dissolveTarget - this.dissolve) * Math.min(1, dt * 2.6);
    if (Math.abs(this.dissolve - this.dissolveTarget) < 0.002) this.dissolve = this.dissolveTarget;
    let mode: 'in' | 'held' | 'out' = 'held', phase = 1;
    if (tl < ASSEMBLE * 1.15) { mode = 'in'; phase = tl / ASSEMBLE; }
    if (this.life !== Infinity && tl > this.life - DISASSEMBLE * 1.2) { mode = 'out'; phase = (tl - (this.life - DISASSEMBLE * 1.2)) / DISASSEMBLE; }

    // a synthetic voice level drives speaking and listening, as the microphone does in the app
    const L = 0.35 + 0.65 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 2.1 + this.id));
    const hearTarget = this.mode === 'listening' && !this.wanted && !this.fxWanted.size ? 1 : 0;
    this.hearAmt += (hearTarget - this.hearAmt) * (hearTarget > this.hearAmt ? 0.12 : 0.06);
    const hearPush = this.hearAmt * (0.004 + 0.01 * L), hearJit = this.hearAmt * (0.0025 + 0.005 * L);

    for (const k of Object.keys(this.fx)) {
      const on = this.fxWanted.has(k);
      this.fx[k] += ((on ? 1 : 0) - this.fx[k]) * Math.min(1, dt * (on ? 4 : 2.5));
    }
    const F = this.fx;
    // breathing, slow gaze, cursor; bye tilts the head
    this.head.rotation.y = Math.sin(t * 0.33 + this.id) * 0.16 + this.look.x;
    this.head.rotation.x = Math.sin(t * 0.27 + this.id) * 0.035 - 0.02 + this.look.y + F.tilt * (0.1 + Math.sin(t * 5) * 0.02);
    this.head.rotation.z = F.tilt * 0.14;
    this.head.position.y = Math.sin(t * 0.8 + this.id) * 0.012;
    this.head.updateMatrixWorld();

    const memBand = 0.02 + ((t * 0.5) % 1) * 0.5;
    const scanY = EYE_Y + Math.sin(t * 2.6) * 0.075;
    const glitchTick = Math.floor(t * 14);
    const thinkBand = this.yMax - ((t * 0.55) % 1) * (this.yMax - this.yMin + 0.3);
    const cy = Math.cos(this.head.rotation.y), sy = Math.sin(this.head.rotation.y);
    const cx = Math.cos(this.head.rotation.x), sx = Math.sin(this.head.rotation.x);
    const R = this.red;
    const v = this.vox;
    const out = this.outward;

    for (let k = 0; k < this.idx.length; k++) {
      const i = this.idx[k], i3 = i * 3, k3 = k * 3;
      let x = v.pos[i3], y = v.pos[i3 + 1], z = v.pos[i3 + 2];
      const n0 = v.nrm[i3], n1 = v.nrm[i3 + 1], n2 = v.nrm[i3 + 2];
      const wx = n0 * cy + n2 * sy, wz0 = -n0 * sy + n2 * cy;
      const wy = n1 * cx - wz0 * sx, wz = n1 * sx + wz0 * cx;
      const d2 = 2 * wz;
      let sc = 1, bright = 0.05 + 0.95 * chromeAt(d2 * wx, d2 * wy) * (0.8 + 0.2 * v.shade[i]);

      if (this.mode === 'speaking' && (this.jaw[k] || this.lip[k])) {
        y -= L * 0.05 * this.jaw[k];
        z -= L * 0.012 * this.jaw[k];
        y += L * 0.006 * this.lip[k];
      }
      if (this.shed[k]) {
        const f = (t * 0.12 + hash(i + 31)) % 1;
        y -= f * 0.22 * this.shed[k];
        sc *= 1 - f * this.shed[k];
      }
      if (this.drift[k]) {
        const d = this.drift[k] * (0.025 + 0.045 * (0.5 + 0.5 * Math.sin(t * 0.6 + i)));
        x += out[k3] * d; y += out[k3 + 1] * d; z += out[k3 + 2] * d;
      }
      if (this.hearAmt > 0.002) {
        const push = hearPush * (0.35 + 0.65 * hash(i + 41));
        x += out[k3] * push + Math.sin(t * 31 + i * 1.7) * hearJit;
        y += out[k3 + 1] * push + Math.sin(t * 27 + i * 2.3) * hearJit;
        z += out[k3 + 2] * push + Math.sin(t * 29 + i * 0.9) * hearJit;
        sc *= 1 - 0.06 * this.hearAmt;
        bright = Math.min(1, bright + this.hearAmt * L * 0.3);
      }
      if (this.mode === 'thinking') {
        const dy = Math.abs(y - thinkBand);
        if (dy < 0.06) { const kk = 1 - dy / 0.06; bright = Math.min(1, bright + kk * 0.55); const o = kk * 0.012; x += out[k3] * o; y += out[k3 + 1] * o; z += out[k3 + 2] * o; }
      }
      if (F.matrix > 0.01 && z > this.zFront) {
        const col = Math.round(x * 80);
        const d = (this.yMax - ((t * 0.8 + hash(col + 77)) % 1) * 1.3) - y;
        if (d > 0 && d < 0.14) bright = Math.min(1, bright + F.matrix * (1 - d / 0.14) * 0.75);
      }
      if (F.memory > 0.01 && y > -0.02) {
        const d = Math.abs(y - memBand);
        if (d < 0.035) { const kk = F.memory * (1 - d / 0.035); bright = Math.min(1, bright + kk * 0.6); const o = kk * 0.01; x += out[k3] * o; y += out[k3 + 1] * o; z += out[k3 + 2] * o; }
      }
      if (F.scan > 0.01 && z > this.zFront) {
        const d = Math.abs(y - scanY);
        if (d < 0.014) { const kk = F.scan * (1 - d / 0.014); bright = Math.min(1, bright + kk * 0.8); z += kk * 0.008; }
      }
      let glitched = false;
      if (F.glitch > 0.01 && hash(i + glitchTick * 0.37) < 0.04 * F.glitch) { x += (hash(i + glitchTick) - 0.5) * 0.08; bright = 1; glitched = true; }
      if (this.mode === 'speaking') bright = Math.min(1, bright + L * 0.12);

      if (mode === 'held' && this.dissolve > 0.001) {
        // flying apart from the neck up (or back together), cubes spinning and shrinking away
        let kk = clamp01((this.dissolve * 1.6 - this.delayOut[k]) / 0.6);
        kk = 1 - easeIn(kk);
        this.p3.set(this.scatter[k3] + (x - this.scatter[k3]) * kk, this.scatter[k3 + 1] + (y - this.scatter[k3 + 1]) * kk, this.scatter[k3 + 2] + (z - this.scatter[k3 + 2]) * kk);
        this.q.setFromAxisAngle(this.spin[k], (1 - kk) * 5);
        const sk = sc * kk;
        this.m4.compose(this.p3, this.q, this.s3.set(sk, sk, sk));
      } else if (mode === 'held') {
        this.m4.makeScale(sc, sc, sc).setPosition(x, y, z);
      } else {
        const d = mode === 'in' ? this.delayIn[k] : this.delayOut[k];
        let kk = clamp01((phase * 1.25 - d) / 0.55);
        kk = mode === 'in' ? easeOut(kk) : 1 - easeIn(kk);
        this.p3.set(this.scatter[k3] + (x - this.scatter[k3]) * kk, this.scatter[k3 + 1] + (y - this.scatter[k3 + 1]) * kk, this.scatter[k3 + 2] + (z - this.scatter[k3 + 2]) * kk);
        this.q.setFromAxisAngle(this.spin[k], (1 - kk) * 5);
        const sk = sc * (0.25 + 0.75 * kk);
        this.m4.compose(this.p3, this.q, this.s3.set(sk, sk, sk));
      }
      this.mesh.setMatrixAt(k, this.m4);
      // red details: grazing normals light up red (the app's accent rim, in the site's red); glitch cubes go red
      let r = bright, g = bright, b = bright;
      const rk = Math.pow(clamp01(1 - Math.abs(wz)), 4) * 0.85;
      if (rk > 0.01) { r = Math.min(1, r + rk * R.r); g = Math.min(1, g + rk * R.g); b = Math.min(1, b + rk * R.b); }
      if (glitched) { r = 1; g = R.g; b = R.b; }
      this.mesh.setColorAt(k, this.color.setRGB(r, g, b));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    this.updateProp(t, dt, mode !== 'out' && this.dissolve < 0.3);
  }

  /** Accessory: flies in from scattered spinning cubes, posed and shaded like emotes.js. */
  private updateProp(t: number, dt: number, allow: boolean) {
    const wanted = allow ? this.wanted : null;
    if (this.current !== wanted) {
      this.amt = Math.max(0, this.amt - dt / 0.45);
      if (this.amt === 0) this.current = wanted;
    } else if (this.current) this.amt = Math.min(1, Math.max(0, this.amt) + dt / 0.7);
    if (!this.current || this.amt <= 0) { this.propMesh.count = 0; return; }
    const prop = this.props[this.current];
    this.propMesh.material = this.mats[prop.tone ?? 'light'];
    const pose = prop.pose ? prop.pose(t) : {};
    const an = prop.anchor, pp = pose.pos ?? [0, 0, 0];
    this.propGroup.position.set(an[0] + pp[0], an[1] + pp[1], an[2] + pp[2]);
    this.propGroup.rotation.set(0, pose.rotY ?? 0, pose.rotZ ?? 0);
    this.propGroup.scale.setScalar(pose.scale ?? 1);
    this.propGroup.updateWorldMatrix(true, false);
    this.propGroup.getWorldQuaternion(this.qW);
    const n = prop.pts.length;
    this.propMesh.count = n;
    for (let i = 0; i < n; i++) {
      const p = prop.pts[i];
      const k = clamp01(this.amt * 1.4 - hash(i + 3) * 0.4);
      const e = k * k * (3 - 2 * k);
      const sp = 0.35 * (1 - e);
      this.p3.set(p[0] + (hash(i + 5) - 0.5) * sp, p[1] + (hash(i + 7) - 0.3) * sp, p[2] + (hash(i + 9) - 0.5) * sp);
      this.q.setFromAxisAngle(this.ax, (1 - e) * 4);
      const sc = (0.2 + 0.8 * e) * prop.cube;
      this.propMesh.setMatrixAt(i, this.m4.compose(this.p3, this.q, this.s3.set(sc, sc, sc)));
      let shade: number;
      if (p[5] !== undefined) {
        this.nv.set(p[5], p[6], p[7]).applyQuaternion(this.qW);
        const d2 = 2 * this.nv.z;
        shade = 0.06 + 0.94 * chromeAt(d2 * this.nv.x, d2 * this.nv.y) * (0.8 + 0.2 * p[4]);
      } else shade = 0.75 + 0.25 * hash(i + 11);
      if (prop.tone === 'dark') this.color.setScalar(0.08 + 0.4 * shade);
      else this.color.setRGB(shade, shade * 0.86, shade * 0.86);   // warm red cast on the floating accessories
      this.propMesh.setColorAt(i, this.color);
    }
    this.propMesh.instanceMatrix.needsUpdate = true;
    if (this.propMesh.instanceColor) this.propMesh.instanceColor.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.propMesh.geometry.dispose();
  }
}

/**
 * The stage is a fixed, full-viewport layer. The big head travels down the page with the reader through the
 * empty spots it is given; small heads assemble around the Gervas block (anchored to the page, off the text,
 * never touching another head), act out other emotes and fly apart. Nothing clips the flying cubes.
 */
export class GervasStage {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  private mat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.15, roughness: 0.42, envMapIntensity: 0.55 });
  private mats: Record<'light' | 'dark', THREE.Material>;
  private red: THREE.Color;
  private props: Record<string, Prop>;
  private main: GervasRig;
  private extras: { rig: GervasRig; x: number; pageY: number; size: number }[] = [];
  private nextId = 1;
  private nextSpawn = 2.4;
  private lookTarget = new THREE.Vector2();
  private look = new THREE.Vector2();
  private clock = new THREE.Clock(false);
  private raf = 0;
  private running = false;
  private observer: ResizeObserver;
  private beat = -1;
  private w = 1;
  private h = 1;
  private pos = { x: -9999, y: -9999, size: 300 };

  constructor(
    private canvas: HTMLCanvasElement,
    private vox: Voxels,
    models: Record<string, Voxels>,
    private opts: { motion: boolean; accent: string; layout: () => StageLayout; onLabels?: (l: HeadLabel[]) => void },
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.red = new THREE.Color(opts.accent);
    this.mats = {
      dark: new THREE.MeshStandardMaterial({ color: 0x0d0d0f, metalness: 0.7, roughness: 0.28, emissive: this.red.clone().multiplyScalar(0.08) }),
      light: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.2, roughness: 0.35, emissive: this.red, emissiveIntensity: 0.22 }),
    };
    this.props = buildProps(vox, models);

    this.camera.position.set(0, 0, 6);
    this.camera.lookAt(0, 0, 0);
    const key = new THREE.DirectionalLight(0xffffff, 1.3);
    key.position.set(0.6, 1, 3);
    const rim = new THREE.DirectionalLight(this.red, 1.4);
    rim.position.set(-2.2, 0.6, -1.4);
    this.scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.55));

    this.main = new GervasRig(0, vox, this.props, this.mat, this.mats, this.red, 1, 0, Infinity);
    this.scene.add(this.main.group);
    this.main.play(MAIN_BEATS[0]);

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas);
    this.resize();
    if (opts.motion) window.addEventListener('pointermove', this.onMove, { passive: true });
    this.follow(1);
    this.main.update(opts.motion ? 0 : 99);
    this.draw();
  }

  /** World units per CSS px on the z = 0 plane. */
  private unit() {
    return (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.position.z) / this.h;
  }

  /** Put a head at viewport px (x, y) with a given px height. */
  private place(rig: GervasRig, x: number, y: number, size: number) {
    const u = this.unit();
    rig.group.position.set((x - this.w / 2) * u, (this.h / 2 - y) * u, 0);
    rig.group.scale.setScalar((size * u) / HEAD_SPAN);
    rig.px = { x, y, r: size * 0.62 };
  }

  /** Ease the big head toward where the layout wants it (k = 1 jumps). Between spots it flies apart where it
   * is, jumps unseen, and assembles at the next spot. */
  private follow(k: number) {
    const tgt = headTarget(this.opts.layout().spots, this.w, this.h);
    this.main.dissolveTarget = tgt.hidden ? 1 : 0;
    const gone = this.main.dissolve > 0.97;
    const jumped = Math.hypot(tgt.x - this.pos.x, tgt.y - this.pos.y) > tgt.size * 0.8;
    if (this.pos.x < -9000 || (gone && jumped)) k = 1;
    // while hidden-but-not-yet-gone, or reassembling after a jump, stay put on the page instead of gliding
    if (!gone && jumped && this.main.dissolve > 0.05) k = 0;
    this.pos.x += (tgt.x - this.pos.x) * k;
    this.pos.y += (tgt.y - this.pos.y) * k;
    this.pos.size += (tgt.size - this.pos.size) * k;
    this.place(this.main, this.pos.x, this.pos.y, this.pos.size);
  }

  private onMove = (e: PointerEvent) => {
    const m = this.main.px;
    const x = (e.clientX - m.x) / Math.max(200, m.r * 2);
    const y = (e.clientY - m.y) / Math.max(200, m.r * 2);
    this.lookTarget.set(THREE.MathUtils.clamp(x, -1.5, 1.5) * 0.3, THREE.MathUtils.clamp(y, -1.5, 1.5) * 0.15);
  };

  /** Starts the first time the Gervas block shows up; from then on the head keeps company down the page. */
  setVisible(v: boolean) {
    if (!this.opts.motion || !v || this.running) return;
    this.running = true;
    this.clock.start();
    this.raf = requestAnimationFrame(this.tick);
  }

  /** A free spot for a small head (viewport px): inside the spawn area and the screen, the head and its
   * caption off the text, the whole head below the top edge, not touching any other head. */
  private freeSpot(t: number, size: number, area: Rect, avoid: Rect[]) {
    const r = size * 0.62, top = size * 0.75, below = size * 0.75;
    const x0 = Math.max(area.x, 0) + r, x1 = Math.min(area.x + area.w, this.w) - r;
    const y0 = Math.max(area.y, 0) + top, y1 = Math.min(area.y + area.h, this.h) - below;
    if (x1 <= x0 || y1 <= y0) return null;
    for (let tries = 0; tries < 50; tries++) {
      const x = x0 + hash(t * 13.7 + tries * 1.3) * (x1 - x0);
      const y = y0 + hash(t * 7.9 + tries * 2.1) * (y1 - y0);
      const hitText = avoid.some((a) => x + r > a.x && x - r < a.x + a.w && y + below > a.y && y - top < a.y + a.h);
      const hitHead = [this.main.px, ...this.extras.map((e) => e.rig.px)].some((o) => Math.hypot(o.x - x, o.y - y) < o.r + r + 20);
      if (!hitText && !hitHead) return [x, y];
    }
    return null;
  }

  private spawn(t: number, layout: StageLayout) {
    if (!layout.spawn) return;
    const size = Math.min(220, Math.max(130, this.main.px.r * 0.8));
    const spot = this.freeSpot(t, size, layout.spawn, layout.avoid);
    if (!spot) return;
    const used = new Set<string>([this.main.beatKey, ...this.extras.map((e) => e.rig.beatKey)]);
    // small heads show what the big one doesn't: the rest of the emotes, plus thinking and talking
    const pool: Beat[] = [
      ...EMOTE_IDS.filter((e) => !MAIN_BEATS.some((b) => b.emote === e)).map((e) => ({ key: e, mode: 'listening' as Mode, emote: e })),
      { key: 'speaking', mode: 'speaking' as Mode, emote: null },
      { key: 'thinking', mode: 'thinking' as Mode, emote: null },
    ].filter((b) => !used.has(b.key));
    const rig = new GervasRig(this.nextId++, this.vox, this.props, this.mat, this.mats, this.red, 2, t, 6.8);
    rig.play(pool[Math.floor(hash(t * 7.3) * pool.length)]);
    this.extras.push({ rig, x: spot[0], pageY: spot[1] + window.scrollY, size });
    this.place(rig, spot[0], spot[1], size);
    this.scene.add(rig.group);
  }

  private tick = () => {
    if (!this.running) return;
    const t = this.clock.getElapsedTime();
    const layout = this.opts.layout();
    this.look.lerp(this.lookTarget, 0.06);
    this.follow(0.18);
    const b = t < ASSEMBLE + 0.4 ? 0 : Math.floor((t - ASSEMBLE - 0.4) / 3.4) % MAIN_BEATS.length;
    if (b !== this.beat) { this.beat = b; this.main.play(MAIN_BEATS[b]); }
    this.main.look.copy(this.look);
    this.main.update(t);

    const maxExtras = this.w > 1100 ? 3 : this.w > 700 ? 2 : 0;
    if (t > this.nextSpawn && this.extras.length < maxExtras) { this.spawn(t, layout); this.nextSpawn = t + 1.6 + hash(t) * 1.4; }
    for (const e of this.extras) {
      this.place(e.rig, e.x, e.pageY - window.scrollY, e.size);   // small heads stay put on the page
      e.rig.look.copy(this.look).multiplyScalar(0.6);
      e.rig.update(t);
    }
    for (const e of this.extras.filter((x) => x.rig.done(t))) { this.scene.remove(e.rig.group); e.rig.dispose(); }
    this.extras = this.extras.filter((x) => !x.rig.done(t));
    this.emitLabels();   // every frame: captions stay glued to their heads
    this.draw();
    this.raf = requestAnimationFrame(this.tick);
  };

  private emitLabels() {
    this.opts.onLabels?.([
      // the big head's caption only while it is big enough to read next to
      ...(this.main.px.r > 90 && this.main.dissolve < 0.3 ? [{ id: 0, key: this.main.beatKey, main: true, x: this.main.px.x, y: this.main.px.y + this.main.px.r * 0.95 }] : []),
      ...this.extras.map(({ rig }) => ({ id: rig.id, key: rig.beatKey, main: false, x: rig.px.x, y: rig.px.y + rig.px.r * 0.95 })),
    ]);
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.w = w;
    this.h = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.follow(1);
    this.draw();
  }

  private draw() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    window.removeEventListener('pointermove', this.onMove);
    [this.main, ...this.extras.map((e) => e.rig)].forEach((r) => r.dispose());
    this.mat.dispose();
    Object.values(this.mats).forEach((m) => m.dispose());
    this.renderer.dispose();
  }
}
