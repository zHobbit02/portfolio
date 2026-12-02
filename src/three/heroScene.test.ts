import { cameraFor, GLYPHS, seeded } from './heroScene';

test('cidade é a mesma em toda visita (aleatório com semente)', () => {
  const a = seeded(7), b = seeded(7);
  const xs = Array.from({ length: 5 }, a);
  expect(Array.from({ length: 5 }, b)).toEqual(xs);
  xs.forEach((x) => { expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(1); });
});

test('rampa de caracteres vai do vazio ao denso', () => {
  expect(GLYPHS[0]).toBe(' ');
  expect(GLYPHS.at(-1)).toBe('@');
});

test('câmera recua em telas altas para a cúpula caber', () => {
  expect(cameraFor(16 / 9).position[2]).toBeCloseTo(5.2);
  expect(cameraFor(0.46).position[2]).toBeGreaterThan(5.2);
});
