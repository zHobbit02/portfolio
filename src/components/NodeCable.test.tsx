import { render } from '@testing-library/react';
import { NodeCable } from './NodeCable';

test('sem animação com reduced motion: cabo já desenhado, sem classe de animação', () => {
  const { container } = render(<NodeCable animate={false} from="a" to="b" />);
  const path = container.querySelector('path')!;
  expect(path.getAttribute('class')).toBeNull();
  expect(path.getAttribute('data-drawn')).toBe('true');
});

test('com animação começa recolhido até entrar na tela', () => {
  globalThis.IntersectionObserver = class { observe() {} disconnect() {} } as unknown as typeof IntersectionObserver;
  const { container } = render(<NodeCable animate from="a" to="b" />);
  expect(container.querySelector('path')!.getAttribute('data-drawn')).toBe('false');
});
