import { EMOTE_IDS, FACE_FX, MAIN_BEATS, parseProps, parseVoxels } from './gervasHead';

const vb = (xyz: number[], shade: number, n: number[]) => [...xyz.map((g) => g & 0xff), shade, ...n.map((g) => g & 0xff)];

test('lê o binário do gervas_voxels.py', () => {
  const d = parseVoxels(new Uint8Array([1, 0, 0, 0, 80, 0, ...vb([40, -8, 0], 255, [0, 0, 127])]).buffer);
  expect(d.count).toBe(1);
  [0.5, -0.1, 0].forEach((x, k) => expect(d.pos[k]).toBeCloseTo(x));
  expect(d.shade[0]).toBe(1);
  expect(Array.from(d.nrm)).toEqual([0, 0, 1]);
});

test('lê os acessórios do gervas_props.py', () => {
  const id = [...'mail'].map((c) => c.charCodeAt(0));
  const p = parseProps(new Uint8Array([1, id.length, ...id, 28, 0, 1, 0, 0, 0, ...vb([14, 0, -14], 128, [127, 0, 0])]).buffer);
  expect(Object.keys(p)).toEqual(['mail']);
  [0.5, 0, -0.5].forEach((x, k) => expect(p.mail.pos[k]).toBeCloseTo(x));
});

test('arquivo truncado dá erro', () => {
  const buf = new ArrayBuffer(8);
  new DataView(buf).setUint32(0, 100, true);
  expect(() => parseVoxels(buf)).toThrow(/truncated/);
});

test('emotes são os do app: acessórios e efeitos no rosto', () => {
  expect(EMOTE_IDS).toEqual(expect.arrayContaining(['read', 'listen', 'write', 'calendar', 'mail', 'web', 'message', 'reminder', 'code', 'cursor', 'delegate']));
  for (const fx of Object.keys(FACE_FX)) expect(EMOTE_IDS).toContain(fx);
  expect(MAIN_BEATS.map((b) => b.emote)).toEqual(expect.arrayContaining(['calendar', 'mail', 'look', 'listen']));
});

import { headTarget } from './gervasHead';

test('cabeça segue o leitor dentro do espaço vazio', () => {
  const a = headTarget([{ x: 900, y: -400, w: 600, h: 2000 }], 1600, 900);
  expect(a.y).toBeCloseTo(450);
  expect(a.x + a.size * 0.5).toBeLessThanOrEqual(1600);
});

test('antes do primeiro espaço a cabeça fica presa a ele e sobe/desce com a página', () => {
  const s1 = headTarget([{ x: 900, y: 1500, w: 600, h: 800 }], 1600, 900);
  const s2 = headTarget([{ x: 900, y: 1200, w: 600, h: 800 }], 1600, 900);
  expect(s1.y - s2.y).toBeCloseTo(300);               // moves exactly with the page
  expect(s1.y).toBeGreaterThan(900);                  // still below the screen: not shown yet
});

test('entre dois espaços ela se desmonta e se remonta no próximo', () => {
  const spots = [{ x: 900, y: -1500, w: 600, h: 1000 }, { x: 900, y: 1300, w: 600, h: 1000 }];
  expect(headTarget(spots, 1600, 900).hidden).toBe(true);
  const arriving = headTarget([{ x: 900, y: -1500, w: 600, h: 1000 }, { x: 900, y: 500, w: 600, h: 1000 }], 1600, 900);
  expect(arriving.hidden).toBe(false);                 // close to the next spot: assembled again
});

test('no celular a cabeça fica fixa no centro do seu espaço, sem seguir o leitor', () => {
  const spot = { x: 20, y: 300, w: 335, h: 260 };
  const a = headTarget([spot], 375, 812);
  expect(a.x).toBeCloseTo(187.5);
  expect(a.y).toBeCloseTo(430);
  const b = headTarget([{ ...spot, y: -100 }], 375, 812);
  expect(b.y).toBeCloseTo(30);
});
