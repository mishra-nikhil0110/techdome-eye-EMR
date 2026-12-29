import { rankByName } from './search';

it('puts names that start with the query first', () => {
  const items = [
    'Diminished vision',
    'Blurry vision for near',
    'Vision fluctuation',
    'Redness',
    'Blurry vision for distance',
  ].map((name) => ({ name }));
  expect(rankByName(items, ' VISION ').map((item) => item.name)).toEqual([
    'Vision fluctuation',
    'Blurry vision for distance',
    'Blurry vision for near',
    'Diminished vision',
  ]);
});
