import { projects } from './projects';

test('ordem dos principais', () => {
  expect(projects.filter((p) => p.tier === 'main').map((p) => p.id)).toEqual(['clonemon', 'crm-injetores', 'promolinks']);
});

test('apoio', () => {
  expect(projects.filter((p) => p.tier === 'support').map((p) => p.id)).toEqual(['lensai', 'farmer-was-replaced', 'bolso-fintech']);
});

test('todo projeto tem resumo pt e en e repo no zHobbit02', () => {
  for (const p of projects) {
    expect(p.summary.pt.length).toBeGreaterThan(10);
    expect(p.summary.en.length).toBeGreaterThan(10);
    expect(p.repo.startsWith('https://github.com/zHobbit02/')).toBe(true);
  }
});

test('principais têm diagrama', () => {
  for (const p of projects.filter((p) => p.tier === 'main')) expect(p.diagram?.length).toBeGreaterThan(1);
});
