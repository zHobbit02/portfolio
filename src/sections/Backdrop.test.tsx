import { render, waitFor } from '@testing-library/react';

const mocks = vi.hoisted(() => ({ webgl: true, fail: false, opts: [] as unknown[] }));
vi.mock('../three/hasWebGL', () => ({ hasWebGL: () => mocks.webgl }));
vi.mock('../three/useReducedMotion', () => ({ useReducedMotion: () => false }));
vi.mock('../three/heroScene', () => ({
  HeroScene: class {
    constructor(_c: unknown, o: unknown) { if (mocks.fail) throw new Error('boom'); mocks.opts.push(o); }
    setVisible() {}
    dispose() {}
  },
}));
globalThis.IntersectionObserver = class { observe() {} disconnect() {} } as unknown as typeof IntersectionObserver;
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} } as unknown as typeof ResizeObserver;

import { Backdrop } from './Backdrop';

beforeEach(() => { mocks.webgl = true; mocks.fail = false; mocks.opts.length = 0; });

test('com WebGL vira campo de pontos decorativo que reage ao mouse', async () => {
  const { container } = render(<Backdrop />);
  const c = container.querySelector('canvas')!;
  expect(c.getAttribute('aria-hidden')).toBe('true');
  await waitFor(() => expect(mocks.opts).toHaveLength(1));
  expect(mocks.opts[0]).toMatchObject({ motion: true });
});

test('sem WebGL mostra a imagem estática', () => {
  mocks.webgl = false;
  const { container } = render(<Backdrop />);
  expect(container.querySelector('img')!.getAttribute('src')).toMatch(/backdrop\.webp$/);
});

test('falha ao montar a cena cai na imagem estática', async () => {
  mocks.fail = true;
  const { container } = render(<Backdrop />);
  await waitFor(() => expect(container.querySelector('img')).not.toBeNull());
});
